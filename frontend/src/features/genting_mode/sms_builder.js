const SMS_MAX_CHARS = 160;

// Teks SMS darurat ASCII pendek agar muat 1 SMS (160 karakter) di jaringan 2G.
export function build_emergency_sms({ lat, lng, elevation_m, hazard_text, destination_name }) {
  const parts = [`DARURAT GENTING: Posisi ${lat.toFixed(5)},${lng.toFixed(5)}`];
  if (elevation_m != null) parts[0] += ` (elev ${Math.round(elevation_m)}m)`;
  if (hazard_text) parts.push(`Area ${hazard_text}`);
  if (destination_name) parts.push(`Menuju ${destination_name}`);
  parts.push("Butuh bantuan/info.");
  const text = parts.join(". ").replace(/[^\x20-\x7E]/g, "");
  return text.length > SMS_MAX_CHARS ? text.slice(0, SMS_MAX_CHARS) : text;
}

export function build_sms_uri(body_text) {
  return `sms:?body=${encodeURIComponent(body_text)}`;
}
