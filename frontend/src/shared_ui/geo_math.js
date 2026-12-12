const EARTH_RADIUS_M = 6371000;
const COMPASS_LABELS = [
  "Utara",
  "Timur Laut",
  "Timur",
  "Tenggara",
  "Selatan",
  "Barat Daya",
  "Barat",
  "Barat Laut"
];

const to_rad = (deg) => (deg * Math.PI) / 180;

// Jarak garis lurus (Haversine) dalam meter.
export function distance_m(from_lat, from_lng, to_lat, to_lng) {
  const d_lat = to_rad(to_lat - from_lat);
  const d_lng = to_rad(to_lng - from_lng);
  const a =
    Math.sin(d_lat / 2) ** 2 +
    Math.cos(to_rad(from_lat)) * Math.cos(to_rad(to_lat)) * Math.sin(d_lng / 2) ** 2;
  return 2 * EARTH_RADIUS_M * Math.asin(Math.sqrt(a));
}

// Arah awal (0 = Utara, searah jarum jam) dalam derajat.
export function bearing_deg(from_lat, from_lng, to_lat, to_lng) {
  const y = Math.sin(to_rad(to_lng - from_lng)) * Math.cos(to_rad(to_lat));
  const x =
    Math.cos(to_rad(from_lat)) * Math.sin(to_rad(to_lat)) -
    Math.sin(to_rad(from_lat)) * Math.cos(to_rad(to_lat)) * Math.cos(to_rad(to_lng - from_lng));
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

export function compass_label(deg) {
  return COMPASS_LABELS[Math.round(deg / 45) % 8];
}

export function format_distance(meters) {
  if (meters < 1000) return `${Math.round(meters)} meter`;
  return `${(meters / 1000).toFixed(1).replace(".", ",")} km`;
}

export function is_valid_coordinate(lat, lng) {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    Math.abs(lat) <= 90 &&
    Math.abs(lng) <= 180
  );
}
