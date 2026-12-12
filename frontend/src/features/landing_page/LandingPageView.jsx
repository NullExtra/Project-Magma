import {
  AlertOctagonIcon,
  ChevronRailIcon,
  CivicCard,
  FactVerifySealIcon,
  FamilyBeaconIcon,
  LayerStackIcon,
  MapScaleDivider,
  MegaphoneIcon,
  OfflineShieldIcon,
  SearchPinIcon,
  TactileButton,
  WifiSyncIcon
} from "../../shared_ui/design_system/index.js";
import VolcanoStatusStrip from "./VolcanoStatusStrip.jsx";

const HOW_IT_WORKS_STEPS = [
  {
    step_num: "01",
    title: "Cek Zona Wilayah",
    description:
      "Cari alamat rumah atau pakai GPS untuk melihat zona resmi PVMBG dan waktu tempuh menuju titik aman.",
    icon: SearchPinIcon
  },
  {
    step_num: "02",
    title: "Simpan Saat Ada Wi-Fi",
    description:
      "Unduh paket keselamatan ringan (< 2 MB) ke memori perangkat dan biarkan pembaruan otomatis menjaga kesegaran data.",
    icon: WifiSyncIcon
  },
  {
    step_num: "03",
    title: "Siap Tanpa Sinyal",
    description:
      "Buka Mode GENTING hemat baterai, kompas arah aman, panduan aksi 60 detik, dan template SMS 2G kapan saja.",
    icon: OfflineShieldIcon
  }
];

export default function LandingPageView({
  on_navigate_tab,
  on_enter_genting
}) {
  const handle_scroll_to_steps = () => {
    const target_el = document.getElementById("cara-kerja");
    if (target_el) {
      target_el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <div className="space-y-8 sm:space-y-10">
      {/* Seksi 2: Hero Section — Orientasi 3 Detik Pertama */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E6E5E0] bg-[#FFFFFF]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-cover bg-center opacity-45"
          style={{ backgroundImage: "url('/assets/geo_relief_backdrop.svg')" }}
        />

        <div className="relative bg-[#FFFFFF]/[0.90] px-4 py-8 sm:px-8 sm:py-12">
          <div className="max-w-3xl space-y-4">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E6E5E0] bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#141413]">
              <OfflineShieldIcon size={14} className="text-[#15803D]" />
              <span>Panduan Keselamatan Geologi · Siap Tanpa Sinyal</span>
            </div>

            <h1 className="text-3xl font-bold leading-[1.14] tracking-tight text-[#141413] sm:text-4xl lg:text-5xl">
              Siaga Bencana Geologi, Tetap Berfungsi Tanpa Sinyal.
            </h1>

            <p className="max-w-2xl text-base leading-relaxed text-[#5C5C57] sm:text-lg">
              Periksa status bahaya resmi di sekitar rumah, simpan rute evakuasi
              berbasis ketinggian ke memori HP saat ada Wi-Fi, dan buka layar
              darurat dalam satu sentuhan saat listrik maupun sinyal terputus.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              <TactileButton
                variant="primary_safe"
                size="lg"
                icon_left={<SearchPinIcon size={18} />}
                onClick={() => on_navigate_tab("peta")}
                className="min-h-[48px] w-full sm:w-auto"
              >
                Cek Risiko Lokasi Saya
              </TactileButton>

              <TactileButton
                variant="secondary_instrument"
                size="lg"
                onClick={handle_scroll_to_steps}
                className="min-h-[48px] w-full sm:w-auto"
              >
                Cara Kerja
              </TactileButton>
            </div>
          </div>
        </div>

        <VolcanoStatusStrip />
      </section>

      {/* Seksi 3: Cara Kerja dalam 3 Langkah */}
      <section id="cara-kerja" className="scroll-mt-20 space-y-4">
        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-tight text-[#141413] sm:text-2xl">
            Cara Kerja dalam 3 Langkah
          </h2>
          <p className="text-sm text-[#5C5C57]">
            Disiapkan sebelum darurat agar keluarga tidak bergantung pada koneksi internet.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step) => {
            const StepIcon = step.icon;
            return (
              <div
                key={step.step_num}
                className="flex flex-col justify-between rounded-xl border border-[#E6E5E0] bg-[#FFFFFF] p-5"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="genting-tabular font-mono text-xs font-semibold tracking-wider text-[#5C5C57]">
                      LANGKAH {step.step_num}
                    </span>
                    <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E6E5E0] bg-[#F7F7F5] text-[#141413]">
                      <StepIcon size={18} />
                    </span>
                  </div>
                  <h3 className="mt-4 text-base font-bold text-[#141413]">
                    {step.title}
                  </h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-[#5C5C57]">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Seksi 4: Sorotan 4 Fitur Utama */}
      <section className="space-y-4">
        <MapScaleDivider label="NAVIGASI CEPAT FITUR" scale_text="4 MODUL UTAMA" />

        <div className="space-y-1">
          <h2 className="text-xl font-bold tracking-tight text-[#141413] sm:text-2xl">
            Semua Kebutuhan Siaga dalam Satu Tempat
          </h2>
          <p className="text-sm text-[#5C5C57]">
            Pilih fitur sesuai kebutuhan Anda dan keluarga saat ini.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <CivicCard
            status_tone="aman"
            title="Peta Multi-Bahaya & Waktu Evakuasi"
            subtitle="Peta resmi PVMBG, prakiraan arah angin abu, titik kumpul aman, dan estimasi waktu tempuh."
            header_rail={
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E5E0] bg-[#F7F7F5] text-[#15803D]">
                <LayerStackIcon size={20} />
              </span>
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-[#5C5C57]">
                Termasuk kompas evakuasi dan verifikasi ketinggian (mdpl).
              </span>
              <TactileButton
                variant="secondary_instrument"
                size="md"
                icon_right={<ChevronRailIcon size={15} />}
                onClick={() => on_navigate_tab("peta")}
              >
                Buka Peta &amp; Rute
              </TactileButton>
            </div>
          </CivicCard>

          <CivicCard
            status_tone="awas"
            title="Mode GENTING (Layar Darurat Hemat Baterai)"
            subtitle="Tampilan hitam kontras tinggi untuk kondisi panik, listrik padam, dan keterbacaan malam."
            header_rail={
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E5E0] bg-[#F7F7F5] text-[#C81E1E]">
                <AlertOctagonIcon size={20} />
              </span>
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-[#5C5C57]">
                Panduan suara offline, peluit SOS, kompas, dan SMS koordinat 2G.
              </span>
              <TactileButton
                variant="primary_emergency"
                size="md"
                icon_right={<ChevronRailIcon size={15} />}
                onClick={on_enter_genting}
              >
                Buka Mode GENTING
              </TactileButton>
            </div>
          </CivicCard>

          <CivicCard
            status_tone="context"
            title="Posko & 3 Titik Keluarga"
            subtitle="Pantau lokasi rumah orang tua serta saling berbagi kabar selamat atau butuh bantuan."
            header_rail={
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E5E0] bg-[#F7F7F5] text-[#0B6E8A]">
                <FamilyBeaconIcon size={20} />
              </span>
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <span className="text-xs text-[#5C5C57]">
                Kabar tetap tercatat di HP saat sinyal mati dan terkirim otomatis nanti.
              </span>
              <TactileButton
                variant="secondary_instrument"
                size="md"
                icon_right={<ChevronRailIcon size={15} />}
                onClick={() => on_navigate_tab("posko")}
              >
                Buka Posko Keluarga
              </TactileButton>
            </div>
          </CivicCard>

          <CivicCard
            status_tone="siaga"
            title="Sebar ke Warga & Cek Fakta Cepat"
            subtitle="Buat naskah pengumuman warga RT, poster cetak A4, atau periksa kebenaran kabar beredar."
            header_rail={
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E5E0] bg-[#F7F7F5] text-[#B45309]">
                <MegaphoneIcon size={20} />
              </span>
            }
          >
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <TactileButton
                variant="secondary_instrument"
                size="md"
                icon_right={<ChevronRailIcon size={15} />}
                onClick={() => on_navigate_tab("sebar")}
              >
                Sebar Warga
              </TactileButton>
              <TactileButton
                variant="ghost_precision"
                size="md"
                icon_left={<FactVerifySealIcon size={15} />}
                onClick={() => on_navigate_tab("analitik")}
              >
                Cek Fakta
              </TactileButton>
            </div>
          </CivicCard>
        </div>
      </section>

      {/* Seksi 5: Transparansi Sumber Data & Footer */}
      <section className="rounded-xl border border-[#E6E5E0] bg-[#FFFFFF] p-5 sm:p-6">
        <div className="grid gap-5 md:grid-cols-3">
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#141413]">
              Data Bahaya Resmi PVMBG
            </h3>
            <p className="text-xs leading-relaxed text-[#5C5C57]">
              Status tingkat aktivitas gunung api dan peta kawasan rawan bencana
              bersumber langsung dari PVMBG Badan Geologi ESDM tanpa diubah atau
              diprediksi ulang.
            </p>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#141413]">
              Cuaca &amp; Ketinggian Terpisah
            </h3>
            <p className="text-xs leading-relaxed text-[#5C5C57]">
              Curah hujan, arah angin abu, dan profil elevasi dari Open-Meteo
              ditampilkan sebagai konteks lapangan terpisah dari zona resmi.
            </p>
          </div>
          <div className="space-y-1">
            <h3 className="text-sm font-bold text-[#141413]">
              Laporan Komunitas Terlabel
            </h3>
            <p className="text-xs leading-relaxed text-[#5C5C57]">
              Seluruh kiriman di Posko Keluarga diberi keterangan jelas sebagai
              laporan warga yang belum terverifikasi petugas resmi.
            </p>
          </div>
        </div>

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E6E5E0] pt-4 text-xs text-[#5C5C57]">
          <div className="font-medium text-[#141413]">
            GENTING — Gerak Tanggap &amp; Navigasi Geologi Siaga
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => on_navigate_tab("peta")}
              className="font-semibold text-[#141413] hover:underline"
            >
              Peta &amp; Lokasi
            </button>
            <button
              type="button"
              onClick={() => on_navigate_tab("posko")}
              className="font-semibold text-[#141413] hover:underline"
            >
              Posko Keluarga
            </button>
            <button
              type="button"
              onClick={() => on_navigate_tab("analitik")}
              className="font-semibold text-[#141413] hover:underline"
            >
              Cek Fakta
            </button>
            <button
              type="button"
              onClick={on_enter_genting}
              className="font-semibold text-[#C81E1E] hover:underline"
            >
              Mode GENTING
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
