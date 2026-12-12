"""Router FastAPI untuk modul Cek Fakta Cepat PVMBG."""

from fastapi import APIRouter, Response

from app.modules.fact_check.schemas import FactCheckRequest, FactCheckResponse
from app.modules.fact_check.service import verify_fact_check_claim_async

router = APIRouter(tags=["fact_check"])


@router.post("/fact-check", response_model=FactCheckResponse)
async def post_fact_check(
    payload: FactCheckRequest,
    response: Response,
) -> FactCheckResponse:
    """Memverifikasi pesan atau klaim kebencanaan terhadap arsip lokal atau feed ter-cache PVMBG."""
    result, data_source, cache_age_seconds = await verify_fact_check_claim_async(
        query_text=payload.query_text,
        volcano_code=payload.volcano_code,
    )
    response.headers["X-Data-Source"] = data_source
    response.headers["X-Cache-Age-Seconds"] = str(cache_age_seconds)
    return result
