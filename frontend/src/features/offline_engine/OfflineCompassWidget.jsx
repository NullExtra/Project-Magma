import { use_offline_compass } from "./use_offline_compass.js";
import { CompassArrowIcon } from "../../shared_ui/design_system/index.js";

export default function OfflineCompassWidget({
  override_points = null,
  override_origin = null,
  dark_mode = false
}) {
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
    ? "rounded-xl border-2 border-[#FFD60A] bg-[#000000] p-5 text-[#F5F5F2]"
    : "rounded-xl border border-[#E6E5E0] bg-[#FFFFFF] p-5 text-[#141413]";

  if (!target_point || !user_coords) {
    return (
      <section className={container_class}>
        <h3 className="inline-flex items-center gap-2 text-base font-bold">
          <CompassArrowIcon size={18} />
          <span>Kompas Arah Evakuasi</span>
        </h3>
        <p className={`mt-1 text-xs ${dark_mode ? "text-[#C7C7BE]" : "text-[#5C5C57]"}`}>
          Belum ada panduan wilayah tersimpan. Tekan <strong>Amankan Offline</strong> di atas peta agar kompas tetap bekerja tanpa internet.
        </p>
      </section>
    );
  }

  const distance_label =
    distance_m >= 1000
      ? `${(distance_m / 1000).toFixed(2)} km`
      : `${distance_m} m`;

  return (
    <section className={container_class}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="inline-flex items-center gap-2 text-base font-bold">
            <CompassArrowIcon size={18} />
            <span>Kompas Arah Evakuasi</span>
          </h3>
          <p className={`text-xs ${dark_mode ? "text-[#C7C7BE]" : "text-[#5C5C57]"}`}>
            {saved_pack ? `Panduan tersimpan: ${saved_pack.label}` : "Mengikuti lokasi aktif"}
          </p>
        </div>
        <span
          className={`text-xs font-semibold ${
            gps_status === "locked"
              ? dark_mode
                ? "text-[#22C55E]"
                : "text-[#15803D]"
              : dark_mode
                ? "text-[#FFD60A]"
                : "text-[#B45309]"
          }`}
        >
          {gps_status === "locked"
            ? `GPS Aktif (±${user_coords.accuracy_m || 0} m)`
            : "Lokasi Tersimpan"}
        </span>
      </div>

      {available_points.length > 1 && (
        <div className="mt-3">
          <label className="block text-xs font-semibold">Tujuan Kompas:</label>
          <select
            value={target_point.point_id}
            onChange={(event) => select_target_point(event.target.value)}
            className={
              dark_mode
                ? "mt-1 w-full rounded-lg border border-[#383B35] bg-[#141513] px-2.5 py-2 text-xs text-[#F5F5F2]"
                : "mt-1 w-full rounded-lg border border-[#E6E5E0] bg-[#F7F7F5] px-2.5 py-2 text-xs text-[#141413]"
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

      <div className="mt-4 flex flex-wrap items-center gap-5">
        <div
          className={`relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-2 ${
            dark_mode
              ? "border-[#F5F5F2] bg-[#141513] text-[#F5F5F2]"
              : "border-[#141413] bg-[#F7F7F5] text-[#141413]"
          }`}
        >
          <span className="absolute top-1.5 text-[10px] font-bold">U</span>
          <span className="absolute bottom-1.5 text-[10px] font-semibold opacity-65">S</span>
          <span className="absolute left-2 text-[10px] font-semibold opacity-65">B</span>
          <span className="absolute right-2 text-[10px] font-semibold opacity-65">T</span>
          <svg
            viewBox="0 0 64 64"
            className="h-16 w-16 transition-transform duration-150"
            style={{ transform: `rotate(${relative_arrow_deg}deg)` }}
            aria-label={`Panah arah ${direction_label_id}`}
          >
            <polygon points="32,4 44,44 32,36 20,44" fill="#C81E1E" />
            <polygon points="32,60 40,40 32,44 24,40" fill="#5C5C57" />
            <circle cx="32" cy="36" r="4" fill="#141413" />
          </svg>
        </div>

        <div className="min-w-0 flex-1 space-y-1.5 text-xs">
          <div className="text-sm font-bold">{target_point.name}</div>
          <div className="genting-tabular font-mono text-xl font-semibold">
            {distance_label}
          </div>
          <div className={dark_mode ? "text-[#C7C7BE]" : "text-[#5C5C57]"}>
            Arah:{" "}
            <strong className={dark_mode ? "text-[#F5F5F2]" : "text-[#141413]"}>
              {direction_label_id} (<span className="genting-tabular font-mono">{target_bearing_deg}°</span>)
            </strong>
          </div>
          <div className={dark_mode ? "text-[#C7C7BE]" : "text-[#5C5C57]"}>
            Hadap HP:{" "}
            <span className="genting-tabular font-mono font-semibold">
              {device_heading_deg}°
            </span>
          </div>
          <div className="genting-tabular font-mono">
            {target_point.elevation_m} mdpl{" "}
            <span
              className={`font-sans font-semibold ${
                target_point.is_higher_ground
                  ? dark_mode
                    ? "text-[#22C55E]"
                    : "text-[#15803D]"
                  : dark_mode
                    ? "text-[#FFD60A]"
                    : "text-[#B45309]"
              }`}
            >
              {target_point.is_higher_ground
                ? `(Lebih tinggi +${target_point.elevation_delta_m} m)`
                : `(${target_point.elevation_delta_m} m)`}
            </span>
          </div>
        </div>
      </div>

      {orientation_permission_state === "needs_prompt" && (
        <button
          type="button"
          onClick={request_orientation_permission}
          className="genting-btn-tactile mt-3 rounded-lg bg-[#141413] px-3.5 py-2 text-xs font-semibold text-[#FFFFFF]"
        >
          Aktifkan Sensor Kompas
        </button>
      )}

      {orientation_source === "manual_fallback" && (
        <div
          className={`mt-3 rounded-lg border p-2.5 text-xs ${
            dark_mode
              ? "border-[#383B35] bg-[#141513] text-[#F5F5F2]"
              : "border-[#E6E5E0] bg-[#F7F7F5] text-[#141413]"
          }`}
        >
          <div className="flex items-center justify-between font-medium">
            <label htmlFor="manual_heading_slider">Atur arah hadap (simulasi):</label>
            <span className="genting-tabular font-mono font-semibold">
              {manual_heading_deg}°
            </span>
          </div>
          <input
            id="manual_heading_slider"
            type="range"
            min="0"
            max="359"
            value={manual_heading_deg}
            onChange={(event) => set_manual_heading_deg(Number(event.target.value))}
            className="mt-1.5 w-full accent-[#141413]"
          />
        </div>
      )}
    </section>
  );
}
