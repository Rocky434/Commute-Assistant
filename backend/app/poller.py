"""Background polling tasks — keep YouBike and train-delay caches warm."""

import asyncio
import logging
from typing import Callable, Coroutine, Any

import httpx

from app import cache

log = logging.getLogger(__name__)

YOUBIKE_POLL_INTERVAL = 60   # seconds
TRAIN_POLL_INTERVAL   = 120  # seconds


async def _poll_loop(
    client: httpx.AsyncClient,
    fetch_fn: Callable[..., Coroutine[Any, Any, Any]],
    cache_key: str,
    ttl: float,
    interval: int,
) -> None:
    # Warm up immediately on startup
    try:
        data = await fetch_fn(client)
        cache.force_set(cache_key, data, ttl)
        log.info("Warmed cache: %s (%d records)", cache_key, len(data) if isinstance(data, (list, dict)) else 1)
    except Exception:
        log.exception("Initial warm-up failed: %s", cache_key)

    while True:
        await asyncio.sleep(interval)
        try:
            data = await fetch_fn(client)
            cache.force_set(cache_key, data, ttl)
            log.info("Refreshed cache: %s", cache_key)
        except asyncio.CancelledError:
            raise
        except Exception:
            log.exception("Poll failed (stale cache retained): %s", cache_key)


async def start_polling(client: httpx.AsyncClient) -> list[asyncio.Task]:
    from app.services.youbike import _fetch_all, CACHE_KEY as YB_KEY, CACHE_TTL as YB_TTL
    from app.services.trains import _fetch_delays, DELAYS_CACHE_KEY, DELAYS_CACHE_TTL

    return [
        asyncio.create_task(
            _poll_loop(client, _fetch_all, YB_KEY, YB_TTL, YOUBIKE_POLL_INTERVAL),
            name="poller:youbike",
        ),
        asyncio.create_task(
            _poll_loop(client, _fetch_delays, DELAYS_CACHE_KEY, DELAYS_CACHE_TTL, TRAIN_POLL_INTERVAL),
            name="poller:train-delays",
        ),
    ]
