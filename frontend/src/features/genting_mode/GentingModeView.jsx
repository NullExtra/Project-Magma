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
  CompassArrowIcon,
  SmsSignalIcon,
  SosWhistleIcon,
  VoiceSpeakerIcon
} from "../../shared_ui/design_system/index.js";
import { use_sos_whistle } from "./use_sos_whistle.js";
import { build_emergency_sms, build_sms_uri } from "./sms_builder.js";

// Palet OLED docs/DESIGN_SYSTEM.md 2B; semua tombol kritis minimal 56px.
const OLED_CARD = "rounded-xl border border-[#383B35] bg-[#141513]";
const CRITICAL_BUTTON =
  "flex min-h-[56px] w-full items-center justify-center gap-3 rounded-xl border-2 px-4 py-3 text-lg font-bold disabled:opacity-40";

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
    // Tanpa GPS dipakai jarak rute dari paket; dengan GPS dipakai jarak garis lurus.
    distance_text: gps_position
      ? `${format_distance(meters)} (garis lurus)`
      : `${format_distance(point.distance_m ?? meters)} (lewat rute)`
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
      `Titik aman terdekat: ${target_point.name}. Arah ${route_info.direction_text}, ${Math.round(route_info.heading)} derajat. Jarak ${route_info.distance_text.replace(/\(.*\)/, "")}.`,
    target_point &&
      `Ketinggian titik aman ${Math.round(target_point.elevation_m)} meter di atas permukaan laut, ${describe_elevation_delta(elevation_delta_m)} dari lokasi awal.`
  ];

  return (
    <section className="genting-emergency-mode genting-instant-mode min-h-screen bg-[#000000] px-4 py-4 text-[#F5F5F2]">
      <div className="mx-auto max-w-xl space-y-4">
        <header className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight">
              <AlertOctagonIcon size={26} className="shrink-0 text-[#FF3B30]" />
              MODE GENTING
            </h1>
            <p className="text-sm text-[#C7C7BE]">
              {is_mock ? "Panduan umum — wilayah Anda belum disimpan" : `Wilayah: ${summary.label}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              voice_guide.stop_speaking();
              sos_whistle.stop_whistle();
              on_exit_genting();
            }}
            className="min-h-[56px] min-w-[56px] shrink-0 rounded-xl border-2 border-[#383B35] bg-[#141513] px-4 text-base font-bold text-[#F5F5F2]"
          >
            Keluar
          </button>
        </header>

        {summary.hazard_lines.length > 0 && (
          <div className={`${OLED_CARD} border-l-4 border-l-[#FF3B30] px-4 py-3`}>
            <p className="text-lg font-bold">{summary.hazard_lines[0]}</p>
            <p className="text-xs text-[#C7C7BE]">Sumber resmi: PVMBG</p>
          </div>
        )}

        <ol className="space-y-3">
          {summary.action_steps.map((step_text, step_index) => (
            <li key={step_text} className={`${OLED_CARD} flex gap-3 p-4`}>
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#FFD60A] font-mono text-lg font-bold text-[#000000]">
                {step_index + 1}
              </span>
              <span className="text-xl font-bold leading-snug">{step_text.replace(/^\d+\.\s*/, "")}</span>
            </li>
          ))}
        </ol>

        {route_info && (
          <div className={`${OLED_CARD} border-l-4 border-l-[#22C55E] p-4`}>
            <p className="text-sm font-semibold text-[#22C55E]">Titik aman terdekat</p>
            <p className="text-xl font-bold">{target_point.name}</p>
            <div className="mt-3 flex items-center gap-4">
              <span
                className="inline-flex shrink-0 text-[#22C55E]"
                style={{ transform: `rotate(${route_info.heading}deg)` }}
              >
                <CompassArrowIcon size={64} title={`Arah ${route_info.direction_text}`} />
              </span>
              <div className="genting-tabular space-y-0.5 text-lg font-bold">
                <p>
                  Arah {route_info.direction_text}{" "}
                  <span className="font-mono">({Math.round(route_info.heading)}°)</span>
                </p>
                <p>
                  Jarak <span className="font-mono">{route_info.distance_text}</span>
                </p>
                <p>
                  <span className="font-mono">{Math.round(target_point.elevation_m)} mdpl</span>{" "}
                  ({describe_elevation_delta(elevation_delta_m)})
                </p>
              </div>
            </div>
            <p className="mt-2 text-xs text-[#C7C7BE]">
              {gps_position
                ? `GPS aktif (±${Math.round(gps_position.accuracy_m)} m). Utara = atas.`
                : gps_error || "Menunggu GPS… sementara memakai lokasi tersimpan."}
            </p>
          </div>
        )}

        <div className="grid gap-3">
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
            <VoiceSpeakerIcon size={24} />
            {!voice_guide.is_supported
              ? "Suara tidak didukung browser ini"
              : voice_guide.is_speaking
                ? "Hentikan Panduan Suara"
                : "Putar Panduan Suara"}
          </button>
          {voice_guide.has_failed && (
            <p className="text-sm font-semibold text-[#FFD60A]">
              Suara gagal diputar. Pasang suara Bahasa Indonesia di pengaturan Text-to-Speech HP.
            </p>
          )}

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
            <SosWhistleIcon size={24} />
            {sos_whistle.is_whistling ? "Matikan Peluit SOS" : "Bunyikan Peluit SOS"}
          </button>

          {sms_text && (
            <div className={`${OLED_CARD} p-4`}>
              <p className="flex items-center gap-2 text-sm font-semibold text-[#FFD60A]">
                <SmsSignalIcon size={18} />
                SMS darurat (sinyal 2G)
              </p>
              <p className="mt-2 font-mono text-sm text-[#F5F5F2]">{sms_text}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <a
                  href={build_sms_uri(sms_text)}
                  className={`${CRITICAL_BUTTON} border-[#FFD60A] bg-[#FFD60A] text-[#000000]`}
                >
                  Kirim SMS
                </a>
                <CopyButton
                  text={sms_text}
                  label="Salin Teks"
                  class_name={`${CRITICAL_BUTTON} border-[#FFD60A] bg-[#141513] text-[#FFD60A]`}
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
