# Product Requirements Document (PRD) — GENTING

> **Nama Produk Final:** **GENTING** (*Gerak Tanggap & Navigasi Geologi Offline-First*)  
> **Repositori:** `Project-Magma` (`https://github.com/NullExtra/Project-Magma.git`)  
> **Tim Pengembang (4 Orang):** **Heru**, **Yurradin**, **Amirul**, **Basir**

---

## 1. Latar Belakang & Problem Statement

Aplikasi informasi kebencanaan sering gagal membantu masyarakat awam di saat kritis karena tiga kontradiksi di lapangan:
1. **Bergantung Penuh pada Sinyal:** Saat letusan gunung api, gempa bumi kuat, atau banjir bandang/longsor memutus menara seluler dan listrik, aplikasi peta berbasis web langsung tidak dapat dibuka.
2. **Boros Baterai & Terlalu Teknis:** Ketika pengguna panik dalam gelap, antarmuka penuh grafik rumit, jargon geologi (*KRB III*, *ZKGT Tinggi*, *MMI VI*, *VONA ORANGE*), dan layar terang justru menyulitkan pengambilan keputusan cepat serta menguras baterai.
3. **Data Geologi Terpisah dari Kebutuhan Evakuasi Nyata:** Warga tidak cukup hanya melihat poligon rawan; mereka butuh tahu apakah curah hujan memicu risiko tambahan, ke mana arah angin abu, di mana RS/Puskesmas atau masjid/lapangan terdekat yang lebih tinggi (mdpl), berapa *Golden Time* jalan kaki membawa lansia, dan bagaimana mengabari keluarga atau warga satu RT.

---

## 2. Visi Produk & Prinsip UX Anti-Kontradiksi

**Visi GENTING:** Menjadikan satu ponsel sebagai alat navigasi darurat kebencanaan geologi yang tetap bekerja **tanpa sinyal (< 2 MB)**, **hemat baterai**, **bebas jargon geologi saat panik**, serta menghubungkan data resmi **PVMBG MAGMA Open API v2** dengan cuaca, elevasi, rute fasilitas kesehatan, dan koordinasi komunitas RT/keluarga.

**Target Pengguna:**
1. **Masyarakat Awam & Keluarga** (termasuk perantau yang memantau keluarga di kampung halaman, orang tua, dan lansia).
2. **Pengurus Komunitas / RT / Desa / Relawan Lokal** yang mengoordinasikan penyebaran informasi warga dan posko darurat.

---

## 3. Tujuh Pilar Fitur Final

### Pilar 1: Paket Bertahan Hidup Tanpa Sinyal + Auto-Update Wi-Fi
- **Tombol "Amankan Wilayah Ini (Offline)":** PWA (`vite-plugin-pwa` / Workbox) + `IndexedDB` (`idb`) menyimpan paket ringan **< 2 MB** berisi:
  - Status bahaya resmi `/api/public/geohazard/my-location`
  - Peringatan terbaru (`CAP`, `VAR`, `VEN`)
  - Maksimal 3 titik evakuasi & faskes terdekat yang sudah terverifikasi elevasinya
  - Rute vektor GeoJSON ringan (OSRM / fallback kompas)
  - Panduan aksi 60 detik
- **Auto-Update Saat Ada Wi-Fi:** Memperbarui paket offline secara otomatis di latar belakang saat mendeteksi Wi-Fi / non-hemat data (`navigator.connection`) dengan fallback lintas browser (`online` + `visibilitychange`) serta sakelar pengaturan pengguna. Wajib memakai pengecekan **TTL (minimal jeda 1–3 jam)** dan perbandingan `pack_hash` agar tidak menguras server.
- **Indikator Kesegaran Data:** Badge status jujur di header (*"Paket Offline Segar — Diperbarui via Wi-Fi 12 menit lalu"* vs *"Mode Offline — Data 5 jam lalu, otomatis diperbarui saat ada Wi-Fi"*).
- **Larangan Keras Fair Use:** Dilarang mengunduh/scraping tile peta WMS PVMBG untuk mode offline. Saat offline, navigasi hanya menggunakan JSON + vektor rute GeoJSON + **Kompas GPS Offline**.

### Pilar 2: Dual-State Adaptive UI (*Mode Siaga* vs *Mode GENTING*)
- **Mode Siaga (Normal):** Tata letak operasional bersih dengan rasio warna **60-30-10 kontras tinggi** (dukungan mode terang/gelap ramah legenda peta, **bebas glassmorphism** dan bebas gradien generik ungu-biru, menggunakan ikon SVG bersih). Menyediakan peta Leaflet vanilla dengan 7 layer WMS `pmbgi:*`, `GetLegendGraphic`, `GetFeatureInfo`, galeri visual CCTV & seismik helicorder, pantau hingga **3 "Titik Keluarga"**, dan analitik historis.
- **Mode GENTING (1-Tap Panic Mode):** Layar gelap **OLED kontras ekstrem** (hemat baterai saat listrik padam), menyembunyikan seluruh menu/grafik rumit, menampilkan **maksimal 3 instruksi aksi berukuran besar**, **Kompas GPS Offline**, **Panduan Suara Offline (`Web Speech API`)**, **Peluit SOS (`Web Audio API`)**, dan **Tombol Salin / SMS Koordinat 2G**.

### Pilar 3: Fusi Multi-API, Akses Faskes & *Golden Time* Evakuasi
- **Fusi API Eksternal Gratis via Backend Proxy Bercache:**
  - **Open-Meteo API:** Curah hujan real-time, akumulasi hujan 24–72 jam, arah & kecepatan angin live, serta **Elevasi (`/v1/elevation`)**.
  - **OSM Nominatim:** Pencarian alamat awam (dipicu klik/debounce `>= 600 ms`, header `User-Agent` khusus, cache backend).
  - **OSM Overpass API:** Pencarian RS/Puskesmas & titik kumpul aman (Masjid, Sekolah, Lapangan) radius 3–5 km + cache backend.
  - **OSRM:** Rute vektor GeoJSON ringan + fallback garis kompas langsung bila server publik timeout.
- **Cek *Golden Time* Evakuasi:** Estimasi waktu tempuh menuju faskes/titik aman dalam 3 profil (*Dewasa Jalan Cepat*, *Membawa Lansia/Anak*, *Malam Hari*), verifikasi elevasi (mdpl) agar rute tsunami/lahar selalu mengarah ke titik lebih tinggi, serta grafik profil tanjakan rute.
- **Pemisahan Data Wajib (Aturan PVMBG):** Konteks hujan & angin selalu ditampilkan pada bagian terpisah dari data KRB, ZKGT, dan Peta Potensi resmi PVMBG.

### Pilar 4: Posko Kabar & Forum Pencarian Keluarga Otomatis
- **Auto-Seeding Ruang Posko:** Backend otomatis membuat Ruang Posko Kejadian untuk setiap insiden terbaru dari `/api/v2/volcano/ven/latest`, `/api/v2/earthquake-tsunami/latest`, dan `/api/v2/ground-movement/latest` menggunakan ID insiden resmi MAGMA.
- **3 Kategori Kartu Terstruktur:** **Kabar Selamat** (`safe`), **Cari Keluarga** (`missing`), dan **Butuh Bantuan / Kelompok Rentan** (`need_help` dengan tag *lansia, balita, ibu hamil, disabilitas*).
- **Offline Outbox:** Kiriman saat sinyal mati masuk ke antrean `IndexedDB` (`client_temp_id` idempotent) dan terkirim otomatis saat sinyal/Wi-Fi kembali, disertai opsi salin format SMS 2G.
- **Disclaimer & Privasi:** Wajib menampilkan label **"Laporan Warga (Belum Terverifikasi Petugas) — Terpisah dari Data Resmi PVMBG"** dan menolak input NIK/data sensitif.

### Pilar 5: Efek Berlipat Komunitas & Keluarga ("1 HP Menyelamatkan 1 RT")
- **Tab "Sebar ke Warga":** Generator otomatis:
  1. **Naskah Pengeras Suara Masjid/Pos Ronda (30 detik)** berbasis status resmi daerah setempat.
  2. **Pesan Teks Ringan WA RT (< 1 KB)** ramah sinyal 2G.
  3. **Kartu/Poster Siaga Keluarga (ekspor PNG / cetak A4)** menggunakan HTML5 Canvas native.
- **Tautan Siaga Orang Tua (*Zero-Setup Family Link / QR*):** Link atau QR berparameter koordinat rumah orang tua yang langsung menampilkan 1 tombol besar *"Simpan Panduan Darurat Rumah Kita (Bisa Tanpa Sinyal)"* tanpa perlu registrasi/login.

### Pilar 6: Cek Fakta Cepat (Rule-Based Deterministik)
- Pencocokan deterministik (*rule-based*, tanpa OCR/LLM berbayar) atas teks pesan berantai atau pilihan gunung/wilayah terhadap `/api/v2/press-release`, `/api/v2/volcano/list/status`, `/api/v2/volcano/ven/latest`, dan `/api/v2/earthquake-tsunami/latest` lengkap dengan sumber tautan resmi PVMBG. Tidak menyimpulkan prediksi bencana.

### Pilar 7: Analitik Pola Fakta Historis (`scikit-learn`)
- Modul `scikit-learn` (`BSD-3-Clause`) khusus mengolah **data riwayat kejadian** (`/api/v2/ground-movement`, `/api/v2/earthquake-tsunami`, `/api/v2/volcano/ven`) untuk tren musiman bulanan dan klastering spasial historis (`DBSCAN`), terpisah tegas dari overlay KRB/ZKGT/Potensi resmi.

---

## 4. Tech Stack Final (100% Open Source OSI-Approved)

- **Backend:** Python 3.11+ (`PSF-2.0`), FastAPI (`MIT`), Uvicorn (`BSD-3-Clause`), HTTPX (`BSD-3-Clause`), SQLite + mode WAL (`Public Domain`), `scikit-learn` (`BSD-3-Clause`).
- **Frontend:** React (`MIT`), Vite (`MIT`), Tailwind CSS (`MIT`), **Leaflet vanilla** (`BSD-2-Clause`), `vite-plugin-pwa` / Workbox (`MIT`), `idb` (`ISC`), `DOMPurify` (`Apache-2.0`/`MPL-2.0`), HTML5 Canvas/SVG native, Web Audio API native, Web Speech API native.
- **Layanan Data Terbuka:** PVMBG MAGMA Open API v2 & WMS, OpenStreetMap + Nominatim + Overpass (`ODbL`), Open-Meteo Forecast & Elevation (`CC-BY-4.0`), OSRM (`BSD-2-Clause`).

---

## 5. Non-Functional Requirements (NFR)
1. **Keamanan:** Zero secret leak di repo maupun client bundle; seluruh `/api/v2/**` & `/api/login` backend-only dengan SQLite WAL persistent token cache (limit **1 login/jam**).
2. **Fair Use & Anti-Polling:** Nol polling `< 3 detik`; cache backend SQLite dengan TTL per domain; WMS memakai `version=1.1.1`, `tiled=true`, tanpa `GetCapabilities`, dan tanpa pengunduhan tile offline.
3. **Offline Reliability & Mode Portofolio:** Paket offline `< 2 MB`; `DATA_MODE=mock` berbasis `backend/snapshots/` berjalan penuh tanpa internet maupun pasca-event.

---

## 6. Kerangka Video Demonstrasi (2–3 Menit)
1. **[00:00–00:30] Masalah Nyata:** Skenario saat gunung erupsi/gempa, sinyal seluler putus & listrik padam — warga butuh panduan instan tanpa bingung istilah geologi.
2. **[00:30–01:15] Mode Siaga, Multi-API & Amankan Wilayah:** Demo peta Leaflet WMS PVMBG, cek lokasi dengan Open-Meteo (hujan/angin/elevasi), rute *Golden Time* ke RS/titik tinggi, dan klik *"Amankan Wilayah Ini (Offline)"*.
3. **[01:15–02:05] Uji Nyata Airplane Mode + Mode GENTING:** Matikan koneksi internet (*Airplane Mode*), aktifkan **Mode GENTING** (layar OLED kontras tinggi, Kompas GPS Offline, Web Speech suara, Peluit SOS, salin SMS 2G), dan kirim kabar di Posko Keluarga ke Offline Outbox.
4. **[02:05–02:45] Efek Komunitas, Cek Fakta & Analitik Historis:** Nyalakan kembali internet (outbox & auto-update Wi-Fi sinkron), tunjukkan tab *Sebar ke Warga* (naskah masjid/WA < 1 KB/Poster PNG), Cek Fakta Cepat, dan grafik historis `DBSCAN`.
5. **[02:45–03:00] Penutup:** Tegaskan 100% open source, pemisahan data resmi PVMBG, dan mode portofolio `DATA_MODE=mock`.
