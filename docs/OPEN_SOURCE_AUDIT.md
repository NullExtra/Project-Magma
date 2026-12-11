# Audit Kepatuhan 100% Open Source — GENTING (Project-Magma)

> **Aturan Wajib Hackathon:** Seluruh komponen perangkat lunak pada hasil akhir proyek — termasuk **runtime, framework, library, database, map engine, basemap, ikon, font, dan layanan pendukung** — **WAJIB menggunakan komponen Open Source / Terbuka** dengan lisensi yang jelas.
> **Penanggung Jawab Audit:** **Basir** (Branch: `basir`).

---

## 1. Kebijakan Lisensi

### 1.1 Lisensi yang Diizinkan (OSI-Approved / Open Data)
- **Permissive:** `MIT`, `Apache-2.0`, `BSD-2-Clause`, `BSD-3-Clause`, `ISC`, `PSF-2.0`, `Unlicense`, `CC0-1.0` / `Public Domain` (`SQLite`).
- **Weak Copyleft / Dual:** `MPL-2.0` (mis. `DOMPurify`), `LGPL-2.1` / `LGPL-3.0`.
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

## 2. Inventaris Resmi Tech Stack GENTING

| No | Komponen | Kategori | Versi Target | Lisensi Resmi | Sumber / Referensi Lisensi | Status Audit |
| :---: | :--- | :--- | :--- | :--- | :--- | :---: |
| 1 | **Python** | Runtime Backend | `>= 3.11` | `PSF-2.0` | https://docs.python.org/3/license.html | [ ] |
| 2 | **FastAPI** | Framework Backend | `^0.115` | `MIT` | https://github.com/fastapi/fastapi/blob/master/LICENSE | [ ] |
| 3 | **Uvicorn** | ASGI Server | `^0.32` | `BSD-3-Clause` | https://github.com/encode/uvicorn/blob/master/LICENSE.md | [ ] |
| 4 | **HTTPX** | HTTP Client Async | `^0.27` | `BSD-3-Clause` | https://github.com/encode/httpx/blob/master/LICENSE.md | [ ] |
| 5 | **Pydantic & pydantic-settings** | Validasi & Env | `^2.x` | `MIT` | https://github.com/pydantic/pydantic/blob/main/LICENSE | [ ] |
| 6 | **SQLite (WAL Mode)** | Cache, Token Vault & Posko DB | Built-in Python | `Public Domain` | https://www.sqlite.org/copyright.html | [ ] |
| 7 | **scikit-learn & numpy** | Analitik Historis (DBSCAN & Tren) | `^1.x` | `BSD-3-Clause` | https://github.com/scikit-learn/scikit-learn/blob/main/COPYING | [ ] |
| 8 | **Node.js** | Tooling Frontend | `>= 20 LTS` | `MIT` | https://github.com/nodejs/node/blob/main/LICENSE | [ ] |
| 9 | **React & ReactDOM** | UI Library | `^18.x / ^19.x` | `MIT` | https://github.com/facebook/react/blob/main/LICENSE | [ ] |
| 10 | **Vite** | Build Tool Frontend | `^5.x / ^6.x` | `MIT` | https://github.com/vitejs/vite/blob/main/LICENSE | [ ] |
| 11 | **Tailwind CSS** | CSS Framework | `^3.x / ^4.x` | `MIT` | https://github.com/tailwindlabs/tailwindcss/blob/main/LICENSE | [ ] |
| 12 | **Leaflet (vanilla)** | Map Engine | `^1.9.4` | `BSD-2-Clause` | https://github.com/Leaflet/Leaflet/blob/main/LICENSE | [ ] |
| 13 | **vite-plugin-pwa & Workbox** | Service Worker / PWA | `^0.20+` | `MIT` | https://github.com/vite-pwa/vite-plugin-pwa/blob/main/LICENSE | [ ] |
| 14 | **`idb`** | Wrapper IndexedDB Ringan | `^8.x` | `ISC` | https://github.com/jakearchibald/idb/blob/main/LICENSE | [ ] |
| 15 | **DOMPurify** | Sanitasi HTML PVMBG | `^3.x` | `Apache-2.0 / MPL-2.0` | https://github.com/cure53/DOMPurify/blob/main/LICENSE | [ ] |
| 16 | **OpenStreetMap, Nominatim & Overpass** | Basemap, Geocode & POI Faskes | Live API | `ODbL` | https://www.openstreetmap.org/copyright | [ ] |
| 17 | **Open-Meteo (Forecast & Elevation)** | Cuaca, Angin & Elevasi | Live API | `CC-BY-4.0` (AGPL-3.0 backend) | https://open-meteo.com/en/terms | [ ] |
| 18 | **OSRM** | Rute Evakuasi Vektor | Live API | `BSD-2-Clause` | https://github.com/Project-OSRM/osrm-backend/blob/master/LICENSE.TXT | [ ] |
| 19 | **Web Audio, Web Speech, Canvas & SVG** | SOS Whistle, Suara, Kartu/Poster & Ikon | Browser Native | W3C Open Web Standards | — | [ ] |
| 20 | **pytest & Vitest** *(opsional tes)* | Pengujian | Latest | `MIT` | https://github.com/pytest-dev/pytest/blob/main/LICENSE | [ ] |

---

## 3. Verifikasi Otomatis Sebelum Merge ke `main` (Hari 2)

```bash
# Audit Frontend
cd frontend && npx license-checker --summary

# Audit Backend
cd backend && pip install pip-licenses && pip-licenses --format=markdown --with-urls
```
Pastikan seluruh baris pada tabel Bagian 2 berstatus `[x]` sebelum video demo direkam dan branch `dev` di-merge ke `main`.
