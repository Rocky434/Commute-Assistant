"""TRA timetable + live delay via TDX API."""

import logging
import math
import re
from datetime import datetime, timezone, timedelta
from typing import TypedDict

import httpx

from app import cache
from app.config import settings

log = logging.getLogger(__name__)

TDX_TOKEN_URL = "https://tdx.transportdata.tw/auth/realms/TDXConnect/protocol/openid-connect/token"
TDX_BASE = "https://tdx.transportdata.tw/api/basic/v3/Rail/TRA"
TDX_BASE_V2 = "https://tdx.transportdata.tw/api/basic/v2/Rail/TRA"

TWO_HOURS = timedelta(hours=2)
TW = timezone(timedelta(hours=8))


# ---------------------------------------------------------------------------
# TDX token
# ---------------------------------------------------------------------------

async def _fetch_token(client: httpx.AsyncClient) -> str:
    resp = await client.post(
        TDX_TOKEN_URL,
        data={
            "grant_type": "client_credentials",
            "client_id": settings.tdx_client_id,
            "client_secret": settings.tdx_client_secret,
        },
        timeout=10,
    )
    resp.raise_for_status()
    return resp.json()["access_token"]


async def _get_token(client: httpx.AsyncClient) -> str:
    return await cache.get_or_set("tdx:token", 3600, lambda: _fetch_token(client))


def _auth(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


# ---------------------------------------------------------------------------
# Station list
# ---------------------------------------------------------------------------

class StationDict(TypedDict):
    id: str
    name: str
    lat: float
    lng: float
    county: str


def _haversine_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    R = 6_371_000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


def _extract_county(address: str) -> str:
    """Extract county/city name from TDX station address.

    Addresses start with a zip code (3-6 digits) followed by the county name.
    """
    if not address:
        return "其他"
    clean = re.sub(r"^\d+", "", address)
    prefix = clean[:3]
    known = {
        "臺北市", "台北市", "新北市", "基隆市", "桃園市", "新竹市", "新竹縣",
        "苗栗縣", "臺中市", "台中市", "彰化縣", "南投縣", "雲林縣", "嘉義市",
        "嘉義縣", "臺南市", "台南市", "高雄市", "屏東縣", "宜蘭縣", "花蓮縣",
        "臺東縣", "台東縣",
    }
    return prefix if prefix in known else "其他"


async def _fetch_stations(client: httpx.AsyncClient) -> list[StationDict]:
    token = await _get_token(client)
    resp = await client.get(
        f"{TDX_BASE}/Station",
        params={"$format": "JSON"},
        headers=_auth(token),
        timeout=15,
    )
    resp.raise_for_status()
    raw = resp.json()
    # v3 wraps the list: {"UpdateTime": "...", "Stations": [...]}
    if isinstance(raw, dict):
        raw = raw.get("Stations", [])
    if raw:
        log.info("TDX Station fields: %s", list(raw[0].keys()))
    stations = []
    for s in raw:
        try:
            pos = s["StationPosition"]
            address = s.get("StationAddress", "")
            stations.append(
                StationDict(
                    id=str(s["StationID"]),
                    name=str(s["StationName"]["Zh_tw"]),
                    lat=float(pos["PositionLat"]),
                    lng=float(pos["PositionLon"]),
                    county=_extract_county(address),
                )
            )
        except (KeyError, TypeError, ValueError):
            log.warning("Skipping malformed station: %s", s.get("StationID"))

    # Log a sample of stations near Taipei for debugging ID mismatch
    sample = [s for s in raw if "樹林" in str(s.get("StationName", {}))][:1]
    if sample:
        log.info("樹林 station raw data: %s", sample[0])
    return stations


async def get_all_stations(client: httpx.AsyncClient) -> list[StationDict]:
    return await cache.get_or_set("tra:stations", 86400, lambda: _fetch_stations(client))


async def get_nearest_station(
    client: httpx.AsyncClient, lat: float, lng: float
) -> StationDict:
    stations = await get_all_stations(client)
    return min(stations, key=lambda s: _haversine_m(lat, lng, s["lat"], s["lng"]))


# County ordering (north → south, then east coast)
COUNTY_ORDER = [
    "基隆市", "臺北市", "台北市", "新北市", "桃園市",
    "新竹市", "新竹縣", "苗栗縣", "臺中市", "台中市",
    "彰化縣", "南投縣", "雲林縣", "嘉義市", "嘉義縣",
    "臺南市", "台南市", "高雄市", "屏東縣",
    "宜蘭縣", "花蓮縣", "臺東縣", "台東縣",
]


class CountyDict(TypedDict):
    name: str
    count: int


async def get_counties(client: httpx.AsyncClient) -> list[CountyDict]:
    """Return counties with station counts, ordered north → south."""
    stations = await get_all_stations(client)
    counts: dict[str, int] = {}
    for s in stations:
        c = s["county"]
        counts[c] = counts.get(c, 0) + 1

    ordered: list[CountyDict] = []
    seen: set[str] = set()
    for c in COUNTY_ORDER:
        if c in counts and c not in seen:
            seen.add(c)
            ordered.append(CountyDict(name=c, count=counts[c]))
    for c, n in counts.items():
        if c not in seen:
            ordered.append(CountyDict(name=c, count=n))
    return ordered


async def get_stations_by_county(
    client: httpx.AsyncClient, county: str
) -> list[StationDict]:
    stations = await get_all_stations(client)
    return [s for s in stations if s["county"] == county]


# ---------------------------------------------------------------------------
# Timetable
# ---------------------------------------------------------------------------

class ServiceDict(TypedDict):
    train_no: str
    departure: str   # "HH:MM"
    arrival: str
    delay_min: int


def _midnight_ttl() -> float:
    """Seconds until midnight Taiwan time."""
    now = datetime.now(TW)
    midnight = (now + timedelta(days=1)).replace(hour=0, minute=0, second=0, microsecond=0)
    return (midnight - now).total_seconds()


def _parse_all_timetables(data) -> list[dict]:
    """Parse v2 GeneralTimetable (full, no OD filter) into [{TrainNo, StopTimes}].

    Response is a list of items, each with a "GeneralTimetable" (singular) dict
    containing "GeneralTrainInfo" and "StopTimes".
    """
    if isinstance(data, dict):
        data = data.get("GeneralTimetables", data.get("Timetables", []))
    entries = []
    for item in data:
        train = item.get("GeneralTimetable", item)
        info = train.get("GeneralTrainInfo", train)
        entries.append({
            "TrainNo": str(info.get("TrainNo", "")),
            "StopTimes": train.get("StopTimes", []),
        })
    return entries


async def _fetch_all_timetables(client: httpx.AsyncClient) -> list[dict]:
    """Fetch the complete TRA general timetable once and cache until midnight."""
    token = await _get_token(client)
    resp = await client.get(
        f"{TDX_BASE_V2}/GeneralTimetable",
        params={"$format": "JSON"},
        headers=_auth(token),
        timeout=60,
    )
    resp.raise_for_status()
    entries = _parse_all_timetables(resp.json())
    log.info("Fetched full TRA timetable: %d trains", len(entries))
    return entries


async def _get_all_timetables(client: httpx.AsyncClient) -> list[dict]:
    return await cache.get_or_set(
        "tra:timetable:all", _midnight_ttl(), lambda: _fetch_all_timetables(client)
    )


def _filter_timetable(entries: list[dict], from_id: str, to_id: str) -> list[dict]:
    """Filter full timetable to trains that stop at from_id before to_id."""
    result = []
    for entry in entries:
        stops = entry.get("StopTimes", [])
        station_ids = [str(s.get("StationID", "")) for s in stops]
        if from_id not in station_ids or to_id not in station_ids:
            continue
        if station_ids.index(from_id) >= station_ids.index(to_id):
            continue  # wrong direction
        result.append(entry)
    return result


async def _fetch_delays(client: httpx.AsyncClient) -> dict[str, int]:
    """Return {train_no: delay_minutes} for all currently delayed trains."""
    token = await _get_token(client)
    resp = await client.get(
        f"{TDX_BASE}/TrainLiveBoard",
        params={"$format": "JSON"},
        headers=_auth(token),
        timeout=15,
    )
    if resp.status_code == 404:
        return {}
    resp.raise_for_status()
    data = resp.json()
    # v3 wraps under "TrainLiveBoards"
    items = data.get("TrainLiveBoards", data) if isinstance(data, dict) else data
    delays: dict[str, int] = {}
    for item in items:
        try:
            delays[str(item["TrainNo"])] = int(item.get("DelayTime", 0))
        except (KeyError, TypeError, ValueError):
            pass
    return delays


DELAYS_CACHE_KEY = "tra:delays"
DELAYS_CACHE_TTL = 150  # slightly longer than poll interval (120s)


async def get_train_services(
    client: httpx.AsyncClient, from_id: str, to_id: str
) -> list[ServiceDict]:
    all_entries = await _get_all_timetables(client)
    timetable = _filter_timetable(all_entries, from_id, to_id)
    delays = await cache.get_or_set(
        DELAYS_CACHE_KEY, DELAYS_CACHE_TTL, lambda: _fetch_delays(client)
    )

    now_tw = datetime.now(TW)
    cutoff = now_tw + TWO_HOURS
    services: list[ServiceDict] = []

    for entry in timetable:
        try:
            train_no = str(entry["TrainNo"])
            stops: list[dict] = entry.get("StopTimes", [])
            dep_stop = next((s for s in stops if str(s["StationID"]) == from_id), None)
            arr_stop = next((s for s in stops if str(s["StationID"]) == to_id), None)
            if dep_stop is None or arr_stop is None:
                continue

            dep_time_str: str = dep_stop["DepartureTime"]
            arr_time_str: str = arr_stop["ArrivalTime"]

            dep_h, dep_m = map(int, dep_time_str.split(":"))
            dep_dt = now_tw.replace(hour=dep_h, minute=dep_m, second=0, microsecond=0)
            if dep_dt < now_tw or dep_dt > cutoff:
                continue

            services.append(
                ServiceDict(
                    train_no=train_no,
                    departure=dep_time_str,
                    arrival=arr_time_str,
                    delay_min=delays.get(train_no, 0),
                )
            )
        except (KeyError, TypeError, ValueError):
            continue

    services.sort(key=lambda s: s["departure"])
    return services


class StationServiceDict(TypedDict):
    train_no: str
    departure: str   # "HH:MM" at this station
    destination: str # final stop name
    delay_min: int


async def get_station_timetable(
    client: httpx.AsyncClient, station_id: str
) -> list[StationServiceDict]:
    """Return all upcoming trains stopping at station_id today, sorted by departure."""
    all_entries = await _get_all_timetables(client)
    stations = await get_all_stations(client)
    delays = await cache.get_or_set(
        DELAYS_CACHE_KEY, DELAYS_CACHE_TTL, lambda: _fetch_delays(client)
    )
    id_to_name = {s["id"]: s["name"] for s in stations}

    now_tw = datetime.now(TW)
    results: list[StationServiceDict] = []

    for entry in all_entries:
        stops: list[dict] = entry.get("StopTimes", [])
        dep_stop = next((s for s in stops if str(s.get("StationID", "")) == station_id), None)
        if dep_stop is None:
            continue

        dep_time_str: str = dep_stop.get("DepartureTime", "")
        if not dep_time_str:
            continue

        try:
            dep_h, dep_m = map(int, dep_time_str.split(":"))
            dep_dt = now_tw.replace(hour=dep_h, minute=dep_m, second=0, microsecond=0)
        except ValueError:
            continue
        if dep_dt < now_tw:
            continue

        last_stop = stops[-1] if stops else None
        dest_id = str(last_stop.get("StationID", "")) if last_stop else ""
        dest_name = id_to_name.get(dest_id, dest_id)

        train_no = str(entry.get("TrainNo", ""))
        results.append(StationServiceDict(
            train_no=train_no,
            departure=dep_time_str,
            destination=dest_name,
            delay_min=delays.get(train_no, 0),
        ))

    results.sort(key=lambda s: s["departure"])
    return results
