# ATURAN WAJIB TIM ENGINEERING — GENTING (Project-Magma)

Dokumen ini adalah **aturan mengikat** bagi seluruh **4 anggota tim (`Heru`, `Yurradin`, `Amirul`, `Basir`)** selama pengembangan hackathon hingga pemeliharaan portofolio pasca-event. Pelanggaran terhadap aturan keamanan atau fair-use dapat berakibat **pencabutan kredensial oleh panitia** atau **pemblokiran IP oleh CSRIT Task Force ESDM**.

---

## 1. Keamanan Kredensial & Zero Secret Leak
1. **1 Tim = 1 Pasang Kredensial:** Kredensial (`PVMBG_APP_ID` dan `PVMBG_SECRET_KEY`) bersifat rahasia khusus untuk tim ini. **Dilarang keras** membagikan ke luar tim, grup umum, screenshot, ataupun video demo.
2. **Backend-Only API Access:** Proses login (`POST /api/login/stakeholder`) dan SELURUH request ke `/api/v2/**` serta proxy API eksternal **WAJIB** dijalankan di backend FastAPI. Frontend dilarang keras memanggil `/api/v2/**` atau menyimpan `app_id`, `secret_key`, atau `Bearer token`.
3. **Zero Secret Leak di Repo Publik:**
   - File `.env`, `.token_cache.json`, `*.sqlite3*`, serta file konfigurasi lokal editor/alat bantu pribadi (seluruh pola di `.gitignore`) **tidak boleh** di-commit.
   - Hanya `.env.example` berisi placeholder dummy (`00000000-0000-0000-0000-000000000000` / `REPLACE_WITH_TEAM_SECRET_KEY`) yang boleh masuk repositori.
4. **Masa Berlaku Kredensial Hackathon:** Pasangan kredensial PVMBG tim berlaku sampai **14 Desember 2026 pukul 07.00 WIB**. Setelah masa berlaku berakhir, aplikasi tetap berjalan penuh sebagai portofolio menggunakan `DATA_MODE=mock` berbasis `backend/snapshots/`.

### Protokol Darurat Jika Secret Tidak Sengaja Ter-Commit / Ter-Push
1. **STOP & LAPORKAN SEGERA (< 5 MENIT):** Beri tahu seluruh tim dan **segera hubungi panitia hackathon / PVMBG** untuk mencabut (`revoke`) dan merotasi pasangan `app_id`/`secret_key`.
2. **Bersihkan Riwayat Git:** Jalankan `git filter-repo --invert-paths` (atau `BFG Repo-Cleaner`) lalu `git push --force-with-lease` setelah koordinasi seluruh tim.
3. **Audit Ulang:** Perbarui `.env` lokal dengan kredensial baru dan cek log akses.

---

## 2. Aturan API PVMBG, Token Reuse (1x/Jam) & Anti-Polling
1. **Limit Login 1x/Jam:** Endpoint `POST /api/login/stakeholder` dibatasi **1 login sukses per jam** dan **10 percobaan gagal per jam** per `app_id`. Backend wajib menyimpan token di SQLite WAL / disk lokal dengan *single-flight mutex lock* dan me-reuse token hingga mendekati `expired_at` (`00:00 UTC / 07:00 WIB` H+1).
2. **Rate Limit `/api/v2/**`:** Maksimal **60 request/menit** dan **5.000 request/hari** per `app_id`. Jika menerima HTTP `429`, **wajib** hormati header `Retry-After` dan fallback ke cache/snapshot.
3. **Dilarang Keras Polling < 3 Detik:** Tidak boleh ada `setInterval`, `while True`, atau auto-refetch dengan interval `< 3000 ms`. Gunakan manual refresh atau interval minimal `>= 60000 ms`.
4. **Auto-Update Wi-Fi Cerdas:** Fitur auto-update paket offline saat Wi-Fi wajib mengecek selisih TTL (`>= 1–3 jam`) atau perubahan `pack_hash` sebelum mengunduh ulang paket.
5. **Mode Mock Wajib:** Gunakan `DATA_MODE=mock` selama pengembangan harian agar kuota live tidak habis.

---

## 3. Aturan Peta WMS (Leaflet) & Larangan Scraping Offline
1. **Endpoint WMS Publik Langsung:** `https://vsi.esdm.go.id/data/api/public/geohazard/map-layer/wms` dipanggil langsung oleh Leaflet vanilla (`L.tileLayer.wms`) di frontend saat online dengan parameter wajib `version: '1.1.1'`, `tiled: true`, `format: 'image/png'`, `transparent: true`, dan nama layer `workspace:nama_layer` (7 layer resmi `pmbgi:*`).
2. **Service Aktif:** Hanya `GetMap`, `GetFeatureInfo` (wajib debounce `>= 500 ms`), dan `GetLegendGraphic`.
3. **Larangan Keras `403` & Offline Tile Scraping:**
   - **DILARANG** memanggil `GetCapabilities` (mengembalikan HTTP `403`).
   - **DILARANG KERAS** melakukan pre-fetching massal, scraping, atau menyimpan tile gambar WMS PVMBG ke dalam paket offline/IndexedDB. Untuk mode offline, gunakan hanya data JSON + rute vektor GeoJSON + **Kompas GPS Offline**. Pelanggaran Fair Use (Ketentuan Teknis 3.4 & Peraturan 10.1) berisiko pemblokiran IP publik oleh CSRIT Task Force ESDM.

---

## 4. Integritas Data, Pemisahan Informasi & Privasi Warga
1. **Data Potensi/Kerentanan Resmi DILARANG Dimodifikasi:** Nilai **KRB Gunungapi, ZKGT Gerakan Tanah, KRB Gempa, KRB/Potensi Tsunami, serta `my-location` PVMBG** tidak boleh diprediksi ulang, diubah skornya, atau ditimpa oleh modul cuaca maupun `scikit-learn`.
2. **Disclaimer `volcano_advisory`:** Jika `my-location` mengembalikan `volcano_advisory` (`indga = 0`), wajib tampilkan `remark` apa adanya dengan label *"Pemodelan / Prakiraan Awal (Bukan Zona KRB Resmi)"*.
3. **Pemisahan Konteks Cuaca & Warga:** Data hujan/angin Open-Meteo dan kiriman Posko Forum Keluarga (wajib label *"Laporan Warga (Belum Terverifikasi Petugas)"*) harus ditampilkan terpisah dari status resmi PVMBG.
4. **Privasi Posko Keluarga:** Dilarang meminta atau menyimpan **NIK**, nomor KK, atau data identitas kependudukan sensitif.
5. **Analitik ML Khusus Riwayat:** `scikit-learn` (tren musiman & `DBSCAN`) hanya boleh mengolah **data riwayat kejadian historis** (VEN, VONA, gempa, gerakan tanah).
6. **Sanitasi HTML Wajib:** Field HTML PVMBG wajib dibersihkan dengan `DOMPurify` sebelum dirender.

---

## 5. Aturan 100% Open Source & Layanan Terbuka
- Gunakan hanya paket berlisensi OSI-approved / open data (`MIT`, `Apache-2.0`, `BSD-2/3-Clause`, `ISC`, `PSF`, `Public Domain`, `ODbL`, `CC-BY-4.0`).
- **DILARANG:** `react-leaflet` (Hippocratic), `mapbox-gl` v2+, Redis `>= 7.4` (RSALv2/SSPL), layanan elevasi selain Open-Meteo, Telegram Bot, Supabase, dan API LLM/OCR berbayar.
- Catat setiap dependensi baru di [docs/OPEN_SOURCE_AUDIT.md](docs/OPEN_SOURCE_AUDIT.md).

---

## 6. Alur Kerja Git Tim 4 Orang (WAJIB DIPATUHI)

### Struktur Branch Resmi
- `main` — Branch rilis stabil & demo akhir (**DILARANG push langsung ke `main`**).
- `dev` — Branch integrasi harian tim (**DILARANG push langsung ke `dev`**; masuk hanya melalui Pull Request).
- Branch kerja anggota (dibuat dari `dev`):
  - `heru` — Backend Core, Auth Vault, Multi-API & Posko API
  - `yurradin` — Peta Leaflet WMS, *Golden Time* & Engine Offline PWA
  - `amirul` — Mode Siaga, Mode GENTING, Forum UI, Titik Keluarga & Komunitas
  - `basir` — Analitik Historis, Cek Fakta Cepat, Snapshot, Audit & Video Demo

### Perintah Git Siap Salin
```bash
# 1. Mulai kerja di branch masing-masing (sinkronkan dulu dengan dev terbaru)
git checkout dev
git pull origin dev
git checkout <nama_branch_anda>   # heru | yurradin | amirul | basir
git merge dev

# 2. Commit perubahan dengan Conventional Commits & standar snake_case
git add -A
git commit -m "feat(offline_pack): add wifi auto-update hash check"
git push origin <nama_branch_anda>

# 3. Buka Pull Request di GitHub: <nama_branch_anda> -> dev
# 4. Setelah semua modul teruji di dev, Lead/Heru membuat PR: dev -> main
```

### Checklist Wajib Review PR ke `dev`
- [ ] Tidak ada file `.env`, token cache, `.sqlite3`, atau konfigurasi editor lokal yang ikut masuk.
- [ ] Hanya menyentuh folder milik sendiri (atau sudah koordinasi jika menyentuh shell/kontrak bersama).
- [ ] Penamaan mengikuti [CODING_STANDARDS.md](CODING_STANDARDS.md) (`snake_case` variabel/fungsi/JSON/SQLite, `PascalCase` komponen JSX/Class, `kebab-case` route API).
- [ ] Tidak ada polling `< 3 detik`, tidak ada `GetCapabilities`, dan tidak ada scraping tile WMS.
- [ ] Berjalan normal pada `DATA_MODE=mock`.
