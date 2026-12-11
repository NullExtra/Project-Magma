"""Manajemen token Bearer PVMBG persisten di SQLite WAL dengan batas maksimal 1 login/jam."""

import asyncio
import json
from datetime import datetime, timedelta, timezone
from typing import Optional

import httpx

from app.core.config import get_settings, get_token_cache_path
from app.core.database import get_db_session

LOGIN_COOLDOWN_SECONDS = 3600
EXPIRY_SAFETY_BUFFER_SECONDS = 3600
HTTP_TIMEOUT_SECONDS = 15.0


class TokenVaultError(RuntimeError):
    """Kesalahan terkontrol saat memperoleh atau memvalidasi token PVMBG."""


def parse_utc_timestamp(raw_value: Optional[str]) -> Optional[datetime]:
    """Mengurai string tanggal/waktu dari PVMBG atau ISO 8601 menjadi datetime UTC."""
    if not raw_value:
        return None
    cleaned = raw_value.strip()
    if not cleaned:
        return None
    normalized = cleaned.replace("Z", "+00:00")
    try:
        parsed = datetime.fromisoformat(normalized)
        if parsed.tzinfo is None:
            return parsed.replace(tzinfo=timezone.utc)
        return parsed.astimezone(timezone.utc)
    except ValueError:
        pass
    for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d"):
        try:
            parsed = datetime.strptime(cleaned, fmt)
            return parsed.replace(tzinfo=timezone.utc)
        except ValueError:
            continue
    return None


def compute_token_expiry_utc(expired_at: Optional[str]) -> Optional[datetime]:
    """Menghitung batas kedaluwarsa token (00:00 UTC hari berikutnya setelah expired_at)."""
    parsed = parse_utc_timestamp(expired_at)
    if parsed is None:
        return None
    midnight_day = parsed.replace(hour=0, minute=0, second=0, microsecond=0)
    return midnight_day + timedelta(days=1)


class TokenVault:
    """Vault token persisten dengan single-flight async lock dan proteksi batas login 1x/jam."""

    def __init__(self) -> None:
        self._login_lock = asyncio.Lock()

    def _read_cached_row(self) -> Optional[dict]:
        with get_db_session() as connection:
            row = connection.execute(
                """
                SELECT token, token_type, expired_at, days_remaining, fetched_at, retry_after_until
                FROM auth_token_cache
                WHERE id = 1;
                """
            ).fetchone()
            return dict(row) if row else None

    def _write_cached_row(
        self,
        token: str,
        token_type: str,
        expired_at: Optional[str],
        days_remaining: Optional[int],
        fetched_at: str,
        retry_after_until: Optional[str] = None,
    ) -> None:
        with get_db_session() as connection:
            connection.execute(
                """
                INSERT INTO auth_token_cache (
                    id, token, token_type, expired_at, days_remaining, fetched_at, retry_after_until
                )
                VALUES (1, ?, ?, ?, ?, ?, ?)
                ON CONFLICT(id) DO UPDATE SET
                    token = excluded.token,
                    token_type = excluded.token_type,
                    expired_at = excluded.expired_at,
                    days_remaining = excluded.days_remaining,
                    fetched_at = excluded.fetched_at,
                    retry_after_until = excluded.retry_after_until;
                """,
                (
                    token,
                    token_type,
                    expired_at,
                    days_remaining,
                    fetched_at,
                    retry_after_until,
                ),
            )
        token_file = get_token_cache_path()
        token_file.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            "token": token,
            "token_type": token_type,
            "expired_at": expired_at,
            "days_remaining": days_remaining,
            "fetched_at": fetched_at,
            "retry_after_until": retry_after_until,
        }
        token_file.write_text(json.dumps(payload, indent=2), encoding="utf-8")

    def _record_retry_after(self, retry_after_seconds: int) -> None:
        now_utc = datetime.now(timezone.utc)
        retry_until = (now_utc + timedelta(seconds=max(retry_after_seconds, 60))).strftime(
            "%Y-%m-%dT%H:%M:%SZ"
        )
        existing = self._read_cached_row()
        if existing:
            self._write_cached_row(
                token=existing["token"],
                token_type=existing.get("token_type") or "Bearer",
                expired_at=existing.get("expired_at"),
                days_remaining=existing.get("days_remaining"),
                fetched_at=existing.get("fetched_at") or now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
                retry_after_until=retry_until,
            )
        else:
            self._write_cached_row(
                token="",
                token_type="Bearer",
                expired_at=None,
                days_remaining=None,
                fetched_at=now_utc.strftime("%Y-%m-%dT%H:%M:%SZ"),
                retry_after_until=retry_until,
            )

    def _is_row_usable(self, row: Optional[dict], now_utc: datetime) -> bool:
        if not row or not row.get("token"):
            return False
        expiry_utc = compute_token_expiry_utc(row.get("expired_at"))
        if expiry_utc is None:
            return True
        safe_deadline = expiry_utc - timedelta(seconds=EXPIRY_SAFETY_BUFFER_SECONDS)
        return now_utc < safe_deadline

    def _can_attempt_login(self, row: Optional[dict], now_utc: datetime) -> None:
        if not row:
            return
        retry_until = parse_utc_timestamp(row.get("retry_after_until"))
        if retry_until and now_utc < retry_until:
            wait_seconds = int((retry_until - now_utc).total_seconds())
            raise TokenVaultError(
                f"Login PVMBG dalam masa jeda Retry-After ({wait_seconds} detik tersisa)."
            )
        fetched_at = parse_utc_timestamp(row.get("fetched_at"))
        if fetched_at and row.get("token") and (now_utc - fetched_at).total_seconds() < LOGIN_COOLDOWN_SECONDS:
            wait_seconds = int(LOGIN_COOLDOWN_SECONDS - (now_utc - fetched_at).total_seconds())
            raise TokenVaultError(
                f"Batas login 1x/jam aktif. Coba lagi dalam {wait_seconds} detik."
            )

    def invalidate_token(self) -> None:
        """Menghapus nilai token aktif sambil mempertahankan cap waktu fetched_at/retry."""
        existing = self._read_cached_row()
        now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        self._write_cached_row(
            token="",
            token_type="Bearer",
            expired_at=None,
            days_remaining=None,
            fetched_at=existing["fetched_at"] if existing else now_iso,
            retry_after_until=existing.get("retry_after_until") if existing else None,
        )

    async def get_valid_token(self, force_refresh: bool = False) -> str:
        """Mengembalikan Bearer token valid dari cache persisten atau login ulang aman."""
        now_utc = datetime.now(timezone.utc)
        if not force_refresh:
            cached = self._read_cached_row()
            if self._is_row_usable(cached, now_utc):
                return str(cached["token"])

        async with self._login_lock:
            now_utc = datetime.now(timezone.utc)
            cached = self._read_cached_row()
            if not force_refresh and self._is_row_usable(cached, now_utc):
                return str(cached["token"])

            self._can_attempt_login(cached, now_utc)
            settings = get_settings()
            if (
                settings.PVMBG_APP_ID == "00000000-0000-0000-0000-000000000000"
                or settings.PVMBG_SECRET_KEY == "REPLACE_WITH_TEAM_SECRET_KEY"
            ):
                raise TokenVaultError("Kredensial PVMBG belum dikonfigurasi pada .env backend.")

            login_url = f"{settings.PVMBG_API_BASE_URL.rstrip('/')}/api/login/stakeholder"
            async with httpx.AsyncClient(timeout=HTTP_TIMEOUT_SECONDS) as client:
                response = await client.post(
                    login_url,
                    params={
                        "app_id": settings.PVMBG_APP_ID,
                        "secret_key": settings.PVMBG_SECRET_KEY,
                    },
                )

            if response.status_code == 429:
                retry_header = response.headers.get("Retry-After", "3600")
                try:
                    retry_seconds = int(retry_header)
                except ValueError:
                    retry_seconds = 3600
                self._record_retry_after(retry_seconds)
                raise TokenVaultError(
                    f"Batas login PVMBG tercapai (HTTP 429). Tunggu {retry_seconds} detik."
                )

            if response.status_code in (401, 403):
                raise TokenVaultError(
                    f"Autentikasi PVMBG ditolak (HTTP {response.status_code}). Periksa app_id/secret_key."
                )

            response.raise_for_status()
            payload = response.json()
            issued_token = payload.get("token")
            if not issued_token:
                raise TokenVaultError("Respons login PVMBG tidak menyertakan token.")

            fetched_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
            self._write_cached_row(
                token=str(issued_token),
                token_type=str(payload.get("type") or "Bearer"),
                expired_at=payload.get("expired_at"),
                days_remaining=payload.get("days_remaining"),
                fetched_at=fetched_iso,
                retry_after_until=None,
            )
            return str(issued_token)


_token_vault_singleton: Optional[TokenVault] = None


def get_token_vault() -> TokenVault:
    """Mengembalikan singleton TokenVault untuk digunakan di seluruh modul backend."""
    global _token_vault_singleton
    if _token_vault_singleton is None:
        _token_vault_singleton = TokenVault()
    return _token_vault_singleton
