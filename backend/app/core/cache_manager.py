"""Manajemen cache respons API berbasis SQLite WAL dengan TTL dan guard anti-polling."""

import asyncio
import hashlib
import json
import time
from typing import Any, Awaitable, Callable, Dict, Optional, Tuple

from app.core.database import get_db_session

MIN_UPSTREAM_POLL_SECONDS = 3


class ResponseCacheManager:
    """Pengelola cache persisten SQLite WAL dengan fallback stale cache dan anti-polling."""

    def __init__(self) -> None:
        self._last_upstream_call_by_group: Dict[str, float] = {}
        self._in_flight_locks: Dict[Tuple[int, str], asyncio.Lock] = {}

    def reset_rate_guards(self) -> None:
        """Mengosongkan histori jeda upstream dan lock sementara untuk pengujian terisolasi."""
        self._last_upstream_call_by_group.clear()
        self._in_flight_locks.clear()

    def _get_key_lock(self, cache_key: str) -> asyncio.Lock:
        """Mengembalikan lock tunggal per event-loop dan cache_key untuk coalescing."""
        loop_key = (id(asyncio.get_running_loop()), cache_key)
        lock = self._in_flight_locks.get(loop_key)
        if lock is None:
            lock = asyncio.Lock()
            self._in_flight_locks[loop_key] = lock
        return lock

    @staticmethod
    def make_cache_key(namespace: str, endpoint: str, params: Optional[dict] = None) -> str:
        """Membuat kunci cache deterministik berformat snake_case."""
        serialized = json.dumps(params or {}, sort_keys=True, ensure_ascii=False)
        digest = hashlib.sha256(f"{namespace}:{endpoint}:{serialized}".encode("utf-8")).hexdigest()[:24]
        return f"{namespace}_{digest}"

    def get_entry(self, cache_key: str, allow_stale: bool = False) -> Optional[Tuple[Any, str, int]]:
        """Membaca entri cache dari SQLite; mengembalikan (data, source, age_seconds)."""
        now_epoch = int(time.time())
        with get_db_session() as connection:
            row = connection.execute(
                """
                SELECT payload_json, data_source, fetched_at_epoch, ttl_seconds
                FROM api_response_cache
                WHERE cache_key = ?;
                """,
                (cache_key,),
            ).fetchone()
            if not row:
                return None

            age_seconds = max(0, now_epoch - int(row["fetched_at_epoch"]))
            is_fresh = age_seconds <= int(row["ttl_seconds"])
            if not is_fresh and not allow_stale:
                return None

            parsed = json.loads(row["payload_json"])
            source_label = "cache" if is_fresh else "stale_cache"
            return parsed, source_label, age_seconds

    def set_entry(
        self,
        cache_key: str,
        endpoint: str,
        payload: Any,
        data_source: str,
        ttl_seconds: int,
    ) -> None:
        """Menyimpan respons JSON ke tabel api_response_cache."""
        now_epoch = int(time.time())
        serialized = json.dumps(payload, ensure_ascii=False)
        with get_db_session() as connection:
            connection.execute(
                """
                INSERT INTO api_response_cache (
                    cache_key, endpoint, payload_json, data_source, fetched_at_epoch, ttl_seconds
                )
                VALUES (?, ?, ?, ?, ?, ?)
                ON CONFLICT(cache_key) DO UPDATE SET
                    endpoint = excluded.endpoint,
                    payload_json = excluded.payload_json,
                    data_source = excluded.data_source,
                    fetched_at_epoch = excluded.fetched_at_epoch,
                    ttl_seconds = excluded.ttl_seconds;
                """,
                (cache_key, endpoint, serialized, data_source, now_epoch, max(1, int(ttl_seconds))),
            )

    def can_call_upstream(self, rate_group: str) -> bool:
        """Menegakkan jeda minimal 3 detik antar panggilan upstream pada grup yang sama."""
        now_mono = time.monotonic()
        last_call = self._last_upstream_call_by_group.get(rate_group)
        if last_call is not None and (now_mono - last_call) < MIN_UPSTREAM_POLL_SECONDS:
            return False
        self._last_upstream_call_by_group[rate_group] = now_mono
        return True

    async def get_or_fetch(
        self,
        namespace: str,
        endpoint: str,
        ttl_seconds: int,
        fetcher: Callable[[], Awaitable[Any]],
        params: Optional[dict] = None,
        fallback_loader: Optional[Callable[[], Any]] = None,
        rate_group: Optional[str] = None,
        fallback_source_label: str = "fallback",
    ) -> Tuple[Any, str, int]:
        """Mengambil data dari cache segar, atau fetch upstream dengan stale/fallback."""
        cache_key = self.make_cache_key(namespace, endpoint, params)
        cached = self.get_entry(cache_key, allow_stale=False)
        if cached is not None:
            return cached

        async with self._get_key_lock(cache_key):
            cached = self.get_entry(cache_key, allow_stale=False)
            if cached is not None:
                return cached

            stale = self.get_entry(cache_key, allow_stale=True)
            effective_rate_group = rate_group or f"{namespace}:{endpoint}"
            if not self.can_call_upstream(effective_rate_group):
                if stale is not None:
                    return stale
                if fallback_loader is not None:
                    return fallback_loader(), fallback_source_label, 0

            try:
                fresh_payload = await fetcher()
                self.set_entry(cache_key, endpoint, fresh_payload, "live", ttl_seconds)
                return fresh_payload, "live", 0
            except Exception:
                if stale is not None:
                    return stale
                if fallback_loader is not None:
                    return fallback_loader(), fallback_source_label, 0
                raise


_cache_manager_singleton: Optional[ResponseCacheManager] = None


def get_cache_manager() -> ResponseCacheManager:
    """Mengembalikan singleton ResponseCacheManager."""
    global _cache_manager_singleton
    if _cache_manager_singleton is None:
        _cache_manager_singleton = ResponseCacheManager()
    return _cache_manager_singleton
