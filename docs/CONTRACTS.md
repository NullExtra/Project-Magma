# Kontrak API Internal & Skema Penyimpanan Lokal — GENTING

Dokumen ini mengunci kontrak JSON antara **Backend (`FastAPI`)** dan **Frontend (`React`)** serta skema penyimpanan **SQLite WAL** & **IndexedDB**.
Seluruh endpoint menggunakan URL **`kebab-case`** dan seluruh key payload menggunakan **`snake_case`**.

---

## 1. Konvensi Umum Response Backend

Setiap endpoint backend mengembalikan struktur konsisten serta header diagnostik:
- Header opsional: `X-Data-Source: live | cache | mock`
- Header cache: `X-Cache-Age-Seconds: <int>`
- Format error standar (`4xx` / `5xx`):
  ```json
  {
    "success": false,
    "error_code": "UPSTREAM_RATE_LIMIT",
    "message_id": "Layanan PVMBG sedang sibuk. Menampilkan data cache terakhir.",
    "retry_after_seconds": 60
  }
  ```

---

## 2. Kontrak Endpoint Backend Internal

### 2.1 Health & Status Mode
`GET /api/health`
```json
{
  "success": true,
  "data_mode": "mock",
  "token_cached": true,
  "sqlite_wal_ready": true,
  "server_time_iso": "2026-12-11T15:00:00Z"
}
```

### 2.2 Cek Risiko Lokasi (Fusi PVMBG + Open-Meteo, Terpisah Tegas)
`GET /api/location-risk?lat=-7.542&lng=110.446`
```json
{
  "success": true,
  "data_source": "live",
  "fetched_at_iso": "2026-12-11T14:55:00Z",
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
      "remark": "sering terlanda aliran awan panas..."
    },
    "volcano_advisory": {
      "is_provisional": false,
      "disclaimer_label": "Pemodelan / Prakiraan Awal (Bukan Zona KRB Resmi)",
      "remark": null
    },
    "ground_movement_zkgt": {
      "level": "Tinggi",
      "description": "Daerah yang mempunyai tingkat kerentanan tinggi...",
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
}
```
> **Aturan Keras:** Bila `my-location` PVMBG mengembalikan `volcano_advisory` tidak null (`indga = 0`), wajib isi `is_provisional: true`, tampilkan `remark` apa adanya, dan JANGAN memasukkannya ke `volcano_krb`.

### 2.3 Proxy Terstruktur MAGMA Open API v2 (Backend-Only Bearer)
- `GET /api/magma/dashboard` — Agregasi `/home/esdm`, `/geohazard-dashboard/gunung-api`, `/geohazard-dashboard/rektek`, `/geohazard-dashboard/statistics?period=7`
- `GET /api/magma/volcanoes` — Daftar gunung api aktif (`/volcano/list`) + status (`/volcano/list/status-date`)
- `GET /api/magma/volcanoes/{ga_code}` — Detail gunung api + VAR (`/volcano/var/{code}`), VEN terbaru, VONA terbaru
- `GET /api/magma/earthquakes?page=1&search=&start_date=&end_date=` — Normalisasi `/earthquake-tsunami` & `/filter`
- `GET /api/magma/ground-movements?page=1&province_id=&city_id=&search=&start_date=&end_date=` — Normalisasi `/ground-movement` & `/filter` + `/area/provinces`
- `GET /api/magma/press-releases?page=1&volcode=&search=` — Daftar `/press-release` & detail `GET /api/magma/press-releases/{route}`
- `GET /api/magma/visual?volcano_code=&page=0&size=10` — Kamera pemantauan (`/volcano/visual`, 0-indexed)
- `GET /api/magma/helicorder?volcano_code=&page=0&size=10` — Seismik (`/volcano/helicorder`, 0-indexed)
- `GET /api/magma/cap-feed` — Parsing Atom XML `/api/public/cap/feed` ke JSON `snake_case`

### 2.4 Pencarian Alamat, Faskes, Elevasi & *Golden Time* Evakuasi
- `GET /api/geo/search?q=Kecamatan+Cangkringan` *(Nominatim via backend cache, min 3 karakter)*
- `GET /api/geo/evacuation-points?lat=-7.542&lng=110.446&radius_m=4000&hazard_type=volcano`
  ```json
  {
    "success": true,
    "origin": { "lat": -7.542, "lng": 110.446, "elevation_m": 412.0 },
    "points": [
      {
        "point_id": "osm_node_12345",
        "name": "RSUD Sleman / Puskesmas Cangkringan",
        "category": "health_facility",
        "lat": -7.612,
        "lng": 110.431,
        "elevation_m": 325.0,
        "elevation_delta_m": -87.0,
        "is_higher_ground": false,
        "distance_m": 7920,
        "routing_source": "osrm",
        "route_geojson": {
          "type": "LineString",
          "coordinates": [[110.446, -7.542], [110.431, -7.612]]
        },
        "golden_time_minutes": {
          "fast_adult": 78,
          "with_elderly_child": 118,
          "night_mode": 135
        },
        "elevation_profile_samples": [412.0, 390.0, 365.0, 340.0, 325.0]
      }
    ]
  }
  ```
  > Jika server publik OSRM timeout, backend wajib mengembalikan `routing_source: "compass_fallback"` dengan `LineString` garis lurus 2 titik dan perhitungan jarak Haversine agar fungsi evakuasi tetap jalan.

### 2.5 Paket Bertahan Hidup Offline & Auto-Update Wi-Fi
- `GET /api/offline-pack?lat=-7.542&lng=110.446&label=Rumah+Sleman`
  - Menghasilkan bundel JSON + GeoJSON ringan (**target < 2 MB, tanpa tile WMS**):
  ```json
  {
    "pack_id": "pack_-7.542_110.446",
    "pack_hash": "sha256_prefix_16chars",
    "label": "Rumah Sleman",
    "generated_at_iso": "2026-12-11T15:00:00Z",
    "ttl_seconds": 7200,
    "location_risk": { "...": "ringkasan /api/location-risk" },
    "latest_alerts": {
      "var_summary": [],
      "ven_latest": {},
      "cap_entries": []
    },
    "evacuation_points": [ "... maksimal 3 titik terdekat + rute GeoJSON ..." ],
    "action_guide_60s": [
      "1. Jauhi zona bahaya resmi dan periksa arah angin.",
      "2. Matikan listrik/gas jika ada guncangan kuat.",
      "3. Menuju titik kumpul aman di rute kompas terlampir."
    ],
    "emergency_sms_template": "DARURAT GENTING: Posisi saya -7.542, 110.446 (elev 412m). Status KRB-3 Merapi. Butuh bantuan/info."
  }
  ```
- `GET /api/offline-pack/check?lat=-7.542&lng=110.446&current_hash=...`
  ```json
  {
    "has_update": true,
    "latest_pack_hash": "a1b2c3d4e5f67890",
    "recommended_min_refresh_seconds": 3600
  }
  ```

### 2.6 Posko Kabar & Forum Pencarian Keluarga
- `GET /api/family-forum/incidents` — Daftar ruang posko otomatis dari insiden terbaru (`ven/latest`, `earthquake-tsunami/latest`, `ground-movement/latest`) + jumlah post per kategori.
- `GET /api/family-forum/incidents/{incident_id}/posts?category=&q=` — Mengembalikan `{ "success": true, "incident_id": "...", "unverified_disclaimer": "...", "posts": [...] }`.
- `POST /api/family-forum/incidents/{incident_id}/posts`
  ```json
  {
    "client_temp_id": "offline_uuid_123",
    "category": "need_help",
    "reporter_name": "Ibu Sari",
    "person_name": "Pak Budi (72 th)",
    "location_note": "Dusun Kinahrejo RT 03 dekat balai dusun",
    "vulnerable_tags": ["elderly"],
    "message": "Butuh bantuan kendaraan evakuasi karena lansia sulit berjalan.",
    "contact_hint": "HP RT 0812xxxx"
  }
  ```
  - **Validasi Keras Backend:**
    - `category` hanya boleh `safe | missing | need_help`; `reporter_name` bersifat opsional (boleh string kosong `""`); `vulnerable_tags` menerima `["elderly", "toddler", "pregnant", "disability"]`.
    - Tolak request (`400 Bad Request`) bila teks mengandung pola 16 digit NIK / kata kunci sensitif KTP.
    - Deduplikasi idempotent berdasarkan `client_temp_id` saat Offline Outbox melakukan sinkronisasi.
    - Response selalu menyertakan `"unverified_disclaimer": "Laporan Warga (Belum Terverifikasi Petugas) — Terpisah dari Data Resmi PVMBG"`.

### 2.7 Cek Fakta Cepat (Rule-Based Deterministik)
`POST /api/fact-check`
- Request: `{"query_text": "Benarkah Gunung Merapi meletus dan statusnya Awas hari ini?", "volcano_code": "MER"}`
- Response:
  ```json
  {
    "success": true,
    "status_label": "TIDAK SESUAI / PERLU KLARIFIKASI",
    "matched_official_status": {
      "volcano_name": "Merapi",
      "activity_level": "Level III (Siaga)",
      "effective_date": "2026-12-07"
    },
    "matched_press_releases": [
      { "title": "...", "date": "...", "detail_url": "..." }
    ],
    "matched_latest_events": {
      "latest_ven": null,
      "latest_earthquake": null
    },
    "explanation_id": "Berdasarkan data resmi PVMBG, status Merapi saat ini adalah Level III (Siaga), bukan Level IV (Awas).",
    "disclaimer": "Hasil pencocokan deterministik terhadap arsip resmi PVMBG. Bukan prediksi bencana."
  }
  ```

### 2.8 Analitik Fakta Historis (Strict Historical Only)
- `GET /api/analytics/historical-trends?domain=all&period_days=90` — Tren bulanan/mingguan riwayat kejadian (`ven`, `vona`, `earthquake-tsunami`, `ground-movement`) dari fakta historis.
- `GET /api/analytics/spatial-clusters?domain=earthquake` — Hasil klastering spasial `DBSCAN` (`scikit-learn`) pada koordinat **riwayat kejadian historis**, dilengkapi disclaimer wajib bahwa klaster bukan pengganti peta KRB/ZKGT resmi.

---

## 3. Skema Penyimpanan SQLite WAL (`backend/.genting_store.sqlite3`)

1. **`token_cache`**: `id (PK)`, `token`, `token_type`, `expired_at`, `days_remaining`, `fetched_at`, `retry_after_until`
2. **`api_response_cache`**: `cache_key (PK)`, `endpoint`, `payload_json`, `data_source`, `fetched_at_epoch`, `ttl_seconds`
3. **`forum_incidents`**: `incident_id (PK)`, `hazard_type`, `title`, `location_name`, `lat`, `lng`, `occurred_at_iso`, `source_endpoint`, `created_at_iso`
4. **`forum_posts`**: `post_id (PK)`, `incident_id (FK)`, `client_temp_id (UNIQUE)`, `category`, `reporter_name`, `person_name`, `location_note`, `vulnerable_tags_json`, `message`, `contact_hint`, `created_at_iso`

---

## 4. Skema IndexedDB Frontend (`genting_offline_db` v1)

1. **`offline_packs`**: Key `pack_id` — Menyimpan **objek datar (flat)** berisi seluruh field respons `GET /api/offline-pack` ditambah `fetched_at_epoch`, `ttl_seconds`, dan `sync_source` (`manual` | `wifi_auto`).
2. **`family_locations`**: Key `slot_id` (maksimal 3 "Titik Keluarga": `lat`, `lng`, `label`, `last_risk_summary`).
3. **`forum_outbox`**: Key `client_temp_id` — Antrean kiriman Posko Forum saat offline (`incident_id`, `payload`, `queued_at_iso`, `sync_status`: `pending|synced|failed`).
