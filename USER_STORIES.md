# Epics, User Stories & Roadmap Sprint 2 Hari (Tim 4 Orang) — GENTING

Dokumen ini membagi seluruh pembangunan **GENTING** (*Gerak Tanggap & Navigasi Geologi Offline-First*) untuk **4 anggota tim** dalam **2 hari kerja**:
- **HARI 1:** Fungsionalitas Inti & Integrasi End-to-End (*Working Skeleton*).
- **HARI 2:** Transformasi UI/UX, Polishing, Audit Kepatuhan & Perekaman Video Demo.

---

## 1. Tabel Tim, Branch & Kepemilikan Direktori

| Anggota | Branch Kerja | Peran Utama | Direktori Eksklusif (Anti-Merge-Conflict) |
| :--- | :--- | :--- | :--- |
| **Heru** | `heru` | Backend Core, Auth Vault (1x/Jam), Multi-API Aggregator & Posko API | `backend/app/core/`, `backend/app/modules/magma/`, `backend/app/modules/external_geo/`, `backend/app/modules/offline_pack/`, `backend/app/modules/family_forum/`, `backend/snapshots/` |
| **Yurradin** | `yurradin` | GIS Leaflet Vanilla, 7 Layer WMS, *Golden Time* & Engine Offline PWA | `frontend/src/features/map_view/`, `frontend/src/features/offline_engine/`, `frontend/public/` |
| **Amirul** | `amirul` | Dual-State UX (*Mode Siaga* & *Mode GENTING*), Posko Keluarga, 3 Titik Keluarga & Komunitas | `frontend/src/features/genting_mode/`, `frontend/src/features/family_forum/`, `frontend/src/features/community_share/`, `frontend/src/features/family_tracker/`, `frontend/src/shared_ui/` |
| **Basir** | `basir` | Analitik Historis (`scikit-learn`), Cek Fakta Cepat, Snapshot, Audit & Video Demo | `backend/app/modules/analytics/`, `backend/app/modules/fact_check/`, `frontend/src/features/analytics_view/`, `frontend/src/features/fact_check/`, `scripts/`, `docs/OPEN_SOURCE_AUDIT.md` |

---

## 2. HARI 1 — FOKUS FUNGSIONALITAS INTI & INTEGRASI END-TO-END

> **Prinsip Hari 1:** Pastikan seluruh alur backend, endpoint, offline IndexedDB, kalkulasi rute, komponen fitur, dan sinkronisasi outbox **berfungsi end-to-end terlebih dahulu** (tampilan wireframe/sederhana tidak masalah asalkan kontrak JSON di [docs/CONTRACTS.md](docs/CONTRACTS.md) terpenuhi).

### Tugas Hari 1 — Heru (Branch: `heru`)
- [ ] **`US-01` [P0 | Hari 1] Fondasi FastAPI, SQLite WAL & Persistent Token Vault (1x/Jam)**
  - **Story:** Sebagai backend, saya menyimpan Bearer token hasil `/api/login/stakeholder` ke SQLite WAL & file cache lokal dengan single-flight mutex lock, agar batas **1 login/jam** tidak pernah dilanggar.
  - **Acceptance Criteria:** `app_id` & `secret_key` hanya dibaca dari `.env`; token di-reuse hingga mendekati `expired_at`; error `429` menghormati `Retry-After`.
- [ ] **`US-02` [P0 | Hari 1] Proxy 44 Endpoint MAGMA v2, Response Cache & `DATA_MODE=mock`**
  - **Story:** Sebagai frontend, saya membutuhkan endpoint `/api/magma/*` dan `/api/location-risk` yang ter-cache SQLite dan tetap berjalan via `backend/snapshots/` saat `DATA_MODE=mock`.
  - **Acceptance Criteria:** Endpoint dashboard, gunung api (`list`, `var`, `ven`, `vona`, `visual`, `helicorder`), gempa, gerakan tanah, press release, dan `cap/feed` tersedia sesuai `docs/CONTRACTS.md`; `volcano_advisory` (`indga=0`) menyertakan disclaimer wajib.
- [ ] **`US-03` [P0 | Hari 1] Multi-API External Geo Aggregator (Open-Meteo, Nominatim, Overpass, OSRM)**
  - **Story:** Sebagai sistem, saya menggabungkan cuaca/angin/elevasi (`/v1/elevation`) dari Open-Meteo, pencarian alamat Nominatim, faskes & titik kumpul Overpass radius 3–5 km, serta rute GeoJSON OSRM (dengan fallback garis kompas) melalui cache SQLite.
  - **Acceptance Criteria:** Konteks cuaca dipisah tegas di `weather_context` (tidak mengubah KRB/ZKGT); fallback kompas aktif otomatis bila OSRM timeout; hanya memakai Open-Meteo `/v1/elevation` (tidak memakai layanan elevasi pihak ketiga lainnya).
- [ ] **`US-04` [P0 | Hari 1] Endpoint Paket Offline (`/api/offline-pack`) & Posko Forum Keluarga (`/api/family-forum`)**
  - **Story:** Sebagai pengguna di daerah rawan, saya dapat mengunduh paket bertahan hidup `< 2 MB` (termasuk `pack_hash`) dan menggunakan Posko Forum otomatis dari insiden `ven/latest`, `earthquake-tsunami/latest`, dan `ground-movement/latest`.
  - **Acceptance Criteria:** Auto-seed ruang posko memakai ID insiden resmi; `POST .../posts` idempotent via `client_temp_id`, menolak pola 16-digit NIK, dan selalu menyertakan `unverified_disclaimer`.

### Tugas Hari 1 — Yurradin (Branch: `yurradin`)
- [ ] **`US-05` [P0 | Hari 1] Setup Vite + React + Tailwind + `vite-plugin-pwa` (Workbox) & Peta Leaflet Vanilla**
  - **Story:** Sebagai pengguna, saya melihat peta Leaflet vanilla + OpenStreetMap dengan 7 layer WMS `pmbgi:*`, `GetLegendGraphic`, `GetFeatureInfo` (debounce `>= 500 ms`), serta overlay rute GeoJSON/faskes/arah angin.
  - **Acceptance Criteria:** Tidak memakai `react-leaflet` atau `mapbox-gl`; parameter WMS memakai `version: '1.1.1'`, `tiled: true`; nol panggilan `GetCapabilities`; nol scraping tile offline.
- [ ] **`US-06` [P0 | Hari 1] Logika Hitung *Golden Time* Evakuasi & Verifikasi Elevasi**
  - **Story:** Sebagai warga, saya melihat estimasi waktu tempuh ke titik aman/RS dalam 3 profil (*Dewasa Jalan Cepat*, *Membawa Lansia/Anak*, *Malam Hari*) beserta perbandingan elevasi (mdpl).
  - **Acceptance Criteria:** Menampilkan penanda jelas bila titik tujuan lebih tinggi (`is_higher_ground`) dan menampilkan sampel elevasi sepanjang rute.
- [ ] **`US-07` [P0 | Hari 1] Engine Offline `IndexedDB` (`idb`), Auto-Update Wi-Fi, Outbox Sync & Kompas GPS**
  - **Story:** Sebagai pengguna tanpa sinyal, saya bisa menekan *"Amankan Wilayah Ini (Offline)"*, memakai Kompas GPS Offline ke titik aman, mengirim kabar ke Offline Outbox, dan menerima auto-update saat Wi-Fi aktif.
  - **Acceptance Criteria:** Auto-update mendeteksi `navigator.connection` + fallback `online`/`visibilitychange`, menghormati jeda TTL `>= 1–3 jam` & cek `pack_hash`, serta memiliki sakelar on/off di pengaturan. Outbox otomatis sinkron saat online.

### Tugas Hari 1 — Amirul (Branch: `amirul`)
- [ ] **`US-08` [P0 | Hari 1] Kerangka Dual-State Adaptive UI (*Mode Siaga* & Toggle *Mode GENTING*)**
  - **Story:** Sebagai pengguna panik, saya bisa menekan 1 tombol besar untuk masuk ke **Mode GENTING** yang menyembunyikan menu rumit dan langsung menampilkan maksimal 3 instruksi aksi, Kompas GPS, dan tombol akses cepat darurat.
  - **Acceptance Criteria:** Terintegrasi penuh dengan state paket offline dari `offline_engine`; di *Mode Siaga*, seluruh HTML PVMBG disanitasi dengan `DOMPurify`.
- [ ] **`US-09` [P0 | Hari 1] Fitur Darurat Offline Native: Panduan Suara, Peluit SOS & SMS 2G**
  - **Story:** Sebagai pengguna dalam gelap/keterbatasan penglihatan, saya dapat memutar panduan suara (`Web Speech API`), membunyikan peluit frekuensi darurat (`Web Audio API`), dan menyalin/membuka SMS koordinat 2G (`sms:` URI).
  - **Acceptance Criteria:** Ketiga fitur berjalan 100% tanpa internet di browser.
- [ ] **`US-10` [P0 | Hari 1] Fungsionalitas Posko Forum Keluarga, 3 Titik Keluarga & Family Link/QR**
  - **Story:** Sebagai perantau/keluarga, saya dapat menyimpan hingga 3 "Titik Keluarga", memposting status (`Kabar Selamat` / `Cari Keluarga` / `Butuh Bantuan` + tag rentan) ke Posko atau Offline Outbox, dan membagikan *Zero-Setup Family Link / QR* untuk orang tua.
  - **Acceptance Criteria:** Tautan orang tua membuka 1 tombol besar *"Simpan Panduan Darurat Rumah Kita (Bisa Tanpa Sinyal)"* tanpa login; formulir forum menampilkan label *"Laporan Warga (Belum Terverifikasi Petugas)"* dan validasi blokir NIK.
- [ ] **`US-11` [P1 | Hari 1] Generator "Sebar ke Warga" (Naskah Pengeras Suara, WA RT < 1 KB & Canvas Kartu Siaga)**
  - **Story:** Sebagai pengurus RT/komunitas, saya dapat menghasilkan naskah 30 detik pengeras suara masjid, pesan teks WA RT `< 1 KB`, dan Kartu/Poster Siaga PNG via HTML5 Canvas.
  - **Acceptance Criteria:** Output teks dinamis mengambil nama lokasi & status resmi terakhir; Canvas berhasil mengekspor file PNG secara lokal.

### Tugas Hari 1 — Basir (Branch: `basir`)
- [ ] **`US-12` [P0 | Hari 1] Kurasi Snapshot Resmi (`backend/snapshots/`) & Skrip Audit Awal**
  - **Story:** Sebagai tim, kami memiliki dataset snapshot lengkap seluruh endpoint MAGMA + eksternal agar `DATA_MODE=mock` siap dipakai pengembangan & portofolio.
  - **Acceptance Criteria:** Tidak ada secret/token di snapshot; seluruh anggota dapat menjalankan `DATA_MODE=mock` secara lokal.
- [ ] **`US-13` [P1 | Hari 1] Engine Analitik Fakta Historis (`scikit-learn`) & UI Dasar**
  - **Story:** Sebagai pengguna, saya dapat melihat tren musiman bulanan dan klaster spasial (`DBSCAN`) dari **data riwayat kejadian** gunung api, gempa, dan gerakan tanah.
  - **Acceptance Criteria:** Hanya memproses fakta historis; disertai disclaimer tegas bahwa grafik bukan prediksi ulang KRB/ZKGT resmi.
- [ ] **`US-14` [P1 | Hari 1] Engine Cek Fakta Cepat (`POST /api/fact-check`) & UI Dasar**
  - **Story:** Sebagai warga penerima pesan berantai, saya bisa menempel teks pesan untuk dicocokkan secara deterministik (*rule-based*) dengan `press-release`, status gunung api, `ven/latest`, dan `earthquake-tsunami/latest`.
  - **Acceptance Criteria:** Tanpa OCR/LLM berbayar; menampilkan tautan rujukan resmi PVMBG dan tidak mengeluarkan prediksi bencana.

### Checkpoint Akhir Hari 1 (Wajib)
- Seluruh 4 anggota membuka Pull Request (`heru`, `yurradin`, `amirul`, `basir`) -> `dev`.
- Tim memverifikasi alur end-to-end berjalan di lokal (Mode Siaga, Cek Risiko Lokasi + *Golden Time*, Simpan Paket Offline, *Airplane Mode* -> Mode GENTING + Outbox, Online kembali -> Sinkronisasi Outbox, Sebar ke Warga, Cek Fakta, & Analitik Historis).

---

## 3. HARI 2 — FOKUS UI/UX, POLISHING, AUDIT & VIDEO DEMO

> **Prinsip Hari 2:** Tidak menambah fitur baru yang berisiko merusak stabilitas. Fokus pada ketahanan error, estetika antarmuka ramah awam/lansia, uji offline nyata, audit keamanan/lisensi, dan rekaman video demo.

### Tugas Hari 2 — Heru (`heru`)
- [ ] **`US-15` [P0 | Hari 2] Hardening Fallback Timeout API Eksternal & Audit Batas 1x/Jam + Anti-Polling**
  - **Acceptance Criteria:** Simulasi timeout Open-Meteo/Overpass/OSRM/PVMBG selalu mengembalikan fallback rapi (stale cache / kompas fallback / `mock`); log membuktikan login PVMBG hanya 1x meski server di-restart berkali-kali; review & merge PR final `dev` -> `main`.

### Tugas Hari 2 — Yurradin (`yurradin`)
- [ ] **`US-16` [P0 | Hari 2] Polish UX Peta, Legend Drawer Ramah Awam & Grafik Elevasi *Golden Time***
  - **Acceptance Criteria:** Drawer legenda WMS mudah dibaca orang awam; profil tanjakan rute *Golden Time* tampil rapi; badge kesegaran data (`08/GEO MESH`) di header jelas & jujur.
- [ ] **`US-17` [P0 | Hari 2] Pengujian Nyata *Airplane Mode* & *Auto-Update Wi-Fi* di Mobile/DevTools**
  - **Acceptance Criteria:** Paket offline terverifikasi `< 2 MB`; saat offline total, aplikasi tetap terbuka, kompas GPS aktif, dan outbox sukses terkirim saat jaringan kembali.

### Tugas Hari 2 — Amirul (`amirul`)
- [ ] **`US-18` [P0 | Hari 2] Transformasi Visual Mode Siaga (60-30-10 Kontras Tinggi, Bebas Glassmorphism)**
  - **Acceptance Criteria:** Tipografi mudah dibaca lansia, ikon SVG bersih, bebas gradien generik ungu-biru, responsif penuh di layar ponsel maupun desktop.
- [ ] **`US-19` [P0 | Hari 2] Polish Mode GENTING OLED & Desain Estetik Kartu/Poster Siaga PNG + Cetak A4**
  - **Acceptance Criteria:** Layar OLED gelap kontras ekstrem, tombol besar ramah ibu jari (*thumb-friendly*), poster hasil ekspor Canvas PNG & cetak A4 rapi tanpa teks terpotong.

### Tugas Hari 2 — Basir (`basir`)
- [ ] **`US-20` [P1 | Hari 2] Polish Visualisasi Analitik Historis & Tampilan Cek Fakta Cepat**
  - **Acceptance Criteria:** Grafik tren & klaster memiliki label Bahasa Indonesia awam serta pemisah visual tegas dari peta KRB/ZKGT resmi.
- [ ] **`US-21` [P0 | Hari 2] Finalisasi Audit Open Source (`docs/OPEN_SOURCE_AUDIT.md`) & Security Scan**
  - **Acceptance Criteria:** Seluruh hasil `pip-licenses` & `license-checker` tercentang `[x]`; skrip QA di `scripts/` memastikan nol secret leak, nol polling `< 3 detik`, nol `GetCapabilities`, dan nol panggilan `/api/v2/` di frontend.
- [ ] **`US-22` [P0 | Hari 2] Perekaman & Editing Video Demo GENTING (2–3 Menit)**
  - **Acceptance Criteria:** Video mengikuti skrip pada `PRD.md` (menampilkan adegan nyata mematikan internet / *Airplane Mode* dan menguji Mode GENTING) dengan audio jernih dan bebas kredensial sensitif di layar.
