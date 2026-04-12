"""YouBike station data via city open-data APIs — no TDX token required."""

import asyncio
import logging
import math
from typing import TypedDict

import httpx

from app import cache

log = logging.getLogger(__name__)

CACHE_KEY = "youbike:all"
CACHE_TTL = 90  # slightly longer than poll interval (60s)

TAIPEI_URL = (
    "https://tcgbusfs.blob.core.windows.net/dotapp/youbike/v2/youbike_immediate.json"
)
NTPC_URL = (
    "https://data.ntpc.gov.tw/api/datasets"
    "/010e5b15-3823-4b20-b401-b1cf000550c5/json?size=10000"
)
TAOYUAN_URL = (
    "https://data.tycg.gov.tw/api/v1/rest/datastore"
    "/a1b4714b-3b75-4ff8-a8f2-cc377e4eaa0f?format=json&limit=10000"
)


class StationDict(TypedDict):
    id: str
    name: str
    lat: float
    lng: float
    bikes: int
    slots: int
    total: int


async def _fetch_taipei(client: httpx.AsyncClient) -> list[StationDict]:
    resp = await client.get(TAIPEI_URL, timeout=15)
    resp.raise_for_status()
    result: list[StationDict] = []
    for s in resp.json():
        try:
            result.append(
                StationDict(
                    id=str(s["sno"]),
                    name=str(s["sna"]),
                    lat=float(s["latitude"]),
                    lng=float(s["longitude"]),
                    bikes=int(s["available_rent_bikes"]),
                    slots=int(s["available_return_bikes"]),
                    total=int(s["Quantity"]),
                )
            )
        except (KeyError, TypeError, ValueError):
            log.warning("Skipping malformed Taipei station: %s", s.get("sno"))
    return result


async def _fetch_ntpc(client: httpx.AsyncClient) -> list[StationDict]:
    resp = await client.get(NTPC_URL, timeout=15)
    resp.raise_for_status()
    result: list[StationDict] = []
    for s in resp.json():
        try:
            result.append(
                StationDict(
                    id=str(s["sno"]),
                    name=str(s["sna"]),
                    lat=float(s["lat"]),
                    lng=float(s["lng"]),
                    bikes=int(s["sbi_quantity"]),
                    slots=int(s["bemp"]),
                    total=int(s["tot_quantity"]),
                )
            )
        except (KeyError, TypeError, ValueError):
            log.warning("Skipping malformed NTPC station: %s", s.get("sno"))
    return result


async def _fetch_taoyuan(client: httpx.AsyncClient) -> list[StationDict]:
    resp = await client.get(TAOYUAN_URL, timeout=15)
    resp.raise_for_status()
    records = resp.json().get("result", {}).get("records", [])
    result: list[StationDict] = []
    for s in records:
        try:
            result.append(
                StationDict(
                    id=str(s["sno"]),
                    name=str(s["sna"]),
                    lat=float(s["lat"]),
                    lng=float(s["lng"]),
                    bikes=int(s["sbi"]),
                    slots=int(s["bemp"]),
                    total=int(s["tot"]),
                )
            )
        except (KeyError, TypeError, ValueError):
            log.warning("Skipping malformed Taoyuan station: %s", s.get("sno"))
    return result


async def _fetch_all(client: httpx.AsyncClient) -> list[StationDict]:
    results = await asyncio.gather(
        _fetch_taipei(client),
        _fetch_ntpc(client),
        _fetch_taoyuan(client),
        return_exceptions=True,
    )
    city_names = ["Taipei", "NTPC", "Taoyuan"]
    stations: list[StationDict] = []
    for city, result in zip(city_names, results):
        if isinstance(result, Exception):
            log.error("Failed to fetch YouBike for %s: %s", city, result)
        else:
            stations.extend(result)
    return stations


async def get_stations(
    client: httpx.AsyncClient,
    lat: float | None = None,
    lng: float | None = None,
    radius_m: float = 500,
) -> list[StationDict]:
    try:
        stations = await cache.get_or_set(CACHE_KEY, CACHE_TTL, lambda: _fetch_all(client))
    except Exception:
        log.exception("Failed to fetch YouBike data; attempting stale cache")
        stations = cache.get_cached(CACHE_KEY)
        if stations is None:
            raise

    if lat is None or lng is None:
        return stations

    def _dist(s: StationDict) -> float:
        R = 6_371_000
        p1, p2 = math.radians(lat), math.radians(s["lat"])
        dp = math.radians(s["lat"] - lat)
        dl = math.radians(s["lng"] - lng)
        a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
        return 2 * R * math.asin(math.sqrt(a))

    filtered = [s for s in stations if _dist(s) <= radius_m]
    filtered.sort(key=_dist)
    return filtered
