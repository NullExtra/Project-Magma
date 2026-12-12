import { api_get } from "../../shared_api_client.js";
import {
  save_offline_pack,
  save_location_slot,
  get_latest_offline_pack,
  normalize_epoch_seconds
} from "./offline_db.js";
import { normalize_offline_pack_payload } from "./mock_offline_data.js";

export async function download_and_save_offline_pack({
  lat,
  lng,
  label,
  sync_source = "manual",
  location_risk_override = null,
  evacuation_points_override = null
}) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    throw new Error("OFFLINE_CANNOT_DOWNLOAD_NEW_PACK");
  }

  const query_params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    label: label || "Wilayah Aktif"
  });

  const raw_response = await api_get(`/api/offline-pack?${query_params.toString()}`, {
    allow_mock_fallback: true
  });

  const normalized_pack = normalize_offline_pack_payload(raw_response, {
    lat,
    lng,
    label,
    location_risk_override,
    evacuation_points_override
  });

  const saved_pack = await save_offline_pack(normalized_pack, sync_source);

  const krb_info = saved_pack.location_risk?.official_hazard?.volcano_krb;
  const zkgt_info = saved_pack.location_risk?.official_hazard?.ground_movement_zkgt;
  const risk_summary = krb_info
    ? `KRB-${krb_info.krb_level} ${krb_info.volcano_name}`
    : zkgt_info
      ? `ZKGT ${zkgt_info.level}`
      : "Tersimpan Offline";

  await save_location_slot({
    slot_id: "my_location",
    lat: saved_pack.lat,
    lng: saved_pack.lng,
    label: saved_pack.label,
    last_risk_summary: risk_summary
  });

  return saved_pack;
}

export async function check_offline_pack_update({ lat, lng, current_hash }) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      has_update: false,
      latest_pack_hash: current_hash,
      recommended_min_refresh_seconds: 3600,
      source: "offline"
    };
  }

  const query_params = new URLSearchParams({
    lat: String(lat),
    lng: String(lng),
    current_hash: String(current_hash || "")
  });

  try {
    const check_res = await api_get(`/api/offline-pack/check?${query_params.toString()}`, {
      allow_mock_fallback: false
    });
    return {
      has_update: Boolean(check_res.has_update),
      latest_pack_hash: check_res.latest_pack_hash || current_hash,
      recommended_min_refresh_seconds: Number(
        check_res.recommended_min_refresh_seconds || 3600
      ),
      source: "backend"
    };
  } catch {
    const latest_local = await get_latest_offline_pack();
    const age_seconds = latest_local
      ? Math.max(
          0,
          Math.floor(Date.now() / 1000) -
            normalize_epoch_seconds(latest_local.fetched_at_epoch)
        )
      : Number.POSITIVE_INFINITY;
    const ttl_seconds = Math.max(latest_local?.ttl_seconds || 7200, 3600);

    return {
      has_update: age_seconds >= ttl_seconds,
      latest_pack_hash: current_hash,
      recommended_min_refresh_seconds: ttl_seconds,
      source: "mock_ttl_fallback"
    };
  }
}
