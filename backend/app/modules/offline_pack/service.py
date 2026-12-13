"""Layanan penyusun paket offline ringan (< 2 MB, tanpa tile WMS) dan hash Wi-Fi."""

import hashlib
import json
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional

from app.core.config import get_settings
from app.modules.external_geo.service import (
    build_evacuation_points_plan,
    fetch_open_meteo_elevation,
    fetch_open_meteo_weather,
)
from app.modules.magma.service import (
    fetch_magma_resource,
    fetch_my_location_official,
    validate_indonesia_coordinates,
)

MAX_OFFLINE_PACK_BYTES = 2 * 1024 * 1024


def compute_pack_hash(content_payload: Dict[str, Any]) -> str:
    """Menghitung hash deterministik 16-karakter dari isi paket (mengabaikan timestamp)."""
    stable_dict = {
        "location_risk": content_payload.get("location_risk"),
        "latest_alerts": content_payload.get("latest_alerts"),
        "evacuation_points": content_payload.get("evacuation_points"),
        "action_guide_60s": content_payload.get("action_guide_60s"),
    }
    serialized = json.dumps(stable_dict, sort_keys=True, ensure_ascii=False)
    return hashlib.sha256(serialized.encode("utf-8")).hexdigest()[:16]


def build_action_guide_60s(
    official_hazard: Dict[str, Any],
    evacuation_points: List[Dict[str, Any]],
) -> List[str]:
    """Menghasilkan 3 langkah aksi darurat bebas jargon geologi berdasarkan zona resmi."""
    first_point = evacuation_points[0]["name"] if evacuation_points else "titik aman terdekat"
    if official_hazard.get("tsunami_krb"):
        return [
            "1. Gempa kuat/lama di pesisir = segera menjauh dari pantai tanpa menunggu sirine.",
            "2. Tinggalkan kendaraan bila macet; berjalan cepat menuju dataran lebih tinggi.",
            f"3. Ikuti Kompas GPS ke {first_point} dan tetap di zona tinggi sampai aman.",
        ]
    if official_hazard.get("volcano_krb"):
        return [
            "1. Pakai masker & kacamata pelindung bila hujan abu; cek arah angin di peta.",
            "2. Matikan kompor, gas, dan sekring listrik rumah sebelum mengungsi.",
            f"3. Ikuti Kompas GPS ke {first_point} dan jauhi alur sungai dari puncak.",
        ]
    return [
        "1. Periksa retakan tanah/dinding rumah bila hujan lebat berlangsung > 2 jam.",
        "2. Matikan aliran listrik & gas sebelum meninggalkan bangunan yang berisiko.",
        f"3. Ikuti Kompas GPS ke {first_point} melalui jalur aman yang tersedia.",
    ]


def build_emergency_sms_template(
    lat: float,
    lng: float,
    elevation_m: Optional[float],
    official_hazard: Dict[str, Any],
    evacuation_points: List[Dict[str, Any]],
) -> str:
    """Menyusun template SMS 2G singkat (< 160 karakter jika memungkinkan)."""
    elev_text = f"{int(round(elevation_m))}m" if elevation_m is not None else "-"
    volcano = official_hazard.get("volcano_krb")
    hazard_note = (
        f"KRB-{volcano.get('krb_level')} {volcano.get('volcano_name')}"
        if isinstance(volcano, dict)
        else "Siaga Geologi"
    )
    target = evacuation_points[0]["name"][:35] if evacuation_points else "Titik Aman"
    return (
        f"DARURAT GENTING: Posisi {round(lat, 4)},{round(lng, 4)} (elev {elev_text}). "
        f"{hazard_note}. Menuju {target}."
    )


async def build_offline_survival_pack(
    lat: float,
    lng: float,
    label: Optional[str] = None,
    radius_m: int = 4000,
) -> Dict[str, Any]:
    """Mengemas status resmi PVMBG, cuaca terpisah, alert, rute, dan Golden Time < 2 MB."""
    validate_indonesia_coordinates(lat, lng)
    settings = get_settings()

    hazard_data, h_src, _h_age = await fetch_my_location_official(lat, lng)
    weather_data, w_src, _w_age = await fetch_open_meteo_weather(lat, lng)
    elevations, e_src, _e_age = await fetch_open_meteo_elevation([(lat, lng)])
    origin_elev = elevations[0] if elevations else None

    var_raw, _v_src, _v_age = await fetch_magma_resource(
        mock_key="volcano_var",
        upstream_path="/api/v2/volcano/var",
        ttl_seconds=1200,
    )
    ven_raw, _vn_src, _vn_age = await fetch_magma_resource(
        mock_key="volcano_ven_latest",
        upstream_path="/api/v2/volcano/ven/latest",
        ttl_seconds=900,
    )
    cap_raw, _c_src, _c_age = await fetch_magma_resource(
        mock_key="cap_feed",
        upstream_path="/api/public/cap/feed",
        ttl_seconds=900,
        requires_auth=False,
        is_xml=True,
    )

    status_label_map = {
        1: "Level I (Normal)",
        2: "Level II (Waspada)",
        3: "Level III (Siaga)",
        4: "Level IV (Awas)",
    }
    var_items = var_raw if isinstance(var_raw, list) else []
    var_summary = [
        {
            "volcano_code": (item.get("gunung_api") or {}).get("code"),
            "volcano_name": (item.get("gunung_api") or {}).get("nama"),
            "status_level": (item.get("gunung_api") or {}).get("status"),
            "status_label": status_label_map.get(
                (item.get("gunung_api") or {}).get("status"),
                "Status Resmi PVMBG",
            ),
            "recommendation": (item.get("laporan_terakhir") or {}).get("rekomendasi"),
        }
        for item in var_items[:5]
    ]
    ven_latest = ven_raw.get("data") if isinstance(ven_raw, dict) else {}
    cap_entries = (cap_raw.get("entries") or [])[:5] if isinstance(cap_raw, dict) else []

    volcano_krb = hazard_data["official_hazard"].get("volcano_krb")
    hazard_type = (
        "volcano"
        if volcano_krb
        else ("tsunami" if hazard_data["official_hazard"].get("tsunami_krb") else "landslide")
    )
    evac_plan, ev_src = await build_evacuation_points_plan(
        lat=lat,
        lng=lng,
        radius_m=radius_m,
        hazard_type=hazard_type,
        max_points=3,
    )
    evacuation_points = evac_plan["points"][:3]

    location_risk_block = {
        "coordinates": {"lat": lat, "lng": lng, "elevation_m": origin_elev},
        "administrative_area": hazard_data["administrative_area"],
        "official_hazard": hazard_data["official_hazard"],
        "weather_context": weather_data,
    }
    latest_alerts_block = {
        "var_summary": var_summary,
        "ven_latest": ven_latest,
        "cap_entries": cap_entries,
    }
    action_guide = build_action_guide_60s(hazard_data["official_hazard"], evacuation_points)
    sms_template = build_emergency_sms_template(
        lat, lng, origin_elev, hazard_data["official_hazard"], evacuation_points
    )

    now_iso = datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
    area = hazard_data["administrative_area"]
    default_label = (
        f"{area.get('city_regency') or 'Wilayah'}, {area.get('province') or 'Indonesia'}".strip(", ")
    )
    pack = {
        "pack_id": f"pack_{round(lat, 3)}_{round(lng, 3)}",
        "pack_hash": "",
        "label": (label or default_label or "Wilayah Saya").strip(),
        "generated_at_iso": now_iso,
        "updated_at": now_iso,
        "ttl_seconds": settings.OFFLINE_PACK_TTL_SECONDS,
        "source_status": {
            "official_hazard": h_src,
            "weather": w_src,
            "elevation": e_src,
            "evacuation_points": ev_src,
            "routing_sources": [
                pt.get("source_status") or pt.get("routing_source", "mock")
                for pt in evacuation_points
            ],
        },
        "location_risk": location_risk_block,
        "latest_alerts": latest_alerts_block,
        "evacuation_points": evacuation_points,
        "action_guide_60s": action_guide,
        "emergency_sms_template": sms_template,
    }
    pack["pack_hash"] = compute_pack_hash(pack)
    encoded_size = len(json.dumps(pack, ensure_ascii=False).encode("utf-8"))
    if encoded_size >= MAX_OFFLINE_PACK_BYTES:
        raise ValueError("Ukuran paket offline melebihi batas 2 MB.")
    pack["pack_size_bytes"] = encoded_size
    return pack
