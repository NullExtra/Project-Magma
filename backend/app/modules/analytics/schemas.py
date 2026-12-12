"""Skema Pydantic untuk modul analitik fakta historis GENTING."""

from typing import Dict, List, Literal, Optional

from pydantic import BaseModel, Field

HazardDomain = Literal["volcano_eruption", "earthquake", "ground_movement"]


class DataPeriodInfo(BaseModel):
    """Ringkasan cakupan periode waktu dari data historis yang tersedia."""

    start_month: Optional[str] = None
    end_month: Optional[str] = None
    months_covered: int = 0
    has_recorded_data: bool = False
    is_short_coverage: bool = True
    period_note: str


class CleaningSummary(BaseModel):
    """Statistik pembersihan dan normalisasi record historis."""

    total_raw_records: int = 0
    valid_records: int = 0
    invalid_records: int = 0
    invalid_coordinates: int = 0
    invalid_timestamps: int = 0
    duplicate_records: int = 0
    unsupported_domain_records: int = 0
    domain_counts: Dict[str, int] = Field(default_factory=dict)


class ClusteringMetadata(BaseModel):
    """Parameter dan metadata algoritma DBSCAN untuk klastering spasial historis."""

    algorithm: str = "DBSCAN"
    distance_metric: str = "haversine"
    earth_radius_km: float = 6371.0088
    eps_km: float = 50.0
    eps_radians: float
    min_samples: int = 2
    separated_by_domain: bool = True
    data_granularity: Literal["raw_events", "snapshot_preaggregated", "empty"]
    cluster_source: Literal["computed_dbscan", "snapshot_summary", "none"]


class DbscanExecutionInfo(BaseModel):
    """Diagnostik eksekusi DBSCAN pada titik koordinat mentah yang tersedia."""

    raw_event_count: int = 0
    valid_event_count: int = 0
    computed_cluster_count: int = 0
    noise_points: int = 0
    noise_by_domain: Dict[str, int] = Field(default_factory=dict)


class MonthlyTrendPoint(BaseModel):
    """Agregasi jumlah kejadian tercatat per bulan secara kronologis."""

    month: str
    volcano_eruptions: int = 0
    earthquakes: int = 0
    ground_movements: int = 0
    total_events: int = 0


class SpatialClusterItem(BaseModel):
    """Representasi klaster konsentrasi kejadian historis per jenis kejadian."""

    cluster_id: int
    domain: HazardDomain
    region_label: str
    centroid_lat: float
    centroid_lng: float
    event_count: int
    source_kind: Literal["computed_dbscan", "snapshot_summary"] = "computed_dbscan"


class NoiseSummary(BaseModel):
    """Ringkasan titik kejadian historis yang terklasifikasi sebagai noise (-1) oleh DBSCAN."""

    total_noise_points: int = 0
    by_domain: Dict[str, int] = Field(default_factory=dict)


class HistoricalPatternsResponse(BaseModel):
    """Payload utama GET /api/analytics/historical-patterns."""

    success: bool = True
    data_source: str = "mock"
    disclaimer: str
    disclaimer_text: str
    data_period: DataPeriodInfo
    summary: CleaningSummary
    clustering_metadata: ClusteringMetadata
    dbscan_execution: DbscanExecutionInfo
    historical_trends: List[MonthlyTrendPoint] = Field(default_factory=list)
    spatial_clusters: List[SpatialClusterItem] = Field(default_factory=list)
    noise_events_summary: NoiseSummary


class HistoricalTrendsResponse(BaseModel):
    """Payload GET /api/analytics/historical-trends sesuai kontrak."""

    success: bool = True
    data_source: str = "mock"
    disclaimer: str
    disclaimer_text: str
    domain_filter: str = "all"
    period_days: int = 90
    data_period: DataPeriodInfo
    historical_trends: List[MonthlyTrendPoint] = Field(default_factory=list)


class SpatialClustersResponse(BaseModel):
    """Payload GET /api/analytics/spatial-clusters sesuai kontrak."""

    success: bool = True
    data_source: str = "mock"
    disclaimer: str
    disclaimer_text: str
    domain_filter: str = "all"
    clustering_metadata: ClusteringMetadata
    dbscan_execution: DbscanExecutionInfo
    spatial_clusters: List[SpatialClusterItem] = Field(default_factory=list)
    noise_events_summary: NoiseSummary
