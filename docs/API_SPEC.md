# Spesifikasi Teknis API — MAGMA Open API v2 & WMS PVMBG

> **Sumber Resmi:** Postman Documenter — *MAGMA - OPEN API v2 (Public)* (`https://documenter.getpostman.com/view/8106830/2sBY4Mu1rW`), diekstrak dan diverifikasi seluruh **44 endpoint** (tidak ada endpoint yang terlewat atau dikarang).
> **Base URL Utama:** `https://vsi.esdm.go.id/data`

---

## 1. Ringkasan Autentikasi, Rate Limit & Aturan Akses

### 1.1 Mekanisme Autentikasi (`/api/v2/**`)
- **Seluruh endpoint `/api/v2/**` WAJIB memakai Bearer Token** yang didapat dari `POST /api/login/stakeholder`.
- Autentikasi menggunakan pasangan **`app_id` (UUID)** + **`secret_key`** yang diterbitkan PVMBG untuk tim (bukan username/password).
- **WAJIB Backend-Only:** Login dan seluruh panggilan `/api/v2/**` hanya boleh dieksekusi oleh server backend. Frontend **dilarang keras** menyimpan `app_id`, `secret_key`, maupun `Bearer token`.
- **Masa Berlaku Token:** Token berlaku sepanjang masa langganan `app_id` (lihat `days_remaining` dan `expired_at`), berakhir pada `00:00 UTC` (`07:00 WIB`) keesokan hari setelah tanggal `expired_at`. Jika `app_id` dicabut/dinonaktifkan, token langsung ditolak dengan HTTP `401`/`403`.

### 1.2 Batas Login & Rate Limit Resmi
| Jenis Batas | Cakupan | Nilai Maksimum | Perilaku Saat Melebihi Batas (HTTP `429`) |
| :--- | :--- | :--- | :--- |
| **Login Sukses** | Per `app_id` | **1 permintaan / jam** | `429` (`Login limit reached; reuse your existing token`) + header `Retry-After` |
| **Login Gagal** | Per `app_id` | **10 percobaan / jam** | `429` (`Too many failed login attempts...`), tetap diblokir walau secret benar sampai `Retry-After` habis |
| **Rate Limit Global `/api/v2/**`** | Per `app_id` (bukan per IP) | **60 request / menit** & **5.000 request / hari** (reset `00:00 UTC / 07:00 WIB`) | `429` (`Rate limit exceeded: 60 requests per minute`) + header `Retry-After` & `X-RateLimit-Limit` |
| **My Location (`/api/public/geohazard/my-location`)** | Per Caller IP | **60 request / detik** | `429` (`Too many requests, please try again shortly`) |
| **WMS Publik (`/api/public/geohazard/map-layer/wms`)** | Per IP / Fair Use | Tidak ada batas eksplisit per menit, namun tunduk pada **Ketentuan Teknis 3.4 & Peraturan 10.1** | Dilarang polling terus-menerus atau bulk tile scraping (berisiko blokir IP oleh CSRIT Task Force ESDM) |

### 1.3 Kode Error Standar
- `400 Bad Request`: Parameter tidak valid / di luar rentang (misal `lat`/`lng` di luar wilayah Indonesia pada `my-location`).
- `401 Unauthorized`: `app_id` bukan UUID valid, pasangan `app_id`/`secret_key` salah (`Invalid app_id or secret_key`), atau Bearer token tidak valid/dicabut.
- `403 Forbidden`: `app_id` dinonaktifkan/kedaluwarsa, atau panggilan WMS memakai `GetCapabilities`, layer tanpa prefix `workspace:`, atau workspace yang tidak diizinkan.
- `404 Not Found`: ID/slug/route/SCNL/noticenumber tidak ditemukan. Khusus WMS, `404` bisa berarti nama layer tidak dikenal **atau** `bbox`/grid tile tidak selaras (bukan selalu auth error).
- `429 Too Many Requests`: Batas login atau rate limit terlampaui. **Wajib** baca header `Retry-After` (detik) dan jangan melakukan retry loop agresif.

---

## 2. Strategi Penyimpanan Token Persisten (Wajib Limit 1x/Jam)

Karena batas **1 login sukses per jam**, backend tidak boleh login saat setiap request atau setiap restart server:

1. **Persistent Token Store:** Simpan JSON hasil login (`token`, `type`, `days_remaining`, `expired_at`, `fetched_at`) di disk lokal yang masuk `.gitignore` (misal `./backend/.token_cache.json` atau tabel `auth_tokens` di SQLite `./backend/.cache_store.sqlite3`).
2. **Reuse Sebelum Kedaluwarsa:** Pada setiap panggilan `/api/v2/**`, baca token dari persistent cache terlebih dahulu. Anggap token valid selama waktu saat ini masih `< expired_at + 1 hari (00:00 UTC)` dengan buffer aman (misal 1 jam sebelum kedaluwarsa).
3. **Single-Flight Lock (Mutex):** Jika ada 10 request masuk bersamaan saat token belum ada atau mendapat HTTP `401`, gunakan mutex/async lock agar hanya **1 proses** yang memanggil `/api/login/stakeholder`, sementara request lain menunggu hasilnya.
4. **Penanganan `429` Saat Login:** Jika login terkena `429`, catat timestamp `retry_until = now + Retry-After` di storage agar server tidak menembak login lagi sebelum jendela waktu reset, dan fallback ke `DATA_MODE=mock` / stale cache bila diizinkan konfigurasi.

---

## 3. Daftar Lengkap 44 Endpoint MAGMA Open API v2

### A. Authentication (1 Endpoint)
| # | Nama | Method & Endpoint | Auth | Parameter Utama | Response & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 1 | **Login** | `POST /api/login/stakeholder` | Query `app_id` + `secret_key` | Query: `app_id` (UUID), `secret_key` (string) | `200`: `{ token, type: "Bearer", days_remaining, expired_at }`. **Limit: 1 sukses/jam, 10 gagal/jam.** |

### B. Geohazard API — Status dan Informasi (6 Endpoint)
| # | Nama | Method & Endpoint | Auth | Parameter Utama | Response & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 2 | **Daftar Laporan Khusus** | `GET /api/v2/press-release` | Bearer | Query opsional: `search`, `page` (def 1), `limit` (def 15, max 100), `volcode`, `start_date`, `end_date` (`YYYY-MM-DD`) | Paginated (`data`, `links`, `meta`). Hanya metadata (tanpa konten HTML penuh). |
| 3 | **Detail Laporan Khusus** | `GET /api/v2/press-release/:route` | Bearer | Path: `route` (slug dari endpoint #2) | `{ success, data }`. Berisi `content` (HTML), `documents[]`, `maps[]`, `images[]`, `hit` (tiap panggilan menambah `hit`!). |
| 4 | **Daftar Gunung Api Aktif** | `GET /api/v2/volcano/list` | Bearer | — | **Plain JSON Array** (tanpa wrapper `data`/`meta`). Berisi `ga_code`, `smithsonian_id`, `ga_nama_gapi`, `ga_kab_gapi`, `ga_prov_gapi`, `ga_elev_gapi`, `ga_lat_gapi`, `ga_lon_gapi`, `ga_status` (1–4), `has_vona`, `since`. |
| 5 | **Tingkat Aktivitas Gunung Api** | `GET /api/v2/volcano/list/status` | Bearer | — | `{ url, latest: [{ level, status, jumlah, daftar_gunungapi[] }] }`. |
| 6 | **Tingkat Aktivitas & Tanggal Berlaku** | `GET /api/v2/volcano/list/status-date` | Bearer | — | `{ url, latest: [{ level, status, jumlah, daftar_gunungapi: [{ name, date }] }] }`. Selalu 4 entri (Level I–IV). |
| 7 | **Highlights** | `GET /api/v2/home/esdm` | Bearer | — | `{ gunung_api: { headers, exception, original[] }, gerakan_tanah, gempa_bumi }`. Perhatikan `gunung_api.original[].daftar_gunungapi[].date` berformat `d-m-Y`. |

### C. Geohazard API — Gunung Api: VAR, VEN, VONA, Visual, Seismik (16 Endpoint)
| # | Sub-Folder & Nama | Method & Endpoint | Auth | Parameter Utama | Response & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 8 | **VAR: Daftar Laporan** | `GET /api/v2/volcano/var` | Bearer | — | **Plain JSON Array** berisi laporan VAR terbaru untuk setiap gunung api (`gunung_api`, `laporan_terakhir`, `url`, `share`). |
| 9 | **VAR: Laporan per Gunung Api** | `GET /api/v2/volcano/var/:code` | Bearer | Path: `code` (mis. `KRA`); Query: `page` (def 1) | Paginated (`data`, `links`, `meta`). Cadence laporan: 24 jam (Level I–II), 6 jam (Level III–IV). |
| 10 | **VAR: by Code & Noticenumber** | `GET /api/v2/volcano/var/:code/:noticenumber` | Bearer | Path: `code`, `noticenumber` | Objek tunggal VAR (`gunung_api`, `laporan_terakhir`, `url`, `share`). |
| 11 | **VAR: Cari Laporan** | `GET /api/v2/volcano/var/filter` | Bearer | Query: `code` (**wajib**), `start_date` (min `2015-05-01`), `end_date`, `page` (15/hal) | **QUINK:** Memakai *legacy flat pagination* (`data`, `current_page`, `last_page`, `total`, `next_page_url`, dll. di top-level, bukan `links`/`meta`). |
| 12 | **VEN: Daftar Kejadian Letusan** | `GET /api/v2/volcano/ven` | Bearer | Query: `page` (def 1, 15/hal) | Paginated (`data`, `links`, `meta`). Berisi `id`, `code_ga`, `nama_gunung_api`, `local_datetime`, `iso_datetime`, `foto`, `tingkat_aktivitas`, `rekomendasi`, `deskripsi.{visual,instrumental}`. |
| 13 | **VEN: Data per Kejadian Letusan** | `GET /api/v2/volcano/ven/:id` | Bearer | Path: `id` (UUID) | `{ success, data }`. Bentuk sama dengan item #12. |
| 14 | **VEN: Kejadian Letusan Terkini** | `GET /api/v2/volcano/ven/latest` | Bearer | — | `{ success, data }`. Letusan terbaru lintas seluruh gunung api. |
| 15 | **VEN: Cari Kejadian Letusan** | `GET /api/v2/volcano/ven/filter` | Bearer | Query: `code` (**wajib**), `start_date` (min `2015-05-01`), `end_date`, `page` | Paginated (`data`, `links`, `meta`). |
| 16 | **VONA: Daftar VONA** | `GET /api/v2/volcano/vona` | Bearer | Query: `page` (def 1, 15/hal) | Paginated (`data`, `links`, `meta`). Berisi `uuid`, `noticenumber`, `smithsonian_id`, `cu_code`, `prev_code`, `vch_summit`, `vch_asl`, `description`, `volcano_information`. |
| 17 | **VONA: VONA by ID** | `GET /api/v2/volcano/vona/:uuid` | Bearer | Path: `uuid` (UUID) | `{ success, data }`. |
| 18 | **VONA: VONA Terkini** | `GET /api/v2/volcano/vona/latest` | Bearer | — | `{ success, data }`. |
| 19 | **VONA: Cari VONA** | `GET /api/v2/volcano/vona/filter` | Bearer | Query: `code` (**wajib**), `start_date` (min `2015-05-01`), `end_date`, `page` | Paginated (`data`, `links`, `meta`). |
| 20 | **Visual: Visual Monitoring** | `GET /api/v2/volcano/visual` | Bearer | Query: `volcano_code`, `page` (**mulai dari `0`**, def `0`), `size` (def 10), `search` | `{ success, data: { total, offset, limit, data: [...] } }`. `id` format `{volcano_code}:{station}:{sensor}:{index}`. URL frame bersifat immutable. `captured_at` bisa `null`/lama jika kamera bermasalah. |
| 21 | **Visual: Visual by ID** | `GET /api/v2/volcano/visual/:id/detail` | Bearer | Path: `id` (mis. `KRA:LV93:CCTV:0`) | `{ success, data }`. Menambah counter `hit`. |
| 22 | **Seismik: Helicorder** | `GET /api/v2/volcano/helicorder` | Bearer | Query: `volcano_code`, `page` (**mulai dari `0`**, def `0`), `size` (def 10), `search` | `{ success, data: { total, offset, limit, data: [...] } }`. Berisi `scnl`, `preview.url` (thumbnail; bila tidak ada data tetap `200 image/png` placeholder). |
| 23 | **Seismik: Render** | `GET /api/v2/volcano/helicorder/:scnl/detail` | Bearer | Path: `scnl` (mis. `GTOH_EHZ_VG_00`) | `{ success, data }`. `preview.url` mengarah ke gambar ukuran penuh on-demand (refresh berkala tiap beberapa menit; jangan di-cache terlalu lama). |

### D. Geohazard API — Gerakan Tanah (4 Endpoint)
| # | Nama | Method & Endpoint | Auth | Parameter Utama | Response & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 24 | **Daftar Tanggapan Gerakan Tanah** | `GET /api/v2/ground-movement` | Bearer | Query: `page` (def 1, 15/hal) | Paginated (`data`, `links`, `meta`). `deskripsi`, `kerentanan`, `rekomendasi` berupa potongan teks polos maks 300 karakter (`…`). `rekomendasi: null` artinya masih evaluasi tim lapangan. |
| 25 | **Gerakan Tanah by ID** | `GET /api/v2/ground-movement/:id` | Bearer | Path: `id` (UUID) | `{ success, data: { laporan, rekomendasi[], share } }`. `laporan.deskripsi` adalah HTML penuh; `rekomendasi` berupa array fragmen HTML. Memanggil endpoint ini menambah view count. |
| 26 | **Tanggapan Kejadian Terkini** | `GET /api/v2/ground-movement/latest` | Bearer | — | `{ success, data: { laporan, rekomendasi[], share } }`. Sama seperti #25. |
| 27 | **Cari Tanggapan Kejadian** | `GET /api/v2/ground-movement/filter` | Bearer | Query (semua opsional, digabung `AND`): `start_date`, `end_date`, `search`, `province_id`, `city_id`, `page` | Paginated (`data`, `links`, `meta`). Format ringkasan sama seperti #24. |

### E. Geohazard API — Gempa Bumi (4 Endpoint)
| # | Nama | Method & Endpoint | Auth | Parameter Utama | Response & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 28 | **Daftar Kajian Gempa Bumi** | `GET /api/v2/earthquake-tsunami` | Bearer | Query: `page` (def 1, 15/hal) | Paginated (`data`, `links`, `meta`). Memuat gempa dirasakan & M > 5.0. Field `deskripsi` & `rekomendasi` berformat HTML, `magnitude` (SR), `kedalaman` (km), `intensitas` (MMI, bisa `null`), `berpotensi_tsunami` (boolean), `thumbnail` (bisa `null`). |
| 29 | **Gempa by ID** | `GET /api/v2/earthquake-tsunami/:id` | Bearer | Path: `id` (UUID) | `{ success, data }`. Bentuk sama seperti item pada #28. |
| 30 | **Kejadian Gempa Bumi Terkini** | `GET /api/v2/earthquake-tsunami/latest` | Bearer | — | `{ success, data }`. |
| 31 | **Cari Kejadian Gempa Bumi** | `GET /api/v2/earthquake-tsunami/filter` | Bearer | Query (opsional, `AND`): `start_date`, `end_date` (WIB), `search` (nama wilayah), `page` | Paginated (`data`, `links`, `meta`). |

### F. Geohazard API — Geohazard Dashboard (3 Endpoint)
| # | Nama | Method & Endpoint | Auth | Parameter Utama | Response & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 32 | **Dashboard: Tingkat Aktivitas Gunung Api** | `GET /api/v2/geohazard-dashboard/gunung-api` | Bearer | — | `{ url: "", latest: [{ level, status, jumlah, daftar_gunungapi[] }] }`. |
| 33 | **Dashboard: Rekomendasi Teknis** | `GET /api/v2/geohazard-dashboard/rektek` | Bearer | — | **Plain JSON Object** tanpa wrapper `data`: key memakai tanda hubung: `lapsus`, `gerakan-tanah`, `analisis-geologi` (masing-masing `{ date, context, url }` atau `null`). |
| 34 | **Dashboard: Statistics** | `GET /api/v2/geohazard-dashboard/statistics` | Bearer | Query: `period` (int, def `1`, min `1` hari ke belakang) | **Plain JSON Object**: `{ var: int, ven: int, vona: int }`. |

### G. Geohazard API — Wilayah Administratif (3 Endpoint)
| # | Nama | Method & Endpoint | Auth | Parameter Utama | Response & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 35 | **Daftar Provinsi** | `GET /api/v2/area/provinces` | Bearer | — | `{ success, data: [{ id, name }] }` (38 provinsi, diurutkan abjad). |
| 36 | **Daftar Kabupaten dan Kota** | `GET /api/v2/area/provinces/:province_id/cities` | Bearer | Path: `province_id` (mis. `"11"`, `"32"`) | `{ success, data: [{ id, name }] }`. |
| 37 | **Daftar Kecamatan** | `GET /api/v2/area/cities/:city_id/districts` | Bearer | Path: `city_id` (mis. `"1107"`, `"3273"`) | `{ success, data: [{ id, name }] }`. |

### H. Geospatial API — Publik (3 Endpoint, Tanpa Bearer Token)
| # | Nama | Method & Endpoint | Auth | Parameter Utama | Response & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 38 | **Geohazard Location Awareness** | `GET /api/public/geohazard/my-location` | **No Auth** | Query wajib: `lat` (`-11.5`..`6.5`), `lng` (`94.5`..`141.5`) | Point-in-polygon: `{ provinsi, kab_kota, volcano, volcano_advisory, ground_movement, earthquake, tsunami }`. Tiap hazard bisa `null`. **PENTING:** Jika `volcano_advisory` terisi (`indga = 0`), wajib tampilkan disclaimer `remark` dan JANGAN pernah dilabeli sebagai zona KRB resmi. Limit: `60 req/detik` per IP. |
| 39 | **WMS Layer** | `GET /api/public/geohazard/map-layer/wms` | **No Auth** | `service=WMS`, `request=GetMap\|GetFeatureInfo\|GetLegendGraphic`, `version=1.1.1`, `tiled=true`, `layers=workspace:nama_layer`, `srs=EPSG:3857`, `format=image/png`, `transparent=true` | Proxy GeoServer via GeoWebCache. `GetMap` & `GetLegendGraphic` memiliki `Cache-Control: public, max-age=3600`; `GetFeatureInfo` tidak di-cache. **JANGAN panggil `GetCapabilities` (403).** |
| 40 | **Workspaces & Layers** | `GET /api/public/geohazard/map-layer/layers` | **No Auth** | — | `{ success, data: { workspaces: ["pmbgi", "stakeholder_pvmbg"], layers: [] } }`. Daftar nama layer lengkap diberikan panitia secara terpisah. |

### I. Common Alerting Protocol (CAP) — Publik XML (4 Endpoint, Tanpa Bearer Token)
| # | Nama | Method & Endpoint | Auth | Parameter Utama | Response & Catatan |
| :---: | :--- | :--- | :--- | :--- | :--- |
| 41 | **VONA by Notice Number** | `GET /api/public/cap/vona/:noticeNumber` | **No Auth** | Path: `noticeNumber` (mis. `2026SMR1417`) | XML (`application/xml`) standar CAP v1.2. Immutable per notice, public cache 6 jam. |
| 42 | **VONA by Volcano** | `GET /api/public/cap/vona/latest/:smithsonianId` | **No Auth** | Path: `smithsonianId` (ID Smithsonian, bukan `ga_code`!) | XML CAP v1.2. Public cache 30 detik. |
| 43 | **VEN by UUID** | `GET /api/public/cap/ven/:uuid` | **No Auth** | Path: `uuid` (UUID kejadian letusan) | XML CAP v1.2. Immutable per notice, public cache 6 jam. |
| 44 | **Feed** | `GET /api/public/cap/feed` | **No Auth** | — | Atom XML (`application/atom+xml`) berisi feed VONA & VEN terbaru. Public cache 30 detik. |

---

## 4. Tabel Strategi TTL Cache Backend yang Disarankan

Untuk menjaga total request jauh di bawah limit **60 req/menit** dan **5.000 req/hari** (serta menjaga performa UI):

| Kategori Endpoint | Endpoint | Disarankan TTL Cache | Alasan Teknis |
| :--- | :--- | :--- | :--- |
| **Token Login** | `POST /api/login/stakeholder` | **Persistent sampai H-1 jam kedaluwarsa** | Limit keras **1x/jam**. Simpan ke disk/SQLite, jangan refresh per restart. |
| **Master Referensi Wilayah** | `/api/v2/area/**` | **24 jam (86.400 detik)** | Data provinsi/kabupaten/kecamatan sangat statis. |
| **Daftar Gunung Api Aktif** | `/api/v2/volcano/list` | **15–30 menit (900–1.800 detik)** | Koordinat statis, status berubah jarang. |
| **Status & Dashboard** | `/volcano/list/status*`, `/home/esdm`, `/geohazard-dashboard/*` | **3–5 menit (180–300 detik)** | Ringkasan dashboard; cukup segar tanpa spam API. |
| **Laporan Khusus, VAR, VEN, VONA, Gempa, Gerakan Tanah (Index & Filter)** | `/press-release`, `/var*`, `/ven*`, `/vona*`, `/ground-movement*`, `/earthquake-tsunami*` | **3–5 menit (180–300 detik)** | Data near real-time (cadence VAR 6–24 jam). |
| **Detail Laporan per ID/Slug** | `/press-release/:route`, `/ground-movement/:id`, dll. | **15–60 menit (900–3.600 detik)** | Konten relatif tetap setelah terbit, dan pemanggilan berulang menaikkan `hit` counter di server PVMBG. |
| **Visual Monitoring (Daftar)** | `/api/v2/volcano/visual` | **2–3 menit (120–180 detik)** | URL frame immutable, cukup refresh berkala wajar. |
| **Seismik Helicorder** | `/api/v2/volcano/helicorder/:scnl/detail` | **2–3 menit (120–180 detik)** | Sesuai catatan dokumentasi: gambar render ulang setiap beberapa menit. |
| **Location Awareness** | `/api/public/geohazard/my-location` | **30–60 menit per koordinat (dibulatkan 4 desimal)** | Zona kerentanan spasial tidak berubah tiap menit; pembulatan koordinat mencegah burst saat user klik berdekatan. |
| **CAP XML Detail vs Feed** | `/cap/vona/:noticeNumber`, `/cap/ven/:uuid` vs `/cap/feed` | **6 jam** (detail immutable) / **60 detik** (feed) | Selaras dengan header cache resmi PVMBG. |

---

## 5. Referensi Lengkap Layer Peta WMS Publik (Leaflet)

- **Endpoint WMS:** `https://vsi.esdm.go.id/data/api/public/geohazard/map-layer/wms` (Tanpa Bearer Token; boleh dipanggil langsung dari Leaflet frontend).
- **Workspace Resmi yang Diizinkan:** `pmbgi` dan `stakeholder_pvmbg` (contoh dokumentasi Postman: `stakeholder_pvmbg:Jabar_Zonasi`).
- **Format Nama Layer Wajib:** `workspace:nama_layer`.

### 5.1 Daftar Resmi Layer Workspace `pmbgi`
| Nama Layer Lengkap (`layers=`) | Deskripsi Layer | Catatan Penggunaan |
| :--- | :--- | :--- |
| `pmbgi:KRB_GA_2023_KSP` | Kawasan Rawan Bencana (KRB) Gunungapi | Data resmi PVMBG; tampilkan apa adanya. |
| `pmbgi:ga_rek` | Peta Zona Rekomendasi Gunungapi | Zona rekomendasi resmi sekitar gunung api. |
| `pmbgi:zkgt_indonesia` | Zona Kerentanan Gerakan Tanah Indonesia (ZKGT) | Overlay resmi kerentanan longsor/gerakan tanah. |
| `pmbgi:krb_gempa_bumi_indonesia` | Kawasan Rawan Bencana (KRB) Gempa Bumi Indonesia | Overlay resmi zonasi bahaya gempa. |
| `pmbgi:krb_tsunami_indonesia` | Kawasan Rawan Bencana (KRB) Tsunami Indonesia | Overlay resmi KRB tsunami. |
| `pmbgi:peta_potensi_tsunami_indonesia` | Peta Potensi Tsunami Indonesia | Overlay resmi potensi tsunami. |
| `pmbgi:prakiraan_{year}_{month}` | Peta Prakiraan Gerakan Tanah Bulanan | `year` = 4 digit (mis. `2026`), `month` = angka bulan **tanpa leading zero** (`1`..`12`, mis. Januari = `1`, Oktober = `10`). |

### 5.2 Service WMS yang Aktif & Contoh Implementasi
1. **`GetMap` (Render Tile via Leaflet):**
   ```js
   L.tileLayer.wms('https://vsi.esdm.go.id/data/api/public/geohazard/map-layer/wms', {
     layers: 'pmbgi:KRB_GA_2023_KSP',
     styles: '',
     format: 'image/png',
     transparent: true,
     version: '1.1.1', // Wajib 1.1.1
     tiled: true       // Wajib hint GWC tiling
   }).addTo(map);
   ```
2. **`GetLegendGraphic` (Menampilkan Legenda Resmi):**
   ```text
   https://vsi.esdm.go.id/data/api/public/geohazard/map-layer/wms?service=WMS&version=1.1.1&request=GetLegendGraphic&layer=pmbgi:KRB_GA_2023_KSP&format=image/png
   ```
3. **`GetFeatureInfo` (Klik Poligon pada Peta):**
   Memakai parameter yang sama dengan `GetMap` ditambah `request=GetFeatureInfo`, `query_layers=pmbgi:<nama_layer>`, `info_format=application/json` (atau `text/html`), serta koordinat piksel klik `x`/`y` (WMS 1.1.1) atau `i`/`j` sesuai grid tile. *Catatan: `GetFeatureInfo` tidak di-cache oleh GeoWebCache server, sehingga frontend wajib men-debounce/throttle klik pengguna.*

### 5.3 Peringatan Keras WMS (`403` & Fair Use)
- **HTTP `403 Forbidden`:** Terjadi jika memanggil nama layer tanpa prefix `workspace:`, mengakses workspace di luar yang diizinkan, atau memanggil `request=GetCapabilities`. **DILARANG KERAS memanggil `GetCapabilities`.**
- **Fair Use (Ketentuan Teknis Bagian 3.4 & Peraturan Bagian 10.1):** Wajib memanfaatkan tile caching browser/GWC, dilarang melakukan polling terus-menerus, dan dilarang keras melakukan scraping atau penarikan tile massal secara terprogram (risiko pemblokiran IP publik oleh CSRIT Task Force ESDM).
- **Larangan Offline Tile Scraping:** Untuk mode offline **GENTING**, dilarang keras mengunduh massal tile WMS PVMBG. Paket offline hanya menyimpan JSON lokasi/alert + rute vektor GeoJSON + Kompas GPS Offline.

---

## 6. Spesifikasi API Eksternal Terbuka (Melalui Backend Proxy Bercache)

Seluruh API eksternal gratis berikut dipanggil **melalui backend FastAPI** (`backend/app/modules/external_geo/`) dengan SQLite response cache agar tidak melanggar rate limit publik serta dapat berjalan mulus pada `DATA_MODE=mock`:

| Layanan | Endpoint & Parameter Utama | Fungsi di GENTING | Aturan Fair Use & TTL Cache |
| :--- | :--- | :--- | :--- |
| **Open-Meteo Weather & Wind** | `GET https://api.open-meteo.com/v1/forecast`<br/>Query: `latitude`, `longitude`, `current=precipitation,wind_speed_10m,wind_direction_10m`, `hourly=precipitation`, `past_days=3`, `forecast_days=1` | Konteks curah hujan real-time, akumulasi hujan 24–72 jam, serta arah & kecepatan angin untuk kesadaran arah sebaran abu. | **TTL Cache:** 15–30 menit per koordinat (dibulatkan 3 desimal). **Pemisahan Wajib:** Tampilkan terpisah dari status KRB/ZKGT resmi PVMBG. |
| **Open-Meteo Elevation** | `GET https://api.open-meteo.com/v1/elevation`<br/>Query: `latitude=lat1,lat2,...&longitude=lng1,lng2,...` | Mengambil elevasi (mdpl) titik pengguna, titik faskes/evakuasi, dan sampel sepanjang rute untuk memverifikasi jalur tsunami/lahar selalu ke tempat lebih tinggi. | **TTL Cache:** 24 jam (data topografi statis). Gunakan layanan ini sebagai satu-satunya API elevasi. |
| **OSM Nominatim** | `GET https://nominatim.openstreetmap.org/search`<br/>Query: `q`, `format=jsonv2`, `countrycodes=id`, `limit=5` | Pencarian alamat/kecamatan dalam bahasa awam. | **Wajib:** Hanya dipicu saat tombol cari/debounce `>= 600 ms`, wajib kirim header `User-Agent` khusus aplikasi, **TTL Cache:** 24 jam. |
| **OSM Overpass API** | `POST https://overpass-api.de/api/interpreter`<br/>Query Overpass QL radius 3.000–5.000 m untuk `amenity=hospital\|clinic\|place_of_worship\|school` & `leisure=pitch\|park` | Menemukan fasilitas kesehatan (RS/Puskesmas) dan titik kumpul aman (Masjid, Sekolah, Lapangan) terdekat. | **Wajib:** Cache hasil per grid koordinat (pembulatan 3 desimal) **TTL 6–24 jam** + fallback snapshot bila server Overpass sibuk. |
| **OSRM Public Routing** | `GET https://router.project-osrm.org/route/v1/foot/{lng1},{lat1};{lng2},{lat2}?overview=full&geometries=geojson` | Menghasilkan rute vektor GeoJSON ringan (tanpa gambar tile berat) untuk *Golden Time* evakuasi dan Paket Offline. | **Wajib:** Timeout ketat (`<= 5 detik`) + **Fallback Garis Kompas Langsung** (`LineString` Haversine) jika OSRM publik timeout/gagal. **TTL Cache:** 6 jam. |

