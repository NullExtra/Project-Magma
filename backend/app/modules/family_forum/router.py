"""Router Posko Kabar & Pencarian Keluarga otomatis berbasis insiden MAGMA."""

from typing import Optional

from fastapi import APIRouter, Query, status

from app.modules.family_forum.schemas import CreateForumPostRequest
from app.modules.family_forum.service import (
    create_incident_post,
    list_forum_incidents,
    list_incident_posts,
)

router = APIRouter(prefix="/family-forum", tags=["family-forum"])


@router.get("/incidents")
async def get_forum_incidents() -> dict:
    """Daftar ruang posko otomatis dari kejadian terbaru PVMBG."""
    return await list_forum_incidents()


@router.get("/incidents/{incident_id}/posts")
async def get_incident_posts(
    incident_id: str,
    category: Optional[str] = Query(default=None),
    post_type: Optional[str] = Query(default=None),
    q: Optional[str] = Query(default=None),
) -> dict:
    """Daftar laporan warga pada ruang posko tertentu dengan filter kategori dan pencarian."""
    resolved_category = category or post_type
    return await list_incident_posts(
        incident_id=incident_id,
        category_filter=resolved_category,
        query_text=q,
    )


@router.post("/incidents/{incident_id}/posts", status_code=status.HTTP_201_CREATED)
async def post_incident_report(
    incident_id: str,
    payload: CreateForumPostRequest,
) -> dict:
    """Mengirim laporan warga (idempotent via client_temp_id untuk Offline Outbox)."""
    return await create_incident_post(incident_id=incident_id, payload=payload)
