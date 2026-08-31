import asyncio
import time
from typing import Any, Callable, Coroutine, TypeVar

T = TypeVar("T")

_cache: dict[str, tuple[Any, float]] = {}
_locks: dict[str, asyncio.Lock] = {}


def _get_lock(key: str) -> asyncio.Lock:
    if key not in _locks:
        _locks[key] = asyncio.Lock()
    return _locks[key]


async def get_or_set(
    key: str,
    ttl: float,
    factory: Callable[[], Coroutine[Any, Any, T]],
) -> T:
    """Return cached value if fresh, otherwise call factory and cache the result.

    Uses a per-key lock to prevent thundering herd — only one coroutine
    fetches from the upstream source at a time.
    """
    now = time.monotonic()
    entry = _cache.get(key)
    if entry is not None and now < entry[1]:
        return entry[0]

    async with _get_lock(key):
        # Re-check after acquiring lock (another coroutine may have populated it)
        entry = _cache.get(key)
        if entry is not None and now < entry[1]:
            return entry[0]

        value = await factory()
        _cache[key] = (value, now + ttl)
        return value


def get_cached(key: str) -> Any | None:
    """Return the cached value regardless of expiry, or None if absent."""
    entry = _cache.get(key)
    return entry[0] if entry is not None else None


def force_set(key: str, value: Any, ttl: float) -> None:
    """Unconditionally write a value into the cache, bypassing TTL check."""
    _cache[key] = (value, time.monotonic() + ttl)
