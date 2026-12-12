"""Layanan analitik fakta historis berbasis riwayat kejadian PVMBG dan DBSCAN."""

from __future__ import annotations

import math
from collections import Counter, defaultdict
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Iterable, List, Optional, Tuple

import numpy as np
from sklearn.cluster import DBSCAN

from app.core.config import get_settings
from app.core.snapshot_loader import load_snapshot_json
from app.modules.analytics.schemas import (
    CleaningSummary,
    ClusteringMetadata,
    DataPeriodInfo,
    DbscanExecutionInfo,
    HistoricalPatternsResponse,
    HistoricalTrendsResponse,
    MonthlyTrendPoint,
    NoiseSummary,
    SpatialClusterItem,
    SpatialClustersResponse,
)

EARTH_RADIUS_KM = 6371.0088
DEFAULT_EPS_KM = 50.0
DEFAULT_MIN_SAMPLES = 2

HISTORICAL_DISCLAIMER_TEXT = (
    "Hasil ini merupakan analisis deskriptif fakta kejadian historis, "
    "bukan prediksi bencana, bukan penilaian risiko, dan bukan pengganti "
    "atau perhitungan ulang peta resmi KRB, ZKGT, maupun Peta Potensi PVMBG."
)

SUPPORTED_DOMAINS: Tuple[str, ...] = (
    "volcano_eruption",
    "earthquake",
    "ground_movement",
)

DOMAIN_ALIASES: Dict[str, str] = {
    "volcano_eruption": "volcano_eruption",
    "volcano": "volcano_eruption",
    "ven": "volcano_eruption",
    "volcano/ven": "volcano_eruption",
    "eruption": "volcano_eruption",
    "earthquake": "earthquake",
    "earthquake-tsunami": "earthquake",
    "gempa": "earthquake",
    "ground_movement": "ground_movement",
    "ground-movement": "ground_movement",
    "gerakan_tanah": "ground_movement",
    "gerakan-tanah": "ground_movement",
}

TIMEZONE_OFFSETS_HOURS: Dict[str, int] = {
    "WIB": 7,
    "WITA": 8,
    "WIT": 9,
    "UTC": 0,
    "GMT": 0,
}

DOMAIN_DEFAULT_LABELS: Dict[str, str] = {
    "volcano_eruption": "Konsentrasi Kejadian Erupsi Gunung Api",
    "earthquake": "Konsentrasi Kejadian Gempa Bumi",
    "ground_movement": "Konsentrasi Kejadian Gerakan Tanah",
}


def normalize_domain(raw_domain: Any) -> Optional[str]:
    """Menormalisasi nama domain kejadian historis ke tiga tipe yang didukung."""
    if not isinstance(raw_domain, str):
        return None
    cleaned = raw_domain.strip().lower().replace(" ", "_")
    if cleaned in DOMAIN_ALIASES:
        return DOMAIN_ALIASES[cleaned]
    cleaned_hyphen = cleaned.replace("_", "-")
    return DOMAIN_ALIASES.get(cleaned_hyphen)


def validate_coordinates(raw_lat: Any, raw_lng: Any) -> Optional[Tuple[float, float]]:
    """Memvalidasi pasangan koordinat WGS84 (latitude, longitude)."""
    if isinstance(raw_lat, bool) or isinstance(raw_lng, bool):
        return None
    if raw_lat is None or raw_lng is None:
        return None
    try:
        lat = float(raw_lat)
        lng = float(raw_lng)
    except (TypeError, ValueError):
        return None
    if not (math.isfinite(lat) and math.isfinite(lng)):
        return None
    if not (-90.0 <= lat <= 90.0 and -180.0 <= lng <= 180.0):
        return None
    return lat, lng


def parse_timestamp_utc(raw_timestamp: Any, time_zone_hint: Any = None) -> Optional[datetime]:
    """Mengurai timestamp kejadian historis menjadi datetime UTC yang konsisten."""
    if not isinstance(raw_timestamp, str):
        return None
    text = raw_timestamp.strip()
    if not text:
        return None

    iso_candidate = text[:-1] + "+00:00" if text.endswith("Z") else text
    parsed: Optional[datetime] = None

    try:
        parsed = datetime.fromisoformat(iso_candidate)
    except ValueError:
        for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d"):
            try:
                parsed = datetime.strptime(text, fmt)
                break
            except ValueError:
                continue

    if parsed is None:
        return None

    if parsed.tzinfo is None:
        tz_key = str(time_zone_hint or "WIB").strip().upper()
        offset_hours = TIMEZONE_OFFSETS_HOURS.get(tz_key, 7)
        parsed = parsed.replace(tzinfo=timezone(timedelta(hours=offset_hours)))

    return parsed.astimezone(timezone.utc)


def _extract_event_fields(raw_event: Dict[str, Any]) -> Dict[str, Any]:
    """Menormalisasi struktur field dari snapshot MAGMA atau record generik."""
    domain = raw_event.get("domain") or raw_event.get("hazard_type") or raw_event.get("event_type")
    lat = (
        raw_event.get("lat")
        if raw_event.get("lat") is not None
        else raw_event.get("latitude")
        if raw_event.get("latitude") is not None
        else raw_event.get("ga_lat_gapi")
    )
    lng = (
        raw_event.get("lng")
        if raw_event.get("lng") is not None
        else raw_event.get("longitude")
        if raw_event.get("longitude") is not None
        else raw_event.get("lon")
        if raw_event.get("lon") is not None
        else raw_event.get("ga_lon_gapi")
    )
    timestamp = (
        raw_event.get("occurred_at")
        or raw_event.get("occurred_at_iso")
        or raw_event.get("iso_datetime")
        or raw_event.get("local_datetime")
        or raw_event.get("timestamp")
        or raw_event.get("date")
    )
    region_label = (
        raw_event.get("region_label")
        or raw_event.get("lokasi")
        or raw_event.get("kabupaten_kota")
        or raw_event.get("provinsi")
        or raw_event.get("nama_gunung_api")
        or raw_event.get("volcano_name")
        or ""
    )
    return {
        "event_id": raw_event.get("id") or raw_event.get("event_id"),
        "domain": domain,
        "lat": lat,
        "lng": lng,
        "timestamp": timestamp,
        "time_zone": raw_event.get("time_zone"),
        "region_label": str(region_label).strip(),
    }


def _iter_month_keys(start_month: str, end_month: str) -> List[str]:
    """Menghasilkan urutan bulan YYYY-MM secara berurutan tanpa celah."""
    start_year, start_m = map(int, start_month.split("-"))
    end_year, end_m = map(int, end_month.split("-"))
    months: List[str] = []
    year, month = start_year, start_m
    while (year, month) <= (end_year, end_m):
        months.append(f"{year:04d}-{month:02d}")
        month += 1
        if month > 12:
            month = 1
            year += 1
    return months


def _build_period_note(months_covered: int, has_recorded_data: bool, is_preaggregated: bool = False) -> str:
    """Menyusun catatan keterbatasan cakupan periode data secara jujur."""
    if not has_recorded_data:
        return "Belum ada data kejadian historis valid dengan timestamp untuk diagregasi."
    parts: List[str] = []
    if is_preaggregated:
        parts.append("Data tren berasal dari ringkasan snapshot historis.")
    if months_covered < 12:
        parts.append(
            f"Cakupan periode hanya {months_covered} bulan sehingga belum cukup untuk menyimpulkan pola musiman tetap dan dapat dipengaruhi kelengkapan pencatatan."
        )
    else:
        parts.append(
            f"Cakupan periode {months_covered} bulan; angka mencerminkan kejadian tercatat dan dapat dipengaruhi kelengkapan pelaporan."
        )
    return " ".join(parts)


def _select_cluster_label(events: List[Dict[str, Any]], domain: str) -> str:
    """Memilih label wilayah deterministik untuk suatu klaster DBSCAN."""
    labels = [ev["region_label"] for ev in events if ev.get("region_label")]
    if not labels:
        return DOMAIN_DEFAULT_LABELS.get(domain, "Konsentrasi Kejadian Historis")
    counts = Counter(labels)
    best_label, _ = sorted(counts.items(), key=lambda item: (-item[1], item[0]))[0]
    return best_label


def analyze_historical_events(
    raw_events: Iterable[Dict[str, Any]],
    eps_km: float = DEFAULT_EPS_KM,
    min_samples: int = DEFAULT_MIN_SAMPLES,
    domain_filter: str = "all",
) -> Dict[str, Any]:
    """Membersihkan event historis, menghitung agregasi bulanan, dan menjalankan DBSCAN Haversine."""
    normalized_filter = "all"
    if domain_filter and domain_filter.lower() != "all":
        candidate = normalize_domain(domain_filter)
        if candidate:
            normalized_filter = candidate

    total_raw = 0
    invalid_coordinates = 0
    invalid_timestamps = 0
    duplicate_records = 0
    unsupported_domain_records = 0

    seen_keys: set[Tuple[str, str]] = set()
    valid_events: List[Dict[str, Any]] = []
    domain_counts: Dict[str, int] = {dom: 0 for dom in SUPPORTED_DOMAINS}

    for item in raw_events:
        if not isinstance(item, dict):
            continue
        total_raw += 1
        extracted = _extract_event_fields(item)

        domain = normalize_domain(extracted["domain"])
        if domain is None:
            unsupported_domain_records += 1
            continue

        coords = validate_coordinates(extracted["lat"], extracted["lng"])
        if coords is None:
            invalid_coordinates += 1
            continue
        lat, lng = coords

        timestamp_utc = parse_timestamp_utc(extracted["timestamp"], extracted["time_zone"])
        if timestamp_utc is None:
            invalid_timestamps += 1
            continue

        raw_id = extracted["event_id"]
        if isinstance(raw_id, str) and raw_id.strip():
            dedup_key = (domain, f"id:{raw_id.strip()}")
        else:
            dedup_key = (
                domain,
                f"geo:{round(lat, 5)}:{round(lng, 5)}:{timestamp_utc.isoformat()}",
            )

        if dedup_key in seen_keys:
            duplicate_records += 1
            continue
        seen_keys.add(dedup_key)

        domain_counts[domain] += 1
        valid_events.append(
            {
                "domain": domain,
                "lat": lat,
                "lng": lng,
                "timestamp_utc": timestamp_utc,
                "month": timestamp_utc.strftime("%Y-%m"),
                "region_label": extracted["region_label"],
            }
        )

    valid_events.sort(key=lambda ev: (ev["timestamp_utc"], ev["domain"], ev["lat"], ev["lng"]))

    # Agregasi tren bulanan berdasarkan timestamp UTC yang konsisten.
    monthly_counts: Dict[str, Dict[str, int]] = defaultdict(
        lambda: {"volcano_eruption": 0, "earthquake": 0, "ground_movement": 0}
    )
    for ev in valid_events:
        if normalized_filter != "all" and ev["domain"] != normalized_filter:
            continue
        monthly_counts[ev["month"]][ev["domain"]] += 1

    trends: List[MonthlyTrendPoint] = []
    if monthly_counts:
        sorted_months = sorted(monthly_counts.keys())
        full_months = _iter_month_keys(sorted_months[0], sorted_months[-1])
        for month_key in full_months:
            counts = monthly_counts.get(
                month_key,
                {"volcano_eruption": 0, "earthquake": 0, "ground_movement": 0},
            )
            v_count = counts["volcano_eruption"]
            e_count = counts["earthquake"]
            g_count = counts["ground_movement"]
            trends.append(
                MonthlyTrendPoint(
                    month=month_key,
                    volcano_eruptions=v_count,
                    earthquakes=e_count,
                    ground_movements=g_count,
                    total_events=v_count + e_count + g_count,
                )
            )

    # Klastering DBSCAN terpisah per jenis kejadian menggunakan metrik Haversine.
    eps_radians = eps_km / EARTH_RADIUS_KM
    raw_clusters: List[Dict[str, Any]] = []
    noise_by_domain: Dict[str, int] = {}
    total_noise = 0

    target_domains = (
        (normalized_filter,) if normalized_filter != "all" else SUPPORTED_DOMAINS
    )

    for dom in target_domains:
        dom_events = [ev for ev in valid_events if ev["domain"] == dom]
        if not dom_events:
            noise_by_domain[dom] = 0
            continue
        if len(dom_events) < min_samples:
            noise_by_domain[dom] = len(dom_events)
            total_noise += len(dom_events)
            continue

        coords_rad = np.radians([[ev["lat"], ev["lng"]] for ev in dom_events])
        model = DBSCAN(
            eps=eps_radians,
            min_samples=min_samples,
            metric="haversine",
            algorithm="ball_tree",
        )
        labels = model.fit_predict(coords_rad)

        dom_noise = int(np.sum(labels == -1))
        noise_by_domain[dom] = dom_noise
        total_noise += dom_noise

        grouped: Dict[int, List[Dict[str, Any]]] = defaultdict(list)
        for event_item, label in zip(dom_events, labels.tolist()):
            if label != -1:
                grouped[label].append(event_item)

        for cluster_members in grouped.values():
            centroid_lat = round(
                float(np.mean([m["lat"] for m in cluster_members])), 4
            )
            centroid_lng = round(
                float(np.mean([m["lng"] for m in cluster_members])), 4
            )
            raw_clusters.append(
                {
                    "domain": dom,
                    "region_label": _select_cluster_label(cluster_members, dom),
                    "centroid_lat": centroid_lat,
                    "centroid_lng": centroid_lng,
                    "event_count": len(cluster_members),
                }
            )

    raw_clusters.sort(
        key=lambda c: (c["domain"], -c["event_count"], c["centroid_lat"], c["centroid_lng"])
    )
    spatial_clusters = [
        SpatialClusterItem(
            cluster_id=idx,
            domain=cluster["domain"],
            region_label=cluster["region_label"],
            centroid_lat=cluster["centroid_lat"],
            centroid_lng=cluster["centroid_lng"],
            event_count=cluster["event_count"],
            source_kind="computed_dbscan",
        )
        for idx, cluster in enumerate(raw_clusters)
    ]

    invalid_records = invalid_coordinates + invalid_timestamps + unsupported_domain_records
    months_covered = len(trends)
    has_recorded_data = len(valid_events) > 0 and months_covered > 0

    data_period = DataPeriodInfo(
        start_month=trends[0].month if trends else None,
        end_month=trends[-1].month if trends else None,
        months_covered=months_covered,
        has_recorded_data=has_recorded_data,
        is_short_coverage=months_covered < 12,
        period_note=_build_period_note(months_covered, has_recorded_data, is_preaggregated=False),
    )

    summary = CleaningSummary(
        total_raw_records=total_raw,
        valid_records=len(valid_events),
        invalid_records=invalid_records,
        invalid_coordinates=invalid_coordinates,
        invalid_timestamps=invalid_timestamps,
        duplicate_records=duplicate_records,
        unsupported_domain_records=unsupported_domain_records,
        domain_counts=domain_counts,
    )

    clustering_metadata = ClusteringMetadata(
        eps_km=eps_km,
        eps_radians=round(eps_radians, 8),
        min_samples=min_samples,
        separated_by_domain=True,
        data_granularity="raw_events" if valid_events else "empty",
        cluster_source="computed_dbscan" if spatial_clusters else "none",
    )

    dbscan_execution = DbscanExecutionInfo(
        raw_event_count=total_raw,
        valid_event_count=len(valid_events),
        computed_cluster_count=len(spatial_clusters),
        noise_points=total_noise,
        noise_by_domain=noise_by_domain,
    )

    return {
        "data_period": data_period,
        "summary": summary,
        "clustering_metadata": clustering_metadata,
        "dbscan_execution": dbscan_execution,
        "historical_trends": trends,
        "spatial_clusters": spatial_clusters,
        "noise_events_summary": NoiseSummary(
            total_noise_points=total_noise,
            by_domain=noise_by_domain,
        ),
    }


def _extract_raw_events_from_snapshots(
    analytics_snapshot: Dict[str, Any],
    dashboard_snapshot: Dict[str, Any],
) -> List[Dict[str, Any]]:
    """Mengumpulkan event mentah berkoordinat dari snapshot yang tersedia tanpa fabrikasi."""
    events: List[Dict[str, Any]] = []

    raw_list = analytics_snapshot.get("raw_events") or analytics_snapshot.get("events")
    if isinstance(raw_list, list):
        for entry in raw_list:
            if isinstance(entry, dict):
                events.append(entry)

    volcano_lookup: Dict[str, Dict[str, Any]] = {}
    for vol in dashboard_snapshot.get("volcanoes", []):
        if isinstance(vol, dict) and vol.get("ga_code"):
            volcano_lookup[str(vol["ga_code"]).upper()] = vol

    latest_events = dashboard_snapshot.get("latest_events") or {}
    if isinstance(latest_events, dict):
        ven = latest_events.get("ven_latest")
        if isinstance(ven, dict):
            code = str(ven.get("code_ga", "")).upper()
            vol_meta = volcano_lookup.get(code, {})
            events.append(
                {
                    "id": ven.get("id"),
                    "domain": "volcano_eruption",
                    "lat": vol_meta.get("ga_lat_gapi"),
                    "lng": vol_meta.get("ga_lon_gapi"),
                    "local_datetime": ven.get("local_datetime"),
                    "time_zone": ven.get("time_zone"),
                    "region_label": ven.get("nama_gunung_api") or vol_meta.get("ga_nama_gapi"),
                }
            )

        eq = latest_events.get("earthquake_latest")
        if isinstance(eq, dict):
            events.append(
                {
                    "id": eq.get("id"),
                    "domain": "earthquake",
                    "lat": eq.get("latitude"),
                    "lng": eq.get("longitude"),
                    "local_datetime": eq.get("local_datetime"),
                    "time_zone": "WIB",
                    "region_label": eq.get("lokasi"),
                }
            )

        gm = latest_events.get("ground_movement_latest")
        if isinstance(gm, dict):
            events.append(
                {
                    "id": gm.get("id"),
                    "domain": "ground_movement",
                    "lat": gm.get("latitude"),
                    "lng": gm.get("longitude"),
                    "local_datetime": gm.get("local_datetime"),
                    "time_zone": "WIB",
                    "region_label": gm.get("kabupaten_kota") or gm.get("provinsi"),
                }
            )

    return events


def _load_snapshot_payloads() -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """Membaca snapshot analitik dan dashboard secara aman."""
    try:
        analytics_snapshot = load_snapshot_json("analytics_historical_sample.json")
        if not isinstance(analytics_snapshot, dict):
            analytics_snapshot = {}
    except FileNotFoundError:
        analytics_snapshot = {}

    try:
        dashboard_snapshot = load_snapshot_json("magma_dashboard_sample.json")
        if not isinstance(dashboard_snapshot, dict):
            dashboard_snapshot = {}
    except FileNotFoundError:
        dashboard_snapshot = {}

    return analytics_snapshot, dashboard_snapshot


def _normalize_snapshot_trends(
    raw_trends: Any,
    domain_filter: str = "all",
) -> List[MonthlyTrendPoint]:
    """Menormalisasi array tren bulanan dari snapshot pra-agregasi."""
    if not isinstance(raw_trends, list):
        return []

    normalized_filter = normalize_domain(domain_filter) if domain_filter != "all" else None
    points: List[MonthlyTrendPoint] = []
    for row in raw_trends:
        if not isinstance(row, dict) or not row.get("month"):
            continue
        v_count = int(row.get("volcano_eruptions", 0) or 0)
        e_count = int(row.get("earthquakes", 0) or 0)
        g_count = int(row.get("ground_movements", 0) or 0)
        if normalized_filter == "volcano_eruption":
            e_count, g_count = 0, 0
        elif normalized_filter == "earthquake":
            v_count, g_count = 0, 0
        elif normalized_filter == "ground_movement":
            v_count, e_count = 0, 0

        points.append(
            MonthlyTrendPoint(
                month=str(row["month"]),
                volcano_eruptions=v_count,
                earthquakes=e_count,
                ground_movements=g_count,
                total_events=v_count + e_count + g_count,
            )
        )

    points.sort(key=lambda item: item.month)
    return points


def _normalize_snapshot_clusters(
    raw_clusters: Any,
    domain_filter: str = "all",
) -> List[SpatialClusterItem]:
    """Menormalisasi daftar klaster spasial dari snapshot pra-agregasi."""
    if not isinstance(raw_clusters, list):
        return []

    normalized_filter = normalize_domain(domain_filter) if domain_filter != "all" else None
    items: List[SpatialClusterItem] = []
    for idx, row in enumerate(raw_clusters):
        if not isinstance(row, dict):
            continue
        dom = normalize_domain(row.get("domain"))
        coords = validate_coordinates(row.get("centroid_lat"), row.get("centroid_lng"))
        if dom is None or coords is None:
            continue
        if normalized_filter and dom != normalized_filter:
            continue
        items.append(
            SpatialClusterItem(
                cluster_id=int(row.get("cluster_id", idx)),
                domain=dom,
                region_label=str(row.get("region_label") or DOMAIN_DEFAULT_LABELS[dom]),
                centroid_lat=round(coords[0], 4),
                centroid_lng=round(coords[1], 4),
                event_count=max(0, int(row.get("event_count", 0) or 0)),
                source_kind="snapshot_summary",
            )
        )
    return items


def get_historical_analytics(
    domain_filter: str = "all",
    eps_km: float = DEFAULT_EPS_KM,
    min_samples: int = DEFAULT_MIN_SAMPLES,
) -> HistoricalPatternsResponse:
    """Menyusun respons lengkap analitik fakta historis dari snapshot mock."""
    settings = get_settings()
    data_source = "mock" if settings.DATA_MODE.lower() == "mock" else "mock"

    analytics_snapshot, dashboard_snapshot = _load_snapshot_payloads()
    raw_events = _extract_raw_events_from_snapshots(analytics_snapshot, dashboard_snapshot)
    raw_result = analyze_historical_events(
        raw_events,
        eps_km=eps_km,
        min_samples=min_samples,
        domain_filter=domain_filter,
    )

    snapshot_trends = _normalize_snapshot_trends(
        analytics_snapshot.get("historical_trends"),
        domain_filter=domain_filter,
    )
    snapshot_clusters = _normalize_snapshot_clusters(
        analytics_snapshot.get("spatial_clusters"),
        domain_filter=domain_filter,
    )

    # Jika event mentah cukup untuk menghasilkan klaster DBSCAN langsung dan tidak ada ringkasan pra-agregasi,
    # gunakan hasil DBSCAN mentah; jika snapshot hanya menyediakan ringkasan pra-agregasi, tampilkan secara jujur.
    use_computed = len(raw_result["spatial_clusters"]) > 0
    trends = raw_result["historical_trends"] if use_computed and not snapshot_trends else (
        snapshot_trends or raw_result["historical_trends"]
    )
    clusters = raw_result["spatial_clusters"] if use_computed else snapshot_clusters

    if use_computed:
        data_granularity = "raw_events"
        cluster_source = "computed_dbscan"
    elif snapshot_trends or snapshot_clusters:
        data_granularity = "snapshot_preaggregated"
        cluster_source = "snapshot_summary" if snapshot_clusters else "none"
    else:
        data_granularity = "empty"
        cluster_source = "none"

    months_covered = len(trends)
    has_recorded_data = months_covered > 0
    data_period = DataPeriodInfo(
        start_month=trends[0].month if trends else None,
        end_month=trends[-1].month if trends else None,
        months_covered=months_covered,
        has_recorded_data=has_recorded_data,
        is_short_coverage=months_covered < 12,
        period_note=_build_period_note(
            months_covered,
            has_recorded_data,
            is_preaggregated=(data_granularity == "snapshot_preaggregated"),
        ),
    )

    clustering_metadata = ClusteringMetadata(
        eps_km=eps_km,
        eps_radians=round(eps_km / EARTH_RADIUS_KM, 8),
        min_samples=min_samples,
        separated_by_domain=True,
        data_granularity=data_granularity,
        cluster_source=cluster_source,
    )

    return HistoricalPatternsResponse(
        success=True,
        data_source=data_source,
        disclaimer=HISTORICAL_DISCLAIMER_TEXT,
        disclaimer_text=HISTORICAL_DISCLAIMER_TEXT,
        data_period=data_period,
        summary=raw_result["summary"],
        clustering_metadata=clustering_metadata,
        dbscan_execution=raw_result["dbscan_execution"],
        historical_trends=trends,
        spatial_clusters=clusters,
        noise_events_summary=raw_result["noise_events_summary"],
    )


def get_historical_trends(
    domain_filter: str = "all",
    period_days: int = 90,
) -> HistoricalTrendsResponse:
    """Mengembalikan tren bulanan kejadian historis sesuai kontrak /api/analytics/historical-trends."""
    patterns = get_historical_analytics(domain_filter=domain_filter)
    trends = patterns.historical_trends

    if period_days > 0 and trends:
        approx_months = max(1, math.ceil(period_days / 30))
        if len(trends) > approx_months:
            trends = trends[-approx_months:]

    months_covered = len(trends)
    has_recorded_data = months_covered > 0
    period_info = DataPeriodInfo(
        start_month=trends[0].month if trends else None,
        end_month=trends[-1].month if trends else None,
        months_covered=months_covered,
        has_recorded_data=has_recorded_data,
        is_short_coverage=months_covered < 12,
        period_note=_build_period_note(
            months_covered,
            has_recorded_data,
            is_preaggregated=(patterns.clustering_metadata.data_granularity == "snapshot_preaggregated"),
        ),
    )

    return HistoricalTrendsResponse(
        success=True,
        data_source=patterns.data_source,
        disclaimer=HISTORICAL_DISCLAIMER_TEXT,
        disclaimer_text=HISTORICAL_DISCLAIMER_TEXT,
        domain_filter=domain_filter,
        period_days=period_days,
        data_period=period_info,
        historical_trends=trends,
    )


def get_spatial_clusters(
    domain_filter: str = "all",
    eps_km: float = DEFAULT_EPS_KM,
    min_samples: int = DEFAULT_MIN_SAMPLES,
) -> SpatialClustersResponse:
    """Mengembalikan klaster spasial historis sesuai kontrak /api/analytics/spatial-clusters."""
    patterns = get_historical_analytics(
        domain_filter=domain_filter,
        eps_km=eps_km,
        min_samples=min_samples,
    )
    return SpatialClustersResponse(
        success=True,
        data_source=patterns.data_source,
        disclaimer=HISTORICAL_DISCLAIMER_TEXT,
        disclaimer_text=HISTORICAL_DISCLAIMER_TEXT,
        domain_filter=domain_filter,
        clustering_metadata=patterns.clustering_metadata,
        dbscan_execution=patterns.dbscan_execution,
        spatial_clusters=patterns.spatial_clusters,
        noise_events_summary=patterns.noise_events_summary,
    )
