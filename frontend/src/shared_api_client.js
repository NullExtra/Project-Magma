/**
 * Client HTTP tipis untuk berkomunikasi dengan backend FastAPI GENTING.
 * Menyediakan fallback mock JSON snake_case sesuai docs/CONTRACTS.md agar
 * fitur frontend dapat berjalan paralel sebelum seluruh modul backend selesai.
 */

const RAW_API_BASE_URL =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000";

const API_ORIGIN_BASE = RAW_API_BASE_URL.replace(/\/api\/?$/, "").replace(
  /\/+$/,
  ""
);

const MOCK_FALLBACKS = {
  "/api/health": {
    success: true,
    data_mode: "mock",
    token_cached: false,
    sqlite_wal_ready: true,
    server_time_iso: "2026-12-11T15:00:00Z"
  },
  "/api/location-risk": {
    success: true,
    data_source: "mock",
    fetched_at_iso: "2026-12-11T15:00:00Z",
    coordinates: { lat: -7.542, lng: 110.446, elevation_m: 412.0 },
    administrative_area: { province: "JAWA TENGAH", city_regency: "MAGELANG" },
    official_hazard: {
      source_label: "Data Resmi PVMBG (Tidak Dimodifikasi)",
      volcano_krb: {
        volcano_name: "MERAPI",
        krb_level: 3,
        remark:
          "Sering terlanda aliran awan panas, aliran lava, guguran batu pijar, gas beracun, dan lontaran batu pijar."
      },
      volcano_advisory: {
        is_provisional: false,
        disclaimer_label: "Pemodelan / Prakiraan Awal (Bukan Zona KRB Resmi)",
        remark: null
      },
      ground_movement_zkgt: {
        level: "Tinggi",
        description:
          "Daerah yang mempunyai tingkat kerentanan tinggi untuk terkena gerakan tanah.",
        zone_name: "004"
      },
      earthquake_krb: {
        class_name: "Kawasan Rawan Bencana Gempabumi Rendah",
        mmi_description: "Skala intensitas V-VI MMI"
      },
      tsunami_krb: null
    },
    weather_context: {
      source_label: "Konteks Cuaca Open-Meteo (Terpisah dari Zona KRB/ZKGT)",
      rain_current_mm: 4.2,
      rain_24h_mm: 38.5,
      rain_72h_mm: 82.0,
      wind_speed_kmh: 14.5,
      wind_direction_deg: 245,
      wind_direction_label: "Barat Daya -> Timur Laut"
    }
  },
  "/api/offline-pack": {
    pack_id: "pack_-7.542_110.446",
    pack_hash: "9f8e7d6c5b4a3210",
    label: "Rumah Lereng Merapi (Sleman)",
    generated_at_iso: "2026-12-11T15:00:00Z",
    ttl_seconds: 7200,
    action_guide_60s: [
      "1. Jauhi zona bahaya resmi dan periksa arah angin.",
      "2. Matikan listrik/gas sebelum bergerak.",
      "3. Ikuti Kompas GPS ke titik kumpul aman terdekat."
    ]
  },
  "/api/family-forum/incidents": {
    success: true,
    unverified_disclaimer:
      "Laporan Warga (Belum Terverifikasi Petugas) — Terpisah dari Data Resmi PVMBG",
    incidents: []
  },
  "/api/analytics/historical-trends": {
    success: true,
    disclaimer:
      "Analisis statistik hanya mengolah riwayat kejadian historis PVMBG.",
    historical_trends: []
  }
};

function resolve_mock_fallback(endpoint_path) {
  const clean_path = endpoint_path.split("?")[0];
  return MOCK_FALLBACKS[clean_path] || { success: true, data_source: "mock" };
}

export function build_api_url(endpoint_path) {
  const normalized_path = endpoint_path.startsWith("/")
    ? endpoint_path
    : `/${endpoint_path}`;
  return `${API_ORIGIN_BASE}${normalized_path}`;
}

export async function api_get(endpoint_path, options = {}) {
  const { allow_mock_fallback = true, signal } = options;
  try {
    const response = await fetch(build_api_url(endpoint_path), {
      method: "GET",
      headers: { Accept: "application/json" },
      signal
    });
    if (!response.ok) {
      throw new Error(`HTTP_${response.status}`);
    }
    return await response.json();
  } catch (error) {
    if (allow_mock_fallback) {
      return resolve_mock_fallback(endpoint_path);
    }
    throw error;
  }
}

export async function api_post(endpoint_path, payload, options = {}) {
  const { allow_mock_fallback = false, signal } = options;
  try {
    const response = await fetch(build_api_url(endpoint_path), {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload),
      signal
    });
    if (!response.ok) {
      throw new Error(`HTTP_${response.status}`);
    }
    return await response.json();
  } catch (error) {
    if (allow_mock_fallback) {
      return resolve_mock_fallback(endpoint_path);
    }
    throw error;
  }
}

export function get_health_status() {
  return api_get("/api/health");
}

export function get_location_risk(lat, lng) {
  return api_get(`/api/location-risk?lat=${lat}&lng=${lng}`);
}
