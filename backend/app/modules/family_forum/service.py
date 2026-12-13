"""Layanan SQLite WAL Posko Kabar & Pencarian Keluarga dengan auto-seeding & anti-NIK."""

import json
import re
import uuid
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from fastapi import HTTPException

from app.core.config import get_settings
from app.core.database import get_db_session
from app.core.snapshot_loader import load_snapshot_json
from app.modules.family_forum.schemas import CreateForumPostRequest
from app.modules.magma.service import fetch_magma_resource

UNVERIFIED_DISCLAIMER = (
    "Laporan Warga (Belum Terverifikasi Petugas) — Terpisah dari Data Resmi PVMBG"
)
VALID_VULNERABLE_FLAGS = {"elderly", "toddler", "pregnant", "disability"}
NIK_SIXTEEN_DIGIT_RE = re.compile(r"(?<!\d)\d{16}(?!\d)")
SENSITIVE_ID_KEYWORD_RE = re.compile(
    r"\b(nik|no\.?\s*ktp|nomor\s*kk|kartu\s*keluarga)\b\s*[:=]?\s*\d{6,}",
    re.IGNORECASE,
)


def validate_no_sensitive_identity(payload: CreateForumPostRequest) -> None:
    """Menolak kiriman yang mengandung pola 16 digit NIK atau nomor identitas kependudukan."""
    fields_to_check = [
        payload.reporter_name,
        payload.person_name or "",
        payload.location_note or "",
        payload.message,
        payload.contact_hint or "",
    ]
    combined = " ".join(fields_to_check)
    if NIK_SIXTEEN_DIGIT_RE.search(combined) or SENSITIVE_ID_KEYWORD_RE.search(combined):
        raise HTTPException(
            status_code=400,
            detail={
                "success": False,
                "error_code": "SENSITIVE_ID_REJECTED",
                "message_id": (
                    "Demi privasi, dilarang mencantumkan NIK 16 digit atau nomor KK/KTP "
                    "di Posko Forum Keluarga."
                ),
            },
        )


def _format_post_row(row: Any) -> Dict[str, Any]:
    tags = json.loads(row["vulnerable_tags_json"] or "[]")
    return {
        "post_id": row["post_id"],
        "incident_id": row["incident_id"],
        "client_temp_id": row["client_temp_id"],
        "category": row["category"],
        "post_type": row["category"],
        "reporter_name": row["reporter_name"],
        "person_name": row["person_name"],
        "location_note": row["location_note"],
        "vulnerable_tags": tags,
        "vulnerable_flags": tags,
        "message": row["message"],
        "contact_hint": row["contact_hint"],
        "created_at_iso": row["created_at_iso"],
        "unverified_disclaimer": UNVERIFIED_DISCLAIMER,
    }


async def ensure_auto_seeded_incidents() -> None:
    """Membentuk Ruang Posko otomatis dari insiden terbaru MAGMA (VEN, Gempa, Gerakan Tanah)."""
    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    candidates: List[Dict[str, Any]] = []

    ven_resp, _s1, _a1 = await fetch_magma_resource(
        mock_key="volcano_ven_latest",
        upstream_path="/api/v2/volcano/ven/latest",
        ttl_seconds=900,
    )
    ven_data = (ven_resp.get("data") if isinstance(ven_resp, dict) else None) or {}
    if ven_data.get("id"):
        candidates.append(
            {
                "incident_id": f"ven_{ven_data['id']}",
                "hazard_type": "volcano_eruption",
                "title": f"Posko Kabar Erupsi G. {ven_data.get('nama_gunung_api', 'Gunung Api')}",
                "location_name": ven_data.get("nama_gunung_api", "Indonesia"),
                "lat": ven_data.get("latitude"),
                "lng": ven_data.get("longitude"),
                "occurred_at_iso": ven_data.get("iso_datetime") or ven_data.get("local_datetime") or now_iso,
                "source_endpoint": "/api/v2/volcano/ven/latest",
            }
        )

    eq_resp, _s2, _a2 = await fetch_magma_resource(
        mock_key="earthquake_latest",
        upstream_path="/api/v2/earthquake-tsunami/latest",
        ttl_seconds=900,
    )
    eq_data = (eq_resp.get("data") if isinstance(eq_resp, dict) else None) or {}
    if eq_data.get("id"):
        candidates.append(
            {
                "incident_id": f"eq_{eq_data['id']}",
                "hazard_type": "earthquake",
                "title": f"Posko Kabar Gempa {eq_data.get('lokasi', 'Indonesia')} M {eq_data.get('magnitude', '-')}",
                "location_name": eq_data.get("kota_terdekat") or eq_data.get("lokasi") or "Indonesia",
                "lat": eq_data.get("latitude"),
                "lng": eq_data.get("longitude"),
                "occurred_at_iso": eq_data.get("local_datetime") or now_iso,
                "source_endpoint": "/api/v2/earthquake-tsunami/latest",
            }
        )

    gm_resp, _s3, _a3 = await fetch_magma_resource(
        mock_key="ground_movement_latest",
        upstream_path="/api/v2/ground-movement/latest",
        ttl_seconds=1200,
    )
    gm_outer = (gm_resp.get("data") if isinstance(gm_resp, dict) else None) or {}
    gm_laporan = gm_outer.get("laporan") if isinstance(gm_outer, dict) else None
    if isinstance(gm_laporan, dict) and gm_laporan.get("id"):
        candidates.append(
            {
                "incident_id": f"gm_{gm_laporan['id']}",
                "hazard_type": "ground_movement",
                "title": gm_laporan.get("judul") or "Posko Kabar Gerakan Tanah Terbaru",
                "location_name": "Lokasi Tanggapan PVMBG",
                "lat": None,
                "lng": None,
                "occurred_at_iso": gm_laporan.get("iso_datetime") or gm_laporan.get("local_datetime") or now_iso,
                "source_endpoint": "/api/v2/ground-movement/latest",
            }
        )

    with get_db_session() as connection:
        for inc in candidates:
            connection.execute(
                """
                INSERT OR IGNORE INTO forum_incidents (
                    incident_id, hazard_type, title, location_name, lat, lng,
                    occurred_at_iso, source_endpoint, created_at_iso
                )
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?);
                """,
                (
                    inc["incident_id"],
                    inc["hazard_type"],
                    inc["title"],
                    inc["location_name"],
                    inc["lat"],
                    inc["lng"],
                    inc["occurred_at_iso"],
                    inc["source_endpoint"],
                    now_iso,
                ),
            )

        settings = get_settings()
        if settings.DATA_MODE.lower() != "live":
            sample_forum = load_snapshot_json("family_forum_sample.json")
            for post in sample_forum.get("posts", []):
                inc_exists = connection.execute(
                    "SELECT 1 FROM forum_incidents WHERE incident_id = ?;",
                    (post["incident_id"],),
                ).fetchone()
                if not inc_exists:
                    continue
                connection.execute(
                    """
                    INSERT OR IGNORE INTO forum_posts (
                        post_id, incident_id, client_temp_id, category,
                        reporter_name, person_name, location_note,
                        vulnerable_tags_json, message, contact_hint, created_at_iso
                    )
                    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
                    """,
                    (
                        post["post_id"],
                        post["incident_id"],
                        post["client_temp_id"],
                        post["category"],
                        post["reporter_name"],
                        post.get("person_name"),
                        post.get("location_note"),
                        json.dumps(post.get("vulnerable_tags") or []),
                        post["message"],
                        post.get("contact_hint"),
                        post["created_at_iso"],
                    ),
                )


async def list_forum_incidents() -> Dict[str, Any]:
    """Mengembalikan daftar Ruang Posko Kejadian lengkap dengan jumlah kiriman per kategori."""
    await ensure_auto_seeded_incidents()
    with get_db_session() as connection:
        rows = connection.execute(
            "SELECT * FROM forum_incidents ORDER BY occurred_at_iso DESC;"
        ).fetchall()
        incidents = []
        for row in rows:
            counts_rows = connection.execute(
                """
                SELECT category, COUNT(*) AS total
                FROM forum_posts
                WHERE incident_id = ?
                GROUP BY category;
                """,
                (row["incident_id"],),
            ).fetchall()
            counts = {"safe": 0, "missing": 0, "need_help": 0}
            for c_row in counts_rows:
                counts[c_row["category"]] = int(c_row["total"])
            incidents.append(
                {
                    "incident_id": row["incident_id"],
                    "hazard_type": row["hazard_type"],
                    "title": row["title"],
                    "location_name": row["location_name"],
                    "lat": row["lat"],
                    "lng": row["lng"],
                    "occurred_at_iso": row["occurred_at_iso"],
                    "source_endpoint": row["source_endpoint"],
                    "post_counts": counts,
                }
            )

    return {
        "success": True,
        "unverified_disclaimer": UNVERIFIED_DISCLAIMER,
        "incidents": incidents,
    }


async def list_incident_posts(
    incident_id: str,
    category_filter: Optional[str] = None,
    query_text: Optional[str] = None,
) -> Dict[str, Any]:
    """Mengambil daftar kartu warga pada ruang posko tertentu."""
    await ensure_auto_seeded_incidents()
    with get_db_session() as connection:
        inc_row = connection.execute(
            "SELECT * FROM forum_incidents WHERE incident_id = ?;",
            (incident_id,),
        ).fetchone()
        if not inc_row:
            raise HTTPException(
                status_code=404,
                detail={
                    "success": False,
                    "error_code": "INCIDENT_NOT_FOUND",
                    "message_id": f"Ruang Posko '{incident_id}' tidak ditemukan.",
                },
            )

        sql = "SELECT * FROM forum_posts WHERE incident_id = ?"
        params: List[Any] = [incident_id]
        if category_filter in ("safe", "missing", "need_help"):
            sql += " AND category = ?"
            params.append(category_filter)
        if query_text and query_text.strip():
            like_val = f"%{query_text.strip().lower()}%"
            sql += " AND (LOWER(message) LIKE ? OR LOWER(COALESCE(person_name, '')) LIKE ? OR LOWER(COALESCE(location_note, '')) LIKE ?)"
            params.extend([like_val, like_val, like_val])
        sql += " ORDER BY created_at_iso DESC;"

        post_rows = connection.execute(sql, tuple(params)).fetchall()
        posts = [_format_post_row(r) for r in post_rows]

    return {
        "success": True,
        "incident_id": incident_id,
        "unverified_disclaimer": UNVERIFIED_DISCLAIMER,
        "posts": posts,
    }


async def create_incident_post(
    incident_id: str,
    payload: CreateForumPostRequest,
) -> Dict[str, Any]:
    """Menyimpan kiriman Posko Forum secara idempotent via client_temp_id (Offline Outbox)."""
    await ensure_auto_seeded_incidents()
    validate_no_sensitive_identity(payload)

    resolved_category = payload.category or payload.post_type
    if resolved_category not in ("safe", "missing", "need_help"):
        raise HTTPException(
            status_code=422,
            detail={
                "success": False,
                "error_code": "INVALID_POST_CATEGORY",
                "message_id": "Kategori harus salah satu dari: safe, missing, need_help.",
            },
        )

    raw_flags = payload.vulnerable_tags if payload.vulnerable_tags is not None else (payload.vulnerable_flags or [])
    cleaned_flags = [f for f in raw_flags if f in VALID_VULNERABLE_FLAGS]

    with get_db_session() as connection:
        inc_row = connection.execute(
            "SELECT 1 FROM forum_incidents WHERE incident_id = ?;",
            (incident_id,),
        ).fetchone()
        if not inc_row:
            raise HTTPException(
                status_code=404,
                detail={
                    "success": False,
                    "error_code": "INCIDENT_NOT_FOUND",
                    "message_id": f"Ruang Posko '{incident_id}' tidak ditemukan.",
                },
            )

        existing_row = connection.execute(
            "SELECT * FROM forum_posts WHERE client_temp_id = ?;",
            (payload.client_temp_id,),
        ).fetchone()
        if existing_row:
            return {
                "success": True,
                "deduplicated": True,
                "unverified_disclaimer": UNVERIFIED_DISCLAIMER,
                "post": _format_post_row(existing_row),
            }

        post_id = f"post_{uuid.uuid4().hex[:12]}"
        created_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
        connection.execute(
            """
            INSERT INTO forum_posts (
                post_id, incident_id, client_temp_id, category,
                reporter_name, person_name, location_note,
                vulnerable_tags_json, message, contact_hint, created_at_iso
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?);
            """,
            (
                post_id,
                incident_id,
                payload.client_temp_id,
                resolved_category,
                payload.reporter_name.strip(),
                payload.person_name.strip() if payload.person_name else None,
                payload.location_note.strip() if payload.location_note else None,
                json.dumps(cleaned_flags),
                payload.message.strip(),
                payload.contact_hint.strip() if payload.contact_hint else None,
                created_iso,
            ),
        )
        created_row = connection.execute(
            "SELECT * FROM forum_posts WHERE post_id = ?;",
            (post_id,),
        ).fetchone()

    return {
        "success": True,
        "deduplicated": False,
        "unverified_disclaimer": UNVERIFIED_DISCLAIMER,
        "post": _format_post_row(created_row),
    }
