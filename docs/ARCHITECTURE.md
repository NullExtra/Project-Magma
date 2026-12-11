# Arsitektur Sistem — GENTING (Project-Magma)

Dokumen ini menjelaskan arsitektur teknis **GENTING (*Gerak Tanggap & Navigasi Geologi Offline-First*)** yang dirancang untuk:
1. Menjamin **Zero Secret Leak** dan **Backend-Only API Access** untuk seluruh endpoint berautentikasi PVMBG (`1x login/jam`).
2. Mematuhi rate limit PVMBG (**60 req/menit**, **5.000 req/hari**), larangan polling `< 3 detik`, dan larangan scraping tile WMS.
3. Mendukung **Offline-First PWA (< 2 MB)** dengan *Auto-Update Saat Wi-Fi*, *Dual-State Adaptive UI* (*Mode Siaga* vs *Mode GENTING*), *Golden Time* Evakuasi, serta *Posko Forum Keluarga*.
4. Memisahkan secara tegas **Data Resmi PVMBG (KRB/ZKGT/Potensi)** dari **Konteks Cuaca/Angin**, **Laporan Warga**, dan **Analitik Fakta Historis (`scikit-learn`)**.

---

## 1. Diagram Arsitektur Utama

```mermaid
flowchart TB
    subgraph Client["Frontend PWA (React + Vite + Tailwind + Leaflet Vanilla — 100% Open Source)"]
        AdaptiveShell["Dual-State Shell (App.jsx)<br/>Mode Siaga (60-30-10) | Mode GENTING (1-Tap OLED + Audio/Speech/SMS)"]
        MapFeature["Peta Interaktif Leaflet<br/>(OSM Basemap + 7 Layer WMS + Rute GeoJSON)"]
        OfflineEngine["Offline Engine (Workbox SW + IndexedDB)<br/>Paket < 2 MB | Wi-Fi Auto-Update (TTL/Hash) | Outbox | Kompas GPS"]
        CommunityFeatures["Posko Keluarga, 3 Titik Keluarga,<br/>Sebar ke Warga (Canvas PNG/A4), Cek Fakta & Analitik"]
    end

    subgraph Backend["Backend Server (FastAPI + SQLite WAL — 100% Open Source)"]
        Router["Modular Routers (/api/*)<br/>magma | external_geo | offline_pack | family_forum | analytics | fact_check"]
        ModeSwitch{"DATA_MODE?<br/>(live vs mock)"}
        TokenVault["Token Vault (1x/Jam + Mutex Lock)<br/>Persistent SQLite / .token_cache.json"]
        RespCache[("SQLite WAL Cache & Posko DB<br/>(api_response_cache, forum_incidents, forum_posts)")]
        Snapshots[("Mock / Portfolio Snapshots<br/>(backend/snapshots/*.json)")]
        AnalyticsEngine["Historical Analytics Engine<br/>(scikit-learn DBSCAN + Tren Musiman)"]
    end

    subgraph PVMBG["PVMBG / Badan Geologi ESDM"]
        LoginAPI["POST /api/login/stakeholder<br/>(Limit: 1 sukses/jam)"]
        MagmaAPI["MAGMA Open API v2 (/api/v2/**) + Public CAP & my-location"]
        WMS["Public WMS GeoServer (GWC)<br/>(/map-layer/wms: GetMap, Legend, FeatureInfo)"]
    end

    subgraph ExtGeo["API Eksternal Terbuka (Gratis)"]
        OpenMeteo["Open-Meteo Weather, Wind & /v1/elevation"]
        OSM["OSM Nominatim & Overpass API"]
        OSRM["OSRM Public Routing (Fallback Kompas)"]
    end

    AdaptiveShell --> MapFeature & OfflineEngine & CommunityFeatures
    OfflineEngine <-->|"Sinkronisasi Outbox & Cek pack_hash"| Router
    CommunityFeatures --> Router

    Router --> RespCache
    Router --> ModeSwitch
    ModeSwitch -->|"DATA_MODE=mock"| Snapshots
    ModeSwitch -->|"DATA_MODE=live"| TokenVault
    TokenVault -->|"Reuse sampai expired_at"| LoginAPI
    TokenVault -->|"Bearer Token (Backend-Only)"| MagmaAPI
    ModeSwitch -->|"Cached External Proxy"| OpenMeteo & OSM & OSRM

    Router --> AnalyticsEngine
    AnalyticsEngine -.->|"STRICT: Hanya Fakta Historis, Tanpa Ubah KRB/ZKGT"| MapFeature

    MapFeature <-->|"Direct WMS Online Saja (version=1.1.1, tiled=true)<br/>TANPA GetCapabilities & TANPA Offline Tile Scraping"| WMS
```

---

## 2. Alur Autentikasi & Persistent Token Cache (Limit 1x/Jam)

```mermaid
sequenceDiagram
    autonumber
    participant FE as Frontend PWA
    participant BE as Backend FastAPI
    participant Lock as Single-Flight Lock
    participant DB as SQLite WAL (token_cache & response_cache)
    participant API as PVMBG API (/api/login & /api/v2)

    FE->>BE: GET /api/magma/dashboard
    BE->>DB: Cek api_response_cache (TTL belum habis?)
    alt Cache Hit
        DB-->>BE: Cached JSON
        BE-->>FE: 200 OK (X-Data-Source: cache)
    else Cache Miss
        BE->>DB: Baca token dari token_cache
        alt Token Valid (< expired_at - buffer)
            DB-->>BE: Return Cached Bearer Token
        else Token Kosong / Expired
            BE->>Lock: Acquire Login Mutex
            Lock->>DB: Double-Check Token & retry_after_until
            alt Boleh Login (Tidak dalam Cooldown 429)
                Lock->>API: POST /api/login/stakeholder?app_id=...&secret_key=...
                alt 200 OK
                    API-->>Lock: { token, days_remaining, expired_at }
                    Lock->>DB: Persist Token ke SQLite WAL & disk
                else 429 Too Many Requests
                    API-->>Lock: 429 + Retry-After
                    Lock->>DB: Simpan retry_after_until
                    Lock-->>BE: Fallback ke Snapshot / Stale Cache
                end
            end
            Lock-->>BE: Release Lock + Return Token
        end
        BE->>API: GET /api/v2/... (Authorization: Bearer ...)
        API-->>BE: 200 OK
        BE->>DB: Simpan Response Cache (TTL 180s-86400s)
        BE-->>FE: 200 OK (X-Data-Source: live)
    end
```

---

## 3. Alur Offline-First PWA & Auto-Update Wi-Fi

1. **Penyimpanan Paket Bertahan Hidup (< 2 MB):**
   - Pengguna menekan **"Amankan Wilayah Ini (Offline)"**.
   - Backend (`/api/offline-pack`) mengemas status resmi `my-location`, alert `CAP`/`VAR`/`VEN` terbaru, maksimal 3 faskes/titik aman terdekat terverifikasi elevasi (`/v1/elevation`), rute vektor GeoJSON (OSRM / fallback kompas), dan panduan 60 detik menjadi satu JSON ringan (`< 2 MB`).
   - Frontend menyimpan paket ke **IndexedDB (`genting_offline_db`)**. **Tidak ada unduhan/scraping tile peta WMS** saat offline; di *Airplane Mode*, aplikasi memakai rute vektor GeoJSON + **Kompas GPS Offline** berbasis Geolocation + DeviceOrientation API.
2. **Auto-Update Saat Ada Wi-Fi (TTL & `pack_hash` Guard):**
   - Frontend mendengarkan perubahan koneksi (`navigator.connection` jika tersedia, plus fallback event `online` dan `visibilitychange` agar kompatibel lintas browser seperti Safari/Firefox) bila sakelar pengaturan user aktif.
   - Sebelum mengunduh ulang paket, frontend memeriksa TTL lokal (minimal jeda `>= 1–3 jam`) dan memanggil `/api/offline-pack/check?current_hash=...`. Unduhan hanya terjadi jika `has_update: true`.
3. **Offline Outbox (Posko Keluarga):**
   - Kiriman warga saat offline disimpan ke `forum_outbox` di IndexedDB dengan `client_temp_id` (UUID lokal) dan otomatis dikirim saat sinyal/Wi-Fi kembali. Backend melakukan deduplikasi idempotent berdasarkan `client_temp_id`.

---

## 4. Pemisahan Jalur & Integritas Data

- **Zona Resmi PVMBG vs Konteks Eksternal:** Data `official_hazard` (KRB, ZKGT, Peta Potensi, `volcano_advisory` dengan label disclaimer wajib) dipisahkan secara struktural dari `weather_context` (Open-Meteo hujan/angin), `forum_posts` (berlabel *"Laporan Warga (Belum Terverifikasi Petugas)"*), dan `analytics` (`scikit-learn` hanya pada riwayat kejadian historis).
- **Sanitasi HTML Wajib:** Seluruh field HTML dari PVMBG (`press-release.content`, `ground-movement.laporan.deskripsi`, `rekomendasi[]`, `earthquake-tsunami.deskripsi`) disanitasi via `DOMPurify` di frontend sebelum dirender.
- **Mode Portofolio (`DATA_MODE=mock`):** Seluruh modul backend mendukung fallback langsung ke `backend/snapshots/` sehingga demo maupun penggunaan pasca-event tetap berjalan penuh tanpa koneksi live ke PVMBG.
