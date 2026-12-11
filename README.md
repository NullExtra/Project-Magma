# GENTING — Gerak Tanggap & Navigasi Geologi Offline-First

> **Repositori `Project-Magma`** — Aplikasi web PWA **100% Open Source** untuk masyarakat awam, keluarga, dan komunitas RT/desa berbasis data resmi **PVMBG MAGMA Open API v2** & **GeoServer WMS** (Badan Geologi, Kementerian ESDM).

---

## Ringkasan Konsep Final: **GENTING**

Saat bencana terjadi, sinyal seluler sering terputus, listrik padam, dan warga awam kewalahan membaca istilah geologi teknis. **GENTING** menyatukan data bahaya geologi resmi PVMBG dengan cuaca, elevasi, rute fasilitas kesehatan, serta koordinasi komunitas ke dalam satu aplikasi yang tetap berjalan saat **Airplane Mode / Tanpa Sinyal (< 2 MB)**.

### 7 Pilar Fitur Utama
1. **Paket Bertahan Hidup Tanpa Sinyal + Auto-Update Wi-Fi:** Tombol *"Amankan Wilayah Ini (Offline)"* menyimpan status `my-location`, alert `CAP/VAR/VEN`, 3 titik evakuasi/faskes terverifikasi elevasi, rute vektor GeoJSON, dan panduan 60 detik di `IndexedDB` (`< 2 MB`, **tanpa scraping tile WMS**). Pembaruan otomatis berjalan saat tersambung Wi-Fi dengan TTL `>= 1–3 jam` & cek `pack_hash`, disertai indikator kesegaran data yang jujur.
2. **Dual-State Adaptive UI (*Mode Siaga* vs *Mode GENTING*):** *Mode Siaga* memakai palet 60-30-10 kontras tinggi (bebas glassmorphism), sedangkan **Mode GENTING (1-Tap)** mengubah layar menjadi mode OLED gelap hemat baterai dengan maksimal 3 instruksi besar, **Kompas GPS Offline**, **Panduan Suara Offline (`Web Speech API`)**, **Peluit SOS (`Web Audio API`)**, dan **Salin/SMS Koordinat 2G**.
3. **Fusi Multi-API, Akses Faskes & *Golden Time* Evakuasi:** Menggabungkan 44 endpoint MAGMA dengan **Open-Meteo** (cuaca, hujan 24–72 jam, angin, elevasi `/v1/elevation`), **OSM Nominatim**, **OSM Overpass** (RS/Puskesmas/Masjid/Sekolah/Lapangan), dan **OSRM** (fallback garis kompas) untuk menghitung *Golden Time* evakuasi dalam 3 profil (*Dewasa Jalan Cepat*, *Membawa Lansia/Anak*, *Malam Hari*).
4. **Posko Kabar & Forum Pencarian Keluarga Otomatis:** Ruang posko otomatis per insiden terbaru (`ven/latest`, `earthquake-tsunami/latest`, `ground-movement/latest`) dengan kategori `Kabar Selamat`, `Cari Keluarga`, dan `Butuh Bantuan / Kelompok Rentan`, dilengkapi **Offline Outbox** di `IndexedDB` + label tegas *"Laporan Warga (Belum Terverifikasi Petugas)"* (tanpa NIK).
5. **Efek Berlipat Komunitas & Keluarga ("1 HP Menyelamatkan 1 RT"):** Tab *"Sebar ke Warga"* menghasilkan Naskah Pengeras Suara Masjid 30 detik, Pesan WA RT `< 1 KB`, dan Kartu/Poster Siaga PNG/cetak A4 via Canvas native, plus *Zero-Setup Family Link / QR* untuk orang tua.
6. **Cek Fakta Cepat (Rule-Based):** Pencocokan deterministik pesan berantai terhadap `press-release`, status gunung api, `ven/latest`, dan `earthquake-tsunami/latest` PVMBG.
7. **Analitik Pola Fakta Historis (`scikit-learn`):** Tren musiman bulanan dan klaster spasial (`DBSCAN`) khusus pada data riwayat kejadian, terpisah tegas dari zona KRB/ZKGT resmi PVMBG.

---

## Tech Stack (100% Open Source OSI-Approved)

| Lapisan | Teknologi | Lisensi |
| :--- | :--- | :--- |
| **Backend & ML** | Python 3.11+ + FastAPI + Uvicorn + HTTPX + SQLite (WAL) + `scikit-learn` | `PSF-2.0` / `MIT` / `BSD-3-Clause` / `Public Domain` |
| **Frontend & PWA** | React + Vite + Tailwind CSS + **Leaflet vanilla** + `vite-plugin-pwa` (Workbox) + `idb` + `DOMPurify` + Web Audio/Speech/Canvas native | `MIT` / `BSD-2-Clause` / `ISC` / `Apache-2.0` |
| **Data & Geo Terbuka** | PVMBG MAGMA v2 & WMS, OpenStreetMap, Nominatim, Overpass, Open-Meteo (Weather & Elevation), OSRM | `ODbL` / `CC-BY-4.0` / `BSD-2-Clause` |

---

## Struktur Folder Modular

```text
Project-Magma/
├── backend/
│   ├── app/
│   │   ├── core/              # Config, SQLite WAL, Token Vault 1x/jam, Cache (Heru)
│   │   └── modules/
│   │       ├── magma/         # Proxy 44 endpoint MAGMA v2 & CAP (Heru)
│   │       ├── external_geo/  # Open-Meteo, Nominatim, Overpass, OSRM (Heru)
│   │       ├── offline_pack/  # Bundel paket < 2 MB & pack_hash check (Heru)
│   │       ├── family_forum/  # Auto-seeding posko & forum warga (Heru)
│   │       ├── analytics/     # Tren historis & DBSCAN scikit-learn (Basir)
│   │       └── fact_check/    # Cek fakta deterministik rule-based (Basir)
│   └── snapshots/             # Dataset snapshot mode mock & portofolio (Heru & Basir)
├── frontend/
│   ├── public/                # Aset PWA & manifest (Yurradin)
│   └── src/
│       ├── shared_ui/         # Tema 60-30-10, DOMPurify helper, komponen umum (Amirul)
│       └── features/
│           ├── map_view/        # Leaflet vanilla, 7 WMS pmbgi:*, Golden Time (Yurradin)
│           ├── offline_engine/  # Workbox, IndexedDB, Wi-Fi auto-update, Kompas (Yurradin)
│           ├── genting_mode/    # 1-Tap OLED, Web Speech, Web Audio SOS, SMS 2G (Amirul)
│           ├── family_forum/    # UI Posko & Outbox offline (Amirul)
│           ├── community_share/ # Naskah masjid, WA < 1 KB, Canvas PNG/A4 (Amirul)
│           ├── family_tracker/  # 3 Titik Keluarga & Family Link/QR (Amirul)
│           ├── analytics_view/  # Grafik tren historis & DBSCAN (Basir)
│           └── fact_check/      # UI Cek Fakta Cepat (Basir)
├── docs/
│   ├── API_SPEC.md            # 44 endpoint MAGMA v2, 7 layer WMS & API eksternal
│   ├── ARCHITECTURE.md        # Arsitektur Dual-State, Offline PWA & SQLite WAL
│   ├── CONTRACTS.md           # Kontrak JSON snake_case & skema SQLite/IndexedDB
│   └── OPEN_SOURCE_AUDIT.md   # Inventaris & checklist lisensi 100% open source
├── scripts/                   # Skrip audit keamanan, lisensi & snapshot (Basir)
├── ATURAN.md                  # Aturan keamanan, fair use, privasi & alur Git
├── CODING_STANDARDS.md        # Standar penamaan snake_case & modularitas tim
├── CONTRIBUTING.md            # Panduan setup & perintah Git 4 anggota tim
├── PRD.md                     # Product Requirements Document final GENTING
├── USER_STORIES.md            # Pembagian 4 anggota & roadmap sprint 2 hari
├── .editorconfig              # Formatting seragam UTF-8 LF (4 spasi Py, 2 spasi JS)
├── .env.example               # Placeholder environment (tanpa secret asli)
├── .gitignore                 # Blokir ketat .env, token cache & config lokal
└── LICENSE                    # MIT License
```

---

## Pembagian Tim (4 Anggota) & Jadwal Sprint 2 Hari

| Anggota | Branch | Fokus Utama | Jadwal 2 Hari |
| :--- | :--- | :--- | :--- |
| **Heru** | `heru` | Backend Core, Token Vault (1x/Jam), Multi-API & Posko API | **H1:** Endpoint & integrasi • **H2:** Hardening fallback & merge |
| **Yurradin** | `yurradin` | Peta Leaflet WMS, *Golden Time*, Engine Offline PWA & Wi-Fi | **H1:** Peta, rute & IndexedDB • **H2:** Polish UX & tes *Airplane Mode* |
| **Amirul** | `amirul` | Mode Siaga & Mode GENTING, Forum UI, Titik Keluarga & Komunitas | **H1:** Wiring seluruh alur • **H2:** Visual 60-30-10, OLED & poster A4 |
| **Basir** | `basir` | Analitik Historis (`scikit-learn`), Cek Fakta, Audit & Video Demo | **H1:** Engine ML, rule-based & snapshot • **H2:** Audit lisensi & video |

---

## Quick Start

```bash
git clone https://github.com/NullExtra/Project-Magma.git
cd Project-Magma
git fetch --all
git checkout <branch_anda>   # heru | yurradin | amirul | basir
cp .env.example .env         # Biarkan DATA_MODE=mock untuk dev & portofolio
```

---

## Indeks Dokumentasi

- [PRD.md](PRD.md) — Visi, 7 pilar fitur, tech stack, dan alur video demo
- [USER_STORIES.md](USER_STORIES.md) — Checklist User Stories Hari 1 & Hari 2 untuk 4 anggota
- [CODING_STANDARDS.md](CODING_STANDARDS.md) — Standar `snake_case`, thin shell & kepemilikan folder
- [docs/CONTRACTS.md](docs/CONTRACTS.md) — Kontrak API internal & skema SQLite/IndexedDB
- [docs/API_SPEC.md](docs/API_SPEC.md) — Spesifikasi 44 endpoint MAGMA v2, WMS & API eksternal
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) — Diagram arsitektur sistem & alur offline-first
- [docs/OPEN_SOURCE_AUDIT.md](docs/OPEN_SOURCE_AUDIT.md) — Audit lisensi 100% open source
- [ATURAN.md](ATURAN.md) & [CONTRIBUTING.md](CONTRIBUTING.md) — Keamanan, fair use & workflow Git

---

## Lisensi & Atribusi

Kode sumber dirilis di bawah [MIT License](LICENSE). Data geologi, status gunung api, dan layer WMS bersumber dari **PVMBG — Badan Geologi, Kementerian ESDM RI** melalui MAGMA Indonesia; peta dasar & data spasial dari **OpenStreetMap** (`ODbL`), cuaca/elevasi dari **Open-Meteo** (`CC-BY-4.0`), dan rute dari **OSRM** (`BSD-2-Clause`).
