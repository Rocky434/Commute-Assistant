"""Open-Meteo weather service — no API key required."""

import logging
from typing import TypedDict

import httpx

from app import cache

log = logging.getLogger(__name__)

CACHE_TTL = 600  # 10 minutes
BASE_URL = "https://api.open-meteo.com/v1/forecast"


class HourlyDict(TypedDict):
    time: str
    temperature: float
    precip_prob: int


def _cache_key(lat: float, lng: float) -> str:
    # Round to 2 decimals to avoid cache fragmentation
    return f"weather:{round(lat, 2)}:{round(lng, 2)}"


async def _fetch(client: httpx.AsyncClient, lat: float, lng: float) -> list[HourlyDict]:
    resp = await client.get(
        BASE_URL,
        params={
            "latitude": lat,
            "longitude": lng,
            "hourly": "temperature_2m,precipitation_probability",
            "forecast_days": 1,
            "timezone": "Asia/Taipei",
        },
        timeout=10,
    )
    resp.raise_for_status()
    data = resp.json()

    times = data["hourly"]["time"]
    temps = data["hourly"]["temperature_2m"]
    probs = data["hourly"]["precipitation_probability"]

    return [
        HourlyDict(time=t, temperature=temp, precip_prob=prob)
        for t, temp, prob in zip(times, temps, probs)
    ]


async def get_weather(
    client: httpx.AsyncClient, lat: float, lng: float
) -> list[HourlyDict]:
    key = _cache_key(lat, lng)
    try:
        return await cache.get_or_set(key, CACHE_TTL, lambda: _fetch(client, lat, lng))
    except Exception:
        log.exception("Failed to fetch weather for %s,%s", lat, lng)
        stale = cache.get_cached(key)
        if stale is not None:
            return stale
        raise
