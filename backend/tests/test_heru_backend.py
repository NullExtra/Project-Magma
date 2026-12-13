"""Pengujian integrasi backend Hari 1 (Heru) pada DATA_MODE=mock."""

import asyncio
import time
from pathlib import Path

import httpx
import pytest
from fastapi.testclient import TestClient

from app.core import config as config_module
from app.core.cache_manager import ResponseCacheManager, get_cache_manager
from app.core.database import check_sqlite_wal_ready, get_db_session, init_database
from app.core.token_vault import TokenVault
from app.main import app
from app.modules.external_geo.service import (
    fetch_open_meteo_weather,
    fetch_osrm_foot_route,
    fetch_overpass_facilities,
    search_nominatim_address,
)
from app.modules.magma.service import normalize_my_location_payload


@pytest.fixture()
def isolated_client(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> TestClient:
    """Menjalankan FastAPI TestClient dengan SQLite WAL sementara yang terisolasi."""
    test_db = tmp_path / "test_genting.sqlite3"
    test_token_file = tmp_path / "test_token_cache.json"
    monkeypatch.setenv("DATA_MODE", "mock")
    monkeypatch.setenv("SQLITE_DB_PATH", str(test_db))
    monkeypatch.setenv("TOKEN_CACHE_PATH", str(test_token_file))
    config_module.get_settings.cache_clear()
    init_database()
    with TestClient(app) as client:
        yield client
    config_module.get_settings.cache_clear()


def test_health_and_sqlite_wal_ready(isolated_client: TestClient) -> None:
    response = isolated_client.get("/api/health")
    assert response.status_code == 200
    body = response.json()
    assert body["success"] is True
    assert body["data_mode"] == "mock"
    assert body["sqlite_wal_ready"] is True
    assert check_sqlite_wal_ready() is True


def test_token_vault_persists_across_restart_and_blocks_double_login(
    isolated_client: TestClient,
) -> None:
    vault_first = TokenVault()
    vault_first._write_cached_row(
        token="mock_persisted_bearer_token",
        token_type="Bearer",
        expired_at="2028-04-09 00:00:00",
        days_remaining=624,
        fetched_at="2026-12-11T16:00:00Z",
        retry_after_until=None,
    )
    vault_second = TokenVault()
    reused_token = asyncio.run(vault_second.get_valid_token())
    assert reused_token == "mock_persisted_bearer_token"


def test_cache_manager_ttl_and_anti_polling_guard(isolated_client: TestClient) -> None:
    cache_mgr = ResponseCacheManager()
    cache_key = cache_mgr.make_cache_key("test_ns", "/api/v2/volcano/var", {"page": 1})
    cache_mgr.set_entry(cache_key, "/api/v2/volcano/var", {"ok": True}, "live", ttl_seconds=60)
    cached = cache_mgr.get_entry(cache_key)
    assert cached is not None
    payload, source, _age = cached
    assert payload == {"ok": True}
    assert source == "cache"

    assert cache_mgr.can_call_upstream("magma:/api/v2/volcano/var") is True
    assert cache_mgr.can_call_upstream("magma:/api/v2/volcano/var") is False


def test_magma_endpoints_and_advisory_disclaimer(isolated_client: TestClient) -> None:
    endpoints = [
        "/api/magma/my-location?lat=-7.542&lng=110.446",
        "/api/location-risk?lat=-7.542&lng=110.446",
        "/api/magma/dashboard",
        "/api/magma/volcano/list/status",
        "/api/magma/volcano/var",
        "/api/magma/volcano/ven/latest",
        "/api/magma/volcano/vona/latest",
        "/api/magma/volcano/visual?page=0&size=10",
        "/api/magma/volcano/helicorder?page=0&size=10",
        "/api/magma/ground-movement/latest",
        "/api/magma/earthquake-tsunami/latest",
        "/api/magma/press-release",
        "/api/magma/cap/feed",
    ]
    for path in endpoints:
        resp = isolated_client.get(path)
        assert resp.status_code == 200, f"Gagal di {path}: {resp.text}"

    bad_coord = isolated_client.get("/api/magma/my-location?lat=45.0&lng=10.0")
    assert bad_coord.status_code == 400

    normalized = normalize_my_location_payload(
        {
            "provinsi": "JAWA TIMUR",
            "kab_kota": "LUMAJANG",
            "volcano": None,
            "volcano_advisory": {"indga": 0, "remark": "Pemodelan lahar sementara."},
            "ground_movement": None,
            "earthquake": None,
            "tsunami": None,
        }
    )
    assert normalized["official_hazard"]["volcano_advisory"]["is_provisional"] is True
    assert "Bukan Zona KRB Resmi" in normalized["official_hazard"]["volcano_advisory"]["disclaimer_label"]


def test_external_geo_and_golden_time_endpoints(isolated_client: TestClient) -> None:
    search_resp = isolated_client.get("/api/geo/search?q=Cangkringan")
    assert search_resp.status_code == 200
    assert len(search_resp.json()["results"]) >= 1

    weather_resp = isolated_client.get("/api/geo/weather?lat=-7.542&lon=110.446")
    assert weather_resp.status_code == 200
    assert "Terpisah dari Zona KRB/ZKGT" in weather_resp.json()["weather_context"]["source_label"]

    elev_resp = isolated_client.get("/api/geo/elevation?lat=-7.542&lon=110.446")
    assert elev_resp.status_code == 200
    assert elev_resp.json()["elevation_m"] == 412.0

    evac_resp = isolated_client.get("/api/geo/evacuation-points?lat=-7.542&lon=110.446")
    assert evac_resp.status_code == 200
    points = evac_resp.json()["points"]
    assert len(points) == 3
    golden = points[0]["golden_time_minutes"]
    assert {"fast_adult", "with_elderly_child", "night_mode"}.issubset(golden.keys())


def test_offline_pack_and_hash_check(isolated_client: TestClient) -> None:
    pack_resp = isolated_client.get("/api/offline-pack?lat=-7.542&lon=110.446")
    assert pack_resp.status_code == 200
    pack = pack_resp.json()
    assert pack["pack_size_bytes"] < 2 * 1024 * 1024
    assert len(pack["evacuation_points"]) <= 3
    assert len(pack["action_guide_60s"]) == 3
    assert pack["updated_at"] == pack["generated_at_iso"]
    assert "official_hazard" in pack["location_risk"]
    assert "weather_context" in pack["location_risk"]

    check_same = isolated_client.get(
        f"/api/offline-pack/check?lat=-7.542&lon=110.446&current_hash={pack['pack_hash']}"
    )
    assert check_same.status_code == 200
    assert check_same.json()["has_update"] is False

    check_diff = isolated_client.get(
        "/api/offline-pack/check?lat=-7.542&lon=110.446&current_hash=outdatedhash1234"
    )
    assert check_diff.status_code == 200
    assert check_diff.json()["has_update"] is True


def test_family_forum_auto_seed_idempotency_and_anti_nik(isolated_client: TestClient) -> None:
    inc_resp = isolated_client.get("/api/family-forum/incidents")
    assert inc_resp.status_code == 200
    inc_data = inc_resp.json()
    assert "Belum Terverifikasi Petugas" in inc_data["unverified_disclaimer"]
    assert len(inc_data["incidents"]) >= 3
    target_incident_id = inc_data["incidents"][0]["incident_id"]

    nik_resp = isolated_client.post(
        f"/api/family-forum/incidents/{target_incident_id}/posts",
        json={
            "client_temp_id": "temp_nik_blocked_001",
            "post_type": "missing",
            "reporter_name": "Budi",
            "message": "Mencari saudara dengan NIK 3273011204900001 mohon info.",
        },
    )
    assert nik_resp.status_code == 400
    assert nik_resp.json()["detail"]["error_code"] == "SENSITIVE_ID_REJECTED"

    post_payload = {
        "client_temp_id": "offline_outbox_uuid_777",
        "post_type": "need_help",
        "reporter_name": "Bu Ani",
        "person_name": "Kakek Tarjo",
        "location_note": "Balai Dusun Barat",
        "vulnerable_flags": ["elderly"],
        "message": "Membutuhkan kursi roda atau tandu di posko dusun.",
        "contact_hint": "Ketua RT 02",
    }
    first_post = isolated_client.post(
        f"/api/family-forum/incidents/{target_incident_id}/posts",
        json=post_payload,
    )
    assert first_post.status_code == 201
    assert first_post.json()["deduplicated"] is False
    assert first_post.json()["post"]["post_type"] == "need_help"
    assert first_post.json()["post"]["vulnerable_flags"] == ["elderly"]

    second_post = isolated_client.post(
        f"/api/family-forum/incidents/{target_incident_id}/posts",
        json=post_payload,
    )
    assert second_post.status_code == 201
    assert second_post.json()["deduplicated"] is True
    assert second_post.json()["post"]["post_id"] == first_post.json()["post"]["post_id"]

    posts_list = isolated_client.get(
        f"/api/family-forum/incidents/{target_incident_id}/posts?post_type=need_help&q=kursi"
    )
    assert posts_list.status_code == 200
    assert len(posts_list.json()["posts"]) == 1

    # Uji payload tepat seperti form Amirul (reporter_name kosong & seluruh 4 vulnerable_tags)
    amirul_resp = isolated_client.post(
        f"/api/family-forum/incidents/{target_incident_id}/posts",
        json={
            "client_temp_id": "amirul_form_uuid_001",
            "category": "need_help",
            "reporter_name": "",
            "person_name": "Ibu Marni & Bayi",
            "location_note": "SDN Cangkringan",
            "vulnerable_tags": ["elderly", "toddler", "pregnant", "disability"],
            "message": "Membutuhkan bantuan logistik dasar segera.",
            "contact_hint": "Posko RT 01",
        },
    )
    assert amirul_resp.status_code == 201
    created_post = amirul_resp.json()["post"]
    assert created_post["vulnerable_tags"] == ["elderly", "toddler", "pregnant", "disability"]

    pack_resp = isolated_client.get("/api/offline-pack?lat=-7.542&lng=110.446")
    assert pack_resp.status_code == 200
    assert pack_resp.json()["latest_alerts"]["var_summary"][0]["status_label"] == "Level III (Siaga)"


def test_osrm_anti_polling_scoped_per_route_allows_three_destinations_blocks_repeat(
    isolated_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Memastikan 3 rute tujuan berbeda lolos guard, sedangkan rute sama < 3 detik tertahan."""
    monkeypatch.setenv("DATA_MODE", "live")
    config_module.get_settings.cache_clear()
    cache_mgr = get_cache_manager()
    cache_mgr.reset_rate_guards()

    upstream_calls = []

    class _MockOsrmResponse:
        def __init__(self, idx: int) -> None:
            self._idx = idx

        def raise_for_status(self) -> None:
            return None

        def json(self) -> dict:
            return {
                "routes": [
                    {
                        "distance": 1200 + self._idx * 150,
                        "geometry": {
                            "type": "LineString",
                            "coordinates": [[110.446, -7.542], [110.45 + self._idx * 0.01, -7.56]],
                        },
                    }
                ]
            }

    async def _mock_get(self: httpx.AsyncClient, url: str, **kwargs: object) -> _MockOsrmResponse:
        upstream_calls.append(url)
        return _MockOsrmResponse(len(upstream_calls))

    monkeypatch.setattr(httpx.AsyncClient, "get", _mock_get)

    origin = (-7.542, 110.446)
    destinations = [
        (-7.561, 110.452),
        (-7.575, 110.461),
        (-7.590, 110.470),
    ]

    first_route_results = []
    for dest in destinations:
        route = asyncio.run(fetch_osrm_foot_route(origin[0], origin[1], dest[0], dest[1]))
        first_route_results.append(route)

    assert len(upstream_calls) == 3
    for route in first_route_results:
        assert route["routing_source"] == "osrm"
        assert route["source_status"] == "live"
        assert route["route_geojson"]["type"] == "LineString"

    # Hapus entri cache rute #1 untuk menyimulasikan cache miss; panggilan ulang < 3 detik wajib terblokir guard
    first_cache_key = cache_mgr.make_cache_key(
        "osrm",
        "/route/v1/foot",
        {
            "o_lat": round(origin[0], 4),
            "o_lng": round(origin[1], 4),
            "d_lat": round(destinations[0][0], 4),
            "d_lng": round(destinations[0][1], 4),
        },
    )
    with get_db_session() as connection:
        connection.execute("DELETE FROM api_response_cache WHERE cache_key = ?;", (first_cache_key,))

    blocked_retry = asyncio.run(
        fetch_osrm_foot_route(origin[0], origin[1], destinations[0][0], destinations[0][1])
    )
    assert len(upstream_calls) == 3
    assert blocked_retry["routing_source"] == "compass_fallback"
    assert blocked_retry["source_status"] == "compass_fallback"
    assert len(blocked_retry["route_geojson"]["coordinates"]) == 2
    config_module.get_settings.cache_clear()


def test_external_geo_upstream_timeout_graceful_fallbacks_and_stale_cache(
    isolated_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Memastikan timeout API eksternal jatuh mulus ke compass_fallback, fallback, atau stale_cache."""
    monkeypatch.setenv("DATA_MODE", "live")
    config_module.get_settings.cache_clear()
    cache_mgr = get_cache_manager()
    cache_mgr.reset_rate_guards()

    async def _timeout_request(*args: object, **kwargs: object) -> None:
        raise httpx.ReadTimeout("Simulasi upstream timeout")

    monkeypatch.setattr(httpx.AsyncClient, "get", _timeout_request)
    monkeypatch.setattr(httpx.AsyncClient, "post", _timeout_request)

    osrm_fallback = asyncio.run(fetch_osrm_foot_route(-7.542, 110.446, -7.565, 110.455))
    assert osrm_fallback["routing_source"] == "compass_fallback"
    assert osrm_fallback["source_status"] == "compass_fallback"
    assert osrm_fallback["route_geojson"]["type"] == "LineString"

    weather_payload, weather_src, _w_age = asyncio.run(fetch_open_meteo_weather(-7.542, 110.446))
    assert weather_src == "fallback"
    assert "wind_speed_kmh" in weather_payload

    # Tanam cache kedaluwarsa di SQLite untuk menguji fallback stale_cache jujur
    stale_lat, stale_lng = -8.209, 112.948
    stale_key = cache_mgr.make_cache_key(
        "open_meteo_weather",
        "/v1/forecast",
        {"lat": round(stale_lat, 3), "lng": round(stale_lng, 3)},
    )
    stale_payload = dict(weather_payload)
    stale_payload["rain_current_mm"] = 17.5
    cache_mgr.set_entry(stale_key, "/v1/forecast", stale_payload, "live", ttl_seconds=60)
    with get_db_session() as connection:
        connection.execute(
            "UPDATE api_response_cache SET fetched_at_epoch = ? WHERE cache_key = ?;",
            (int(time.time()) - 3600, stale_key),
        )

    cache_mgr.reset_rate_guards()
    stale_weather, stale_src, stale_age = asyncio.run(fetch_open_meteo_weather(stale_lat, stale_lng))
    assert stale_src == "stale_cache"
    assert stale_age >= 3500
    assert stale_weather["rain_current_mm"] == 17.5

    facilities, fac_src, _f_age = asyncio.run(fetch_overpass_facilities(-7.542, 110.446))
    assert fac_src == "fallback"
    assert len(facilities) >= 1

    search_rows, search_src, _s_age = asyncio.run(search_nominatim_address("Cangkringan"))
    assert search_src == "fallback"
    assert len(search_rows) >= 1
    config_module.get_settings.cache_clear()


def test_offline_pack_deterministic_hash_under_2mb_and_source_status(
    isolated_client: TestClient,
) -> None:
    """Memastikan pack_hash deterministik, ukuran < 2 MB, dan source_status lengkap."""
    first_resp = isolated_client.get("/api/offline-pack?lat=-7.542&lon=110.446")
    second_resp = isolated_client.get("/api/offline-pack?lat=-7.542&lon=110.446")
    assert first_resp.status_code == 200
    assert second_resp.status_code == 200

    first_pack = first_resp.json()
    second_pack = second_resp.json()
    assert first_pack["pack_hash"] == second_pack["pack_hash"]
    assert first_pack["pack_size_bytes"] < 2 * 1024 * 1024
    assert "source_status" in first_pack
    assert {
        "official_hazard",
        "weather",
        "elevation",
        "evacuation_points",
        "routing_sources",
    }.issubset(first_pack["source_status"].keys())


def test_cache_manager_single_flight_coalesces_concurrent_fetches(
    isolated_client: TestClient,
) -> None:
    """Memastikan beberapa pemanggil paralel ke kunci cache dingin hanya memicu 1 fetch."""
    cache_mgr = ResponseCacheManager()
    fetch_calls = 0

    async def fake_fetch() -> dict:
        nonlocal fetch_calls
        fetch_calls += 1
        await asyncio.sleep(0.03)
        return {"ok": True, "call_number": fetch_calls}

    async def run_concurrent() -> list:
        return await asyncio.gather(
            *[
                cache_mgr.get_or_fetch(
                    namespace="test_single_flight",
                    endpoint="/api/v2/volcano/list/status",
                    ttl_seconds=900,
                    fetcher=fake_fetch,
                )
                for _ in range(5)
            ]
        )

    results = asyncio.run(run_concurrent())
    assert fetch_calls == 1
    assert len(results) == 5
    sources = [src for _payload, src, _age in results]
    assert sources.count("live") == 1
    assert sources.count("cache") == 4
    assert all(payload["call_number"] == 1 for payload, _src, _age in results)


def test_cors_origins_parses_comma_separated_and_trims_slashes(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Memastikan CORS_ORIGINS dipisah koma dengan spasi/trailing slash terurai bersih."""
    monkeypatch.setenv(
        "CORS_ORIGINS",
        "http://localhost:5173, https://genting.web.app/ , https://genting.firebaseapp.com/",
    )
    config_module.get_settings.cache_clear()
    try:
        assert config_module.get_cors_origins_list() == [
            "http://localhost:5173",
            "https://genting.web.app",
            "https://genting.firebaseapp.com",
        ]
    finally:
        config_module.get_settings.cache_clear()


def test_vercel_serverless_uses_tmp_paths(
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Memastikan environment Vercel (VERCEL=1) mengarahkan SQLite & token cache ke /tmp."""
    monkeypatch.setenv("VERCEL", "1")
    monkeypatch.setenv("SQLITE_DB_PATH", "./backend/.genting_store.sqlite3")
    monkeypatch.setenv("TOKEN_CACHE_PATH", "./backend/.token_cache.json")
    config_module.get_settings.cache_clear()
    try:
        assert config_module.is_vercel_serverless() is True
        assert config_module.get_sqlite_db_path().as_posix() == "/tmp/.genting_store.sqlite3"
        assert config_module.get_token_cache_path().as_posix() == "/tmp/.token_cache.json"
    finally:
        config_module.get_settings.cache_clear()


def test_live_mode_sets_vercel_cdn_cache_control_headers(
    isolated_client: TestClient,
    monkeypatch: pytest.MonkeyPatch,
) -> None:
    """Memastikan header Cache-Control CDN aktif pada GET /api/analytics/* saat DATA_MODE=live."""
    mock_resp = isolated_client.get("/api/analytics/historical-patterns")
    assert mock_resp.status_code == 200
    assert "s-maxage=900" not in (mock_resp.headers.get("cache-control") or "")

    monkeypatch.setenv("DATA_MODE", "live")
    config_module.get_settings.cache_clear()
    try:
        live_resp = isolated_client.get("/api/analytics/historical-patterns")
        assert live_resp.status_code == 200
        assert (
            live_resp.headers.get("cache-control")
            == "public, s-maxage=900, stale-while-revalidate=300"
        )
    finally:
        config_module.get_settings.cache_clear()


def test_vercel_api_index_exports_fastapi_app(isolated_client: TestClient) -> None:
    """Memastikan index.py di root mengekspor objek FastAPI app yang valid."""
    import importlib
    from fastapi import FastAPI

    vercel_entry = importlib.import_module("index")
    assert isinstance(vercel_entry.app, FastAPI)
    assert vercel_entry.app is app
