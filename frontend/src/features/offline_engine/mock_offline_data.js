function round_coord(value, decimals = 3) {
  const factor = 10 ** decimals;
  return Math.round(Number(value) * factor) / factor;
}

function build_simple_hash(input_text) {
  let hash_a = 0x811c9dc5;
  let hash_b = 0x9e3779b9;
  for (let i = 0; i < input_text.length; i += 1) {
    const code = input_text.charCodeAt(i);
    hash_a = Math.imul(hash_a ^ code, 0x01000193) >>> 0;
    hash_b = Math.imul(hash_b ^ (code + i), 0x85ebca6b) >>> 0;
  }
  return `${hash_a.toString(16).padStart(8, "0")}${hash_b.toString(16).padStart(8, "0")}`;
}

export function calculate_haversine_m(lat_1, lng_1, lat_2, lng_2) {
  const earth_radius_m = 6371000;
  const to_rad = (deg) => (deg * Math.PI) / 180;
  const d_lat = to_rad(lat_2 - lat_1);
  const d_lng = to_rad(lng_2 - lng_1);
  const sin_lat = Math.sin(d_lat / 2);
  const sin_lng = Math.sin(d_lng / 2);
  const h =
    sin_lat * sin_lat +
    Math.cos(to_rad(lat_1)) * Math.cos(to_rad(lat_2)) * sin_lng * sin_lng;
  const c = 2 * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h));
  return Math.round(earth_radius_m * c);
}

function estimate_golden_minutes(distance_m, elevation_delta_m) {
  const ascent_penalty_min = elevation_delta_m > 0 ? elevation_delta_m / 10 : 0;
  const fast_adult = Math.max(
    4,
    Math.round((distance_m / 1000 / 4.6) * 60 + ascent_penalty_min)
  );
  const with_elderly_child = Math.max(
    6,
    Math.round(fast_adult * 1.52 + (elevation_delta_m > 0 ? 4 : 0))
  );
  const night_mode = Math.max(8, Math.round(fast_adult * 1.72 + 5));
  return {
    fast_adult,
    with_elderly_child,
    night_mode
  };
}

function interpolate_route_coords(origin_lat, origin_lng, target_lat, target_lng) {
  const steps = 4;
  const coordinates = [];
  for (let i = 0; i <= steps; i += 1) {
    const t = i / steps;
    const bend = Math.sin(t * Math.PI) * 0.0018;
    const lat = round_coord(origin_lat + (target_lat - origin_lat) * t + bend * 0.5, 5);
    const lng = round_coord(origin_lng + (target_lng - origin_lng) * t - bend, 5);
    coordinates.push([lng, lat]);
  }
  return coordinates;
}

function build_elevation_samples(origin_elev, target_elev) {
  const samples = [];
  for (let i = 0; i <= 4; i += 1) {
    const t = i / 4;
    const value = origin_elev + (target_elev - origin_elev) * t;
    samples.push(Math.round(value * 10) / 10);
  }
  return samples;
}

export function build_mock_evacuation_points(lat = -7.542, lng = 110.446, origin_elevation_m = 412.0) {
  const base_lat = Number(lat);
  const base_lng = Number(lng);
  const is_merapi_area =
    Math.abs(base_lat - -7.542) < 0.2 && Math.abs(base_lng - 110.446) < 0.2;

  const raw_targets = is_merapi_area
    ? [
        {
          point_id: "osm_node_cangkringan_01",
          name: "Lapangan & Posko Pengungsian Glagaharjo",
          category: "safe_point",
          lat: -7.562,
          lng: 110.461,
          elevation_m: 468.0,
          routing_source: "osrm"
        },
        {
          point_id: "osm_node_puskesmas_02",
          name: "Puskesmas Cangkringan (Faskes Siaga)",
          category: "health_facility",
          lat: -7.596,
          lng: 110.449,
          elevation_m: 356.0,
          routing_source: "osrm"
        },
        {
          point_id: "osm_node_masjid_03",
          name: "Masjid Besar & SD Negeri Umbulharjo (Titik Kumpul)",
          category: "safe_point",
          lat: -7.575,
          lng: 110.427,
          elevation_m: 438.0,
          routing_source: "compass_fallback"
        }
      ]
    : [
        {
          point_id: `osm_safe_${round_coord(base_lat, 3)}_1`,
          name: "Titik Kumpul Dataran Tinggi / Lapangan Desa",
          category: "safe_point",
          lat: round_coord(base_lat + 0.015, 5),
          lng: round_coord(base_lng + 0.014, 5),
          elevation_m: Math.round((origin_elevation_m + 54) * 10) / 10,
          routing_source: "osrm"
        },
        {
          point_id: `osm_med_${round_coord(base_lat, 3)}_2`,
          name: "Puskesmas / RS Rujukan Terdekat",
          category: "health_facility",
          lat: round_coord(base_lat - 0.019, 5),
          lng: round_coord(base_lng + 0.011, 5),
          elevation_m: Math.round((origin_elevation_m + 18) * 10) / 10,
          routing_source: "osrm"
        },
        {
          point_id: `osm_shelter_${round_coord(base_lat, 3)}_3`,
          name: "Masjid / Sekolah Dasar Titik Kumpul Aman",
          category: "safe_point",
          lat: round_coord(base_lat + 0.011, 5),
          lng: round_coord(base_lng - 0.017, 5),
          elevation_m: Math.round((origin_elevation_m - 12) * 10) / 10,
          routing_source: "compass_fallback"
        }
      ];

  const points = raw_targets.map((target) => {
    const distance_m = calculate_haversine_m(base_lat, base_lng, target.lat, target.lng);
    const elevation_delta_m = Math.round((target.elevation_m - origin_elevation_m) * 10) / 10;
    const route_coordinates =
      target.routing_source === "compass_fallback"
        ? [
            [base_lng, base_lat],
            [target.lng, target.lat]
          ]
        : interpolate_route_coords(base_lat, base_lng, target.lat, target.lng);

    return {
      ...target,
      distance_m,
      elevation_delta_m,
      is_higher_ground: elevation_delta_m > 0,
      route_geojson: {
        type: "LineString",
        coordinates: route_coordinates
      },
      golden_time_minutes: estimate_golden_minutes(distance_m, elevation_delta_m),
      elevation_profile_samples: build_elevation_samples(origin_elevation_m, target.elevation_m)
    };
  });

  return {
    success: true,
    origin: {
      lat: base_lat,
      lng: base_lng,
      elevation_m: origin_elevation_m
    },
    points
  };
}

export function build_mock_location_risk(lat = -7.542, lng = 110.446) {
  const base_lat = Number(lat);
  const base_lng = Number(lng);
  const is_coastal_padang = Math.abs(base_lat - -0.949) < 0.3 && Math.abs(base_lng - 100.354) < 0.3;
  const elevation_m = is_coastal_padang ? 6.0 : 412.0;

  return {
    success: true,
    data_source: "mock",
    fetched_at_iso: new Date().toISOString(),
    coordinates: {
      lat: base_lat,
      lng: base_lng,
      elevation_m
    },
    administrative_area: is_coastal_padang
      ? { province: "SUMATERA BARAT", city_regency: "KOTA PADANG" }
      : { province: "DI YOGYAKARTA / JAWA TENGAH", city_regency: "SLEMAN / MAGELANG" },
    official_hazard: {
      source_label: "Data Resmi PVMBG (Tidak Dimodifikasi)",
      volcano_krb: is_coastal_padang
        ? null
        : {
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
        level: is_coastal_padang ? "Menengah" : "Tinggi",
        description:
          "Daerah dengan kerentanan gerakan tanah terutama saat curah hujan tinggi atau guncangan gempa.",
        zone_name: is_coastal_padang ? "002" : "004"
      },
      earthquake_krb: {
        class_name: is_coastal_padang
          ? "Kawasan Rawan Bencana Gempabumi Tinggi"
          : "Kawasan Rawan Bencana Gempabumi Menengah",
        mmi_description: is_coastal_padang
          ? "Skala intensitas VII-VIII MMI"
          : "Skala intensitas V-VI MMI"
      },
      tsunami_krb: is_coastal_padang
        ? {
            class_name: "Kawasan Rawan Bencana Tsunami Tinggi",
            remark: "Segera evakuasi vertikal atau menuju dataran lebih tinggi bila gempa kuat."
          }
        : null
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
  };
}

export function normalize_offline_pack_payload(
  raw_pack,
  { lat, lng, label, location_risk_override = null, evacuation_points_override = null }
) {
  const safe_lat = round_coord(lat ?? raw_pack?.location_risk?.coordinates?.lat ?? -7.542, 4);
  const safe_lng = round_coord(lng ?? raw_pack?.location_risk?.coordinates?.lng ?? 110.446, 4);
  const resolved_risk =
    location_risk_override ||
    raw_pack?.location_risk ||
    build_mock_location_risk(safe_lat, safe_lng);

  const origin_elev = Number(resolved_risk?.coordinates?.elevation_m ?? 412.0);
  const resolved_evacuation_points =
    Array.isArray(evacuation_points_override) && evacuation_points_override.length > 0
      ? evacuation_points_override.slice(0, 3)
      : Array.isArray(raw_pack?.evacuation_points) && raw_pack.evacuation_points.length > 0
        ? raw_pack.evacuation_points.slice(0, 3)
        : build_mock_evacuation_points(safe_lat, safe_lng, origin_elev).points;

  const resolved_label =
    label || raw_pack?.label || `Wilayah ${safe_lat.toFixed(3)}, ${safe_lng.toFixed(3)}`;

  const pack_id = raw_pack?.pack_id || `pack_${safe_lat.toFixed(3)}_${safe_lng.toFixed(3)}`;
  const generated_at_iso = raw_pack?.generated_at_iso || new Date().toISOString();

  const volcano_text = resolved_risk?.official_hazard?.volcano_krb
    ? `KRB-${resolved_risk.official_hazard.volcano_krb.krb_level} ${resolved_risk.official_hazard.volcano_krb.volcano_name}`
    : "Pantau Zona Bahaya PVMBG";

  const hash_seed = JSON.stringify({
    pack_id,
    safe_lat,
    safe_lng,
    krb: volcano_text,
    points: resolved_evacuation_points.map((p) => p.point_id)
  });

  return {
    pack_id,
    pack_hash: raw_pack?.pack_hash || build_simple_hash(hash_seed),
    label: resolved_label,
    lat: safe_lat,
    lng: safe_lng,
    generated_at_iso,
    ttl_seconds: Number(raw_pack?.ttl_seconds || 7200),
    location_risk: resolved_risk,
    latest_alerts: raw_pack?.latest_alerts || {
      var_summary: [
        {
          volcano_name: "Merapi",
          status_level: 3,
          status_label: "Level III (Siaga)",
          activity_level: "Level III (Siaga)",
          reported_at: generated_at_iso
        }
      ],
      ven_latest: {
        volcano_name: "Semeru",
        local_datetime: "2026-12-11 11:20 WIB",
        summary: "Teramati letusan abu vulkanik mengarah ke timur laut."
      },
      cap_entries: [
        {
          title: "VONA ORANGE — Pemantauan Aktivitas Gunung Api",
          updated_iso: generated_at_iso
        }
      ]
    },
    evacuation_points: resolved_evacuation_points,
    action_guide_60s:
      Array.isArray(raw_pack?.action_guide_60s) && raw_pack.action_guide_60s.length > 0
        ? raw_pack.action_guide_60s
        : [
            "1. Jauhi zona bahaya resmi PVMBG dan periksa arah angin pembawa abu.",
            "2. Matikan listrik/gas sebelum keluar rumah dan bawa tas siaga.",
            "3. Ikuti Kompas GPS Offline menuju titik kumpul/faskes terdekat."
          ],
    emergency_sms_template:
      raw_pack?.emergency_sms_template ||
      `DARURAT GENTING: Posisi saya ${safe_lat.toFixed(4)}, ${safe_lng.toFixed(4)} (elev ${origin_elev}m). Status ${volcano_text}. Butuh bantuan/info.`
  };
}
