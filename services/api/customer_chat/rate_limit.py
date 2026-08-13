"""In-process rate limiting for public customer chat (context-29 D5)."""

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


def reset_customer_chat_rate_limits_for_tests() -> None:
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


def check_customer_chat_rate_limit(
    *,
    client_ip: str,
    session_id: str | None,
) -> RateLimitResult:
    """Return whether the request is within IP and optional session buckets."""
    now = time.monotonic()
    ip_key = f"ip:{client_ip or 'unknown'}"
    ip_limit = config.CUSTOMER_CHAT_RATE_LIMIT_IP_PER_MIN

    with _lock:
        if _count(ip_key, now=now) >= ip_limit:
            return RateLimitResult(allowed=False, bucket="ip")

        if session_id:
            session_key = f"session:{session_id}"
            session_limit = config.CUSTOMER_CHAT_RATE_LIMIT_SESSION_PER_MIN
            if _count(session_key, now=now) >= session_limit:
                return RateLimitResult(allowed=False, bucket="session")

        _hits[ip_key].append(now)
        if session_id:
            _hits[f"session:{session_id}"].append(now)

    return RateLimitResult(allowed=True)
