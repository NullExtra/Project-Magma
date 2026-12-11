# Standar Kode & Arsitektur Modular — GENTING (Project-Magma)

Dokumen ini mengikat seluruh tim (**Heru, Yurradin, Amirul, Basir**) agar kode Python (FastAPI) dan JavaScript/React (Vite) seragam, mudah digabung dalam sprint 2 hari, dan **minim konflik merge** di Git.

---

## 1. Konvensi Penamaan Wajib (`snake_case` First)

| Elemen Kode | Konvensi Wajib | Contoh Benar | Contoh Salah |
| :--- | :--- | :--- | :--- |
| **Variabel (Python & JS state/data)** | `snake_case` | `user_lat`, `offline_pack_data`, `is_genting_mode` | `userLat`, `offlinePackData` |
| **Fungsi, Method & Helper** | `snake_case` | `fetch_location_risk()`, `calculate_golden_time()` | `fetchLocationRisk()` |
| **Custom React Hooks** | `snake_case` (`use_*`) | `use_offline_pack.js`, `use_leaflet_map()` | `useOfflinePack.js` |
| **Payload JSON API (Request & Response)** | `snake_case` | `{"pack_hash": "...", "updated_at_iso": "..."}` | `{"packHash": "..."}` |
| **Tabel & Kolom SQLite / IndexedDB** | `snake_case` | `forum_posts`, `client_temp_id`, `created_at` | `forumPosts`, `clientTempId` |
| **Nama Folder & File Non-Komponen** | `snake_case` | `map_view/`, `offline_engine.js`, `pvmbg_client.py` | `mapView/`, `offlineEngine.js` |
| **Komponen React (`.jsx`) & Class (Python/JS)** | **`PascalCase`** *(pengecualian sintaks JSX/OOP)* | `GentingModeView.jsx`, `ForumPostCard.jsx`, `class TokenVault` | `genting_mode_view.jsx` |
| **Konstanta Global & Variabel `.env`** | **`UPPER_SNAKE_CASE`** | `MAX_PACK_SIZE_BYTES`, `DATA_MODE`, `MIN_POLL_INTERVAL_SECONDS` | `maxPackSize` |
| **Endpoint URL REST API** | **`kebab-case`** | `/api/offline-pack`, `/api/family-forum/incidents`, `/api/fact-check` | `/api/offline_pack`, `/api/offlinePack` |

> **Catatan JS/React Destructuring:** Saat memakai library pihak ketiga yang mewajibkan opsi camelCase (mis. opsi bawaan `Leaflet` seperti `maxZoom` atau properti DOM standar seperti `className`), pertahankan hanya pada pemanggilan API library tersebut. Seluruh state, props komponen, dan fungsi internal tim tetap memakai **`snake_case`**.

---

## 2. Arsitektur Modular & Kepemilikan Direktori Ketat

Untuk mencegah bentrok saat 4 orang bekerja paralel:

1. **Strict Directory Ownership (Dilarang Edit Folder Anggota Lain Tanpa Izin):**
   - **Heru:** `backend/app/core/`, `backend/app/modules/magma/`, `backend/app/modules/external_geo/`, `backend/app/modules/offline_pack/`, `backend/app/modules/family_forum/`, `backend/snapshots/`
   - **Yurradin:** `frontend/src/features/map_view/`, `frontend/src/features/offline_engine/`, `frontend/public/`
   - **Amirul:** `frontend/src/features/genting_mode/`, `frontend/src/features/family_forum/`, `frontend/src/features/community_share/`, `frontend/src/features/family_tracker/`, `frontend/src/shared_ui/`
   - **Basir:** `backend/app/modules/analytics/`, `backend/app/modules/fact_check/`, `frontend/src/features/analytics_view/`, `frontend/src/features/fact_check/`, `scripts/`, `docs/OPEN_SOURCE_AUDIT.md`

2. **Thin Shell Entrypoints:**
   - **`backend/app/main.py`:** Hanya berisi inisialisasi FastAPI, CORS, lifespan startup/shutdown, dan pendaftaran router (`app.include_router(...)`). Dilarang menulis logika bisnis di `main.py`.
   - **`frontend/src/App.jsx`:** Hanya berisi shell layout utama (toggle Mode Siaga / Mode GENTING dan navigasi tab) yang me-mount fitur melalui `frontend/src/features/<nama_fitur>/index.js`.
   - Setiap folder fitur (`frontend/src/features/<nama_fitur>/`) wajib mengekspor komponen utamanya melalui file `index.js` agar perubahan internal fitur tidak menyentuh `App.jsx`.

3. **Contract-First Development:**
   - Semua developer mengacu pada skema request/response di [docs/CONTRACTS.md](docs/CONTRACTS.md).
   - Selama backend masih dalam proses pengerjaan pada Hari 1, developer frontend membuat file mock lokal di dalam folder fiturnya sendiri mengikuti skema `docs/CONTRACTS.md`, lalu beralih ke endpoint `/api/*` saat integrasi PR ke `dev`.

---

## 3. Aturan Kualitas, Keamanan & Performa Kode

1. **Formatting Seragam (`.editorconfig`):**
   - UTF-8, akhir baris `LF` (`\n`), newline di akhir file, hapus spasi berlebih di ujung baris.
   - Python: indentasi **4 spasi**.
   - JS/JSX/JSON/CSS/HTML/Markdown: indentasi **2 spasi**.
2. **Keamanan & Sanitasi:**
   - Dilarang keras menyimpan `app_id`, `secret_key`, atau `Bearer token` di source code maupun di `frontend/` (`VITE_*`).
   - Seluruh HTML mentah dari PVMBG (`content`, `deskripsi`, `rekomendasi`) wajib dibersihkan memakai `DOMPurify.sanitize(...)` sebelum dirender.
   - Tolak input data sensitif (seperti NIK 16 digit) pada endpoint maupun formulir Posko Forum Keluarga.
3. **Anti-Polling & Fair Use:**
   - Dilarang menulis `setInterval`, `while True`, atau polling otomatis dengan interval `< 3000 ms` (`3 detik`). Gunakan interval minimal `>= 60000 ms` (`60 detik`) atau tombol refresh manual.
   - Klik peta `GetFeatureInfo` wajib di-debounce minimal `500 ms`.
   - Auto-Update Wi-Fi wajib mengecek selisih TTL atau `pack_hash` (minimal selisih `>= 1–3 jam`) agar tidak membombardir server saat perangkat berpindah jaringan.
4. **Pemisahan Data Resmi vs Konteks/Warga:**
   - Data KRB, ZKGT, dan Peta Potensi PVMBG tidak boleh dimodifikasi, di-overwrite, atau diinterpolasi ulang oleh kode analitik maupun cuaca.
   - Data cuaca (Open-Meteo), laporan warga (Posko Forum), dan hasil analitik historis (`scikit-learn`) harus diberi label dan namespace JSON terpisah sesuai `docs/CONTRACTS.md`.
