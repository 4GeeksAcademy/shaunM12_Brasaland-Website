"""In-process rate limiting for public Brasa Points registration (context-31 D30)."""

from __future__ import annotations

import threading
import time
from collections import defaultdict, deque
from dataclasses import dataclass

import config

_WINDOW_SECONDS = 60.0
_lock = threading.Lock()
_hits: dict[str, deque[float]] = defaultdict(deque)


@dataclass(frozen=True)
class RateLimitResult:
    allowed: bool
    bucket: str | None = None


def reset_registrations_rate_limits_for_tests() -> None:
    """Clear counters — test isolation only."""
    with _lock:
        _hits.clear()


def _prune(bucket: deque[float], *, now: float) -> None:
    cutoff = now - _WINDOW_SECONDS
    while bucket and bucket[0] < cutoff:
        bucket.popleft()


def _count(key: str, *, now: float) -> int:
    bucket = _hits[key]
    _prune(bucket, now=now)
    return len(bucket)


def check_registration_rate_limit(*, client_ip: str) -> RateLimitResult:
    """Return whether the IP is within the registration POST bucket."""
    now = time.monotonic()
    ip_key = f"registrations:ip:{client_ip or 'unknown'}"
    ip_limit = config.REGISTRATIONS_RATE_LIMIT_IP_PER_MIN

    with _lock:
        if _count(ip_key, now=now) >= ip_limit:
            return RateLimitResult(allowed=False, bucket="ip")
        _hits[ip_key].append(now)

    return RateLimitResult(allowed=True)
