// Salinan backend/snapshots/offline_pack_sample.json sebagai cadangan saat belum ada paket offline tersimpan.
export const MOCK_OFFLINE_PACK = {
  "pack_id": "pack_-7.542_110.446",
  "pack_hash": "9f8e7d6c5b4a3210",
  "label": "Rumah Lereng Merapi (Sleman)",
  "generated_at_iso": "2026-12-11T15:00:00Z",
  "ttl_seconds": 7200,
  "location_risk": {
    "coordinates": {
      "lat": -7.542,
      "lng": 110.446,
      "elevation_m": 412.0
    },
    "administrative_area": {
      "province": "JAWA TENGAH",
      "city_regency": "MAGELANG"
    },
    "official_hazard": {
      "source_label": "Data Resmi PVMBG (Tidak Dimodifikasi)",
      "volcano_krb": {
        "volcano_name": "MERAPI",
        "krb_level": 3,
        "remark": "Sering terlanda aliran awan panas, aliran lava, guguran batu pijar, gas beracun, dan lontaran batu pijar."
      },
      "volcano_advisory": {
        "is_provisional": false,
        "disclaimer_label": "Pemodelan / Prakiraan Awal (Bukan Zona KRB Resmi)",
        "remark": null
      },
      "ground_movement_zkgt": {
        "level": "Tinggi",
        "description": "Daerah yang mempunyai tingkat kerentanan tinggi untuk terkena gerakan tanah.",
        "zone_name": "004"
      },
      "earthquake_krb": {
        "class_name": "Kawasan Rawan Bencana Gempabumi Rendah",
        "mmi_description": "Skala intensitas V-VI MMI"
      },
      "tsunami_krb": null
    },
    "weather_context": {
      "source_label": "Konteks Cuaca Open-Meteo (Terpisah dari Zona KRB/ZKGT)",
      "rain_current_mm": 4.2,
      "rain_24h_mm": 38.5,
      "rain_72h_mm": 82.0,
      "wind_speed_kmh": 14.5,
      "wind_direction_deg": 245,
      "wind_direction_label": "Barat Daya -> Timur Laut"
    }
  },
  "latest_alerts": {
    "var_summary": [
      {
        "volcano_code": "MER",
        "volcano_name": "Merapi",
        "status_level": 3,
        "status_label": "Level III (Siaga)",
        "recommendation": "Masyarakat agar menjauhi daerah bahaya yang direkomendasikan PVMBG dan waspada bahaya lahar saat hujan."
      }
    ],
    "ven_latest": {
      "id": "1ab9e0cb-575f-490c-b082-2aa1954d4554",
      "code_ga": "SMR",
      "nama_gunung_api": "Semeru",
      "local_datetime": "2026-12-05 12:39:00",
      "tingkat_aktivitas": "Level III (Siaga)"
    },
    "cap_entries": [
      {
        "entry_id": "urn:magma:ven:1ab9e0cb-575f-490c-b082-2aa1954d4554",
        "title": "Semeru — Volcanic Eruption — Level III (Siaga)",
        "updated_iso": "2026-12-05T12:39:00+07:00"
      }
    ]
  },
  "evacuation_points": [
    {
      "point_id": "osm_node_9001",
      "name": "Lapangan & Balai Evakuasi Cangkringan",
      "category": "gathering_point",
      "lat": -7.651,
      "lng": 110.459,
      "elevation_m": 445.0,
      "is_higher_ground": true,
      "distance_m": 4200,
      "routing_source": "osrm",
      "route_geojson": {
        "type": "LineString",
        "coordinates": [
          [
            110.446,
            -7.542
          ],
          [
            110.451,
            -7.585
          ],
          [
            110.455,
            -7.621
          ],
          [
            110.459,
            -7.651
          ]
        ]
      },
      "golden_time_minutes": {
        "fast_adult": 48,
        "with_elderly_child": 76,
        "night_mode": 88
      }
    }
  ],
  "action_guide_60s": [
    "1. Pakai masker & kacamata pelindung jika ada hujan abu; periksa arah angin menjauh dari puncak.",
    "2. Matikan kompor, gas, dan sekring listrik rumah sebelum bergerak.",
    "3. Ikuti Kompas GPS ke Lapangan & Balai Evakuasi Cangkringan (+33 mdpl lebih tinggi)."
  ],
  "emergency_sms_template": "DARURAT GENTING: Posisi saya -7.542, 110.446 (elev 412m). Area KRB-3 Merapi. Menuju Balai Evakuasi Cangkringan."
};
