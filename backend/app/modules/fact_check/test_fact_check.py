"""Pengujian komprehensif modul Cek Fakta Cepat deterministik."""

from datetime import datetime, timezone

from fastapi import FastAPI
from fastapi.testclient import TestClient

from app.modules.fact_check.router import router as fact_check_router
from app.modules.fact_check.service import FACT_CHECK_DISCLAIMER, verify_fact_check_claim

TEST_APP = FastAPI()
TEST_APP.include_router(fact_check_router, prefix="/api")
CLIENT = TestClient(TEST_APP)


def test_claim_matches_official_status() -> None:
    response = CLIENT.post(
        "/api/fact-check",
        json={
            "query_text": "Status Gunung Merapi saat ini Level III Siaga sesuai data resmi.",
            "volcano_code": "MER",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("x-data-source") == "mock"
    data = response.json()
    assert data["success"] is True
    assert data["verification_status"] == "matched_official"
    assert data["matched_official_status"]["volcano_name"] == "Merapi"
    assert data["matched_official_status"]["status_level_number"] == 3
    assert data["disclaimer"] == FACT_CHECK_DISCLAIMER
    assert len(data["official_references"]) >= 1


def test_claim_contradicts_official_status() -> None:
    response = CLIENT.post(
        "/api/fact-check",
        json={
            "query_text": "Benarkah Gunung Merapi statusnya Awas hari ini?",
            "volcano_code": "MER",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "mismatch_or_outdated"
    assert "Siaga" in data["verification_reason"]


def test_outdated_claim_year_returns_mismatch_or_outdated() -> None:
    response = CLIENT.post(
        "/api/fact-check",
        json={
            "query_text": "Merapi berstatus Level III Siaga sejak tahun 2022.",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "mismatch_or_outdated"
    assert "kedaluwarsa" in data["verification_reason"].lower()


def test_unknown_volcano_returns_unverified_claim() -> None:
    response = CLIENT.post(
        "/api/fact-check",
        json={
            "query_text": "Gunung Atlantis meletus hebat pagi ini dan berstatus Awas!",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "unverified_claim"
    assert "Gunung Atlantis" in data["extracted_entities"]["unknown_volcano_mentions"]


def test_ambiguous_region_returns_unverified_claim() -> None:
    response = CLIENT.post(
        "/api/fact-check",
        json={
            "query_text": "Ada gempa besar di wilayah Jawa tadi malam!",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "unverified_claim"
    assert data["extracted_entities"]["is_ambiguous"] is True


def test_case_whitespace_and_punctuation_variations() -> None:
    response = CLIENT.post(
        "/api/fact-check",
        json={
            "query_text": "   status   GUNUNG   mErApI!!!   level   iii   (SIAGA)...   ",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "matched_official"
    assert "Merapi" in data["extracted_entities"]["volcanoes"]


def test_multi_claim_partial_verified_and_unverified_stays_unverified() -> None:
    # Status Semeru Level III Siaga cocok, tetapi klaim gunung tak dikenal belum terverifikasi -> tidak boleh matched_official
    response = CLIENT.post(
        "/api/fact-check",
        json={
            "query_text": "Gunung Semeru berstatus Siaga dan Gunung Halimun ikut meletus pagi ini.",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "unverified_claim"


def test_multi_claim_with_one_contradiction_returns_mismatch() -> None:
    response = CLIENT.post(
        "/api/fact-check",
        json={
            "query_text": "Gempa Tanimbar M 5.5 terjadi dan Gunung Merapi sudah berstatus Awas!",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "mismatch_or_outdated"


def test_prediction_claim_returns_unverified() -> None:
    response = CLIENT.post(
        "/api/fact-check",
        json={
            "query_text": "Gunung Merapi diprediksi pasti akan meletus besar dalam 3 hari ke depan!",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "unverified_claim"
    assert data["extracted_entities"]["contains_prediction_claim"] is True


def test_empty_and_oversized_input_rejected_per_contract() -> None:
    empty_resp = CLIENT.post("/api/fact-check", json={"query_text": "   \n\t  "})
    assert empty_resp.status_code == 422

    too_long_resp = CLIENT.post("/api/fact-check", json={"query_text": "a" * 2001})
    assert too_long_resp.status_code == 422


def test_empty_snapshot_returns_unverified() -> None:
    result = verify_fact_check_claim(
        "Gunung Merapi berstatus Siaga",
        snapshots_override=({}, {}),
    )
    assert result.verification_status == "unverified_claim"
    assert "kosong" in result.verification_reason.lower()


def test_stale_snapshot_marks_current_claim_unverified() -> None:
    future_now = datetime(2027, 6, 1, tzinfo=timezone.utc)
    result = verify_fact_check_claim(
        "Status Gunung Merapi Level III Siaga hari ini",
        reference_now=future_now,
    )
    assert result.verification_status == "unverified_claim"
    assert "hari" in result.data_freshness_note.lower()


def test_missing_official_earthquake_record_returns_unverified() -> None:
    response = CLIENT.post(
        "/api/fact-check",
        json={
            "query_text": "Gempa M 6.2 mengguncang Sabang hari ini.",
        },
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "unverified_claim"


def test_official_references_have_valid_http_urls() -> None:
    response = CLIENT.post(
        "/api/fact-check",
        json={"query_text": "Gempa Tanimbar M 5.5 tidak berpotensi tsunami"},
    )
    assert response.status_code == 200
    data = response.json()
    assert data["verification_status"] == "matched_official"
    assert len(data["official_references"]) >= 1
    for ref in data["official_references"]:
        assert ref["url"].startswith("https://")


def test_html_script_injection_sanitized_as_plain_text() -> None:
    payload = "<script>alert('xss')</script><img src=x onerror=alert(1)>Status Gunung Merapi Siaga"
    response = CLIENT.post("/api/fact-check", json={"query_text": payload})
    assert response.status_code == 200
    data = response.json()
    assert "<script" not in data["claim_summary"].lower()
    assert "alert(" not in data["claim_summary"].lower()
    assert "<img" not in data["claim_summary"].lower()
    assert data["verification_status"] == "matched_official"


def test_live_mode_uses_cached_feeds_and_sets_honest_headers(monkeypatch) -> None:
    """Pada DATA_MODE=live, fact-check memakai feed ter-cache PVMBG (offline via monkeypatch)."""
    from types import SimpleNamespace
    from app.modules.fact_check import service as fact_check_service

    monkeypatch.setattr(
        fact_check_service,
        "get_settings",
        lambda: SimpleNamespace(DATA_MODE="live"),
    )

    async def fake_fetch_magma_resource(
        mock_key: str,
        upstream_path: str,
        ttl_seconds: int,
        params=None,
        requires_auth: bool = True,
        is_xml: bool = False,
    ):
        if mock_key == "volcano_list_status":
            return (
                {
                    "latest": [
                        {
                            "level": 4,
                            "status": "Level IV (Awas)",
                            "jumlah": 1,
                            "daftar_gunungapi": [
                                {"name": "Merapi", "code": "MER", "date": "2026-12-12"}
                            ],
                        },
                        {
                            "level": 3,
                            "status": "Level III (Siaga)",
                            "jumlah": 1,
                            "daftar_gunungapi": ["Semeru"],
                        },
                    ]
                },
                "cache",
                42,
            )
        if mock_key == "volcano_ven_latest":
            return (
                {
                    "success": True,
                    "data": {
                        "code_ga": "MER",
                        "nama_gunung_api": "Merapi",
                        "local_datetime": "2026-12-12 09:00:00",
                        "tingkat_aktivitas": "Level IV (Awas)",
                    },
                },
                "cache",
                15,
            )
        if mock_key == "earthquake_latest":
            return (
                {
                    "success": True,
                    "data": {
                        "lokasi": "MALUKU",
                        "magnitude": 5.2,
                        "local_datetime": "2026-12-12 08:10:00",
                        "berpotensi_tsunami": False,
                    },
                },
                "cache",
                20,
            )
        if mock_key == "ground_movement_latest":
            return (
                {
                    "success": True,
                    "data": {
                        "judul": "Laporan Gerakan Tanah Garut",
                        "kabupaten_kota": "KABUPATEN GARUT",
                        "provinsi": "JAWA BARAT",
                        "local_datetime": "2026-12-12 07:30:00",
                    },
                },
                "cache",
                30,
            )
        if mock_key == "press_release":
            return (
                {
                    "data": [
                        {
                            "title": "SIARAN PERS RESMI PENINGKATAN STATUS MERAPI",
                            "date": "2026-12-12T08:00:00Z",
                            "route": "siaran-pers-merapi-terkini",
                        }
                    ]
                },
                "cache",
                12,
            )
        return {}, "mock", 0

    monkeypatch.setattr(fact_check_service, "fetch_magma_resource", fake_fetch_magma_resource)

    response = CLIENT.post(
        "/api/fact-check",
        json={
            "query_text": "Status Gunung Merapi saat ini Level IV Awas sesuai siaran pers terbaru.",
            "volcano_code": "MER",
        },
    )
    assert response.status_code == 200
    assert response.headers.get("x-data-source") == "cache"
    assert response.headers.get("x-cache-age-seconds") == "42"

    data = response.json()
    assert data["data_source"] == "cache"
    assert data["verification_status"] == "matched_official"
    assert data["matched_official_status"]["status_level_number"] == 4
    assert any(
        ref["url"] == "https://vsi.esdm.go.id/press-release/siaran-pers-merapi-terkini"
        for ref in data["official_references"]
    )
    assert "cache" in data["data_freshness_note"].lower()


def test_live_mode_reports_live_header_when_upstream_fresh(monkeypatch) -> None:
    """Jika upstream mengembalikan sumber 'live', header X-Data-Source harus 'live'."""
    from types import SimpleNamespace
    from app.modules.fact_check import service as fact_check_service

    monkeypatch.setattr(
        fact_check_service,
        "get_settings",
        lambda: SimpleNamespace(DATA_MODE="live"),
    )

    async def fake_live_fetch(mock_key: str, upstream_path: str, ttl_seconds: int, params=None, **kwargs):
        if mock_key == "volcano_list_status":
            return (
                {
                    "latest": [
                        {
                            "level": 3,
                            "status": "Level III (Siaga)",
                            "daftar_gunungapi": [{"name": "Merapi", "code": "MER", "date": "2026-12-12"}],
                        }
                    ]
                },
                "live",
                0,
            )
        return None, "mock", 0

    monkeypatch.setattr(fact_check_service, "fetch_magma_resource", fake_live_fetch)

    response = CLIENT.post(
        "/api/fact-check",
        json={"query_text": "Status Gunung Merapi saat ini Level III Siaga.", "volcano_code": "MER"},
    )
    assert response.status_code == 200
    assert response.headers.get("x-data-source") == "live"
    assert response.headers.get("x-cache-age-seconds") == "0"
    assert response.json()["verification_status"] == "matched_official"


def test_live_mode_falls_back_to_local_snapshot_when_upstream_fails(monkeypatch) -> None:
    """Jika seluruh feed upstream gagal pada DATA_MODE=live, fallback otomatis ke snapshot lokal."""
    from types import SimpleNamespace
    from app.modules.fact_check import service as fact_check_service

    monkeypatch.setattr(
        fact_check_service,
        "get_settings",
        lambda: SimpleNamespace(DATA_MODE="live"),
    )

    async def fake_failing_fetch(*args, **kwargs):
        raise RuntimeError("Upstream PVMBG timeout")

    monkeypatch.setattr(fact_check_service, "fetch_magma_resource", fake_failing_fetch)

    response = CLIENT.post(
        "/api/fact-check",
        json={"query_text": "Benarkah Gunung Merapi statusnya Awas hari ini?", "volcano_code": "MER"},
    )
    assert response.status_code == 200
    assert response.headers.get("x-data-source") == "mock"
    assert response.headers.get("x-cache-age-seconds") == "0"

    data = response.json()
    assert data["data_source"] == "mock"
    assert data["verification_status"] == "mismatch_or_outdated"
    assert "cadangan lokal" in data["data_freshness_note"].lower()
