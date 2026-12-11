"""Inisialisasi dan koneksi SQLite WAL mode untuk token cache, response cache, dan posko forum."""

import sqlite3
from contextlib import contextmanager
from typing import Iterator

from app.core.config import get_sqlite_db_path


def get_db_connection() -> sqlite3.Connection:
    """Membuka koneksi SQLite baru dengan PRAGMA WAL mode, foreign keys, dan busy timeout."""
    db_path = get_sqlite_db_path()
    db_path.parent.mkdir(parents=True, exist_ok=True)
    connection = sqlite3.connect(str(db_path), check_same_thread=False)
    connection.row_factory = sqlite3.Row
    connection.execute("PRAGMA journal_mode=WAL;")
    connection.execute("PRAGMA foreign_keys=ON;")
    connection.execute("PRAGMA busy_timeout=5000;")
    return connection


@contextmanager
def get_db_session() -> Iterator[sqlite3.Connection]:
    """Context manager koneksi SQLite dengan commit otomatis dan penutupan aman."""
    connection = get_db_connection()
    try:
        yield connection
        connection.commit()
    except Exception:
        connection.rollback()
        raise
    finally:
        connection.close()


def init_database() -> None:
    """Membuat tabel inti GENTING di SQLite WAL jika belum ada."""
    with get_db_session() as connection:
        connection.executescript(
            """
            CREATE TABLE IF NOT EXISTS auth_token_cache (
                id INTEGER PRIMARY KEY CHECK (id = 1),
                token TEXT NOT NULL,
                token_type TEXT NOT NULL DEFAULT 'Bearer',
                expired_at TEXT,
                days_remaining INTEGER,
                fetched_at TEXT NOT NULL,
                retry_after_until TEXT
            );

            CREATE TABLE IF NOT EXISTS api_response_cache (
                cache_key TEXT PRIMARY KEY,
                endpoint TEXT NOT NULL,
                payload_json TEXT NOT NULL,
                data_source TEXT NOT NULL,
                fetched_at_epoch INTEGER NOT NULL,
                ttl_seconds INTEGER NOT NULL
            );

            CREATE TABLE IF NOT EXISTS forum_incidents (
                incident_id TEXT PRIMARY KEY,
                hazard_type TEXT NOT NULL,
                title TEXT NOT NULL,
                location_name TEXT NOT NULL,
                lat REAL,
                lng REAL,
                occurred_at_iso TEXT NOT NULL,
                source_endpoint TEXT NOT NULL,
                created_at_iso TEXT NOT NULL
            );

            CREATE TABLE IF NOT EXISTS forum_posts (
                post_id TEXT PRIMARY KEY,
                incident_id TEXT NOT NULL,
                client_temp_id TEXT UNIQUE NOT NULL,
                category TEXT NOT NULL CHECK (category IN ('safe', 'missing', 'need_help')),
                reporter_name TEXT NOT NULL,
                person_name TEXT,
                location_note TEXT,
                vulnerable_tags_json TEXT NOT NULL DEFAULT '[]',
                message TEXT NOT NULL,
                contact_hint TEXT,
                created_at_iso TEXT NOT NULL,
                FOREIGN KEY (incident_id) REFERENCES forum_incidents (incident_id) ON DELETE CASCADE
            );
            """
        )


def check_sqlite_wal_ready() -> bool:
    """Memeriksa apakah SQLite aktif dalam journal_mode WAL dan keempat tabel tersedia."""
    required_tables = {
        "auth_token_cache",
        "api_response_cache",
        "forum_incidents",
        "forum_posts",
    }
    try:
        with get_db_session() as connection:
            mode_row = connection.execute("PRAGMA journal_mode;").fetchone()
            journal_mode = str(mode_row[0]).lower() if mode_row else ""
            rows = connection.execute(
                "SELECT name FROM sqlite_master WHERE type='table';"
            ).fetchall()
            existing_tables = {row["name"] for row in rows}
            return journal_mode == "wal" and required_tables.issubset(existing_tables)
    except sqlite3.Error:
        return False


def has_cached_auth_token() -> bool:
    """Memeriksa apakah ada token Bearer tersimpan di auth_token_cache."""
    try:
        with get_db_session() as connection:
            row = connection.execute(
                "SELECT token FROM auth_token_cache WHERE id = 1;"
            ).fetchone()
            return bool(row and row["token"])
    except sqlite3.Error:
        return False
