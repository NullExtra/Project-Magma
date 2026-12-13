import { useState } from "react";
import { use_offline_compass } from "./use_offline_compass.js";
import {
  CompassArrowIcon,
  ElevationSlopeIcon,
  GpsTargetIcon
} from "../../shared_ui/design_system/index.js";

export default function OfflineCompassWidget({
  override_points = null,
  override_origin = null,
  dark_mode = false,
  embedded = false
}) {
  const [is_simulation_open, set_is_simulation_open] = useState(false);

  const {
    saved_pack,
    available_points,
    target_point,
    user_coords,
    gps_status,
    device_heading_deg,
    manual_heading_deg,
    orientation_source,
    orientation_permission_state,
    distance_m,
    target_bearing_deg,
    relative_arrow_deg,
    direction_label_id,
    set_manual_heading_deg,
    select_target_point,
    request_orientation_permission
  } = use_offline_compass({ override_points, override_origin });

  const container_class = dark_mode
    ? "rounded-3xl border-2 border-[#FFD60A] bg-[#000000] p-4 text-[#F5F5F2] sm:p-5"
    : embedded
      ? "p-4 text-[#141413] sm:p-5"
      : "rounded-3xl border border-[#E4E0D6] bg-[#FFFFFF] p-4 text-[#141413] sm:p-5";

  const muted_text_class = dark_mode ? "text-[#C7C7BE]" : "text-[#59564F]";

  if (!target_point || !user_coords) {
    return (
      <section className={container_class}>
        <h3 className="inline-flex items-center gap-2 text-base font-bold">
          <CompassArrowIcon size={18} />
          <span>Kompas Arah Evakuasi</span>
        </h3>
        <p className={`mt-1 text-xs leading-relaxed ${muted_text_class}`}>
          Belum ada panduan wilayah tersimpan. Tekan <strong>Amankan Offline</strong> di
          atas peta agar kompas tetap bekerja tanpa internet.
        </p>
      </section>
    );
  }

  const distance_label =
    distance_m >= 1000
      ? `${(distance_m / 1000).toFixed(2)} km`
      : `${distance_m} m`;

  const is_higher = Boolean(target_point.is_higher_ground);
  const delta_num = Number(target_point.elevation_delta_m || 0);
  const delta_text = delta_num > 0 ? `+${delta_num} m` : `${delta_num} m`;

  const arrow_north_fill = dark_mode ? "#FF3B30" : "#C81E1E";
  const arrow_south_fill = dark_mode ? "#C7C7BE" : "#59564F";
  const arrow_pivot_fill = dark_mode ? "#FFD60A" : "#141413";

  return (
    <section className={container_class}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <h3 className="inline-flex items-center gap-2 text-base font-bold">
            <CompassArrowIcon size={18} />
            <span>Kompas Arah Evakuasi</span>
          </h3>
          <p className={`mt-0.5 truncate text-xs ${muted_text_class}`}>
            {saved_pack ? `Panduan tersimpan: ${saved_pack.label}` : "Mengikuti lokasi aktif"}
          </p>
        </div>

        <span
          className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
            gps_status === "locked"
              ? dark_mode
                ? "border-[#22C55E] bg-[#141513] text-[#22C55E]"
                : "border-[#CBE3D2] bg-[#EDF6F0] text-[#15803D]"
              : dark_mode
                ? "border-[#FFD60A] bg-[#141513] text-[#FFD60A]"
                : "border-[#EBD5B3] bg-[#FDF4E7] text-[#B45309]"
          }`}
        >
          <GpsTargetIcon size={12} />
          <span>
            {gps_status === "locked"
              ? `GPS Aktif (±${user_coords.accuracy_m || 0} m)`
              : "Lokasi Tersimpan"}
          </span>
        </span>
      </div>

      {available_points.length > 1 && (
        <div className="mt-3">
          <label
            htmlFor={dark_mode ? "compass_target_oled" : "compass_target_siaga"}
            className="block text-xs font-semibold"
          >
            Tujuan Kompas
          </label>
          <select
            id={dark_mode ? "compass_target_oled" : "compass_target_siaga"}
            value={target_point.point_id}
            onChange={(event) => select_target_point(event.target.value)}
            className={
              dark_mode
                ? "mt-1.5 min-h-[44px] w-full rounded-2xl border border-[#585C52] bg-[#141513] px-3.5 py-2 text-xs font-medium text-[#F5F5F2]"
                : "mt-1.5 min-h-[44px] w-full rounded-2xl border border-[#E4E0D6] bg-[#FAF7F0] px-3.5 py-2 text-xs font-semibold text-[#141413] focus:border-[#141413] focus:bg-[#FFFFFF] focus:outline-none"
            }
          >
            {available_points.map((pt) => (
              <option key={pt.point_id} value={pt.point_id}>
                {pt.name} ({pt.elevation_m} mdpl)
              </option>
            ))}
          </select>
        </div>
      )}

      {/* Dial Kartografi Hangat & Mudah Dibaca Lansia */}
      <div
        className={`mt-4 flex flex-col items-center gap-5 rounded-2xl border p-4 sm:flex-row sm:p-5 ${
          dark_mode
            ? "border-[#383B35] bg-[#141513]"
            : "border-[#E4E0D6] bg-[#FAF7F0]"
        }`}
      >
        <div
          className={`relative flex h-36 w-36 shrink-0 items-center justify-center rounded-full border-2 shadow-sm ${
            dark_mode
              ? "border-[#FFD60A] bg-[#000000] text-[#F5F5F2]"
              : "border-[#141413] bg-[#FFFFFF] text-[#141413]"
          }`}
        >
          <span
            className={`absolute top-1.5 text-xs font-bold ${
              dark_mode ? "text-[#FFD60A]" : "text-[#C81E1E]"
            }`}
          >
            U
          </span>
          <span className={`absolute bottom-1.5 text-[11px] font-bold ${muted_text_class}`}>
            S
          </span>
          <span className={`absolute left-2.5 text-[11px] font-bold ${muted_text_class}`}>
            B
          </span>
          <span className={`absolute right-2.5 text-[11px] font-bold ${muted_text_class}`}>
            T
          </span>

          <svg
            viewBox="0 0 80 80"
            className="h-24 w-24"
            aria-label={`Panah arah ${direction_label_id}`}
          >
            {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => {
              const rad = (deg * Math.PI) / 180;
              const x1 = 40 + 35 * Math.sin(rad);
              const y1 = 40 - 35 * Math.cos(rad);
              const x2 = 40 + 38 * Math.sin(rad);
              const y2 = 40 - 38 * Math.cos(rad);
              return (
                <line
                  key={deg}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={dark_mode ? "#585C52" : "#D6D1C6"}
                  strokeWidth={deg % 90 === 0 ? "2" : "1.2"}
                />
              );
            })}
            <g
              className="transition-transform duration-150"
              style={{
                transform: `rotate(${relative_arrow_deg}deg)`,
                transformOrigin: "40px 40px"
              }}
            >
              <polygon points="40,8 51,48 40,41 29,48" fill={arrow_north_fill} />
              <polygon points="40,70 48,45 40,49 32,45" fill={arrow_south_fill} />
              <circle cx="40" cy="41" r="4.5" fill={arrow_pivot_fill} />
            </g>
          </svg>
        </div>

        <div className="w-full min-w-0 flex-1 space-y-2.5 text-xs">
          <div className="text-base font-bold leading-snug">{target_point.name}</div>

          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="genting-tabular font-mono text-3xl font-bold tracking-tight">
              {distance_label}
            </span>
            <span className={`text-sm font-medium ${muted_text_class}`}>
              arah{" "}
              <strong className={dark_mode ? "text-[#F5F5F2]" : "text-[#141413]"}>
                {direction_label_id} (
                <span className="genting-tabular font-mono">{target_bearing_deg}°</span>)
              </strong>
            </span>
          </div>

          <div
            className={`inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border px-3.5 py-1.5 ${
              dark_mode
                ? "border-[#383B35] bg-[#000000]"
                : "border-[#E4E0D6] bg-[#FFFFFF]"
            }`}
          >
            <span className="genting-tabular inline-flex items-center gap-1 font-mono font-bold">
              <ElevationSlopeIcon size={14} />
              <span>{target_point.elevation_m} mdpl</span>
            </span>
            <span
              className={`genting-tabular font-mono font-bold ${
                is_higher
                  ? dark_mode
                    ? "text-[#22C55E]"
                    : "text-[#15803D]"
                  : dark_mode
                    ? "text-[#FFD60A]"
                    : "text-[#B45309]"
              }`}
            >
              {is_higher ? `Lebih tinggi ${delta_text}` : `Lebih rendah ${delta_text}`}
            </span>
          </div>

          <div className={`flex flex-wrap items-center justify-between gap-2 ${muted_text_class}`}>
            <span>
              Hadap perangkat:{" "}
              <span
                className={`genting-tabular font-mono font-semibold ${
                  dark_mode ? "text-[#F5F5F2]" : "text-[#141413]"
                }`}
              >
                {device_heading_deg}°
              </span>
            </span>

            {orientation_source === "manual_fallback" && (
              <button
                type="button"
                onClick={() => set_is_simulation_open((prev) => !prev)}
                aria-expanded={is_simulation_open}
                className={`text-[11px] font-semibold underline underline-offset-2 ${
                  dark_mode
                    ? "text-[#FFD60A] hover:text-[#F5F5F2]"
                    : "text-[#59564F] hover:text-[#141413]"
                }`}
              >
                {is_simulation_open ? "Tutup Simulasi Manual" : "Simulasi Manual"}
              </button>
            )}
          </div>
        </div>
      </div>

      {orientation_permission_state === "needs_prompt" && (
        <button
          type="button"
          onClick={request_orientation_permission}
          className={`genting-btn-tactile mt-3 min-h-[44px] w-full rounded-full px-5 py-2 text-xs font-semibold sm:w-auto ${
            dark_mode
              ? "bg-[#FFD60A] text-[#000000]"
              : "bg-[#141413] text-[#FFFFFF] hover:bg-[#2A2926]"
          }`}
        >
          Aktifkan Sensor Kompas
        </button>
      )}

      {orientation_source === "manual_fallback" && is_simulation_open && (
        <div
          className={`mt-3 rounded-2xl border p-3.5 text-xs ${
            dark_mode
              ? "border-[#383B35] bg-[#141513] text-[#F5F5F2]"
              : "border-[#E4E0D6] bg-[#FAF8F4] text-[#141413]"
          }`}
        >
          <div className="flex items-center justify-between gap-2 font-medium">
            <label htmlFor={dark_mode ? "manual_heading_oled" : "manual_heading_siaga"}>
              Simulasi arah hadap perangkat:
            </label>
            <span className="genting-tabular font-mono font-semibold">
              {manual_heading_deg}°
            </span>
          </div>
          <p className={`mt-0.5 text-[11px] ${muted_text_class}`}>
            Sensor kompas perangkat tidak terdeteksi. Geser untuk menguji putaran jarum.
          </p>
          <input
            id={dark_mode ? "manual_heading_oled" : "manual_heading_siaga"}
            type="range"
            min="0"
            max="359"
            value={manual_heading_deg}
            onChange={(event) => set_manual_heading_deg(Number(event.target.value))}
            className={`mt-2 w-full ${
              dark_mode ? "accent-[#FFD60A]" : "accent-[#141413]"
            }`}
          />
        </div>
      )}
    </section>
  );
}
