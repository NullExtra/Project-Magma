"""Router FastAPI untuk modul Cek Fakta Cepat PVMBG."""

from fastapi import APIRouter, Response

from app.modules.fact_check.schemas import FactCheckRequest, FactCheckResponse
from app.modules.fact_check.service import verify_fact_check_claim

router = APIRouter(tags=["fact_check"])


@router.post("/fact-check", response_model=FactCheckResponse)
def post_fact_check(
    payload: FactCheckRequest,
    response: Response,
) -> FactCheckResponse:
    """Memverifikasi pesan atau klaim kebencanaan secara deterministik terhadap arsip snapshot."""
    result = verify_fact_check_claim(
        query_text=payload.query_text,
        volcano_code=payload.volcano_code,
    )
    response.headers["X-Data-Source"] = result.data_source
    response.headers["X-Cache-Age-Seconds"] = "0"
    return result
