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
      "Buka Mode GENTING OLED hemat baterai, kompas evakuasi, panduan aksi 60 detik, dan template SMS 2G kapan saja.",
    icon: OfflineShieldIcon
  }
];

const READINESS_FACTS = [
  {
    value: "< 2 MB",
    label: "Paket panduan offline tersimpan lokal di HP"
  },
  {
    value: "1 Tap",
    label: "Masuk layar darurat hitam OLED hemat baterai"
  },
  {
    value: "Resmi",
    label: "Rujukan zona bahaya langsung dari PVMBG"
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
    <div className="space-y-10 sm:space-y-12">
      {/* Seksi 2: Hero Section — Orientasi 3 Detik Pertama */}
      <section className="relative overflow-hidden rounded-2xl border border-[#E6E5E0] bg-[#FFFFFF]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-80 bg-cover bg-center opacity-40"
          style={{ backgroundImage: "url('/assets/geo_relief_backdrop.svg')" }}
        />

        <div className="relative bg-[#FFFFFF]/[0.92] px-4 py-8 sm:px-8 sm:py-12">
          <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
            <div className="space-y-5 lg:col-span-8">
              <h1 className="genting-balance text-3xl font-bold leading-[1.12] tracking-[-0.02em] text-[#141413] sm:text-4xl lg:text-[2.75rem]">
                Siaga Bencana Geologi, Tetap Berfungsi Tanpa Sinyal.
              </h1>

              <p className="genting-pretty max-w-2xl text-base leading-relaxed text-[#5C5C57] sm:text-lg">
                Periksa status bahaya resmi di sekitar rumah, simpan rute evakuasi
                berbasis ketinggian saat ada Wi-Fi, dan buka layar darurat dalam satu
                sentuhan ketika listrik maupun sinyal terputus.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-1">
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

            <aside
              aria-label="Ringkasan kesiapan aplikasi"
              className="rounded-xl border border-[#E6E5E0] bg-[#FFFFFF] lg:col-span-4"
            >
              <dl className="divide-y divide-[#E6E5E0]">
                {READINESS_FACTS.map((fact) => (
                  <div
                    key={fact.value}
                    className="flex items-baseline justify-between gap-4 px-4 py-3"
                  >
                    <dt className="genting-tabular shrink-0 font-mono text-sm font-semibold text-[#141413]">
                      {fact.value}
                    </dt>
                    <dd className="text-right text-xs leading-snug text-[#5C5C57]">
                      {fact.label}
                    </dd>
                  </div>
                ))}
              </dl>
            </aside>
          </div>
        </div>

        <VolcanoStatusStrip />
      </section>

      {/* Seksi 3: Cara Kerja dalam 3 Langkah */}
      <section id="cara-kerja" className="scroll-mt-20 space-y-5">
        <div className="space-y-1.5">
          <h2 className="genting-balance text-xl font-bold tracking-tight text-[#141413] sm:text-2xl">
            Cara Kerja dalam 3 Langkah
          </h2>
          <p className="genting-pretty max-w-2xl text-sm text-[#5C5C57]">
            Disiapkan sebelum darurat agar keluarga tidak bergantung pada koneksi internet.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step) => {
            const StepIcon = step.icon;
            return (
              <div
                key={step.step_num}
                className="genting-surface-card flex flex-col justify-between rounded-xl p-5"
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
                  <p className="genting-pretty mt-1.5 text-sm leading-relaxed text-[#5C5C57]">
                    {step.description}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Seksi 4: Sorotan 4 Fitur Utama */}
      <section className="space-y-5">
        <MapScaleDivider label="NAVIGASI CEPAT FITUR" scale_text="4 MODUL UTAMA" />

        <div className="space-y-1.5">
          <h2 className="genting-balance text-xl font-bold tracking-tight text-[#141413] sm:text-2xl">
            Semua Kebutuhan Siaga dalam Satu Tempat
          </h2>
          <p className="genting-pretty max-w-2xl text-sm text-[#5C5C57]">
            Pilih fitur sesuai kebutuhan Anda dan keluarga saat ini.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <CivicCard
            interactive
            status_tone="aman"
            title="Peta Multi-Bahaya & Waktu Evakuasi"
            subtitle="Peta resmi PVMBG, prakiraan arah angin abu, titik kumpul aman, dan estimasi waktu tempuh."
            header_rail={
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E5E0] bg-[#F7F7F5] text-[#15803D]">
                <LayerStackIcon size={20} />
              </span>
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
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
            interactive
            status_tone="awas"
            title="Mode GENTING (Layar Darurat OLED)"
            subtitle="Tampilan hitam kontras tinggi untuk kondisi panik, listrik padam, dan keterbacaan malam."
            header_rail={
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E5E0] bg-[#F7F7F5] text-[#C81E1E]">
                <AlertOctagonIcon size={20} />
              </span>
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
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
            interactive
            status_tone="context"
            title="Posko & 3 Titik Keluarga"
            subtitle="Pantau lokasi rumah orang tua serta saling berbagi kabar selamat atau butuh bantuan."
            header_rail={
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E5E0] bg-[#F7F7F5] text-[#0B6E8A]">
                <FamilyBeaconIcon size={20} />
              </span>
            }
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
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
            interactive
            status_tone="siaga"
            title="Sebar ke Warga & Cek Fakta Cepat"
            subtitle="Buat naskah pengumuman warga RT, poster cetak A4, atau periksa kebenaran kabar beredar."
            header_rail={
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#E6E5E0] bg-[#F7F7F5] text-[#B45309]">
                <MegaphoneIcon size={20} />
              </span>
            }
          >
            <div className="flex flex-wrap items-center gap-2.5">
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
        <div className="grid gap-6 md:grid-cols-3 md:divide-x md:divide-[#E6E5E0]">
          <div className="space-y-1.5 md:pr-4">
            <h3 className="text-sm font-bold text-[#141413]">
              Data Bahaya Resmi PVMBG
            </h3>
            <p className="genting-pretty text-xs leading-relaxed text-[#5C5C57]">
              Status tingkat aktivitas gunung api dan peta kawasan rawan bencana
              bersumber langsung dari PVMBG Badan Geologi ESDM tanpa diubah atau
              diprediksi ulang.
            </p>
          </div>
          <div className="space-y-1.5 md:px-4">
            <h3 className="text-sm font-bold text-[#141413]">
              Cuaca &amp; Ketinggian Terpisah
            </h3>
            <p className="genting-pretty text-xs leading-relaxed text-[#5C5C57]">
              Curah hujan, arah angin abu, dan profil elevasi dari Open-Meteo
              ditampilkan sebagai konteks lapangan terpisah dari zona resmi.
            </p>
          </div>
          <div className="space-y-1.5 md:pl-4">
            <h3 className="text-sm font-bold text-[#141413]">
              Laporan Komunitas Terlabel
            </h3>
            <p className="genting-pretty text-xs leading-relaxed text-[#5C5C57]">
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
              className="genting-btn-tactile rounded px-1 py-0.5 font-semibold text-[#141413] underline-offset-4 hover:underline"
            >
              Peta &amp; Lokasi
            </button>
            <button
              type="button"
              onClick={() => on_navigate_tab("posko")}
              className="genting-btn-tactile rounded px-1 py-0.5 font-semibold text-[#141413] underline-offset-4 hover:underline"
            >
              Posko Keluarga
            </button>
            <button
              type="button"
              onClick={() => on_navigate_tab("analitik")}
              className="genting-btn-tactile rounded px-1 py-0.5 font-semibold text-[#141413] underline-offset-4 hover:underline"
            >
              Cek Fakta
            </button>
            <button
              type="button"
              onClick={on_enter_genting}
              className="genting-btn-tactile rounded px-1 py-0.5 font-semibold text-[#C81E1E] underline-offset-4 hover:underline"
            >
              Mode GENTING
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
