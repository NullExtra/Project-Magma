# Audit Kepatuhan 100% Open Source — GENTING (Project-Magma)

> **Aturan Wajib Hackathon:** Seluruh komponen perangkat lunak pada hasil akhir proyek — termasuk **runtime, framework, library, database, map engine, basemap, ikon, font, dan layanan pendukung** — **WAJIB menggunakan komponen Open Source / Terbuka** dengan lisensi yang jelas.
> **Penanggung Jawab Audit:** **Basir** (Branch: `basir`).

---

## 1. Kebijakan Lisensi

### 1.1 Lisensi yang Diizinkan (OSI-Approved / Open Font / Open Data)
- **Permissive:** `MIT`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, `PSF-2.0`, `Unlicense`, `CC0-1.0` / `Public Domain` (`SQLite`).
- **Weak Copyleft / Dual:** `MPL-2.0` (mis. `DOMPurify`, `certifi`), `LGPL-2.1` / `LGPL-3.0`.
- **Open Font License:** `OFL-1.1` (SIL Open Font License 1.1 untuk tipografi web `Plus Jakarta Sans` & `IBM Plex Mono`).
- **Open Data & Layanan Terbuka:** `ODbL` (OpenStreetMap, Nominatim, Overpass), `CC-BY-4.0` (Open-Meteo), `BSD-2-Clause` (OSRM), standar Browser Web API bawaan (Web Audio API, Web Speech API, HTML5 Canvas, IndexedDB, Geolocation API).

### 1.2 Daftar Komponen yang DILARANG KERAS
| Komponen / Layanan | Status | Alasan Penolakan | Pengganti Resmi di GENTING |
| :--- | :---: | :--- | :--- |
| **Mapbox GL JS v2+** | **DILARANG** | Lisensi proprietary | `Leaflet` vanilla (`BSD-2-Clause`) |
| **`react-leaflet`** | **DILARANG** | Hippocratic License 2.1 (bukan OSI standar) | `Leaflet` vanilla via React `useRef` & `useEffect` |
| **Redis >= 7.4** | **DILARANG** | Dual-license `RSALv2 / SSPLv1` (non-OSI) | `SQLite` + mode `WAL` (`Public Domain`) |
| **Layanan elevasi pihak ketiga non-Open-Meteo** | **DILARANG** | Konsistensi & ketahanan layanan | **Open-Meteo Elevation API** (`/v1/elevation`, `CC-BY-4.0`) |
| **Telegram Bot / Supabase** | **DILARANG** | Ketergantungan layanan eksternal di luar standar proyek | Posko Forum mandiri di **FastAPI + SQLite WAL** |
| **API LLM / OCR Berbayar** | **DILARANG** | Proprietary & berbayar | Cek Fakta deterministik *rule-based* + `scikit-learn` (`BSD-3-Clause`) |

---

## 2. Inventaris Resmi Tech Stack & Audit Dependensi Langsung

Audit di bawah ini diverifikasi langsung terhadap `backend/requirements.txt`, `frontend/package.json`, `frontend/package-lock.json`, `frontend/index.html`, aset SVG di `frontend/public/` dan `frontend/src/shared_ui/design_system/`, metadata `.venv` (`importlib.metadata`), dan `frontend/node_modules/*/package.json` pada `2026-12-13` (sinkronisasi Hari 2).

| No | Package / Komponen | Kategori | Constraint / Target | Versi Terinstal | Lisensi Terverifikasi | Sumber Informasi Lisensi | Fungsi Package | Status Audit |
| :---: | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| 1 | **Python** | Runtime Backend | `>= 3.11` | `3.14.10` | `PSF-2.0` | https://docs.python.org/3/license.html | Bahasa runtime server backend | [x] |
| 2 | **FastAPI** | Framework Backend | `>=0.115.0` | `0.168.0` | `MIT` | Metadata `fastapi` (`importlib.metadata`) & https://github.com/fastapi/fastapi/blob/master/LICENSE | Framework REST API backend | [x] |
| 3 | **Uvicorn** | ASGI Server | `>=0.32.0` | `0.56.0` | `BSD-3-Clause` | Metadata `uvicorn` (`importlib.metadata`) & https://github.com/encode/uvicorn/blob/master/LICENSE.md | Server ASGI produksi/pengembangan | [x] |
| 4 | **HTTPX** | HTTP Client Async | `>=0.27.0` | `0.29.0` | `BSD-3-Clause` | Metadata `httpx` (`importlib.metadata`) & https://github.com/encode/httpx/blob/master/LICENSE.md | Klien HTTP backend-only & `TestClient` | [x] |
| 5 | **Pydantic** | Validasi Skema | `>=2.9.0` | `2.14.4` | `MIT` | Metadata `pydantic` (`importlib.metadata`) & https://github.com/pydantic/pydantic/blob/main/LICENSE | Validasi payload request/response | [x] |
| 6 | **pydantic-settings** | Konfigurasi Env | `>=2.6.0` | `2.16.4` | `MIT` | Metadata `pydantic-settings` (`importlib.metadata`) | Pemetaan `.env` terpusat | [x] |
| 7 | **python-dotenv** | Loader `.env` | `>=1.0.1` | `1.2.4` | `BSD-3-Clause` | Metadata `python-dotenv` (`importlib.metadata`) | Pembacaan file `.env` lokal | [x] |
| 8 | **SQLite (WAL Mode)** | Cache, Token Vault & Posko DB | Built-in Python | Built-in (`sqlite3`) | `Public Domain` | https://www.sqlite.org/copyright.html | Penyimpanan lokal persisten mode WAL | [x] |
| 9 | **scikit-learn** | Analitik Historis | `>=1.5.0` | `1.10.0` | `BSD-3-Clause` | Metadata `scikit-learn` (`importlib.metadata`) & https://github.com/scikit-learn/scikit-learn/blob/main/COPYING | Klastering spasial historis `DBSCAN` | [x] |
| 10 | **numpy** | Komputasi Numerik | `>=1.26.0` | `2.5.5` | `BSD-3-Clause` (dengan komponen `0BSD`/`MIT`/`Zlib`/`CC0-1.0`) | Metadata `numpy` (`importlib.metadata`) | Konversi radian & array koordinat | [x] |
| 11 | **pytest** | Pengujian Backend | `>=8.3.0` | `9.2.0` | `MIT` | Metadata `pytest` (`importlib.metadata`) & https://github.com/pytest-dev/pytest/blob/main/LICENSE | Pengujian unit dan kontrak API | [x] |
| 12 | **Node.js** | Tooling Frontend | `>= 20 LTS` | `26.15.0` | `MIT` | https://github.com/nodejs/node/blob/main/LICENSE | Runtime build tooling frontend | [x] |
| 13 | **React & ReactDOM** | UI Library | `^18.3.1` | `18.3.1` | `MIT` | `frontend/node_modules/react/package.json` & https://github.com/facebook/react/blob/main/LICENSE | Komponen antarmuka pengguna | [x] |
| 14 | **Vite** | Build Tool Frontend | `^5.4.11` | `5.4.21` | `MIT` | `frontend/node_modules/vite/package.json` & https://github.com/vitejs/vite/blob/main/LICENSE | Bundler dan dev server frontend | [x] |
| 15 | **@vitejs/plugin-react** | Plugin React Vite | `^4.3.4` | `4.7.0` | `MIT` | `frontend/node_modules/@vitejs/plugin-react/package.json` | Transformasi JSX & Fast Refresh | [x] |
| 16 | **Tailwind CSS** | CSS Framework | `^3.4.15` | `3.4.19` | `MIT` | `frontend/node_modules/tailwindcss/package.json` & https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE | Utilitas styling kontras tinggi | [x] |
| 17 | **PostCSS & Autoprefixer** | CSS Tooling | `^8.4.49` / `^10.4.20` | `8.5.35` / `10.7.1` | `MIT` | `frontend/node_modules/{postcss,autoprefixer}/package.json` | Pemrosesan CSS Tailwind | [x] |
| 18 | **Leaflet (vanilla)** | Map Engine | `^1.9.4` | `1.9.4` | `BSD-2-Clause` | `frontend/node_modules/leaflet/package.json` & https://github.com/Leaflet/Leaflet/blob/main/LICENSE | Peta interaktif & WMS `pmbgi:*` | [x] |
| 19 | **vite-plugin-pwa & Workbox** | Service Worker / PWA | `^0.21.1` | `0.21.2` (`workbox-build` / `workbox-window` `7.4.1`) | `MIT` | `frontend/node_modules/vite-plugin-pwa/package.json` & `frontend/package-lock.json` | Service Worker offline-first PWA | [x] |
| 20 | **`idb`** | Wrapper IndexedDB Ringan | `^8.0.1` | `8.0.4` | `ISC` | `frontend/node_modules/idb/package.json` & https://github.com/jakearchibald/idb/blob/main/LICENSE | Penyimpanan offline `IndexedDB` | [x] |
| 21 | **DOMPurify** | Sanitasi HTML PVMBG | `^3.2.2` | `3.5.1` | `MPL-2.0 OR Apache-2.0` | `frontend/node_modules/dompurify/package.json` & https://github.com/cure53/DOMPurify/blob/main/LICENSE | Sanitasi konten HTML resmi PVMBG | [x] |
| 22 | **OpenStreetMap, Nominatim & Overpass** | Basemap, Geocode & POI Faskes | Layanan Terbuka | Eksternal (via backend proxy) | `ODbL` | https://www.openstreetmap.org/copyright | Pencarian lokasi, POI RS & basemap | [ ] *(Verifikasi runtime live Hari 2)* |
| 23 | **Open-Meteo (Forecast & Elevation)** | Cuaca, Angin & Elevasi | Layanan Terbuka | Eksternal (via backend proxy) | `CC-BY-4.0` (server `AGPL-3.0`) | https://open-meteo.com/en/terms | Konteks hujan/angin & `/v1/elevation` | [ ] *(Verifikasi runtime live Hari 2)* |
| 24 | **OSRM** | Rute Evakuasi Vektor | Layanan Terbuka | Eksternal (via backend proxy) | `BSD-2-Clause` | https://github.com/Project-OSRM/osrm-backend/blob/master/LICENSE.TXT | Routing vektor jalan kaki evakuasi | [ ] *(Verifikasi runtime live Hari 2)* |
| 25 | **Web Audio, Web Speech, Canvas & SVG** | SOS Whistle, Suara, Kartu/Poster & Ikon | Browser Native | Standar Browser | W3C Open Web Standards | — | Fitur darurat offline & grafik SVG | [x] |
| 26 | **Plus Jakarta Sans** | Tipografi Utama UI | Google Fonts (`index.html`) | Webfont (`wght@400..800`) | `OFL-1.1` (SIL Open Font License) | https://github.com/tokotype/PlusJakartaSans/blob/master/OFL.txt | Huruf antarmuka utama keterbacaan tinggi | [x] |
| 27 | **IBM Plex Mono** | Tipografi Tabular & Koordinat | Google Fonts (`index.html`) | Webfont (`wght@400..600`) | `OFL-1.1` (SIL Open Font License) | https://github.com/IBM/plex/blob/master/LICENSE.txt | Angka tabular, koordinat peta & cap waktu | [x] |
| 28 | **Aset SVG Internal GENTING** | Ikon Kustom & Relief Peta | In-Repo (`frontend/public/` & `GentingIcons.jsx`) | 100% Karya Internal | `MIT` (Karya Internal Proyek) | `frontend/public/icon.svg`, `frontend/public/assets/geo_relief_*.svg`, `frontend/src/shared_ui/design_system/GentingIcons.jsx` | Ikon kebencanaan & ornamen relief tanpa library ikon eksternal | [x] |

---

## 3. Ringkasan Audit Dependensi Transitif & Pemeriksaan Blacklist

### 3.1 Dependensi Transitif Backend (`.venv`, 37 Package Terinstal)
Seluruh 37 package Python (langsung + transitif) telah diperiksa melalui `importlib.metadata`:
- **`MIT`:** `annotated-doc` (`0.0.7`), `annotated-types` (`0.8.0`), `anyio` (`4.16.0`), `fastapi` (`0.168.0`), `h11` (`0.16.0`), `httptools` (`0.9.0`), `iniconfig` (`2.3.1`), `narwhals` (`2.31.0`), `pip` (`26.2.2`), `pluggy` (`1.7.0`), `pydantic` (`2.14.4`), `pydantic_core` (`2.50.5`), `pydantic-settings` (`2.16.4`), `pytest` (`9.2.0`), `PyYAML` (`6.0.4`), `typing-inspection` (`0.4.5`), `uvloop` (`0.24.0`), `watchfiles` (`1.3.0`).
- **`BSD-3-Clause` / `BSD-2-Clause`:** `click` (`8.5.1`), `cloudpickle` (`3.1.3`), `httpcore` (`1.0.9`), `httpx` (`0.29.0`), `idna` (`3.22`), `joblib` (`1.6.0`), `numpy` (`2.5.5`, multi-permissive `BSD-3-Clause AND 0BSD AND MIT AND Zlib AND CC0-1.0`), `Pygments` (`2.21.0`, `BSD-2-Clause`), `python-dotenv` (`1.2.4`), `scikit-learn` (`1.10.0`), `scipy` (`1.18.1`, `BSD-3-Clause` pada `LICENSE.txt`), `starlette` (`1.10.0`), `threadpoolctl` (`3.8.0`), `uvicorn` (`0.56.0`), `websockets` (`17.4`).
- **`Apache-2.0` / Dual Permissive:** `opentelemetry-api` (`1.46.1`, `Apache-2.0`), `packaging` (`26.4`, `Apache-2.0 OR BSD-2-Clause`).
- **`PSF-2.0`:** `typing_extensions` (`4.16.0`).
- **`MPL-2.0`:** `certifi` (`2026.11.20`).
- **Status Kepatuhan Backend:** **0 pelanggaran blacklist**, seluruh dependensi berlisensi open-source yang diizinkan proyek.

### 3.2 Dependensi Transitif Frontend (`frontend/package-lock.json`, 453 Entri)
Seluruh 453 entri package pada `frontend/package-lock.json` telah diaudit:
- `MIT`: 404 entri
- `ISC`: 20 entri
- `BlueOak-1.0.0`: 9 entri *(lisensi permisif OSI-style pada dependensi CLI tooling build seperti `jackspeak` / `path-scurry`)*
- `Apache-2.0`: 7 entri
- `BSD-2-Clause`: 5 entri
- `BSD-3-Clause`: 5 entri
- `CC-BY-4.0`: 1 entri
- `(MPL-2.0 OR Apache-2.0)`: 1 entri (`dompurify@3.5.1`)
- `(MIT OR CC0-1.0)`: 1 entri
- **Pemeriksaan Blacklist:** `0` kecocokan untuk `react-leaflet`, `mapbox-gl`, `redis`, `supabase`, `telegraf`, `node-telegram-bot-api`, maupun SDK API berbayar.

### 3.3 Audit Aset Font & SVG Frontend (Sinkronisasi Hari 2)
- **Tipografi Web (`frontend/index.html`):** Menggunakan `Plus Jakarta Sans` (`OFL-1.1`) dan `IBM Plex Mono` (`OFL-1.1`) melalui Google Fonts dengan fallback font sistem bawaan saat offline.
- **Ikon & Grafis SVG:** Seluruh ikon aplikasi ditulis sebagai komponen SVG inline internal di `frontend/src/shared_ui/design_system/GentingIcons.jsx`, ditambah aset vektor internal `frontend/public/icon.svg`, `frontend/public/assets/geo_relief_backdrop.svg`, dan `frontend/public/assets/geo_relief_dark.svg`. Tidak ada library ikon eksternal proprietary maupun berlisensi non-OSI yang dipasang di `frontend/package.json`.

### 3.4 Pemisahan Tooling Pengembangan Global vs Dependensi Runtime Aplikasi
- Perkakas pengembangan lokal yang dipasang secara global di luar direktori proyek tidak menjadi bagian dari manifest aplikasi (`backend/requirements.txt` maupun `frontend/package.json`) dan tidak dibundel ke dalam artefak runtime GENTING.
- Tidak ada package audit tambahan yang ditambahkan ke manifest aplikasi.

---

## 4. Verifikasi Otomatis Sebelum Merge ke `main` (Hari 2)

```bash
# Audit Frontend (ringkasan lisensi lockfile / license-checker di luar manifest aplikasi)
cd frontend && npx license-checker --summary

# Audit Backend (via importlib.metadata atau pip-licenses di venv terisolasi)
cd backend && ../.venv/bin/python -m pip check
```
Seluruh komponen kode, library, font (`OFL-1.1`), dan aset SVG aplikasi telah teraudit `[x]` pada Hari 2 (100% open source OSI/OFL/Open Data); 3 item layanan eksternal live (`OpenStreetMap`, `Open-Meteo`, `OSRM`) menanti verifikasi endpoint live final sebelum merge ke `main`.
