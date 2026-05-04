"""City bus stops + ETA via TDX API.

Each Taiwanese city is its own TDX dataset, so most endpoints take a `city`
parameter (TDX city code, e.g. "Taipei", "NewTaipei", "Taichung").

Concepts:
- StationID: physical location (groups stops in both directions).
- StopUID / StopID: a specific stop on one direction of a route.
- RouteUID + Direction (0=去程, 1=返程) uniquely identifies a service.
"""

import logging
import math
from typing import TypedDict

import httpx

from app import cache
from app.services.trains import _get_token, _auth  # reuse TDX token cache

log = logging.getLogger(__name__)

TDX_BASE = "https://tdx.transportdata.tw/api/basic/v2/Bus"

STOPS_TTL = 86_400              # stops barely change — cache 1 day
STOP_OF_ROUTE_TTL = 86_400      # full route → stop list, cache 1 day
ETA_TTL = 25                    # slightly less than 30s polling


# ---------------------------------------------------------------------------
# City catalogue
# ---------------------------------------------------------------------------

class CityDict(TypedDict):
    code: str   # TDX city code (used in URLs)
    name: str   # Chinese display name


# Ordered north → south, then east coast, then offshore islands
CITIES: list[CityDict] = [
    {"code": "Keelung",          "name": "基隆市"},
    {"code": "Taipei",           "name": "臺北市"},
    {"code": "NewTaipei",        "name": "新北市"},
    {"code": "Taoyuan",          "name": "桃園市"},
    {"code": "HsinchuCity",      "name": "新竹市"},
    {"code": "HsinchuCounty",    "name": "新竹縣"},
    {"code": "MiaoliCounty",     "name": "苗栗縣"},
    {"code": "Taichung",         "name": "臺中市"},
    {"code": "ChanghuaCounty",   "name": "彰化縣"},
    {"code": "NantouCounty",     "name": "南投縣"},
    {"code": "YunlinCounty",     "name": "雲林縣"},
    {"code": "ChiayiCity",       "name": "嘉義市"},
    {"code": "ChiayiCounty",     "name": "嘉義縣"},
    {"code": "Tainan",           "name": "臺南市"},
    {"code": "Kaohsiung",        "name": "高雄市"},
    {"code": "PingtungCounty",   "name": "屏東縣"},
    {"code": "YilanCounty",      "name": "宜蘭縣"},
    {"code": "HualienCounty",    "name": "花蓮縣"},
    {"code": "TaitungCounty",    "name": "臺東縣"},
    {"code": "PenghuCounty",     "name": "澎湖縣"},
    {"code": "KinmenCounty",     "name": "金門縣"},
    {"code": "LienchiangCounty", "name": "連江縣"},
]

_CITY_CODES = {c["code"] for c in CITIES}


def is_valid_city(code: str) -> bool:
    return code in _CITY_CODES


def get_cities() -> list[CityDict]:
    return CITIES


# ---------------------------------------------------------------------------
# Stops (per city, deduplicated to physical stations)
# ---------------------------------------------------------------------------

class StationDict(TypedDict):
    station_id: str
    name: str
    lat: float
    lng: float


def _haversine_m(lat1: float, lng1: float, lat2: float, lng2: float) -> float:
    R = 6_371_000
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(a))


async def _fetch_stops_raw(client: httpx.AsyncClient, city: str) -> list[dict]:
    """Raw TDX stop list — kept around so we can derive both the deduped
    station catalogue and the StationID → {StopID} mapping from one call."""
    token = await _get_token(client)
    resp = await client.get(
        f"{TDX_BASE}/Stop/City/{city}",
        params={"$format": "JSON"},
        headers=_auth(token),
        timeout=30,
    )
    resp.raise_for_status()
    raw = resp.json()
    if isinstance(raw, dict):
        raw = raw.get("Stops", [])
    return raw or []


async def _get_stops_raw(client: httpx.AsyncClient, city: str) -> list[dict]:
    return await cache.get_or_set(
        f"bus:stops_raw:{city}", STOPS_TTL, lambda: _fetch_stops_raw(client, city)
    )


def _stop_id(s: dict) -> str | None:
    sid = s.get("StopID") or s.get("StopUID")
    return str(sid) if sid else None


def _station_id(s: dict) -> str | None:
    sid = s.get("StationID") or s.get("StopID")
    return str(sid) if sid else None


async def _get_stops(client: httpx.AsyncClient, city: str) -> list[StationDict]:
    raw = await _get_stops_raw(client, city)
    seen: dict[str, StationDict] = {}
    for s in raw:
        try:
            station_id = _station_id(s)
            if not station_id or station_id in seen:
                continue
            pos = s["StopPosition"]
            seen[station_id] = StationDict(
                station_id=station_id,
                name=str(s["StopName"]["Zh_tw"]),
                lat=float(pos["PositionLat"]),
                lng=float(pos["PositionLon"]),
            )
        except (KeyError, TypeError, ValueError):
            continue
    return list(seen.values())


async def _get_station_to_stops(
    client: httpx.AsyncClient, city: str
) -> dict[str, set[str]]:
    """StationID → all StopIDs at that physical location.

    TDX's ETA feed is keyed by StopID (one per direction per route), but our
    picker tracks the deduped StationID. This map lets us expand a StationID
    into every StopID we should look at when matching ETAs.
    """
    raw = await _get_stops_raw(client, city)
    out: dict[str, set[str]] = {}
    for s in raw:
        station = _station_id(s)
        stop = _stop_id(s)
        if not station or not stop:
            continue
        out.setdefault(station, set()).add(stop)
    return out


async def all_stops(client: httpx.AsyncClient, city: str) -> list[StationDict]:
    """Full stop list for a city — used by the map picker."""
    return await _get_stops(client, city)


async def search_stops(
    client: httpx.AsyncClient, city: str, q: str, limit: int = 50
) -> list[StationDict]:
    stops = await _get_stops(client, city)
    if not q:
        return stops[:limit]
    needle = q.strip()
    return [s for s in stops if needle in s["name"]][:limit]


async def nearby_stops(
    client: httpx.AsyncClient, city: str, lat: float, lng: float, radius_m: float = 800
) -> list[StationDict]:
    stops = await _get_stops(client, city)
    with_dist = []
    for s in stops:
        d = _haversine_m(lat, lng, s["lat"], s["lng"])
        if d <= radius_m:
            with_dist.append((d, s))
    with_dist.sort(key=lambda t: t[0])
    return [s for _, s in with_dist[:50]]


# ---------------------------------------------------------------------------
# Routes serving a station + ETAs
# ---------------------------------------------------------------------------

class RouteAtStopDict(TypedDict):
    route_uid: str
    route_name: str
    direction: int           # 0=去程, 1=返程
    destination: str         # last-stop name (helps disambiguate direction)
    estimate_sec: int | None # current ETA in seconds, or None if no bus running
    stop_status: int         # 0=normal, 1=未發車, 2=交管, 3=末班過, 4=今日未營運, 5=不明


def _direction_destination(name: str) -> str:
    # Chinese route names sometimes encode direction (e.g. "0東", "0西")
    # — leave as-is; destination from API is more reliable.
    return name


async def _fetch_city_etas(client: httpx.AsyncClient, city: str) -> list[dict]:
    """Whole-city ETA snapshot, keyed by StopID. One call serves every station
    lookup until the ETA TTL elapses, which is far cheaper than hitting TDX
    once per station."""
    token = await _get_token(client)
    resp = await client.get(
        f"{TDX_BASE}/EstimatedTimeOfArrival/City/{city}",
        params={"$format": "JSON"},
        headers=_auth(token),
        timeout=30,
    )
    resp.raise_for_status()
    data = resp.json()
    if isinstance(data, dict):
        data = data.get("BusEstimatedTimeOfArrivals", [])
    return data or []


async def _get_city_etas(client: httpx.AsyncClient, city: str) -> list[dict]:
    return await cache.get_or_set(
        f"bus:eta_city:{city}", ETA_TTL, lambda: _fetch_city_etas(client, city)
    )


async def _eta_at_station(
    client: httpx.AsyncClient, city: str, station_id: str
) -> list[dict]:
    """All ETA records for the given StationID, by mapping it to its StopIDs
    and filtering the city-wide feed."""
    station_to_stops = await _get_station_to_stops(client, city)
    stop_ids = station_to_stops.get(station_id)
    if not stop_ids:
        return []
    city_etas = await _get_city_etas(client, city)
    return [e for e in city_etas if str(e.get("StopID") or e.get("StopUID") or "") in stop_ids]


def _normalise_entries(raw: list[dict]) -> list[RouteAtStopDict]:
    """Dedupe by (route_uid, direction); keep the most informative entry."""
    by_key: dict[tuple[str, int], RouteAtStopDict] = {}
    for item in raw:
        try:
            route_uid = str(item.get("RouteUID") or item.get("RouteID") or "")
            if not route_uid:
                continue
            direction = int(item.get("Direction", 0))
            name_field = item.get("SubRouteName") or item.get("RouteName") or {}
            route_name = str(name_field.get("Zh_tw", "")) if isinstance(name_field, dict) else str(name_field)
            est_raw = item.get("EstimateTime")
            est = int(est_raw) if est_raw is not None else None
            stop_status = int(item.get("StopStatus", 5))
            dest_field = item.get("DestinationStop") or {}
            destination = ""
            if isinstance(dest_field, dict):
                destination = str(dest_field.get("Zh_tw", ""))

            entry = RouteAtStopDict(
                route_uid=route_uid,
                route_name=route_name or route_uid,
                direction=direction,
                destination=destination,
                estimate_sec=est,
                stop_status=stop_status,
            )
            key = (route_uid, direction)
            # Prefer entries with an actual estimate over those without
            existing = by_key.get(key)
            if existing is None or (existing["estimate_sec"] is None and est is not None):
                by_key[key] = entry
        except (KeyError, TypeError, ValueError):
            continue

    entries = list(by_key.values())
    # Sort: numerically by route name when possible, else lexically; direction tie-break
    def sort_key(e: RouteAtStopDict) -> tuple:
        name = e["route_name"]
        digits = "".join(c for c in name if c.isdigit())
        n = int(digits) if digits else 10**9
        return (n, name, e["direction"])
    entries.sort(key=sort_key)
    return entries


# ---------------------------------------------------------------------------
# Routes between two stations (stop-of-route lookup)
# ---------------------------------------------------------------------------

class _RouteStopsDict(TypedDict):
    route_uid: str
    route_name: str
    direction: int
    stops: list[tuple[str, str]]   # (station_id, station_name) in sequence order


async def _fetch_stop_of_route(client: httpx.AsyncClient, city: str) -> list[_RouteStopsDict]:
    token = await _get_token(client)
    resp = await client.get(
        f"{TDX_BASE}/StopOfRoute/City/{city}",
        params={"$format": "JSON"},
        headers=_auth(token),
        timeout=60,
    )
    resp.raise_for_status()
    raw = resp.json()
    if isinstance(raw, dict):
        raw = raw.get("StopOfRoutes", [])

    out: list[_RouteStopsDict] = []
    for entry in raw:
        try:
            route_uid = str(entry.get("RouteUID") or entry.get("RouteID") or "")
            if not route_uid:
                continue
            name_field = entry.get("SubRouteName") or entry.get("RouteName") or {}
            route_name = (
                str(name_field.get("Zh_tw", route_uid))
                if isinstance(name_field, dict) else str(name_field)
            )
            direction = int(entry.get("Direction", 0))

            stops: list[tuple[str, str]] = []
            for s in entry.get("Stops", []) or []:
                station_id = str(s.get("StationID") or s.get("StopID") or "")
                if not station_id:
                    continue
                name_obj = s.get("StopName") or {}
                station_name = (
                    str(name_obj.get("Zh_tw", "")) if isinstance(name_obj, dict) else ""
                )
                stops.append((station_id, station_name))

            if not stops:
                continue
            out.append(_RouteStopsDict(
                route_uid=route_uid,
                route_name=route_name,
                direction=direction,
                stops=stops,
            ))
        except (KeyError, TypeError, ValueError):
            continue
    log.info("Fetched %s StopOfRoute: %d (route, direction) entries", city, len(out))
    return out


async def _get_stop_of_route(client: httpx.AsyncClient, city: str) -> list[_RouteStopsDict]:
    return await cache.get_or_set(
        f"bus:stopofroute:{city}",
        STOP_OF_ROUTE_TTL,
        lambda: _fetch_stop_of_route(client, city),
    )


class RouteBetweenDict(TypedDict):
    route_uid: str
    route_name: str
    direction: int
    destination: str          # final stop name in this direction
    board_seq: int            # 1-based sequence of boarding stop
    alight_seq: int           # 1-based sequence of alighting stop
    stop_count: int           # alight_seq - board_seq
    estimate_sec: int | None  # current ETA at boarding stop
    stop_status: int          # status at boarding stop


async def routes_between(
    client: httpx.AsyncClient,
    city: str,
    from_station_id: str,
    to_station_id: str,
) -> list[RouteBetweenDict]:
    """Find every (route, direction) that visits from_station before to_station.

    Adds a current-ETA snapshot at the boarding stop so the picker can show
    "next bus in N min" before the user commits to a route.
    """
    routes = await _get_stop_of_route(client, city)

    eta_raw = await _eta_at_station(client, city, from_station_id)
    eta_map: dict[tuple[str, int], RouteAtStopDict] = {}
    for entry in _normalise_entries(eta_raw):
        eta_map[(entry["route_uid"], entry["direction"])] = entry

    matches: list[RouteBetweenDict] = []
    for route in routes:
        stops = route["stops"]
        from_idx = next((i for i, (sid, _) in enumerate(stops) if sid == from_station_id), None)
        to_idx = next((i for i, (sid, _) in enumerate(stops) if sid == to_station_id), None)
        if from_idx is None or to_idx is None or from_idx >= to_idx:
            continue

        eta = eta_map.get((route["route_uid"], route["direction"]))
        matches.append(RouteBetweenDict(
            route_uid=route["route_uid"],
            route_name=route["route_name"],
            direction=route["direction"],
            destination=stops[-1][1],
            board_seq=from_idx + 1,
            alight_seq=to_idx + 1,
            stop_count=to_idx - from_idx,
            estimate_sec=eta["estimate_sec"] if eta else None,
            stop_status=eta["stop_status"] if eta else 5,
        ))

    # Order: imminent buses first, then by route number
    def sort_key(m: RouteBetweenDict) -> tuple:
        est = m["estimate_sec"]
        # None or non-running statuses go last
        if est is None or m["stop_status"] != 0:
            primary = 10**9
        else:
            primary = est
        digits = "".join(c for c in m["route_name"] if c.isdigit())
        n = int(digits) if digits else 10**9
        return (primary, n, m["route_name"], m["direction"])
    matches.sort(key=sort_key)
    return matches


async def get_eta(
    client: httpx.AsyncClient,
    city: str,
    station_id: str,
    route_uid: str,
    direction: int,
) -> RouteAtStopDict | None:
    """Live ETA for a single (route, direction) at a station."""
    raw = await _eta_at_station(client, city, station_id)
    for entry in _normalise_entries(raw):
        if entry["route_uid"] == route_uid and entry["direction"] == direction:
            return entry
    return None
