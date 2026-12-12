"""Validator read-only untuk tujuh file snapshot mock di backend/snapshots/."""

from __future__ import annotations

import argparse
import json
import math
import re
import sys
from datetime import datetime
from pathlib import Path
from typing import Any, Callable, Dict, List, Optional, Tuple
from urllib.parse import urlparse

PROJECT_ROOT = Path(__file__).resolve().parents[1]
BACKEND_DIR = PROJECT_ROOT / "backend"
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import get_snapshots_dir  # noqa: E402
from app.core.snapshot_loader import load_snapshot_json  # noqa: E402

MAX_OFFLINE_PACK_BYTES = 2 * 1024 * 1024
SNAKE_CASE_KEY_PATTERN = re.compile(r"^[a-z][a-z0-9_]*$")
MONTH_KEY_PATTERN = re.compile(r"^\d{4}-(0[1-9]|1[0-2])$")
NIK_16_DIGIT_PATTERN = re.compile(r"\b\d{16}\b")
SECRET_LEAK_PATTERNS: Tuple[re.Pattern[str], ...] = (
    re.compile(r"Bearer\s+[A-Za-z0-9\-_\.]{16,}", re.IGNORECASE),
    re.compile(r"PVMBG_SECRET_KEY", re.IGNORECASE),
    re.compile(r"PVMBG_APP_ID", re.IGNORECASE),
    re.compile(r"-----BEGIN\s+(?:RSA\s+)?PRIVATE\s+KEY-----", re.IGNORECASE),
)

REQUIRED_SNAPSHOT_FILES: Tuple[str, ...] = (
    "analytics_historical_sample.json",
    "evacuation_points_sample.json",
    "fact_check_sample.json",
    "family_forum_sample.json",
    "location_risk_sample.json",
    "magma_dashboard_sample.json",
    "offline_pack_sample.json",
)


def _is_valid_number(value: Any) -> bool:
    return not isinstance(value, bool) and isinstance(value, (int, float)) and math.isfinite(float(value))


def _is_valid_lat_lng(lat: Any, lng: Any) -> bool:
    if not (_is_valid_number(lat) and _is_valid_number(lng)):
        return False
    return -90.0 <= float(lat) <= 90.0 and -180.0 <= float(lng) <= 180.0


def _is_valid_timestamp(value: Any) -> bool:
    if not isinstance(value, str) or not value.strip():
        return False
    text = value.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        datetime.fromisoformat(text)
        return True
    except ValueError:
        for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d"):
            try:
                datetime.strptime(text, fmt)
                return True
            except ValueError:
                continue
    return False


def _is_valid_http_url(value: Any) -> bool:
    if not isinstance(value, str):
        return False
    parsed = urlparse(value.strip())
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


def _check_snake_case_keys(obj: Any, path: str, errors: List[str]) -> None:
    if isinstance(obj, dict):
        for key, value in obj.items():
            if not isinstance(key, str) or not SNAKE_CASE_KEY_PATTERN.match(key):
                errors.append(f"Non-snake_case key at {path}.{key}")
            _check_snake_case_keys(value, f"{path}.{key}", errors)
    elif isinstance(obj, list):
        for idx, item in enumerate(obj):
            _check_snake_case_keys(item, f"{path}[{idx}]", errors)


def _check_secret_leaks(raw_text: str, errors: List[str]) -> None:
    for pattern in SECRET_LEAK_PATTERNS:
        if pattern.search(raw_text):
            errors.append(f"Potential secret/token leak detected matching {pattern.pattern}")


def _require_fields(obj: Any, required: Tuple[str, ...], context: str, errors: List[str]) -> bool:
    if not isinstance(obj, dict):
        errors.append(f"{context} must be a JSON object")
        return False
    missing = [field for field in required if field not in obj]
    if missing:
        errors.append(f"Missing required field(s) in {context}: {', '.join(missing)}")
        return False
    return True


def _validate_analytics_historical(data: Dict[str, Any], errors: List[str]) -> None:
    if not _require_fields(
        data,
        ("success", "disclaimer", "historical_trends", "spatial_clusters"),
        "root",
        errors,
    ):
        return
    if not isinstance(data["success"], bool):
        errors.append("Field 'success' must be bool")
    if not isinstance(data["disclaimer"], str) or not data["disclaimer"].strip():
        errors.append("Field 'disclaimer' must be non-empty string")

    trends = data["historical_trends"]
    if not isinstance(trends, list):
        errors.append("Field 'historical_trends' must be list")
    else:
        for idx, row in enumerate(trends):
            if _require_fields(
                row,
                ("month", "volcano_eruptions", "earthquakes", "ground_movements"),
                f"historical_trends[{idx}]",
                errors,
            ):
                if not isinstance(row["month"], str) or not MONTH_KEY_PATTERN.match(row["month"]):
                    errors.append(f"Invalid month format in historical_trends[{idx}]: {row['month']}")
                for count_key in ("volcano_eruptions", "earthquakes", "ground_movements"):
                    if isinstance(row[count_key], bool) or not isinstance(row[count_key], int) or row[count_key] < 0:
                        errors.append(f"Field '{count_key}' must be non-negative int in historical_trends[{idx}]")

    clusters = data["spatial_clusters"]
    if not isinstance(clusters, list):
        errors.append("Field 'spatial_clusters' must be list")
    else:
        allowed_domains = {"volcano_eruption", "earthquake", "ground_movement"}
        for idx, cluster in enumerate(clusters):
            if _require_fields(
                cluster,
                ("cluster_id", "domain", "region_label", "centroid_lat", "centroid_lng", "event_count"),
                f"spatial_clusters[{idx}]",
                errors,
            ):
                if cluster["domain"] not in allowed_domains:
                    errors.append(f"Invalid domain in spatial_clusters[{idx}]: {cluster['domain']}")
                if not _is_valid_lat_lng(cluster["centroid_lat"], cluster["centroid_lng"]):
                    errors.append(f"Invalid centroid coordinates in spatial_clusters[{idx}]")
                if isinstance(cluster["event_count"], bool) or not isinstance(cluster["event_count"], int):
                    errors.append(f"Field 'event_count' must be int in spatial_clusters[{idx}]")


def _validate_evacuation_points(data: Dict[str, Any], errors: List[str]) -> None:
    if not _require_fields(data, ("success", "origin", "points"), "root", errors):
        return
    origin = data["origin"]
    if _require_fields(origin, ("lat", "lng", "elevation_m"), "origin", errors):
        if not _is_valid_lat_lng(origin["lat"], origin["lng"]):
            errors.append("Invalid origin coordinates")
        if not _is_valid_number(origin["elevation_m"]):
            errors.append("origin.elevation_m must be numeric")

    points = data["points"]
    if not isinstance(points, list):
        errors.append("Field 'points' must be list")
        return

    for idx, pt in enumerate(points):
        ctx = f"points[{idx}]"
        if not _require_fields(
            pt,
            (
                "point_id",
                "name",
                "category",
                "lat",
                "lng",
                "elevation_m",
                "elevation_delta_m",
                "is_higher_ground",
                "distance_m",
                "routing_source",
                "route_geojson",
                "golden_time_minutes",
                "elevation_profile_samples",
            ),
            ctx,
            errors,
        ):
            continue
        if not _is_valid_lat_lng(pt["lat"], pt["lng"]):
            errors.append(f"Invalid coordinates in {ctx}")
        if pt["routing_source"] not in {"osrm", "compass_fallback"}:
            errors.append(f"Invalid routing_source in {ctx}: {pt['routing_source']}")
        if not isinstance(pt["is_higher_ground"], bool):
            errors.append(f"is_higher_ground must be bool in {ctx}")
        geojson = pt["route_geojson"]
        if _require_fields(geojson, ("type", "coordinates"), f"{ctx}.route_geojson", errors):
            if geojson["type"] != "LineString" or not isinstance(geojson["coordinates"], list) or len(geojson["coordinates"]) < 2:
                errors.append(f"Invalid LineString route_geojson in {ctx}")
            else:
                for c_idx, coord in enumerate(geojson["coordinates"]):
                    if not (isinstance(coord, list) and len(coord) >= 2 and _is_valid_lat_lng(coord[1], coord[0])):
                        errors.append(f"Invalid GeoJSON coordinate in {ctx}.route_geojson.coordinates[{c_idx}]")
        gt = pt["golden_time_minutes"]
        _require_fields(gt, ("fast_adult", "with_elderly_child", "night_mode"), f"{ctx}.golden_time_minutes", errors)


def _validate_fact_check(data: Dict[str, Any], errors: List[str]) -> None:
    if not _require_fields(
        data,
        (
            "success",
            "status_label",
            "matched_official_status",
            "matched_press_releases",
            "matched_latest_events",
            "explanation_id",
            "disclaimer",
        ),
        "root",
        errors,
    ):
        return
    status_obj = data["matched_official_status"]
    if status_obj is not None:
        if _require_fields(
            status_obj,
            ("volcano_name", "activity_level", "effective_date"),
            "matched_official_status",
            errors,
        ):
            if not _is_valid_timestamp(status_obj["effective_date"]):
                errors.append("Invalid effective_date in matched_official_status")

    prs = data["matched_press_releases"]
    if not isinstance(prs, list):
        errors.append("matched_press_releases must be list")
    else:
        for idx, pr in enumerate(prs):
            if _require_fields(pr, ("title", "date", "detail_url"), f"matched_press_releases[{idx}]", errors):
                if not _is_valid_timestamp(pr["date"]):
                    errors.append(f"Invalid date in matched_press_releases[{idx}]")
                if not _is_valid_http_url(pr["detail_url"]):
                    errors.append(f"Invalid detail_url in matched_press_releases[{idx}]")

    latest = data["matched_latest_events"]
    _require_fields(latest, ("latest_ven", "latest_earthquake"), "matched_latest_events", errors)


def _validate_family_forum(data: Dict[str, Any], errors: List[str]) -> None:
    if not _require_fields(
        data,
        ("success", "unverified_disclaimer", "incidents", "posts"),
        "root",
        errors,
    ):
        return
    if not isinstance(data["incidents"], list) or not isinstance(data["posts"], list):
        errors.append("incidents and posts must be lists")
        return

    for idx, inc in enumerate(data["incidents"]):
        ctx = f"incidents[{idx}]"
        if _require_fields(
            inc,
            (
                "incident_id",
                "hazard_type",
                "title",
                "location_name",
                "lat",
                "lng",
                "occurred_at_iso",
                "source_endpoint",
                "post_counts",
            ),
            ctx,
            errors,
        ):
            if not _is_valid_lat_lng(inc["lat"], inc["lng"]):
                errors.append(f"Invalid coordinates in {ctx}")
            if not _is_valid_timestamp(inc["occurred_at_iso"]):
                errors.append(f"Invalid occurred_at_iso in {ctx}")
            _require_fields(inc["post_counts"], ("safe", "missing", "need_help"), f"{ctx}.post_counts", errors)

    for idx, post in enumerate(data["posts"]):
        ctx = f"posts[{idx}]"
        if _require_fields(
            post,
            (
                "post_id",
                "incident_id",
                "client_temp_id",
                "category",
                "reporter_name",
                "message",
                "created_at_iso",
                "unverified_disclaimer",
            ),
            ctx,
            errors,
        ):
            if post["category"] not in {"safe", "missing", "need_help"}:
                errors.append(f"Invalid category in {ctx}: {post['category']}")
            if not _is_valid_timestamp(post["created_at_iso"]):
                errors.append(f"Invalid created_at_iso in {ctx}")
            for text_field in ("reporter_name", "person_name", "location_note", "message", "contact_hint"):
                val = post.get(text_field)
                if isinstance(val, str) and NIK_16_DIGIT_PATTERN.search(val):
                    errors.append(f"Potential 16-digit NIK detected in {ctx}.{text_field}")


def _validate_location_risk_object(data: Dict[str, Any], ctx: str, errors: List[str]) -> None:
    if _require_fields(data, ("coordinates", "administrative_area", "official_hazard", "weather_context"), ctx, errors):
        coords = data["coordinates"]
        if _require_fields(coords, ("lat", "lng", "elevation_m"), f"{ctx}.coordinates", errors):
            if not _is_valid_lat_lng(coords["lat"], coords["lng"]):
                errors.append(f"Invalid coordinates in {ctx}.coordinates")
        _require_fields(data["administrative_area"], ("province", "city_regency"), f"{ctx}.administrative_area", errors)
        _require_fields(
            data["official_hazard"],
            ("source_label", "volcano_krb", "volcano_advisory", "ground_movement_zkgt", "earthquake_krb", "tsunami_krb"),
            f"{ctx}.official_hazard",
            errors,
        )
        _require_fields(
            data["weather_context"],
            ("source_label", "rain_current_mm", "rain_24h_mm", "rain_72h_mm", "wind_speed_kmh", "wind_direction_deg", "wind_direction_label"),
            f"{ctx}.weather_context",
            errors,
        )


def _validate_location_risk(data: Dict[str, Any], errors: List[str]) -> None:
    if not _require_fields(
        data,
        ("success", "data_source", "fetched_at_iso", "coordinates", "administrative_area", "official_hazard", "weather_context"),
        "root",
        errors,
    ):
        return
    if data["data_source"] != "mock":
        errors.append(f"Expected data_source='mock', got '{data['data_source']}'")
    if not _is_valid_timestamp(data["fetched_at_iso"]):
        errors.append("Invalid fetched_at_iso timestamp")
    _validate_location_risk_object(data, "root", errors)


def _validate_magma_dashboard(data: Dict[str, Any], errors: List[str]) -> None:
    if not _require_fields(
        data,
        (
            "success",
            "data_source",
            "fetched_at_iso",
            "volcano_status_summary",
            "statistics_7d",
            "rektek_latest",
            "volcanoes",
            "latest_events",
        ),
        "root",
        errors,
    ):
        return
    if data["data_source"] != "mock":
        errors.append(f"Expected data_source='mock', got '{data['data_source']}'")
    if not _is_valid_timestamp(data["fetched_at_iso"]):
        errors.append("Invalid fetched_at_iso timestamp")

    summary = data["volcano_status_summary"]
    if not isinstance(summary, list) or len(summary) != 4:
        errors.append("volcano_status_summary must contain 4 status levels")
    else:
        for idx, group in enumerate(summary):
            if _require_fields(group, ("level", "status", "jumlah", "daftar_gunungapi"), f"volcano_status_summary[{idx}]", errors):
                if group["level"] not in {1, 2, 3, 4}:
                    errors.append(f"Invalid level in volcano_status_summary[{idx}]")

    _require_fields(data["statistics_7d"], ("var", "ven", "vona"), "statistics_7d", errors)

    rektek = data["rektek_latest"]
    if isinstance(rektek, dict):
        for key, item in rektek.items():
            if isinstance(item, dict):
                if _require_fields(item, ("date", "context", "url"), f"rektek_latest.{key}", errors):
                    if not _is_valid_timestamp(item["date"]):
                        errors.append(f"Invalid date in rektek_latest.{key}")
                    if not _is_valid_http_url(item["url"]):
                        errors.append(f"Invalid url in rektek_latest.{key}")

    volcanoes = data["volcanoes"]
    if not isinstance(volcanoes, list) or not volcanoes:
        errors.append("volcanoes must be a non-empty list")
    else:
        for idx, vol in enumerate(volcanoes):
            ctx = f"volcanoes[{idx}]"
            if _require_fields(vol, ("ga_code", "ga_nama_gapi", "ga_lat_gapi", "ga_lon_gapi", "ga_status"), ctx, errors):
                if not _is_valid_lat_lng(vol["ga_lat_gapi"], vol["ga_lon_gapi"]):
                    errors.append(f"Invalid volcano coordinates in {ctx}")
                if vol["ga_status"] not in {1, 2, 3, 4}:
                    errors.append(f"Invalid ga_status in {ctx}")

    latest = data["latest_events"]
    if _require_fields(latest, ("ven_latest", "earthquake_latest", "ground_movement_latest"), "latest_events", errors):
        ven = latest["ven_latest"]
        if isinstance(ven, dict) and _require_fields(ven, ("id", "code_ga", "nama_gunung_api", "local_datetime", "tingkat_aktivitas"), "latest_events.ven_latest", errors):
            if not _is_valid_timestamp(ven["local_datetime"]):
                errors.append("Invalid local_datetime in latest_events.ven_latest")
        eq = latest["earthquake_latest"]
        if isinstance(eq, dict) and _require_fields(eq, ("id", "local_datetime", "magnitude", "latitude", "longitude", "lokasi", "berpotensi_tsunami"), "latest_events.earthquake_latest", errors):
            if not _is_valid_lat_lng(eq["latitude"], eq["longitude"]):
                errors.append("Invalid coordinates in latest_events.earthquake_latest")
            if not _is_valid_timestamp(eq["local_datetime"]):
                errors.append("Invalid local_datetime in latest_events.earthquake_latest")
        gm = latest["ground_movement_latest"]
        if isinstance(gm, dict) and _require_fields(gm, ("id", "local_datetime", "latitude", "longitude"), "latest_events.ground_movement_latest", errors):
            if not _is_valid_lat_lng(gm["latitude"], gm["longitude"]):
                errors.append("Invalid coordinates in latest_events.ground_movement_latest")
            if not _is_valid_timestamp(gm["local_datetime"]):
                errors.append("Invalid local_datetime in latest_events.ground_movement_latest")


def _validate_offline_pack(data: Dict[str, Any], errors: List[str], file_size_bytes: int) -> None:
    if file_size_bytes >= MAX_OFFLINE_PACK_BYTES:
        errors.append(f"Offline pack exceeds 2 MB limit ({file_size_bytes} bytes)")
    if not _require_fields(
        data,
        (
            "pack_id",
            "pack_hash",
            "label",
            "generated_at_iso",
            "ttl_seconds",
            "location_risk",
            "latest_alerts",
            "evacuation_points",
            "action_guide_60s",
            "emergency_sms_template",
        ),
        "root",
        errors,
    ):
        return
    if not _is_valid_timestamp(data["generated_at_iso"]):
        errors.append("Invalid generated_at_iso timestamp")
    if isinstance(data["ttl_seconds"], bool) or not isinstance(data["ttl_seconds"], int) or data["ttl_seconds"] <= 0:
        errors.append("ttl_seconds must be positive int")
    _validate_location_risk_object(data["location_risk"], "location_risk", errors)
    if not isinstance(data["action_guide_60s"], list) or not data["action_guide_60s"]:
        errors.append("action_guide_60s must be non-empty list")


VALIDATORS: Dict[str, Callable[[Dict[str, Any], List[str]], None]] = {
    "analytics_historical_sample.json": _validate_analytics_historical,
    "evacuation_points_sample.json": _validate_evacuation_points,
    "fact_check_sample.json": _validate_fact_check,
    "family_forum_sample.json": _validate_family_forum,
    "location_risk_sample.json": _validate_location_risk,
    "magma_dashboard_sample.json": _validate_magma_dashboard,
}


def validate_single_snapshot(
    filename: str,
    snapshots_dir: Optional[Path] = None,
) -> Tuple[str, List[str]]:
    """Memvalidasi satu file snapshot secara read-only; mengembalikan status ('PASS'|'FAIL'|'MISSING') dan daftar error."""
    target_dir = (snapshots_dir or get_snapshots_dir()).resolve()
    file_path = target_dir / filename
    if not file_path.is_file():
        return "MISSING", [f"File not found: {file_path}"]

    errors: List[str] = []
    try:
        raw_text = file_path.read_text(encoding="utf-8")
    except OSError as exc:
        return "FAIL", [f"Unable to read file: {exc}"]

    _check_secret_leaks(raw_text, errors)

    try:
        if snapshots_dir is None:
            data = load_snapshot_json(filename)
        else:
            data = json.loads(raw_text)
    except json.JSONDecodeError as exc:
        return "FAIL", [f"Invalid JSON syntax: {exc}"]

    if not isinstance(data, dict):
        return "FAIL", ["Top-level JSON value must be an object"]

    _check_snake_case_keys(data, "root", errors)

    if filename == "offline_pack_sample.json":
        _validate_offline_pack(data, errors, file_path.stat().st_size)
    else:
        validator = VALIDATORS.get(filename)
        if validator is not None:
            validator(data, errors)

    return ("PASS", []) if not errors else ("FAIL", errors)


def validate_all_snapshots(snapshots_dir: Optional[Path] = None) -> Dict[str, Any]:
    """Memvalidasi seluruh tujuh file snapshot dan mengembalikan ringkasan hasil."""
    results: List[Dict[str, Any]] = []
    passed_count = 0
    failed_count = 0
    missing_count = 0

    for filename in REQUIRED_SNAPSHOT_FILES:
        status, errors = validate_single_snapshot(filename, snapshots_dir=snapshots_dir)
        results.append({"filename": filename, "status": status, "errors": errors})
        if status == "PASS":
            passed_count += 1
        elif status == "MISSING":
            missing_count += 1
        else:
            failed_count += 1

    return {
        "total": len(REQUIRED_SNAPSHOT_FILES),
        "passed": passed_count,
        "failed": failed_count,
        "missing": missing_count,
        "all_valid": failed_count == 0 and missing_count == 0,
        "results": results,
    }


def main(argv: Optional[List[str]] = None) -> int:
    """Entrypoint CLI validator snapshot read-only."""
    parser = argparse.ArgumentParser(
        description="Validator read-only untuk tujuh snapshot mock GENTING di backend/snapshots/."
    )
    parser.add_argument(
        "--snapshots-dir",
        type=Path,
        default=None,
        help="Direktori snapshot alternatif (default: backend/snapshots/).",
    )
    args = parser.parse_args(argv)

    summary = validate_all_snapshots(snapshots_dir=args.snapshots_dir)
    for item in summary["results"]:
        status = item["status"]
        filename = item["filename"]
        if status == "PASS":
            print(f"[PASS] {filename}")
        else:
            print(f"[FAIL] {filename}")
            for err in item["errors"]:
                print(f"       {err}")

    print(
        f"\nSummary: {summary['passed']}/{summary['total']} valid, "
        f"{summary['failed']} invalid, {summary['missing']} missing."
    )
    return 0 if summary["all_valid"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
