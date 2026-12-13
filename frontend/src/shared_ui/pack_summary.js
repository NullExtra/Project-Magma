// Merangkum paket offline menjadi teks awam. Nilai resmi PVMBG hanya dibaca apa adanya, tidak diubah.

export function describe_official_hazard(official_hazard) {
  if (!official_hazard) return [];
  const lines = [];
  const { volcano_krb, volcano_advisory, ground_movement_zkgt, earthquake_krb, tsunami_krb } =
    official_hazard;
  if (volcano_krb) {
    lines.push(`KRB ${volcano_krb.krb_level} Gunung ${volcano_krb.volcano_name}`);
  }
  if (volcano_advisory?.is_provisional && volcano_advisory.remark) {
    lines.push(`${volcano_advisory.disclaimer_label}: ${volcano_advisory.remark}`);
  }
  if (ground_movement_zkgt) {
    lines.push(`Kerentanan Gerakan Tanah ${ground_movement_zkgt.level}`);
  }
  if (earthquake_krb) lines.push(earthquake_krb.class_name);
  if (tsunami_krb) lines.push(tsunami_krb.class_name || "Kawasan Rawan Tsunami");
  return lines;
}

export function describe_weather(weather_context) {
  if (!weather_context) return null;
  return `Hujan 24 jam ${weather_context.rain_24h_mm} mm, angin ${weather_context.wind_speed_kmh} km/jam arah ${weather_context.wind_direction_label}`;
}

const VOLCANO_LEVEL_LABELS = {
  1: "Level I (Normal)",
  2: "Level II (Waspada)",
  3: "Level III (Siaga)",
  4: "Level IV (Awas)"
};

export function normalize_volcano_status(raw_status) {
  if (!raw_status || typeof raw_status !== "object") return null;
  const level_num = Number(raw_status.status_level);
  const resolved_label =
    raw_status.status_label ||
    raw_status.activity_level ||
    VOLCANO_LEVEL_LABELS[level_num] ||
    "Status Resmi PVMBG";

  return {
    ...raw_status,
    volcano_name: raw_status.volcano_name || "Gunung Api",
    status_label: resolved_label
  };
}

export function summarize_pack(pack) {
  const location_risk = pack?.location_risk || {};
  const coordinates = location_risk.coordinates || {};
  const area = location_risk.administrative_area || {};
  const volcano_status = normalize_volcano_status(pack?.latest_alerts?.var_summary?.[0] || null);
  const nearest_point = pack?.evacuation_points?.[0] || null;
  const elevation_delta_m =
    nearest_point && coordinates.elevation_m != null
      ? Math.round(nearest_point.elevation_m - coordinates.elevation_m)
      : null;

  return {
    label: pack?.label || "Lokasi tersimpan",
    area_label: [area.city_regency, area.province].filter(Boolean).join(", "),
    lat: coordinates.lat,
    lng: coordinates.lng,
    elevation_m: coordinates.elevation_m,
    hazard_lines: describe_official_hazard(location_risk.official_hazard),
    hazard_source_label: location_risk.official_hazard?.source_label || "Data Resmi PVMBG",
    volcano_status,
    evacuation_points: pack?.evacuation_points || [],
    nearest_point,
    elevation_delta_m,
    weather_text: describe_weather(location_risk.weather_context),
    weather_source_label: location_risk.weather_context?.source_label || null,
    action_steps: (pack?.action_guide_60s || []).slice(0, 3),
    generated_at_iso: pack?.generated_at_iso || null
  };
}

export function describe_elevation_delta(delta_m) {
  if (delta_m == null) return "";
  if (delta_m > 0) return `${delta_m} m lebih tinggi`;
  if (delta_m < 0) return `${Math.abs(delta_m)} m lebih rendah`;
  return "sama tinggi";
}
