import {
  ChevronRailIcon,
  CivicCard,
  FactVerifySealIcon,
  MapScaleDivider,
  SearchPinIcon,
  TactileButton
} from "../../shared_ui/design_system/index.js";
import VolcanoStatusStrip from "./VolcanoStatusStrip.jsx";

const HOW_IT_WORKS_STEPS = [
  {
    step_num: "01",
    title: "Cek Zona Wilayah",
    description: "Cari alamat untuk lihat zona PVMBG dan waktu evakuasi.",
    image_src: "/assets/step_01_zone_brush.webp",
    image_alt: "Ilustrasi kuas pin lokasi di atas cincin zona bahaya PVMBG"
  },
  {
    step_num: "02",
    title: "Simpan Saat Ada Wi-Fi",
    description: "Unduh paket aman ringan (< 2 MB) ke memori ponsel.",
    image_src: "/assets/step_02_offline_brush.webp",
    image_alt: "Ilustrasi kuas sinyal Wi-Fi menyimpan paket aman ke ponsel"
  },
  {
    step_num: "03",
    title: "Siap Tanpa Sinyal",
    description: "Buka Mode GENTING, kompas aman, dan SMS 2G kapan saja.",
    image_src: "/assets/step_03_emergency_brush.webp",
    image_alt: "Ilustrasi kuas kompas evakuasi dan sinyal darurat malam hari"
  }
];

const READINESS_FACTS = [
  { value: "< 2 MB", label: "Panduan offline tersimpan di HP" },
  { value: "1 Tap", label: "Layar darurat OLED hemat baterai" },
  { value: "Resmi", label: "Rujukan zona langsung dari PVMBG" }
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
      {/* Seksi 2: Hero Section dengan Latar Panorama Vulkanik Nusantara Bergaya Kuas */}
      <section className="overflow-hidden rounded-2xl border border-[#E2DDD2] bg-[#F5F3ED]">
        <div className="relative overflow-hidden">
          <img
            src="/assets/hero_scenery_brush.webp"
            alt=""
            aria-hidden="true"
            width={1600}
            height={720}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
          />

          <div className="relative z-10 bg-gradient-to-r from-[#F5F3ED]/90 via-[#F5F3ED]/45 to-transparent px-5 py-8 sm:px-8 sm:py-12">
            <div className="grid gap-8 lg:grid-cols-12 lg:items-end">
              <div className="space-y-5 lg:col-span-8">
                <h1 className="genting-balance text-3xl font-bold leading-[1.12] tracking-[-0.02em] text-[#161513] sm:text-4xl lg:text-[2.75rem]">
                  Siaga Bencana Geologi, Tetap Jalan Tanpa Sinyal.
                </h1>

                <p className="genting-pretty max-w-xl text-base leading-relaxed text-[#3D3A34] sm:text-lg">
                  Cek zona resmi PVMBG, simpan rute evakuasi, dan buka layar darurat kapan saja.
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <TactileButton
                    variant="primary_safe"
                    size="lg"
                    icon_left={<SearchPinIcon size={18} />}
                    onClick={() => on_navigate_tab("peta")}
                    className="w-full sm:w-auto"
                  >
                    Cek Risiko Lokasi Saya
                  </TactileButton>

                  <TactileButton
                    variant="secondary_instrument"
                    size="lg"
                    onClick={handle_scroll_to_steps}
                    className="w-full sm:w-auto"
                  >
                    Cara Kerja
                  </TactileButton>
                </div>
              </div>

              <aside
                aria-label="Ringkasan kesiapan aplikasi"
                className="rounded-xl border border-[#E4E2DA] bg-[#FFFFFF] shadow-[0_10px_24px_-10px_rgba(22,21,19,0.22),0_2px_6px_rgba(22,21,19,0.08)] lg:col-span-4"
              >
                <dl className="divide-y divide-[#E4E2DA]">
                  {READINESS_FACTS.map((fact) => (
                    <div
                      key={fact.value}
                      className="flex items-baseline justify-between gap-4 px-4 py-3.5"
                    >
                      <dt className="genting-tabular shrink-0 font-mono text-sm font-bold text-[#161513]">
                        {fact.value}
                      </dt>
                      <dd className="text-right text-xs font-medium leading-snug text-[#4A4741]">
                        {fact.label}
                      </dd>
                    </div>
                  ))}
                </dl>
              </aside>
            </div>
          </div>
        </div>

        <VolcanoStatusStrip />
      </section>

      {/* Seksi 3: Cara Kerja dalam 3 Langkah (Ilustrasi Kuas) */}
      <section id="cara-kerja" className="scroll-mt-20 space-y-5">
        <div className="space-y-1">
          <h2 className="genting-balance text-xl font-bold tracking-tight text-[#161513] sm:text-2xl">
            Cara Kerja dalam 3 Langkah
          </h2>
          <p className="text-sm text-[#59564F]">
            Siapkan panduan sekali saat ada sinyal agar siap dipakai kapan pun.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step) => (
            <article
              key={step.step_num}
              className="genting-surface-card overflow-hidden rounded-xl"
            >
              <div className="border-b border-[#E2DDD2] bg-[#F5F3ED]">
                <img
                  src={step.image_src}
                  alt={step.image_alt}
                  width={720}
                  height={360}
                  loading="lazy"
                  className="h-44 w-full object-cover"
                />
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2">
                  <span className="genting-tabular rounded border border-[#E2DDD2] bg-[#FAF8F3] px-1.5 py-0.5 font-mono text-xs font-semibold text-[#161513]">
                    {step.step_num}
                  </span>
                  <h3 className="text-base font-bold text-[#161513]">
                    {step.title}
                  </h3>
                </div>
                <p className="genting-pretty mt-2 text-sm text-[#59564F]">
                  {step.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Seksi 4: Pilih Sesuai Situasi Anda */}
      <section className="space-y-5">
        <MapScaleDivider label="SKENARIO PENGGUNAAN" scale_text="PILIH SITUASI" />

        <div className="space-y-1">
          <h2 className="genting-balance text-xl font-bold tracking-tight text-[#161513] sm:text-2xl">
            Pilih Sesuai Situasi Anda
          </h2>
          <p className="text-sm text-[#59564F]">
            Langsung menuju fitur yang dibutuhkan warga atau keluarga saat ini.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <CivicCard
            interactive
            status_tone="aman"
            title="Sebelum Bencana: Cek Zona & Simpan Peta"
            subtitle="Lihat kawasan rawan di sekitar alamat dan amankan rute ke tempat tinggi."
            header_rail={
              <img
                src="/assets/icon_map_brush.webp"
                alt=""
                aria-hidden="true"
                width={56}
                height={56}
                loading="lazy"
                className="h-14 w-14 shrink-0 rounded-xl border border-[#E4E2DA] bg-[#FAF8F3] object-cover"
              />
            }
            className="flex h-full flex-col justify-between"
          >
            <div className="mt-auto pt-1">
              <TactileButton
                variant="primary_safe"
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
            title="Saat Listrik atau Sinyal Mati: Layar Darurat"
            subtitle="Masuk tampilan gelap OLED hemat baterai dengan kompas, peluit SOS, dan SMS 2G."
            header_rail={
              <img
                src="/assets/icon_genting_brush.webp"
                alt=""
                aria-hidden="true"
                width={56}
                height={56}
                loading="lazy"
                className="h-14 w-14 shrink-0 rounded-xl border border-[#E4E2DA] bg-[#FAF8F3] object-cover"
              />
            }
            className="flex h-full flex-col justify-between"
          >
            <div className="mt-auto pt-1">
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
            title="Cari & Kabari Keluarga Terdekat"
            subtitle="Kirim kabar selamat atau cari anggota keluarga, tetap tersimpan meski offline."
            header_rail={
              <img
                src="/assets/icon_family_brush.webp"
                alt=""
                aria-hidden="true"
                width={56}
                height={56}
                loading="lazy"
                className="h-14 w-14 shrink-0 rounded-xl border border-[#E4E2DA] bg-[#FAF8F3] object-cover"
              />
            }
            className="flex h-full flex-col justify-between"
          >
            <div className="mt-auto pt-1">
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
            title="Bantu Warga Sekitar & Cek Kebenaran Kabar"
            subtitle="Siapkan pengumuman RT, poster rumah A4, atau periksa pesan berantai."
            header_rail={
              <img
                src="/assets/icon_share_brush.webp"
                alt=""
                aria-hidden="true"
                width={56}
                height={56}
                loading="lazy"
                className="h-14 w-14 shrink-0 rounded-xl border border-[#E4E2DA] bg-[#FAF8F3] object-cover"
              />
            }
            className="flex h-full flex-col justify-between"
          >
            <div className="mt-auto flex flex-wrap items-center gap-2.5 pt-1">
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
      <section className="rounded-xl border border-[#E2DDD2] bg-[#FFFFFF] p-5 sm:p-6">
        <div className="grid gap-5 md:grid-cols-3 md:divide-x md:divide-[#E2DDD2]">
          <div className="space-y-1 md:pr-4">
            <h3 className="text-sm font-bold text-[#161513]">
              Data Bahaya Resmi PVMBG
            </h3>
            <p className="text-xs text-[#59564F]">
              Status gunung api dan zona rawan bersumber asli dari PVMBG tanpa modifikasi.
            </p>
          </div>
          <div className="space-y-1 md:px-4">
            <h3 className="text-sm font-bold text-[#161513]">
              Cuaca &amp; Elevasi Terpisah
            </h3>
            <p className="text-xs text-[#59564F]">
              Hujan, angin abu, dan ketinggian Open-Meteo terpisah dari klasifikasi resmi.
            </p>
          </div>
          <div className="space-y-1 md:pl-4">
            <h3 className="text-sm font-bold text-[#161513]">
              Kabar Warga Terlabel
            </h3>
            <p className="text-xs text-[#59564F]">
              Laporan Posko ditandai jelas sebagai kabar warga yang belum terverifikasi petugas.
            </p>
          </div>
        </div>

        <footer className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-[#E2DDD2] pt-4 text-xs text-[#59564F]">
          <div className="font-semibold text-[#161513]">
            GENTING — Navigasi Geologi Siaga
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => on_navigate_tab("peta")}
              className="genting-btn-tactile rounded px-1 py-0.5 font-semibold text-[#161513] underline-offset-4 hover:underline"
            >
              Peta &amp; Lokasi
            </button>
            <button
              type="button"
              onClick={() => on_navigate_tab("posko")}
              className="genting-btn-tactile rounded px-1 py-0.5 font-semibold text-[#161513] underline-offset-4 hover:underline"
            >
              Posko Keluarga
            </button>
            <button
              type="button"
              onClick={() => on_navigate_tab("analitik")}
              className="genting-btn-tactile rounded px-1 py-0.5 font-semibold text-[#161513] underline-offset-4 hover:underline"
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
