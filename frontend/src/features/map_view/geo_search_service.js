import { api_get } from "../../shared_api_client.js";
import {
  build_mock_evacuation_points,
  build_mock_location_risk,
  get_latest_offline_pack
} from "../offline_engine/index.js";

const MOCK_LOCATION_DIRECTORY = [
  {
    display_name: "Kecamatan Cangkringan, Kabupaten Sleman, DI Yogyakarta (Lereng Merapi)",
    lat: -7.542,
    lng: 110.446,
    label: "Cangkringan, Sleman"
  },
  {
    display_name: "Kaliurang, Pakem, Kabupaten Sleman, DI Yogyakarta",
    lat: -7.597,
    lng: 110.422,
    label: "Kaliurang, Sleman"
  },
  {
    display_name: "Kecamatan Pronojiwo, Kabupaten Lumajang, Jawa Timur (Lereng Semeru)",
    lat: -8.209,
    lng: 112.948,
    label: "Pronojiwo, Lumajang"
  },
  {
    display_name: "Pesisir Kota Padang, Sumatera Barat (Zona Pesisir Tsunami)",
    lat: -0.949,
    lng: 100.354,
    label: "Kota Padang"
  },
  {
    display_name: "Kecamatan Lembang, Kabupaten Bandung Barat, Jawa Barat",
    lat: -6.812,
    lng: 107.617,
    label: "Lembang, Bandung Barat"
  },
  {
    display_name: "Kota Palu, Sulawesi Tengah",
    lat: -0.892,
    lng: 119.871,
    label: "Kota Palu"
  }
];

export async function search_address_nominatim(raw_query) {
  const trimmed_query = String(raw_query || "").trim();
  if (trimmed_query.length < 3) {
    return {
      results: [],
      source: "validation",
      message_id: "Masukkan minimal 3 huruf nama desa, kecamatan, atau kota."
    };
  }

  const lower_query = trimmed_query.toLowerCase();
  const mock_matches = MOCK_LOCATION_DIRECTORY.filter((item) =>
    item.display_name.toLowerCase().includes(lower_query)
  );

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      results: mock_matches.length > 0 ? mock_matches : MOCK_LOCATION_DIRECTORY.slice(0, 3),
      source: "offline_directory",
      message_id: "Mode offline: menampilkan direktori lokasi cepat bawaan."
    };
  }

  try {
    const query_params = new URLSearchParams({ q: trimmed_query });
    const response = await api_get(`/api/geo/search?${query_params.toString()}`, {
      allow_mock_fallback: false
    });

    const raw_list = Array.isArray(response)
      ? response
      : Array.isArray(response?.results)
        ? response.results
        : Array.isArray(response?.data)
          ? response.data
          : [];

    if (raw_list.length > 0) {
      const normalized = raw_list.map((item) => ({
        display_name: item.display_name || item.label || item.name || trimmed_query,
        lat: Number(item.lat),
        lng: Number(item.lng ?? item.lon),
        label:
          item.label ||
          String(item.display_name || item.name || trimmed_query).split(",")[0]
      }));
      return {
        results: normalized,
        source: "backend_nominatim",
        message_id: `Ditemukan ${normalized.length} hasil pencarian alamat.`
      };
    }
  } catch {
    // Fallback ke direktori lokal bila backend belum berjalan
  }

  return {
    results: mock_matches.length > 0 ? mock_matches : MOCK_LOCATION_DIRECTORY.slice(0, 4),
    source: "mock_fallback",
    message_id:
      mock_matches.length > 0
        ? `Menampilkan ${mock_matches.length} lokasi cocok (mode mock).`
        : "Tidak ada kecocokan persis di mode mock; menampilkan lokasi referensi geohazard."
  };
}

export async function fetch_location_and_evacuation_data(
  lat,
  lng,
  hazard_type = "volcano"
) {
  const safe_lat = Number(lat);
  const safe_lng = Number(lng);

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    const latest_pack = await get_latest_offline_pack();
    if (latest_pack) {
      return {
        location_risk: latest_pack.location_risk || build_mock_location_risk(safe_lat, safe_lng),
        evacuation_data: {
          success: true,
          origin: {
            lat: latest_pack.lat,
            lng: latest_pack.lng,
            elevation_m: Number(latest_pack.location_risk?.coordinates?.elevation_m ?? 412.0)
          },
          points: latest_pack.evacuation_points || []
        },
        data_origin: "indexeddb_offline_pack"
      };
    }

    const fallback_risk = build_mock_location_risk(safe_lat, safe_lng);
    return {
      location_risk: fallback_risk,
      evacuation_data: build_mock_evacuation_points(
        safe_lat,
        safe_lng,
        fallback_risk.coordinates.elevation_m
      ),
      data_origin: "offline_mock_fallback"
    };
  }

  const risk_query = new URLSearchParams({
    lat: safe_lat.toFixed(5),
    lng: safe_lng.toFixed(5)
  });
  const evac_query = new URLSearchParams({
    lat: safe_lat.toFixed(5),
    lng: safe_lng.toFixed(5),
    radius_m: "4000",
    hazard_type
  });

  const [raw_risk, raw_evac] = await Promise.all([
    api_get(`/api/location-risk?${risk_query.toString()}`, {
      allow_mock_fallback: true
    }),
    api_get(`/api/geo/evacuation-points?${evac_query.toString()}`, {
      allow_mock_fallback: false
    }).catch(() => null)
  ]);

  const location_risk =
    raw_risk && raw_risk.official_hazard
      ? {
          ...raw_risk,
          coordinates: {
            lat: Number(raw_risk.coordinates?.lat ?? safe_lat),
            lng: Number(raw_risk.coordinates?.lng ?? safe_lng),
            elevation_m: Number(raw_risk.coordinates?.elevation_m ?? 412.0)
          }
        }
      : build_mock_location_risk(safe_lat, safe_lng);

  const origin_elev = Number(location_risk.coordinates?.elevation_m ?? 412.0);
  const evacuation_data =
    raw_evac && Array.isArray(raw_evac.points) && raw_evac.points.length > 0
      ? raw_evac
      : build_mock_evacuation_points(safe_lat, safe_lng, origin_elev);

  return {
    location_risk,
    evacuation_data,
    data_origin: raw_evac?.points ? "backend_api" : "mock_fallback"
  };
}
