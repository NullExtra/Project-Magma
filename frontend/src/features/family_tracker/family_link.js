import { api_get } from "../../shared_api_client.js";
import { get_offline_db, save_offline_pack } from "../../shared_ui/offline_db.js";
import { is_valid_coordinate } from "../../shared_ui/geo_math.js";

export const FAMILY_SLOTS = [
  { slot_id: "parents_home", default_label: "Rumah Orang Tua" },
  { slot_id: "my_location", default_label: "Lokasi Saya" },
  { slot_id: "destination", default_label: "Tujuan" }
];

const MAX_LABEL_LENGTH = 60;

export function clean_label(raw_label, fallback_label) {
  const label = String(raw_label ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .trim()
    .slice(0, MAX_LABEL_LENGTH);
  return label || fallback_label;
}

export function build_family_link({ lat, lng, label }) {
  const link_url = new URL(window.location.pathname, window.location.origin);
  link_url.searchParams.set("family_lat", lat.toFixed(5));
  link_url.searchParams.set("family_lon", lng.toFixed(5));
  link_url.searchParams.set("label", label);
  return link_url.toString();
}

// Parameter URL berasal dari luar aplikasi, jadi divalidasi ketat sebelum dipakai.
export function parse_family_link(search_text) {
  const params = new URLSearchParams(search_text);
  const raw_lat = params.get("family_lat")?.trim();
  const raw_lng = params.get("family_lon")?.trim();
  if (!raw_lat || !raw_lng) return null;
  const lat = Number(raw_lat);
  const lng = Number(raw_lng);
  if (!is_valid_coordinate(lat, lng)) return null;
  return { lat, lng, label: clean_label(params.get("label"), "Rumah Kita") };
}

export function clear_family_link_params() {
  window.history.replaceState(null, "", window.location.pathname);
}

export async function list_family_locations() {
  try {
    const db = await get_offline_db();
    return await db.getAll("family_locations");
  } catch {
    return [];
  }
}

export async function save_family_location(location_record) {
  const db = await get_offline_db();
  await db.put("family_locations", location_record);
}

// Simpan titik + coba unduh paket offline-nya. Bila server tak terjangkau,
// titik tetap tersimpan dan paket bisa diunduh ulang nanti.
export async function save_location_with_pack({ slot_id, lat, lng, label }) {
  const db = await get_offline_db();
  const existing = await db.get("family_locations", slot_id);
  await save_family_location({
    slot_id,
    lat,
    lng,
    label,
    last_risk_summary: existing?.last_risk_summary || null
  });
  try {
    const query = `lat=${lat}&lng=${lng}&label=${encodeURIComponent(label)}`;
    const pack = await api_get(`/api/offline-pack?${query}`, { allow_mock_fallback: false });
    if (!pack?.pack_id) return false;
    await save_offline_pack(pack, "manual");
    return true;
  } catch {
    return false;
  }
}
