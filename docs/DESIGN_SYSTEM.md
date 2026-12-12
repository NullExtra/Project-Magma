# Sistem Desain GENTING — *Civic Cartographic Precision*

Dokumen ini menjadi acuan tunggal UI/UX untuk seluruh anggota tim (**Heru, Yurradin, Amirul, Basir**) pada Sprint Hari 2 agar seluruh modul (`map_view`, `offline_engine`, `genting_mode`, `family_forum`, `community_share`, `family_tracker`, `analytics_view`, dan `fact_check`) tampil seragam, cepat dibaca saat panik, dan siap diuji di bawah sinar matahari maupun layar gelap darurat.

---

## 1. Filosofi Desain: *Civic Cartographic Precision*

Antarmuka **GENTING** terinspirasi oleh tiga rujukan utama standar keselamatan publik:
- **ISO 3864-1** (simbol dan warna keselamatan grafis),
- **JIS Z 9101 / Bosai Jepang** (sistem navigasi kebencanaan untuk keterbacaan instan warga umum dan lansia),
- **Kartografi Sipil Swisstopo** (kertas survei mineral terang, garis presisi, dan kontras tinta yang tegas).

Setiap keputusan visual tunduk pada empat kondisi lapangan:
1. **Terbaca di bawah terik matahari luar ruangan:** permukaan dasar terang berbahan mineral (`#F6F5F0` & `#FFFFFF`) dengan tinta obsidian (`#121311`), bukan latar gelap keruh atau abu-abu pudar.
2. **Bebas kebingungan saat panik & ramah lansia:** ukuran sentuh minimal `48px` di Mode Siaga (`56px` di Mode GENTING), bahasa Indonesia lugas, dan struktur kartu tegas.
3. **Hemat baterai saat listrik padam:** peralihan instan ke **Mode GENTING OLED** (`#000000` sejati) dengan animasi dekoratif dimatikan.
4. **Kepatuhan Penuh Aturan PVMBG:** visual data historis/analitik, cuaca Open-Meteo, dan laporan warga wajib terpisah tegas secara visual dari status resmi KRB/ZKGT/PVMBG.

### Daftar Larangan Keras (Wajib Lolos Review PR)
- **DILARANG** memakai warna biru dongker (`navy`, `indigo`, `slate-900`, `#0f172a`) sebagai dasar atau warna utama.
- **DILARANG** memakai permukaan *matte* keruh, *glassmorphism* (`backdrop-blur`), atau gradien generik ungu-biru.
- **DILARANG** memakai sudut HUD futuristik/cyberpunk atau dekorasi mengambang yang menyulitkan lansia.
- **DILARANG** menaruh emoji Unicode (simbol gunungapi, segitiga bahaya, sirene, dll.) di elemen UI; wajib gunakan komponen SVG dari `GentingIcons.jsx`.
- **DILARANG** menginstal atau mengimpor library ikon eksternal generik (`lucide-react`, `font-awesome`, `heroicons`).

---

## 2. Palet Warna 60-30-10 & *Double-Encoding*

### A. Mode Siaga (Operasional Siang / Luar Ruangan)

| Porsi | Token CSS / Tailwind | Hex | Penggunaan |
| :--- | :--- | :--- | :--- |
| **60% Dominan** | `--bg-canvas` / `genting-canvas` | `#F6F5F0` | Latar utama halaman (kertas survei mineral) |
| **60% Permukaan** | `--bg-surface` / `genting-surface` | `#FFFFFF` | Permukaan kartu, panel, header, modal |
| **60% Sekunder** | `--bg-surface-subtle` / `genting-surface_subtle` | `#EFEDE6` | Baris informasi sekunder, area input/preview |
| **30% Struktur** | `--ink-primary` / `genting-ink` | `#121311` | Judul, teks utama, ikon aktif, tombol instrumen |
| **30% Struktur** | `--ink-secondary` / `genting-ink_secondary` | `#3D403A` | Subjudul, metadata, label form |
| **30% Struktur** | `--border-precision` / `genting-border` | `#D4D0C5` | Garis pemisah struktural `1.5px` |
| **10% Aksen ISO** | `--signal-awas` / `genting-awas` | `#C81E1E` | Level IV (Awas), tombol Mode GENTING, bahaya kritis |
| **10% Aksen ISO** | `--signal-siaga` / `genting-siaga` | `#D95300` | Level III (Siaga), peringatan tindakan segera |
| **10% Aksen ISO** | `--signal-waspada` / `genting-waspada` | `#EAB308` | Level II (Waspada) — **WAJIB pakai teks `#121311`** |
| **10% Aksen ISO** | `--signal-aman` / `genting-aman` | `#0F764A` | Level I (Normal), rute evakuasi aman, paket segar |
| **10% Konteks** | `--signal-context` / `genting-context` | `#0B6E8A` | Petrol lapangan untuk cuaca, angin, info warga |

### B. Mode GENTING (OLED Darurat Hemat Baterai)

| Porsi | Token CSS / Tailwind | Hex | Penggunaan |
| :--- | :--- | :--- | :--- |
| **60% Dominan** | `--bg-canvas` / `genting-oled_canvas` | `#000000` | Latar hitam OLED penuh |
| **30% Permukaan** | `--bg-surface` / `genting-oled_surface` | `#141513` | Kartu instruksi aksi, panel kompas/SOS |
| **30% Teks & Garis** | `--ink-primary` / `genting-oled_ink` | `#F5F5F2` | Teks instruksi utama kontras ekstrem |
| **30% Bingkai** | `--border-precision` / `genting-oled_border` | `#383B35` | Bingkai pemisah kartu OLED |
| **10% Aksen Darurat** | `--signal-awas` / `genting-oled_awas` | `#FF3B30` | Tombol SOS, bahaya utama, peringatan evakuasi |
| **10% Aksen Waspada** | `--signal-waspada` / `genting-oled_waspada` | `#FFD60A` | Peringatan kritis — **WAJIB pakai teks `#000000`** |
| **10% Aksen Aman** | `--signal-aman` / `genting-oled_aman` | `#22C55E` | Konfirmasi titik aman, status GPS/paket siap |

### C. Aturan *Double-Encoding* Buta Warna (Wajib)
Setiap penanda tingkat bahaya atau status verifikasi **TIDAK BOLEH** hanya mengandalkan warna. Selalu gunakan komponen `HazardStatusBadge` yang memadukan:
1. **Warna semantik ISO**
2. **Bentuk geometris unik:**
   - **Awas (Level IV):** Oktagon (`awas`)
   - **Siaga (Level III):** Segitiga (`siaga`)
   - **Waspada (Level II):** Diamond / Belah Ketupat (`waspada`, teks `#121311`)
   - **Normal / Aman (Level I):** Perisai (`normal`)
   - **Laporan Warga / Belum Terverifikasi:** Lingkaran garis putus-putus (`unverified`)
   - **Konteks Lapangan (Cuaca / Rute / Fakta):** Kotak bidik (`context`)
3. **Label teks eksplisit** (contoh: `LEVEL IV • AWAS`, `BELUM TERVERIFIKASI PETUGAS`).

---

## 3. Aturan Permukaan Anti-Matte & Tipografi

### A. Permukaan Tajam (*Tactile Specular Surfaces*)
Kartu dan tombol harus terasa fisik seperti instrumen survei lapangan, bukan kotak datar pudar:
- **Kartu (`.genting-surface-card`):** latar `#FFFFFF`, bingkai `1.5px solid #D4D0C5`, *top specular hairline* `inset 0 1px 0 rgba(255, 255, 255, 0.85)`, dan bayangan berlapis halus `0 1px 2px rgba(18, 19, 17, 0.06), 0 4px 12px rgba(18, 19, 17, 0.04)`.
- **Tombol Aksi Utama (`.genting-btn-tactile` / `TactileButton`):** wajib memiliki *tactile bottom bevel* (`border-b-2`), *top edge specular*, serta animasi tekan `translateY(1px)` dalam `90ms`.

### B. Tipografi & Angka Tabular
- **Teks UI & Narasi (`font-sans`):** `Plus Jakarta Sans`, fallback `IBM Plex Sans`, `Segoe UI`, `system-ui`, `sans-serif`. Judul menggunakan bobot `700–800` dengan `letter-spacing` rapat; isi minimal `14px–16px` (`18px+` pada Mode GENTING).
- **Data Numerik (`font-mono` + `.genting-tabular`):** `JetBrains Mono`, fallback `IBM Plex Mono`, `ui-monospace`, `monospace` dengan `font-variant-numeric: tabular-nums`. Wajib dipakai untuk:
  - Koordinat lintang/bujur (`-7.5407, 110.4457`),
  - Elevasi (`1.240 mdpl`),
  - Jarak dan estimasi *Golden Time* (`14 menit • 1,2 km`),
  - Tanggal/jam pembaruan paket offline (`pack_hash`, timestamp).

---

## 4. Katalog Komponen & Ornamen Bersama

Seluruh ikon dan primitif UI diekspor dari satu pintu di `frontend/src/shared_ui/design_system/index.js`:

```javascript
import {
  VolcanoIcon,
  AlertOctagonIcon,
  HazardStripeAccent,
  MapScaleDivider,
  HazardStatusBadge,
  TactileButton,
  CivicCard,
  ListRowRail
} from "../../shared_ui/design_system";
```

### A. Katalog 24 Piktogram Kustom (`GentingIcons.jsx`)
Semua komponen ikon menerima props `{ size = 24, className = "", title = "" }`.

| Komponen | Fungsi Penggunaan |
| :--- | :--- |
| `VolcanoIcon` | Aktivitas gunungapi, header GENTING, layer KRB GA |
| `SeismicWaveIcon` | Gempabumi, helicorder, getaran tektonik |
| `LandslideIcon` | Gerakan tanah / tanah longsor (ZKGT) |
| `TsunamiWaveIcon` | Peringatan dan potensi tsunami pesisir |
| `EvacuationRunIcon` | Rute evakuasi, langkah aksi 60 detik, Golden Time |
| `SafeAssemblyIcon` | Titik kumpul aman (Masjid, Sekolah, Lapangan) |
| `MedicalCrossIcon` | Fasilitas kesehatan (RS, Puskesmas, IGD) |
| `CompassArrowIcon` | Kompas GPS offline & arah mata angin |
| `OfflineShieldIcon` | Status Paket Offline & proteksi wilayah |
| `WifiSyncIcon` | Auto-update Wi-Fi & status konektivitas |
| `SosWhistleIcon` | Peluit SOS Web Audio API di Mode GENTING |
| `VoiceSpeakerIcon` | Panduan suara offline Web Speech API |
| `SmsSignalIcon` | Tombol salin/kirim SMS koordinat 2G |
| `MegaphoneIcon` | Naskah pengeras suara masjid/pos ronda & Sebar Warga |
| `FamilyBeaconIcon` | Posko kabar & pelacakan 3 Titik Keluarga |
| `FactVerifySealIcon` | Cek Fakta Cepat & verifikasi rujukan resmi PVMBG |
| `WindDirectionIcon` | Sektor arah & kecepatan angin abu (Open-Meteo) |
| `ElevationSlopeIcon` | Profil elevasi (mdpl) & tanjakan rute evakuasi |
| `AlertOctagonIcon` | Tombol darurat Mode GENTING & Level IV Awas |
| `ClockGoldenIcon` | Estimasi waktu tempuh Golden Time 3 profil |
| `SearchPinIcon` | Pencarian alamat awam & pin koordinat |
| `LayerStackIcon` | Kontrol layer peta WMS & Peta & Lokasi |
| `GpsTargetIcon` | Lokasi perangkat saat ini & tombol fokus GPS |
| `ChevronRailIcon` | Penanda navigasi baris & buka-tutup panel |

### B. Katalog 6 Primitif & Ornamen (`GentingOrnaments.jsx`)

1. **`HazardStripeAccent`**
   - Props: `variant` (`"emergency"` | `"caution"`, default `"emergency"`), `height_px` (`4` | `6`, default `4`), `className`.
   - Contoh:
     ```jsx
     <HazardStripeAccent variant="emergency" height_px={4} />
     ```
2. **`MapScaleDivider`**
   - Props: `label` (string opsional), `scale_text` (string monospace opsional), `className`.
   - Contoh:
     ```jsx
     <MapScaleDivider label="ZONA RESMI PVMBG" scale_text="RADIUS 5 KM" />
     ```
3. **`HazardStatusBadge`**
   - Props: `level` (`"awas"` | `"siaga"` | `"waspada"` | `"normal"` | `"unverified"` | `"context"`), `label` (teks eksplisit), `compact` (boolean), `className`.
   - Contoh:
     ```jsx
     <HazardStatusBadge level="siaga" label="LEVEL III • SIAGA" />
     <HazardStatusBadge level="unverified" label="LAPORAN WARGA • BELUM TERVERIFIKASI" />
     ```
4. **`TactileButton`**
   - Props: `variant` (`"primary_emergency"` | `"primary_safe"` | `"secondary_instrument"` | `"ghost_precision"`), `size` (`"md"` >= 44px | `"lg"` >= 48px | `"emergency"` >= 56px), `icon_left`, `icon_right`, `show_notch` (boolean, default `true`), `type`, `disabled`, `onClick`, `className`, `children`.
   - Contoh:
     ```jsx
     <TactileButton
       variant="primary_safe"
       size="lg"
       icon_left={<OfflineShieldIcon size={20} />}
       onClick={handle_save_pack}
     >
       Amankan Wilayah Ini (Offline)
     </TactileButton>
     ```
5. **`CivicCard`**
   - Props: `title`, `subtitle`, `header_rail` (node kanan header), `status_tone` (`"awas"` | `"siaga"` | `"waspada"` | `"aman"` | `"context"` | `"neutral"` | `null`), `badge` (node), `padding` (`"compact"` | `"normal"` | `"none"`), `className`, `children`.
   - Contoh:
     ```jsx
     <CivicCard
       title="Status Gunungapi Terdekat"
       subtitle="Sumber Resmi PVMBG • Terpisah dari prediksi pihak ketiga"
       status_tone="siaga"
       badge={<HazardStatusBadge level="siaga" label="SIAGA" compact />}
     >
       {/* Isi kartu */}
     </CivicCard>
     ```
6. **`ListRowRail`**
   - Props: `status_tone` (`"awas"` | `"siaga"` | `"waspada"` | `"aman"` | `"context"` | `"neutral"`), `icon`, `title`, `subtitle`, `meta_right`, `onClick`, `stagger_index` (number), `className`.
   - Contoh:
     ```jsx
     <ListRowRail
       status_tone="aman"
       icon={<MedicalCrossIcon size={20} />}
       title="RSUD Muntilan"
       subtitle="Elevasi 342 mdpl • Rute darat terverifikasi"
       meta_right={<span className="font-mono text-xs font-bold genting-tabular">12 mnt</span>}
       stagger_index={0}
       onClick={handle_select_facility}
     />
     ```

---

## 5. Aturan Animasi Adaptif & Ukuran Sentuh

| Konteks | Kelas CSS | Durasi / Aturan | Target Sentuh Minimum |
| :--- | :--- | :--- | :--- |
| **Tekan Tombol (Mode Siaga)** | `.genting-btn-tactile` | `90ms` `cubic-bezier(0.2, 0.8, 0.2, 1)` + `translateY(1px)` | Desktop `44px`, Mobile `48px` |
| **Transisi Tab / Panel** | `.genting-panel-enter` | `180ms` fade + geser halus `4px` | — |
| **Daftar Berurutan** | `.genting-stagger-item` | `35ms * var(--stagger-index, 0)` | Baris klik >= `48px` |
| **Radar GPS / Sync Wi-Fi** | `.genting-radar-pulse` | Denyut cincin halus 2 detik pada titik aktif | — |
| **Mode GENTING (OLED)** | `.genting-emergency-mode .genting-instant-mode` | **Instan `0ms–60ms`**, seluruh animasi dekoratif mati | **Wajib minimal `56px x 56px`** |
| **Preferensi Aksesibilitas** | `@media (prefers-reduced-motion: reduce)` | Menonaktifkan animasi masuk dan denyut radar otomatis | — |

---

## 6. Aturan Background Topografi & Kontras

- Aset topografi offline berada di:
  - `frontend/public/assets/geo_relief_backdrop.svg` (Mode Siaga — kontur lereng mineral terang),
  - `frontend/public/assets/geo_relief_dark.svg` (Mode GENTING — garis kontur intensitas rendah untuk header OLED).
- Keduanya sudah didaftarkan di `includeAssets` (`frontend/vite.config.js`) agar ikut ter-cache oleh Service Worker **tanpa melanggar larangan cache tile WMS PVMBG**.
- **Aturan Penggunaan:**
  1. Hanya boleh dipakai sebagai latar **header, hero ringkas, atau layar sambutan Tautan Keluarga** — **DILARANG** dipakai sebagai wallpaper di belakang daftar tabel, form panjang, atau area peta Leaflet.
  2. Wajib dilapisi **scrim solid/terkendali** (contoh: `bg-[#FFFFFF]/[0.92]` di Mode Siaga atau `bg-[#000000]/85` di Mode GENTING, tanpa efek blur kaca) sehingga rasio kontras seluruh teks dan tombol tetap **>= 7:1 (WCAG AAA)**.
