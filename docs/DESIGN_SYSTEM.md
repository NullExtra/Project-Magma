# Sistem Desain GENTING — Standar UX-First & Kartografi Sipil

Dokumen ini menjadi acuan tunggal UI/UX untuk seluruh anggota tim (**Heru, Yurradin, Amirul, Basir**) agar antarmuka **GENTING** bersih, bebas jargon teknis, nyaman dipakai warga awam maupun lansia, dan konsisten di seluruh modul (`map_view`, `offline_engine`, `genting_mode`, `family_forum`, `community_share`, `family_tracker`, `analytics_view`, dan `fact_check`).

---

## 1. Filosofi Desain: UX-First & Instrumen Keselamatan Nyata

Desain **GENTING** mengacu pada sistem informasi peta dan keselamatan nyata seperti **Apple Maps, Windy, Swisstopo, dan NERV Disaster Prevention Jepang**, serta tiga prinsip ergonomi antarmuka:
1. **Progressive Disclosure:** Hanya tampilkan informasi penting yang dibutuhkan warga sekarang. Rincian zona sekunder, input koordinat manual, dan metadata teknis sumber data disembunyikan di balik tombol atau `<details>` yang tertutup secara default.
2. **Hick's Law (Mengurangi Beban Pilihan):** Jangan menumpuk kontrol 7 layer peta atau 6 kotak input mentah langsung di layar utama. Letakkan pilihan lanjutan di balik satu tombol ringkas (`Layer Peta`, `+ Atur Lokasi`, `Info Sumber & Teknis`).
3. **Visual Hierarchy WCAG AAA:** Setiap kartu informasi memiliki urutan pandang yang tegas: **1 Angka/Status Besar -> 1 Kalimat Aksi Singkat**, bukan dinding paragraf.

### Daftar Larangan Keras (Wajib Lolos Review PR)
- **DILARANG** menampilkan jargon developer/internal di layar utama warga (lihat Bagian 4).
- **DILARANG** memakai warna biru dongker (`navy`, `indigo`, `slate-900`, `#0f172a`).
- **DILARANG** memakai kotak pastel penuh (`bg-emerald-50`, `bg-amber-50`, `bg-orange-50`, `bg-red-50`, `bg-blue-50`) sebagai dekorasi kartu; gunakan kartu putih bersih `#FFFFFF` dengan garis batas tipis `#E6E5E0` dan aksen tepi kiri `3px` bila bermakna bahaya.
- **DILARANG** memakai *glassmorphism* (efek kaca buram), gradien generik ungu-biru, atau sudut HUD futuristik.
- **DILARANG** menaruh emoji Unicode di elemen UI; wajib gunakan komponen SVG kustom dari `GentingIcons.jsx`.
- **DILARANG** menginstal atau mengimpor library ikon eksternal generik (`lucide-react`, `font-awesome`, `heroicons`).

---

## 2. Palet Warna Bersih 60-30-10

### A. Mode Siaga (Operasional Siang / Luar Ruangan)

| Porsi | Token CSS / Tailwind | Hex | Penggunaan |
| :--- | :--- | :--- | :--- |
| **60% Permukaan** | `--bg-surface` / `genting-surface` | `#FFFFFF` | Kartu, panel, header, popover, modal |
| **60% Kanvas** | `--bg-canvas` / `genting-canvas` | `#F7F7F5` | Latar utama halaman (batu sangat halus) |
| **60% Aksen Latar** | `--bg-surface-subtle` / `genting-surface_subtle` | `#F1F0EC` | Area input, ringkasan metrik netral |
| **30% Teks Utama** | `--ink-primary` / `genting-ink` | `#141413` | Judul, angka utama, status aktif (hitam arang netral) |
| **30% Teks Sekunder** | `--ink-secondary` / `genting-ink_secondary` | `#5C5C57` | Keterangan singkat, label sekunder |
| **30% Garis Batas** | `--border-precision` / `genting-border` | `#E6E5E0` | Garis pemisah tipis dan bingkai kartu `1px` |
| **10% Darurat/Awas** | `--signal-awas` / `genting-awas` | `#C81E1E` | Khusus tombol **Mode GENTING**, status Awas, ikon Faskes |
| **10% Aman/Simpan** | `--signal-aman` / `genting-aman` | `#15803D` | Khusus status Aman, titik aman, tombol **Amankan Offline** |
| **10% Waspada/Siaga** | `--signal-siaga` / `genting-siaga` | `#B45309` | Khusus status Waspada/Siaga dan mode tanpa sinyal |

### B. Mode GENTING (OLED Darurat Hemat Baterai)

| Porsi | Token CSS / Tailwind | Hex | Penggunaan |
| :--- | :--- | :--- | :--- |
| **60% Kanvas** | `--bg-canvas` / `genting-oled_canvas` | `#000000` | Latar hitam OLED penuh |
| **30% Permukaan** | `--bg-surface` / `genting-oled_surface` | `#141513` | Kartu instruksi aksi, panel kompas/SOS |
| **30% Teks & Garis** | `--ink-primary` / `genting-oled_ink` | `#F5F5F2` | Teks instruksi utama kontras tinggi |
| **30% Bingkai** | `--border-precision` / `genting-oled_border` | `#383B35` | Bingkai pemisah kartu OLED |
| **10% Aksen** | `genting-oled_awas` / `genting-oled_waspada` / `genting-oled_aman` | `#FF3B30` / `#FFD60A` / `#22C55E` | Aksi kritis & konfirmasi aman (`#FFD60A` wajib teks `#000000`) |

### C. Aturan *Double-Encoding* Buta Warna
Setiap penanda status bahaya selalu memadukan warna semantik, bentuk geometris (via `HazardStatusBadge`), dan teks eksplisit agar tetap akurat bagi pengguna buta warna.

---

## 3. Tipografi Tajam & Angka Tabular

- **Teks UI (`font-sans`):** `Plus Jakarta Sans` (weights `400`, `500`, `600`, `700`), dimuat via Google Fonts dengan `display=swap` dan fallback sistem offline (`"Segoe UI"`, `system-ui`, `sans-serif`). `body` memakai `line-height: 1.55` dan `letter-spacing: -0.005em`.
- **Angka & Data Presisi (`font-mono` + `.genting-tabular`):** `IBM Plex Mono` (weights `500`, `600`) dengan `font-variant-numeric: tabular-nums`. Wajib untuk elevasi (`mdpl`), jarak (`km`/`m`), durasi *Golden Time* (`menit`), dan koordinat.

---

## 4. Aturan Wajib Anti-Jargon Developer

Permukaan utama untuk warga hanya boleh memakai **bahasa Indonesia manusiawi maksimal 3–5 kata per label**. Detail kode, arsitektur, dan atribusi sumber teknis wajib dipindahkan ke dalam `<details>` **"Info Sumber & Teknis"** yang tertutup secara default.

| Dilarang di UI Utama | Pengganti Manusiawi di UI Utama | Lokasi Jika Perlu Ditampilkan |
| :--- | :--- | :--- |
| `mock_fallback` / `data_origin` | Jangan tampilkan label teknis ini | `<details>Info Sumber & Teknis</details>` |
| `pmbgi:KRB_GA_2023_KSP` (kode layer mentah) | `Kawasan Rawan Gunungapi` | `<details>Info Sumber & Teknis</details>` |
| `GetFeatureInfo (debounce 600ms)` | `Ketuk peta untuk cek titik` / `Info Titik Peta` | Tidak perlu tampil di UI |
| `06/MED ACCESS` / `08/GEO MESH` | `Waktu Tempuh Evakuasi` / `Panduan Offline` | Tidak boleh muncul di UI |
| `Rute: OSRM Vektor` / `GPS Fallback (Koordinat Paket)` | `Lokasi Tersimpan` | `<details>Info Sumber & Teknis</details>` |
| `TIDAK DIMODIFIKASI` / `OPEN-METEO (TERPISAH)` | `Resmi PVMBG` / `Terpisah` (`Terpisah dari peta bahaya`) | Kalimat lengkap di `<details>Info Sumber & Teknis</details>` |
| `IndexedDB` / `pack_hash` / `TTL` | `Tersimpan di HP ini` | `<details>Info Teknis</details>` |

---

## 5. Aturan Layout *Map-First*, *Progressive Disclosure* & Z-Index Leaflet

1. **Split Workspace Desktop Tanpa Ruang Kosong Kanan (`lg:grid-cols-12`):**
   - Kolom kiri (`lg:col-span-8`): Peta utama, `GoldenTimePanel`, `OfflineCompassWidget`, dan accordion `Info Sumber & Teknis`.
   - Kolom kanan (`lg:col-span-4 lg:sticky lg:top-[84px]`): Kartu ringkas **Status Bahaya & Cuaca** + **Titik Keluarga**, sehingga tidak ada ruang kosong menganga saat halaman digulir.
2. **Kontrol Layer Peta Mengambang:**
   - Seluruh 7 layer bahaya, pilihan bulan/tahun prakiraan, toggle arah angin, dan legenda `GetLegendGraphic` berada di tombol mengambang **`Layer Peta`** di sudut kanan atas peta (tertutup secara default).
3. **3 Titik Keluarga Tanpa Form Menumpuk:**
   - Halaman utama hanya menampilkan 3 kartu ringkas (*Rumah Orang Tua*, *Lokasi Saya*, *Tujuan*) dengan tombol **`+ Atur Lokasi`**, **`Ubah`**, atau **`QR`**.
   - Pencarian alamat, tombol GPS, dan input koordinat manual baru muncul saat pengguna mengklik `+ Atur Lokasi` / `Ubah`.
4. **Fix Wajib Z-Index Leaflet (Agar Peta Tidak Menimpa Header):**
   - Seluruh container peta Leaflet **WAJIB** dibungkus kelas CSS `.genting-map-stage`:
     ```css
     .genting-map-stage {
       position: relative;
       isolation: isolate;
       z-index: 0;
     }
     ```
   - Sticky header dan mobile bottom navbar **WAJIB** memakai `z-50` sehingga seluruh pane Leaflet (`z-index: 200–400` di dalam `.genting-map-stage`) dan popover kontrol peta (`z-[1000]` di dalam `.genting-map-stage`) terkunci di bawah header saat pengguna menggulir halaman.

---

## 6. Katalog Komponen & Ornamen Bersama

Seluruh ikon dan primitif diekspor dari `frontend/src/shared_ui/design_system/index.js`:

- **24 Piktogram Kustom SVG (`GentingIcons.jsx`, props `{ size = 24, className = "", title = "" }`):**
  `VolcanoIcon`, `SeismicWaveIcon`, `LandslideIcon`, `TsunamiWaveIcon`, `EvacuationRunIcon`, `SafeAssemblyIcon`, `MedicalCrossIcon`, `CompassArrowIcon`, `OfflineShieldIcon`, `WifiSyncIcon`, `SosWhistleIcon`, `VoiceSpeakerIcon`, `SmsSignalIcon`, `MegaphoneIcon`, `FamilyBeaconIcon`, `FactVerifySealIcon`, `WindDirectionIcon`, `ElevationSlopeIcon`, `AlertOctagonIcon`, `ClockGoldenIcon`, `SearchPinIcon`, `LayerStackIcon`, `GpsTargetIcon`, `ChevronRailIcon`.
- **6 Primitif UI (`GentingOrnaments.jsx`):**
  `HazardStripeAccent`, `MapScaleDivider`, `HazardStatusBadge`, `TactileButton`, `CivicCard`, `ListRowRail`.

---

## 7. Animasi & Ukuran Sentuh

- **Mode Siaga:** `.genting-btn-tactile` (`90ms`), `.genting-panel-enter` (`180ms`), `.genting-stagger-item` (`35ms`), patuh `@media (prefers-reduced-motion: reduce)`. Tombol navigasi mobile minimal `56px` tingginya.
- **Mode GENTING:** Membungkus tampilan dengan `.genting-emergency-mode genting-instant-mode` sehingga pergantian layar berlangsung instan (`<= 50ms`) tanpa animasi dekoratif dengan target sentuh minimal `56px x 56px`.
