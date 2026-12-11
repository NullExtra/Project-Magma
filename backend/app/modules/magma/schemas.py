"""Skema Pydantic (PascalCase) untuk payload MAGMA Open API v2 dan risiko lokasi."""

from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field


class CoordinatesSchema(BaseModel):
    lat: float
    lng: float
    elevation_m: Optional[float] = None


class AdministrativeAreaSchema(BaseModel):
    province: str = ""
    city_regency: str = ""


class VolcanoAdvisorySchema(BaseModel):
    is_provisional: bool = False
    disclaimer_label: str = "Pemodelan / Prakiraan Awal (Bukan Zona KRB Resmi)"
    remark: Optional[str] = None


class OfficialHazardSchema(BaseModel):
    source_label: str = "Data Resmi PVMBG (Tidak Dimodifikasi)"
    volcano_krb: Optional[Dict[str, Any]] = None
    volcano_advisory: VolcanoAdvisorySchema = Field(default_factory=VolcanoAdvisorySchema)
    ground_movement_zkgt: Optional[Dict[str, Any]] = None
    earthquake_krb: Optional[Dict[str, Any]] = None
    tsunami_krb: Optional[Dict[str, Any]] = None


class LocationRiskResponse(BaseModel):
    success: bool = True
    data_source: str = "mock"
    fetched_at_iso: str
    coordinates: CoordinatesSchema
    administrative_area: AdministrativeAreaSchema
    official_hazard: OfficialHazardSchema
    weather_context: Dict[str, Any]


class CapEntrySchema(BaseModel):
    entry_id: str
    title: str
    updated_iso: str
    link: str = ""
    summary: str = ""


class CapFeedResponse(BaseModel):
    success: bool = True
    feed_title: str
    updated_iso: str
    entries: List[CapEntrySchema]
