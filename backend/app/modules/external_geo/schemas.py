"""Skema Pydantic (PascalCase) untuk modul external_geo dan Golden Time evakuasi."""

from typing import Dict, List, Optional

from pydantic import BaseModel


class GoldenTimeProfilesSchema(BaseModel):
    fast_adult: int
    with_elderly_child: int
    night_mode: int


class GeoSearchResultSchema(BaseModel):
    display_name: str
    lat: float
    lng: float
    osm_type: str = ""
    place_type: str = ""


class EvacuationPointSchema(BaseModel):
    point_id: str
    name: str
    category: str
    lat: float
    lng: float
    elevation_m: Optional[float] = None
    elevation_delta_m: Optional[float] = None
    is_higher_ground: Optional[bool] = None
    distance_m: int
    routing_source: str
    route_geojson: Dict
    golden_time_minutes: GoldenTimeProfilesSchema
    elevation_profile_samples: List[float]
