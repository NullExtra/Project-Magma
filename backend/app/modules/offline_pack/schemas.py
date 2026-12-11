"""Skema Pydantic (PascalCase) untuk modul offline_pack."""

from typing import Any, Dict, List

from pydantic import BaseModel


class OfflinePackResponse(BaseModel):
    pack_id: str
    pack_hash: str
    label: str
    generated_at_iso: str
    updated_at: str
    ttl_seconds: int
    pack_size_bytes: int
    location_risk: Dict[str, Any]
    latest_alerts: Dict[str, Any]
    evacuation_points: List[Dict[str, Any]]
    action_guide_60s: List[str]
    emergency_sms_template: str


class OfflinePackCheckResponse(BaseModel):
    has_update: bool
    latest_pack_hash: str
    recommended_min_refresh_seconds: int
