"""Pengujian unit dan kontrak API untuk modul analitik fakta historis."""

import math
from typing import Any, Dict, List

import httpx
from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.modules.analytics.router import router as analytics_router
from app.modules.analytics.service import (
    HISTORICAL_DISCLAIMER_TEXT,
    analyze_historical_events,
    get_historical_analytics,
)

TEST_APP = FastAPI()
TEST_APP.include_router(analytics_router, prefix="/api")
CLIENT = TestClient(TEST_APP)


def _sample_raw_events() -> List[Dict[str, Any]]:
    return [
        # Klaster 1: Gerakan tanah Jawa Barat (3 titik berdekatan)
        {
            "id": "gm-1",
            "domain": "ground_movement",
            "latitude": -7.016,
            "longitude": 108.281,
            "local_datetime": "2026-10-05 10:00:00",
            "time_zone": "WIB",
            "kabupaten_kota": "Majalengka",
        },
        {
            "id": "gm-2",
            "domain": "ground-movement",
            "lat": -7.050,
            "lng": 108.310,
            "occurred_at_iso": "2026-10-12T08:00:00Z",
            "region_label": "Majalengka",
        },
        {
            "id": "gm-3",
            "domain": "ground_movement",
            "lat": -7.030,
            "lng": 108.295,
            "occurred_at_iso": "2026-12-01T14:00:00+07:00",
            "region_label": "Majalengka",
        },
        # Noise point gerakan tanah (jauh di Sumatera)
        {
            "id": "gm-noise",
            "domain": "ground_movement",
            "lat": -0.950,
            "lng": 100.350,
            "occurred_at_iso": "2026-12-03T01:00:00Z",
            "region_label": "Padang",
        },
        # Klaster 2: Gempa bumi di koordinat mirip dengan gerakan tanah (harus dipisah per domain!)
        {
            "id": "eq-1",
            "domain": "earthquake",
            "lat": -7.020,
            "lng": 108.290,
            "occurred_at_iso": "2026-10-15T11:00:00Z",
            "lokasi": "Jawa Barat",
        },
        {
            "id": "eq-2",
            "domain": "earthquake-tsunami",
            "lat": -7.040,
            "lng": 108.300,
            "occurred_at_iso": "2026-12-02T11:00:00Z",
            "lokasi": "Jawa Barat",
        },
    ]


def test_dbscan_clustering_separates_domains_and_detects_noise() -> None:
    result = analyze_historical_events(_sample_raw_events(), eps_km=50.0, min_samples=2)

    assert result["summary"].valid_records == 6
    assert result["dbscan_execution"].computed_cluster_count == 2
    assert result["dbscan_execution"].noise_points == 1
    assert result["noise_events_summary"].by_domain["ground_movement"] == 1
    assert result["noise_events_summary"].by_domain["earthquake"] == 0

    domains = [item.domain for item in result["spatial_clusters"]]
    assert domains == ["earthquake", "ground_movement"]
    assert result["spatial_clusters"][0].event_count == 2
    assert result["spatial_clusters"][1].event_count == 3
    assert result["spatial_clusters"][1].region_label == "Majalengka"


def test_dbscan_is_deterministic_for_reordered_input() -> None:
    events = _sample_raw_events()
    first = analyze_historical_events(events, eps_km=50.0, min_samples=2)
    second = analyze_historical_events(list(reversed(events)), eps_km=50.0, min_samples=2)

    assert first["spatial_clusters"] == second["spatial_clusters"]
    assert first["historical_trends"] == second["historical_trends"]
    assert first["noise_events_summary"] == second["noise_events_summary"]


def test_empty_dataset_distinguished_from_zero_months() -> None:
    result = analyze_historical_events([], eps_km=50.0, min_samples=2)

    assert result["summary"].total_raw_records == 0
    assert result["summary"].valid_records == 0
    assert result["historical_trends"] == []
    assert result["spatial_clusters"] == []
    assert result["data_period"].has_recorded_data is False
    assert result["data_period"].months_covered == 0
    assert result["clustering_metadata"].data_granularity == "empty"


def test_monthly_aggregation_fills_intermediate_zero_months_chronologically() -> None:
    result = analyze_historical_events(_sample_raw_events(), eps_km=50.0, min_samples=2)
    trends = result["historical_trends"]

    assert [t.month for t in trends] == ["2026-10", "2026-11", "2026-12"]
    assert trends[0].ground_movements == 2
    assert trends[0].earthquakes == 1
    # Bulan 2026-11 tidak memiliki event -> harus eksplisit bernilai 0
    assert trends[1].total_events == 0
    assert trends[1].ground_movements == 0
    assert trends[1].earthquakes == 0
    assert trends[2].ground_movements == 2
    assert trends[2].earthquakes == 1


def test_invalid_coordinates_timestamps_duplicates_and_unsupported_domains() -> None:
    dirty_events = [
        {
            "id": "dup-1",
            "domain": "volcano/ven",
            "lat": -7.54,
            "lng": 110.446,
            "occurred_at_iso": "2026-11-01T00:00:00Z",
            "region_label": "Merapi",
        },
        # Duplikat ID yang sama
        {
            "id": "dup-1",
            "domain": "volcano_eruption",
            "lat": -7.54,
            "lng": 110.446,
            "occurred_at_iso": "2026-11-01T00:00:00Z",
        },
        # Koordinat di luar batas WGS84 dan NaN
        {"domain": "earthquake", "lat": 95.0, "lng": 110.0, "occurred_at_iso": "2026-11-02T00:00:00Z"},
        {"domain": "earthquake", "lat": -7.5, "lng": math.nan, "occurred_at_iso": "2026-11-02T00:00:00Z"},
        {"domain": "earthquake", "lat": None, "lng": 110.0, "occurred_at_iso": "2026-11-02T00:00:00Z"},
        # Timestamp hilang / tidak valid
        {"domain": "earthquake", "lat": -7.5, "lng": 110.0, "occurred_at_iso": ""},
        {"domain": "earthquake", "lat": -7.5, "lng": 110.0, "occurred_at_iso": "bukan-tanggal"},
        # Domain tidak didukung
        {"domain": "flood_weather", "lat": -7.5, "lng": 110.0, "occurred_at_iso": "2026-11-02T00:00:00Z"},
    ]
    result = analyze_historical_events(dirty_events, eps_km=50.0, min_samples=2)

    assert result["summary"].total_raw_records == 8
    assert result["summary"].valid_records == 1
    assert result["summary"].duplicate_records == 1
    assert result["summary"].invalid_coordinates == 3
    assert result["summary"].invalid_timestamps == 2
    assert result["summary"].unsupported_domain_records == 1
    # Jumlah titik (1) < min_samples (2) -> 0 klaster, 1 noise
    assert result["spatial_clusters"] == []
    assert result["dbscan_execution"].noise_points == 1


def test_timezone_consistency_across_wib_and_utc() -> None:
    events = [
        {
            "id": "tz-1",
            "domain": "earthquake",
            "lat": -7.1,
            "lng": 107.8,
            "local_datetime": "2026-11-01 01:00:00",
            "time_zone": "WIB",  # = 2026-10-31 18:00:00 UTC -> bulan 2026-10
        },
        {
            "id": "tz-2",
            "domain": "earthquake",
            "lat": -7.11,
            "lng": 107.81,
            "occurred_at_iso": "2026-10-31T19:00:00Z",  # bulan 2026-10
        },
    ]
    result = analyze_historical_events(events, eps_km=50.0, min_samples=2)
    assert [t.month for t in result["historical_trends"]] == ["2026-10"]
    assert result["historical_trends"][0].earthquakes == 2


def test_historical_patterns_endpoint_contract_and_no_live_calls(monkeypatch: Any) -> None:
    import urllib.request

    def _forbid_network(*_args: Any, **_kwargs: Any) -> None:
        raise AssertionError("Live HTTP call dilarang dalam DATA_MODE=mock")

    monkeypatch.setattr(httpx, "get", _forbid_network)
    monkeypatch.setattr(httpx, "post", _forbid_network)
    monkeypatch.setattr(httpx.HTTPTransport, "handle_request", _forbid_network)
    monkeypatch.setattr(httpx.AsyncHTTPTransport, "handle_async_request", _forbid_network)
    monkeypatch.setattr(urllib.request, "urlopen", _forbid_network)

    response = CLIENT.get("/api/analytics/historical-patterns")
    assert response.status_code == 200
    assert response.headers.get("x-data-source") == "mock"

    data = response.json()
    assert data["success"] is True
    assert data["data_source"] == "mock"
    assert data["disclaimer_text"] == HISTORICAL_DISCLAIMER_TEXT
    assert "disclaimer" in data
    assert data["clustering_metadata"]["algorithm"] == "DBSCAN"
    assert data["clustering_metadata"]["distance_metric"] == "haversine"
    assert len(data["historical_trends"]) > 0
    assert len(data["spatial_clusters"]) > 0

    # Pastikan tidak ada field prediksi bencana atau modifikasi KRB/ZKGT
    forbidden_keys = {"predicted_risk", "forecast", "krb_override", "zkgt_override", "hazard_probability"}
    assert forbidden_keys.isdisjoint(data.keys())


def test_historical_trends_and_spatial_clusters_endpoints() -> None:
    trends_resp = CLIENT.get("/api/analytics/historical-trends?domain=all&period_days=90")
    assert trends_resp.status_code == 200
    trends_data = trends_resp.json()
    assert trends_data["success"] is True
    assert trends_data["disclaimer_text"] == HISTORICAL_DISCLAIMER_TEXT
    assert len(trends_data["historical_trends"]) <= 3

    clusters_resp = CLIENT.get("/api/analytics/spatial-clusters?domain=earthquake")
    assert clusters_resp.status_code == 200
    clusters_data = clusters_resp.json()
    assert clusters_data["success"] is True
    assert clusters_data["disclaimer_text"] == HISTORICAL_DISCLAIMER_TEXT
    for cluster in clusters_data["spatial_clusters"]:
        assert cluster["domain"] == "earthquake"

    direct = get_historical_analytics()
    assert direct.success is True
