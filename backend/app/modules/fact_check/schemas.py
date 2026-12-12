"""Skema Pydantic untuk modul Cek Fakta Cepat PVMBG."""

from typing import Any, Dict, List, Literal, Optional

from pydantic import BaseModel, Field, field_validator

VerificationStatus = Literal[
    "matched_official",
    "mismatch_or_outdated",
    "unverified_claim",
]


class FactCheckRequest(BaseModel):
    """Payload permintaan POST /api/fact-check."""

    query_text: str = Field(..., max_length=2000)
    volcano_code: Optional[str] = Field(default=None, max_length=16)

    @field_validator("query_text")
    @classmethod
    def validate_query_text(cls, value: str) -> str:
        stripped = value.strip()
        if not stripped:
            raise ValueError("Teks pesan untuk diperiksa tidak boleh kosong.")
        return stripped

    @field_validator("volcano_code")
    @classmethod
    def normalize_volcano_code(cls, value: Optional[str]) -> Optional[str]:
        if value is None:
            return None
        cleaned = value.strip().upper()
        return cleaned or None


class ExtractedEntities(BaseModel):
    """Entitas yang diekstrak secara deterministik dari klaim pengguna."""

    volcanoes: List[str] = Field(default_factory=list)
    unknown_volcano_mentions: List[str] = Field(default_factory=list)
    regions: List[str] = Field(default_factory=list)
    event_types: List[str] = Field(default_factory=list)
    claimed_status_levels: List[int] = Field(default_factory=list)
    claimed_dates: List[str] = Field(default_factory=list)
    contains_prediction_claim: bool = False
    is_ambiguous: bool = False


class OfficialVolcanoStatus(BaseModel):
    """Status resmi gunung api dari arsip/snapshot PVMBG."""

    volcano_name: str
    volcano_code: Optional[str] = None
    activity_level: str
    status_level_number: Optional[int] = None
    effective_date: Optional[str] = None


class PressReleaseRef(BaseModel):
    """Referensi siaran pers / laporan evaluasi resmi PVMBG."""

    title: str
    date: str
    detail_url: str


class MatchedLatestEvents(BaseModel):
    """Kejadian terbaru dari snapshot PVMBG yang relevan dengan klaim."""

    latest_ven: Optional[Dict[str, Any]] = None
    latest_earthquake: Optional[Dict[str, Any]] = None
    latest_ground_movement: Optional[Dict[str, Any]] = None


class OfficialReference(BaseModel):
    """Tautan referensi resmi yang bersumber langsung dari arsip PVMBG."""

    title: str
    source: str
    date: Optional[str] = None
    url: str


class FactCheckResponse(BaseModel):
    """Payload respons POST /api/fact-check."""

    success: bool = True
    verification_status: VerificationStatus
    status_label: str
    claim_summary: str
    official_fact_summary: str
    extracted_entities: ExtractedEntities
    matched_official_status: Optional[OfficialVolcanoStatus] = None
    matched_press_releases: List[PressReleaseRef] = Field(default_factory=list)
    matched_latest_events: MatchedLatestEvents
    official_references: List[OfficialReference] = Field(default_factory=list)
    official_data_timestamp: Optional[str] = None
    data_source: str = "mock"
    data_freshness_note: str
    verification_reason: str
    explanation_id: str
    disclaimer: str
