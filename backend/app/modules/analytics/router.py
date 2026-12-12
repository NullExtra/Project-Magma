"""Router FastAPI untuk modul analitik fakta historis."""

from fastapi import APIRouter, Query, Response

from app.modules.analytics.schemas import (
    HistoricalPatternsResponse,
    HistoricalTrendsResponse,
    SpatialClustersResponse,
)
from app.modules.analytics.service import (
    DEFAULT_EPS_KM,
    DEFAULT_MIN_SAMPLES,
    get_historical_analytics,
    get_historical_trends,
    get_spatial_clusters,
)

router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/historical-patterns", response_model=HistoricalPatternsResponse)
def read_historical_patterns(
    response: Response,
    domain: str = Query(default="all", description="Filter domain kejadian historis"),
    eps_km: float = Query(default=DEFAULT_EPS_KM, gt=0.0, le=500.0),
    min_samples: int = Query(default=DEFAULT_MIN_SAMPLES, ge=2, le=50),
) -> HistoricalPatternsResponse:
    """Mengembalikan analisis deskriptif tren bulanan dan klaster spasial historis."""
    payload = get_historical_analytics(
        domain_filter=domain,
        eps_km=eps_km,
        min_samples=min_samples,
    )
    response.headers["X-Data-Source"] = payload.data_source
    response.headers["X-Cache-Age-Seconds"] = "0"
    return payload


@router.get("/historical-trends", response_model=HistoricalTrendsResponse)
def read_historical_trends(
    response: Response,
    domain: str = Query(default="all", description="Filter domain kejadian historis"),
    period_days: int = Query(default=90, ge=1, le=3650),
) -> HistoricalTrendsResponse:
    """Mengembalikan agregasi tren bulanan kejadian historis PVMBG."""
    payload = get_historical_trends(domain_filter=domain, period_days=period_days)
    response.headers["X-Data-Source"] = payload.data_source
    response.headers["X-Cache-Age-Seconds"] = "0"
    return payload


@router.get("/spatial-clusters", response_model=SpatialClustersResponse)
def read_spatial_clusters(
    response: Response,
    domain: str = Query(default="all", description="Filter domain kejadian historis"),
    eps_km: float = Query(default=DEFAULT_EPS_KM, gt=0.0, le=500.0),
    min_samples: int = Query(default=DEFAULT_MIN_SAMPLES, ge=2, le=50),
) -> SpatialClustersResponse:
    """Mengembalikan klaster spasial historis berbasis DBSCAN Haversine."""
    payload = get_spatial_clusters(
        domain_filter=domain,
        eps_km=eps_km,
        min_samples=min_samples,
    )
    response.headers["X-Data-Source"] = payload.data_source
    response.headers["X-Cache-Age-Seconds"] = "0"
    return payload
