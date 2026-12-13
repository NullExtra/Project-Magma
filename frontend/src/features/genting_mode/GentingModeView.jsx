import { use_offline_pack } from "../../shared_ui/use_offline_pack.js";
import { use_gps_position } from "../../shared_ui/use_gps_position.js";
import { use_voice_guide } from "../../shared_ui/use_voice_guide.js";
import { summarize_pack, describe_elevation_delta } from "../../shared_ui/pack_summary.js";
import {
  bearing_deg,
  compass_label,
  distance_m,
  format_distance
} from "../../shared_ui/geo_math.js";
import CopyButton from "../../shared_ui/CopyButton.jsx";
import {
  AlertOctagonIcon,
  GentingBrandMark,
  SafeAssemblyIcon,
  SmsSignalIcon,
  SosWhistleIcon,
  VoiceSpeakerIcon
} from "../../shared_ui/design_system/index.js";
import { use_sos_whistle } from "./use_sos_whistle.js";
import { build_emergency_sms, build_sms_uri } from "./sms_builder.js";

const EMERGENCY_HOTLINES = [
  { code: "112", label: "Darurat", tone: "border-[#5C2926] text-[#FF5A4F]" },
  { code: "115", label: "Basarnas", tone: "border-[#4D3B20] text-[#FFD60A]" },
  { code: "117", label: "BNPB", tone: "border-[#254552] text-[#67C7E3]" },
  { code: "119", label: "Medis", tone: "border-[#1E3D2A] text-[#22C55E]" }
];

const CRITICAL_BUTTON =
  "flex min-h-[56px] w-full items-center justify-center gap-3 rounded-full border-2 px-5 py-3 text-base font-bold disabled:opacity-40 sm:text-lg";

function OledTopographyOverlay({ stroke_color = "#252922" }) {
  return (
    <svg
      viewBox="0 0 180 110"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none absolute right-0 top-0 h-28 w-44"
    >
      <path d="M46 -8C68 28 114 48 184 36" stroke={stroke_color} strokeWidth="1.3" />
      <path d="M82 -8C104 20 140 34 186 24" stroke={stroke_color} strokeWidth="1.2" />
      <path d="M118 -6C136 14 158 22 186 14" stroke={stroke_color} strokeWidth="1" />
    </svg>
  );
}

function TacticalCompassDial({ heading_deg, direction_text }) {
  const safe_heading = Math.round(Number(heading_deg || 0));
  const ticks = Array.from({ length: 24 }, (_, idx) => idx * 15);

  return (
    <div
      className="relative flex h-28 w-28 shrink-0 items-center justify-center sm:h-32 sm:w-32"
      role="img"
      aria-label={`Kompas arah ${direction_text} ${safe_heading} derajat`}
    >
      <svg viewBox="0 0 120 120" className="h-full w-full" fill="none">
        <circle cx="60" cy="60" r="56" fill="#050907" stroke="#22C55E" strokeWidth="1.6" />
        <circle cx="60" cy="60" r="41" stroke="#1A3524" strokeWidth="1" strokeDasharray="3 3" />

        {ticks.map((deg) => {
          const rad = ((deg - 90) * Math.PI) / 180;
          const is_major = deg % 90 === 0;
          const inner_r = is_major ? 46 : 50;
          const outer_r = 54;
          return (
            <line
              key={deg}
              x1={60 + Math.cos(rad) * inner_r}
              y1={60 + Math.sin(rad) * inner_r}
              x2={60 + Math.cos(rad) * outer_r}
              y2={60 + Math.sin(rad) * outer_r}
              stroke={deg === 0 ? "#FFD60A" : is_major ? "#22C55E" : "#35533E"}
              strokeWidth={is_major ? "2" : "1"}
            />
          );
        })}

        <text
          x="60"
          y="21"
          textAnchor="middle"
          fontSize="10"
          fontWeight="800"
          fill="#FFD60A"
          fontFamily="ui-monospace, monospace"
        >
          U
        </text>
        <text
          x="102"
          y="63.5"
          textAnchor="middle"
          fontSize="9"
          fontWeight="700"
          fill="#7C867F"
          fontFamily="ui-monospace, monospace"
        >
          T
        </text>
        <text
          x="60"
          y="106"
          textAnchor="middle"
          fontSize="9"
          fontWeight="700"
          fill="#7C867F"
          fontFamily="ui-monospace, monospace"
        >
          S
        </text>
        <text
          x="18"
          y="63.5"
          textAnchor="middle"
          fontSize="9"
          fontWeight="700"
          fill="#7C867F"
          fontFamily="ui-monospace, monospace"
        >
          B
        </text>

        <g transform={`rotate(${safe_heading} 60 60)`}>
          <path d="M60 24L67 60H53L60 24Z" fill="#22C55E" />
          <path d="M60 90L65.5 60H54.5L60 90Z" fill="#4B544D" />
          <circle cx="60" cy="60" r="4.5" fill="#FFD60A" stroke="#050907" strokeWidth="1.5" />
        </g>
      </svg>
    </div>
  );
}

// Pilih titik aman terdekat dari posisi sekarang (GPS) atau titik asal paket.
function pick_route_info(summary, gps_position) {
  const origin = gps_position || { lat: summary.lat, lng: summary.lng };
  if (!summary.nearest_point || origin.lat == null) return null;
  const ranked_points = summary.evacuation_points
    .map((point) => ({ point, meters: distance_m(origin.lat, origin.lng, point.lat, point.lng) }))
    .sort((a, b) => a.meters - b.meters);
  const { point, meters } = ranked_points[0];
  const heading = bearing_deg(origin.lat, origin.lng, point.lat, point.lng);
  return {
    origin,
    point,
    heading,
    direction_text: compass_label(heading),
    distance_text: gps_position
      ? `${format_distance(meters)}`
      : `${format_distance(point.distance_m ?? meters)}`,
    distance_mode_note: gps_position ? "garis lurus GPS" : "lewat rute aman"
  };
}

export default function GentingModeView({ on_exit_genting }) {
  const { pack, is_mock } = use_offline_pack();
  const { gps_position, gps_error } = use_gps_position();
  const voice_guide = use_voice_guide();
  const sos_whistle = use_sos_whistle();

  const summary = summarize_pack(pack);
  const route_info = pick_route_info(summary, gps_position);
  const target_point = route_info?.point;
  const elevation_delta_m =
    target_point && summary.elevation_m != null
      ? Math.round(target_point.elevation_m - summary.elevation_m)
      : null;

  const current_lat = route_info?.origin.lat ?? summary.lat;
  const current_lng = route_info?.origin.lng ?? summary.lng;
  const current_elevation = gps_position ? gps_position.altitude_m : summary.elevation_m;
  const sms_text =
    current_lat != null
      ? build_emergency_sms({
          lat: current_lat,
          lng: current_lng,
          elevation_m: current_elevation,
          hazard_text: summary.hazard_lines[0],
          destination_name: target_point?.name
        })
      : "";

  const voice_lines = [
    "Mode darurat GENTING.",
    ...summary.action_steps,
    route_info &&
      `Titik aman terdekat: ${target_point.name}. Arah ${route_info.direction_text}, ${Math.round(route_info.heading)} derajat. Jarak ${route_info.distance_text}.`,
    target_point &&
      `Ketinggian titik aman ${Math.round(target_point.elevation_m)} meter di atas permukaan laut, ${describe_elevation_delta(elevation_delta_m)} dari lokasi awal.`
  ];

  const coords_readout =
    current_lat != null && current_lng != null
      ? `${Number(current_lat).toFixed(4)}, ${Number(current_lng).toFixed(4)}${
          current_elevation != null ? ` · ${Math.round(current_elevation)} mdpl` : ""
        }`
      : null;

  return (
    <section className="genting-emergency-mode genting-instant-mode min-h-screen bg-[#000000] text-[#F5F5F2]">
      <div aria-hidden="true" className="h-1 w-full bg-[#FF3B30]" />

      <div className="mx-auto max-w-xl space-y-4 px-4 py-5">
        {/* Header Taktis OLED */}
        <header className="flex items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <GentingBrandMark size={44} variant="emergency" />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl font-extrabold tracking-tight text-[#F5F5F2] sm:text-2xl">
                  MODE GENTING
                </h1>
                <span className="rounded-full border border-[#383B35] bg-[#141513] px-2 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#22C55E]">
                  OLED HEMAT DAYA
                </span>
              </div>
              <p className="mt-0.5 truncate text-xs font-medium text-[#C7C7BE] sm:text-sm">
                {is_mock
                  ? "Panduan darurat umum — wilayah belum disimpan"
                  : `Wilayah: ${summary.label}`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => {
              voice_guide.stop_speaking();
              sos_whistle.stop_whistle();
              on_exit_genting();
            }}
            className="min-h-[56px] min-w-[96px] shrink-0 rounded-full border-2 border-[#3C4038] bg-[#141513] px-5 text-base font-bold text-[#F5F5F2]"
          >
            Keluar
          </button>
        </header>

        {/* Kartu Status Bahaya Resmi PVMBG */}
        {summary.hazard_lines.length > 0 && (
          <div className="relative overflow-hidden rounded-3xl border border-[#3F2321] bg-[#120D0D]">
            <div aria-hidden="true" className="h-1.5 w-full bg-[#FF3B30]" />
            <OledTopographyOverlay stroke_color="#301A19" />
            <div className="relative z-10 flex items-start gap-3.5 px-5 py-4">
              <span
                aria-hidden="true"
                className="mt-0.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-[#5C2926] bg-[#211110] text-[#FF3B30]"
              >
                <AlertOctagonIcon size={22} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#FF5A4F]">
                  Status Zona Resmi PVMBG
                </p>
                <p className="mt-1 text-xl font-bold leading-snug text-[#FFFFFF] sm:text-2xl">
                  {summary.hazard_lines[0]}
                </p>
                {coords_readout ? (
                  <p className="genting-tabular mt-2 inline-block rounded-full border border-[#3B211F] bg-[#090707] px-2.5 py-0.5 font-mono text-[11px] font-semibold text-[#C7C7BE]">
                    {coords_readout}
                  </p>
                ) : null}
              </div>
            </div>
          </div>
        )}

        {/* Kartu Utama: Titik Aman Terdekat & Dial Kompas Taktis */}
        {route_info && (
          <div className="relative overflow-hidden rounded-3xl border border-[#1E3D2A] bg-[#0B120E]">
            <div aria-hidden="true" className="h-1.5 w-full bg-[#22C55E]" />
            <OledTopographyOverlay stroke_color="#173021" />
            <div className="relative z-10 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#22C55E]">
                  <SafeAssemblyIcon size={14} />
                  <span>Titik Aman Terdekat</span>
                </span>
                {elevation_delta_m != null ? (
                  <span className="genting-tabular rounded-full border border-[#245335] bg-[#0E1E14] px-2.5 py-0.5 font-mono text-xs font-bold text-[#22C55E]">
                    {describe_elevation_delta(elevation_delta_m)}
                  </span>
                ) : null}
              </div>

              <p className="mt-1.5 text-xl font-bold leading-snug text-[#FFFFFF]">
                {target_point.name}
              </p>

              <div className="mt-4 flex items-center gap-4 sm:gap-5">
                <TacticalCompassDial
                  heading_deg={route_info.heading}
                  direction_text={route_info.direction_text}
                />

                <div className="genting-tabular min-w-0 flex-1 space-y-2">
                  <div className="font-mono text-4xl font-bold leading-none text-[#FFFFFF]">
                    {route_info.distance_text}
                  </div>
                  <div className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-[#23432F] bg-[#070D09] px-3 py-1 text-xs font-semibold text-[#F5F5F2]">
                    <span>Arah {route_info.direction_text}</span>
                    <span className="font-mono text-[#FFD60A]">
                      ({Math.round(route_info.heading)}°)
                    </span>
                  </div>
                  <p className="text-xs font-medium text-[#C7C7BE]">
                    {Math.round(target_point.elevation_m)} mdpl · {route_info.distance_mode_note}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex items-center gap-2 border-t border-[#1C3325] pt-3 text-xs text-[#C7C7BE]">
                <span
                  aria-hidden="true"
                  className={`h-2 w-2 shrink-0 rounded-full ${
                    gps_position ? "bg-[#22C55E]" : "bg-[#FFD60A]"
                  }`}
                />
                <span>
                  {gps_position
                    ? `GPS aktif (±${Math.round(gps_position.accuracy_m)} m). Utara = atas.`
                    : gps_error || "Menunggu GPS — sementara memakai koordinat lokasi tersimpan."}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Kartu Terpadu 3 Langkah Darurat (60 Detik) */}
        <div className="relative overflow-hidden rounded-3xl border border-[#383422] bg-[#12120D]">
          <div aria-hidden="true" className="h-1.5 w-full bg-[#FFD60A]" />
          <div className="flex items-center justify-between border-b border-[#2A281A] px-5 py-3">
            <p className="font-mono text-xs font-bold uppercase tracking-wider text-[#FFD60A]">
              3 Langkah Darurat
            </p>
            <span className="rounded-full border border-[#474124] bg-[#1B1910] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FFD60A]">
              60 DETIK
            </span>
          </div>
          <ol className="divide-y divide-[#242318]">
            {summary.action_steps.map((step_text, step_index) => (
              <li key={step_text} className="flex items-start gap-3.5 px-5 py-4">
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFD60A] font-mono text-sm font-extrabold text-[#000000]">
                  0{step_index + 1}
                </span>
                <span className="text-lg font-bold leading-snug text-[#FFFFFF] sm:text-xl">
                  {step_text.replace(/^\d+\.\s*/, "")}
                </span>
              </li>
            ))}
          </ol>
        </div>

        {/* Dek Aksi Suara & Peluit SOS (>= 56px) */}
        <div className="grid grid-cols-1 gap-3 pt-1 sm:grid-cols-2">
          <button
            type="button"
            disabled={!voice_guide.is_supported}
            onClick={() =>
              voice_guide.is_speaking
                ? voice_guide.stop_speaking()
                : voice_guide.start_speaking(voice_lines)
            }
            className={`${CRITICAL_BUTTON} ${
              voice_guide.is_speaking
                ? "border-[#F5F5F2] bg-[#F5F5F2] text-[#000000]"
                : "border-[#F5F5F2] bg-[#141513] text-[#F5F5F2]"
            }`}
          >
            <VoiceSpeakerIcon size={22} />
            <span>
              {!voice_guide.is_supported
                ? "Suara tidak didukung"
                : voice_guide.is_speaking
                  ? "Hentikan Suara"
                  : "Panduan Suara"}
            </span>
          </button>

          <button
            type="button"
            onClick={() =>
              sos_whistle.is_whistling ? sos_whistle.stop_whistle() : sos_whistle.start_whistle()
            }
            aria-pressed={sos_whistle.is_whistling}
            className={`${CRITICAL_BUTTON} border-[#FF3B30] ${
              sos_whistle.is_whistling ? "bg-[#FF3B30] text-[#000000]" : "bg-[#141513] text-[#FF3B30]"
            }`}
          >
            <SosWhistleIcon size={22} />
            <span>{sos_whistle.is_whistling ? "Matikan SOS" : "Peluit SOS"}</span>
          </button>
        </div>

        {voice_guide.has_failed && (
          <p className="rounded-2xl border border-[#383B35] bg-[#141513] px-4 py-3 text-sm font-semibold text-[#F5F5F2]">
            Suara gagal diputar. Pasang suara Bahasa Indonesia di pengaturan Text-to-Speech HP.
          </p>
        )}

        {/* Kartu SMS Darurat Sinyal 2G */}
        {sms_text && (
          <div className="overflow-hidden rounded-3xl border border-[#2F332C] bg-[#121311] p-5">
            <div className="flex items-center justify-between gap-2">
              <p className="flex items-center gap-2 text-sm font-bold text-[#F5F5F2]">
                <SmsSignalIcon size={18} />
                <span>SMS Darurat (Sinyal 2G)</span>
              </p>
              <span className="rounded-full border border-[#383B35] bg-[#070807] px-2.5 py-0.5 font-mono text-[10px] font-bold text-[#FFD60A]">
                TANPA DATA
              </span>
            </div>
            <p className="mt-2.5 rounded-2xl border border-[#262823] bg-[#000000] p-3.5 font-mono text-xs leading-relaxed text-[#F5F5F2]">
              {sms_text}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2.5">
              <a
                href={build_sms_uri(sms_text)}
                className={`${CRITICAL_BUTTON} border-[#FFD60A] bg-[#FFD60A] text-[#000000]`}
              >
                Kirim SMS
              </a>
              <CopyButton
                text={sms_text}
                label="Salin Teks"
                class_name={`${CRITICAL_BUTTON} border-[#F5F5F2] bg-[#141513] text-[#F5F5F2]`}
              />
            </div>
          </div>
        )}

        {/* Nomor Darurat Cepat 1-Tap */}
        <div className="rounded-3xl border border-[#2C3029] bg-[#10110F] p-4">
          <p className="mb-2.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#C7C7BE]">
            Panggil Cepat Darurat Nasional
          </p>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {EMERGENCY_HOTLINES.map((item) => (
              <a
                key={item.code}
                href={`tel:${item.code}`}
                className={`flex min-h-[52px] flex-col items-center justify-center rounded-2xl border bg-[#060706] px-2 py-2 text-center ${item.tone}`}
              >
                <span className="font-mono text-lg font-extrabold leading-none">{item.code}</span>
                <span className="mt-1 text-[11px] font-semibold text-[#C7C7BE]">{item.label}</span>
              </a>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
