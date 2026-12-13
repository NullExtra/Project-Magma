import {
  ChevronRailIcon,
  FactVerifySealIcon,
  GentingBrandMark,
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
  { value: "< 2 MB", label: "Paket aman tersimpan lokal", value_color: "text-[#15803D]" },
  { value: "1 Tap", label: "Layar darurat OLED hemat daya", value_color: "text-[#B45309]" },
  { value: "Resmi", label: "Rujukan langsung PVMBG", value_color: "text-[#1F1D1A]" }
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
      {/* Seksi 1: Hero Full-Bleed Atmosferik Berbingkai Membulat */}
      <div className="space-y-4">
        <section className="relative overflow-hidden rounded-[32px] border border-[#E2D9C8] bg-[#F4F1EA]">
          <img
            src="/assets/hero_scenery_brush.webp"
            alt=""
            aria-hidden="true"
            width={1600}
            height={720}
            className="genting-ambient-drift pointer-events-none absolute inset-0 h-full w-full object-cover object-right"
          />

          <div className="relative z-10 flex min-h-[380px] flex-col justify-between bg-gradient-to-r from-[#F4F1EA]/95 via-[#F4F1EA]/60 to-transparent p-6 sm:min-h-[430px] sm:p-10">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#E2D9C8] bg-[#FAF7F0] px-3.5 py-1.5 text-[11px] font-bold uppercase tracking-[0.08em] text-[#1F1D1A]">
                <span aria-hidden="true" className="h-2 w-2 rounded-full bg-[#15803D]" />
                <span>Siaga Geologi · Offline-First</span>
              </span>
            </div>

            <div className="mt-8 grid gap-7 lg:grid-cols-12 lg:items-end">
              <div className="space-y-5 lg:col-span-8">
                <h1 className="genting-balance text-4xl font-bold leading-[1.06] tracking-[-0.03em] text-[#141413] sm:text-5xl lg:text-[3.25rem]">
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
                className="rounded-3xl border border-[#E2D9C8] bg-[#FAF7F0] p-5 text-[#1F1D1A] shadow-[0_14px_30px_-12px_rgba(92,72,48,0.22),0_2px_8px_rgba(92,72,48,0.08)] lg:col-span-4"
              >
                <div className="mb-3 flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.08em] text-[#59564F]">
                  <span>Kesiapan Perangkat</span>
                  <span className="h-2 w-2 rounded-full bg-[#15803D]" aria-hidden="true" />
                </div>
                <dl className="divide-y divide-[#E8DFCF]">
                  {READINESS_FACTS.map((fact) => (
                    <div
                      key={fact.value}
                      className="flex items-baseline justify-between gap-4 py-2.5 first:pt-1 last:pb-0"
                    >
                      <dt className={`genting-tabular shrink-0 font-mono text-base font-bold ${fact.value_color}`}>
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
        </section>

        <VolcanoStatusStrip />
      </div>

      {/* Seksi 2: Cara Kerja dalam 3 Langkah (Kartu Editorial) */}
      <section id="cara-kerja" className="scroll-mt-20 space-y-5">
        <div className="space-y-1">
          <h2 className="genting-balance text-xl font-bold tracking-tight text-[#141413] sm:text-2xl">
            Cara Kerja dalam 3 Langkah
          </h2>
          <p className="text-sm text-[#59564F]">
            Siapkan panduan sekali saat ada sinyal agar siap dipakai kapan pun.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {HOW_IT_WORKS_STEPS.map((step, idx) => (
            <article
              key={step.step_num}
              style={{ "--reveal-index": idx }}
              className="genting-surface-card genting-reveal-stagger overflow-hidden rounded-3xl"
            >
              <div className="border-b border-[#E4E0D6] bg-[#FAF8F4]">
                <img
                  src={step.image_src}
                  alt={step.image_alt}
                  width={720}
                  height={360}
                  loading="lazy"
                  className="h-44 w-full object-cover"
                />
              </div>
              <div className="p-5 sm:p-6">
                <div className="flex items-center gap-2.5">
                  <span className="genting-tabular rounded-full border border-[#E4E0D6] bg-[#141413] px-2.5 py-0.5 font-mono text-xs font-bold text-[#FFFFFF]">
                    {step.step_num}
                  </span>
                  <h3 className="text-base font-bold text-[#141413]">
                    {step.title}
                  </h3>
                </div>
                <p className="genting-pretty mt-2.5 text-sm text-[#59564F]">
                  {step.description}
                </p>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* Seksi 3: Pilih Sesuai Situasi Anda — 4 Kartu Sederhana Berlatar Editorial */}
      <section className="space-y-5">
        <MapScaleDivider label="SKENARIO PENGGUNAAN" scale_text="PILIH SITUASI" />

        <div className="space-y-1">
          <h2 className="genting-balance text-xl font-bold tracking-tight text-[#141413] sm:text-2xl">
            Pilih Sesuai Situasi Anda
          </h2>
          <p className="text-sm text-[#59564F]">
            Ketuk fitur sesuai kebutuhan keluarga saat ini.
          </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <article className="genting-surface-card genting-card-interactive relative flex h-full flex-col justify-between overflow-hidden rounded-3xl">
            <div aria-hidden="true" className="relative z-20 h-1.5 w-full bg-[#15803D]" />
            <img
              src="/assets/card_bg_map_brush.webp"
              alt=""
              aria-hidden="true"
              width={640}
              height={360}
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-95"
            />
            <div className="relative z-10 flex flex-1 flex-col justify-between p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#15803D]">
                    Sebelum Bencana
                  </span>
                  <h3 className="text-lg font-bold leading-snug text-[#141413]">
                    Cek Risiko Rumah
                  </h3>
                  <p className="genting-pretty text-sm text-[#4A4741]">
                    Lihat zona bahaya &amp; simpan peta sebelum sinyal mati.
                  </p>
                </div>
                <img
                  src="/assets/icon_map_brush.webp"
                  alt=""
                  aria-hidden="true"
                  width={64}
                  height={64}
                  loading="lazy"
                  className="h-16 w-16 shrink-0 rounded-2xl border border-[#DFD7C8] bg-[#FCF9F2] object-cover shadow-sm"
                />
              </div>
              <div className="mt-6 pt-1">
                <TactileButton
                  variant="primary_safe"
                  size="md"
                  icon_right={<ChevronRailIcon size={15} />}
                  onClick={() => on_navigate_tab("peta")}
                >
                  Buka Peta &amp; Rute
                </TactileButton>
              </div>
            </div>
          </article>

          <article className="genting-surface-card genting-card-interactive relative flex h-full flex-col justify-between overflow-hidden rounded-3xl">
            <div aria-hidden="true" className="relative z-20 h-1.5 w-full bg-[#C81E1E]" />
            <img
              src="/assets/card_bg_genting_brush.webp"
              alt=""
              aria-hidden="true"
              width={640}
              height={360}
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-95"
            />
            <div className="relative z-10 flex flex-1 flex-col justify-between p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#C81E1E]">
                    Listrik / Sinyal Mati
                  </span>
                  <h3 className="text-lg font-bold leading-snug text-[#141413]">
                    Kondisi Darurat
                  </h3>
                  <p className="genting-pretty text-sm text-[#4A4741]">
                    Layar hitam hemat baterai, kompas, peluit SOS &amp; SMS 2G.
                  </p>
                </div>
                <img
                  src="/assets/icon_genting_brush.webp"
                  alt=""
                  aria-hidden="true"
                  width={64}
                  height={64}
                  loading="lazy"
                  className="h-16 w-16 shrink-0 rounded-2xl border border-[#DFD7C8] bg-[#FCF9F2] object-cover shadow-sm"
                />
              </div>
              <div className="mt-6 pt-1">
                <TactileButton
                  variant="primary_emergency"
                  size="md"
                  icon_right={<ChevronRailIcon size={15} />}
                  onClick={on_enter_genting}
                >
                  Buka Mode GENTING
                </TactileButton>
              </div>
            </div>
          </article>

          <article className="genting-surface-card genting-card-interactive relative flex h-full flex-col justify-between overflow-hidden rounded-3xl">
            <div aria-hidden="true" className="relative z-20 h-1.5 w-full bg-[#0B6E8A]" />
            <img
              src="/assets/card_bg_family_brush.webp"
              alt=""
              aria-hidden="true"
              width={640}
              height={360}
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-95"
            />
            <div className="relative z-10 flex flex-1 flex-col justify-between p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#0B6E8A]">
                    Posko Keluarga
                  </span>
                  <h3 className="text-lg font-bold leading-snug text-[#141413]">
                    Kabari Keluarga
                  </h3>
                  <p className="genting-pretty text-sm text-[#4A4741]">
                    Kirim kabar selamat atau cari keluarga, tetap tersimpan offline.
                  </p>
                </div>
                <img
                  src="/assets/icon_family_brush.webp"
                  alt=""
                  aria-hidden="true"
                  width={64}
                  height={64}
                  loading="lazy"
                  className="h-16 w-16 shrink-0 rounded-2xl border border-[#DFD7C8] bg-[#FCF9F2] object-cover shadow-sm"
                />
              </div>
              <div className="mt-6 pt-1">
                <TactileButton
                  variant="secondary_instrument"
                  size="md"
                  icon_right={<ChevronRailIcon size={15} />}
                  onClick={() => on_navigate_tab("posko")}
                >
                  Buka Posko Keluarga
                </TactileButton>
              </div>
            </div>
          </article>

          <article className="genting-surface-card genting-card-interactive relative flex h-full flex-col justify-between overflow-hidden rounded-3xl">
            <div aria-hidden="true" className="relative z-20 h-1.5 w-full bg-[#D97706]" />
            <img
              src="/assets/card_bg_share_brush.webp"
              alt=""
              aria-hidden="true"
              width={640}
              height={360}
              loading="lazy"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-right opacity-95"
            />
            <div className="relative z-10 flex flex-1 flex-col justify-between p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0 space-y-1.5">
                  <span className="inline-block text-[11px] font-bold uppercase tracking-wider text-[#B45309]">
                    Koordinasi RT &amp; Verifikasi
                  </span>
                  <h3 className="text-lg font-bold leading-snug text-[#141413]">
                    Info Warga &amp; Cek Fakta
                  </h3>
                  <p className="genting-pretty text-sm text-[#4A4741]">
                    Buat pengumuman RT, poster rumah A4, atau cek pesan berantai.
                  </p>
                </div>
                <img
                  src="/assets/icon_share_brush.webp"
                  alt=""
                  aria-hidden="true"
                  width={64}
                  height={64}
                  loading="lazy"
                  className="h-16 w-16 shrink-0 rounded-2xl border border-[#DFD7C8] bg-[#FCF9F2] object-cover shadow-sm"
                />
              </div>
              <div className="mt-6 flex flex-wrap items-center gap-2.5 pt-1">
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
            </div>
          </article>
        </div>
      </section>

      {/* Seksi 4: Transparansi Sumber Data & Footer */}
      <section className="genting-surface-card rounded-3xl p-6 sm:p-7">
        <div className="grid gap-5 md:grid-cols-3 md:divide-x md:divide-[#E5DEC9]">
          <div className="space-y-1 md:pr-4">
            <h3 className="text-sm font-bold text-[#141413]">
              Data Bahaya Resmi PVMBG
            </h3>
            <p className="text-xs text-[#59564F]">
              Status gunung api dan zona rawan bersumber asli dari PVMBG tanpa modifikasi.
            </p>
          </div>
          <div className="space-y-1 md:px-4">
            <h3 className="text-sm font-bold text-[#141413]">
              Cuaca &amp; Elevasi Terpisah
            </h3>
            <p className="text-xs text-[#59564F]">
              Hujan, angin abu, dan ketinggian Open-Meteo terpisah dari klasifikasi resmi.
            </p>
          </div>
          <div className="space-y-1 md:pl-4">
            <h3 className="text-sm font-bold text-[#141413]">
              Kabar Warga Terlabel
            </h3>
            <p className="text-xs text-[#59564F]">
              Laporan Posko ditandai jelas sebagai kabar warga yang belum terverifikasi petugas.
            </p>
          </div>
        </div>

        <footer className="mt-6 flex flex-wrap items-center justify-between gap-4 border-t border-[#E5DEC9] pt-5 text-xs text-[#59564F]">
          <div className="inline-flex items-center gap-2.5 font-semibold text-[#141413]">
            <GentingBrandMark size={28} />
            <span>GENTING — Navigasi Geologi Siaga</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => on_navigate_tab("peta")}
              className="genting-btn-tactile rounded-full border border-[#DFD7C8] bg-[#F4EFE4] px-3 py-1.5 font-semibold text-[#141413] hover:bg-[#EAE2D3]"
            >
              Peta &amp; Lokasi
            </button>
            <button
              type="button"
              onClick={() => on_navigate_tab("posko")}
              className="genting-btn-tactile rounded-full border border-[#DFD7C8] bg-[#F4EFE4] px-3 py-1.5 font-semibold text-[#141413] hover:bg-[#EAE2D3]"
            >
              Posko Keluarga
            </button>
            <button
              type="button"
              onClick={() => on_navigate_tab("analitik")}
              className="genting-btn-tactile rounded-full border border-[#DFD7C8] bg-[#F4EFE4] px-3 py-1.5 font-semibold text-[#141413] hover:bg-[#EAE2D3]"
            >
              Cek Fakta
            </button>
            <button
              type="button"
              onClick={on_enter_genting}
              className="genting-btn-tactile rounded-full bg-[#C81E1E] px-3.5 py-1.5 font-semibold text-[#FFFFFF] hover:bg-[#A61717]"
            >
              Mode GENTING
            </button>
          </div>
        </footer>
      </section>
    </div>
  );
}
