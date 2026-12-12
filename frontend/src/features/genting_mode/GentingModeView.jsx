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
import { use_sos_whistle } from "./use_sos_whistle.js";
import { build_emergency_sms, build_sms_uri } from "./sms_builder.js";

const BIG_BUTTON =
  "w-full rounded-lg border-2 px-4 py-4 text-lg font-extrabold disabled:opacity-40";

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
    <section className="min-h-screen bg-black p-4 text-white">
      <div className="mx-auto max-w-xl space-y-4">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-amber-400">MODE GENTING</h1>
            <p className="text-sm text-slate-300">
              {is_mock
                ? "Data contoh — belum ada paket offline tersimpan"
                : `Paket offline: ${summary.label}`}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              voice_guide.stop_speaking();
              sos_whistle.stop_whistle();
              on_exit_genting();
            }}
            className="rounded border-2 border-white px-3 py-2 text-sm font-bold"
          >
            Keluar
          </button>
        </header>

        {summary.hazard_lines.length > 0 && (
          <p className="rounded border border-amber-400 p-3 text-base font-bold text-amber-300">
            {summary.hazard_lines[0]}
            <span className="block text-xs font-normal text-slate-300">
              {summary.hazard_source_label}
            </span>
          </p>
        )}

        <ol className="space-y-3">
          {summary.action_steps.map((step_text) => (
            <li
              key={step_text}
              className="rounded-lg border-2 border-white p-4 text-xl font-bold leading-snug"
            >
              {step_text}
            </li>
          ))}
        </ol>

        {route_info && (
          <div className="rounded-lg border-2 border-emerald-400 p-4">
            <p className="text-sm text-emerald-300">Titik aman terdekat</p>
            <p className="text-xl font-extrabold">{target_point.name}</p>
            <div className="mt-3 flex items-center gap-4">
              <span
                aria-hidden="true"
                className="inline-block text-5xl text-emerald-400"
                style={{ transform: `rotate(${route_info.heading}deg)` }}
              >
                ↑
              </span>
              <div className="text-lg font-bold">
                <p>
                  Arah {route_info.direction_text} ({Math.round(route_info.heading)}°)
                </p>
                <p>Jarak {route_info.distance_text}</p>
                <p>
                  Elevasi {Math.round(target_point.elevation_m)} mdpl (
                  {describe_elevation_delta(elevation_delta_m)})
                </p>
              </div>
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {gps_position
                ? `Posisi GPS akurasi ±${Math.round(gps_position.accuracy_m)} m. Panah menunjuk arah mata angin (Utara = atas).`
                : gps_error || "Menunggu GPS… sementara memakai titik asal paket."}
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
            className={`${BIG_BUTTON} border-sky-400 text-sky-300`}
          >
            {!voice_guide.is_supported
              ? "Suara tidak didukung browser ini"
              : voice_guide.is_speaking
                ? "■ Hentikan Panduan Suara"
                : "▶ Putar Panduan Suara"}
          </button>

          {voice_guide.has_failed && (
            <p className="text-sm font-semibold text-sky-300">Suara gagal diputar. Pasang suara Bahasa Indonesia di pengaturan Text-to-Speech HP.</p>
          )}
          <button
            type="button"
            onClick={() =>
              sos_whistle.is_whistling ? sos_whistle.stop_whistle() : sos_whistle.start_whistle()
            }
            className={`${BIG_BUTTON} ${
              sos_whistle.is_whistling
                ? "border-red-500 bg-red-600 text-white"
                : "border-red-500 text-red-400"
            }`}
          >
            {sos_whistle.is_whistling ? "■ Matikan Peluit SOS" : "Bunyikan Peluit SOS"}
          </button>

          {sms_text && (
            <div className="rounded-lg border-2 border-amber-400 p-3">
              <p className="font-mono text-sm text-amber-200">{sms_text}</p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <a
                  href={build_sms_uri(sms_text)}
                  className="rounded-lg bg-amber-400 px-3 py-3 text-center text-base font-extrabold text-black"
                >
                  Kirim SMS
                </a>
                <CopyButton
                  text={sms_text}
                  label="Salin Teks"
                  class_name="rounded-lg border-2 border-amber-400 px-3 py-3 text-base font-extrabold text-amber-300"
                />
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
