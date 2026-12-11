import { use_offline_compass } from "./use_offline_compass.js";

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
    ? "rounded-lg border-2 border-amber-400 bg-black p-4 text-white"
    : "rounded-lg border border-slate-300 bg-white p-4 text-slate-900";

  if (!target_point || !user_coords) {
    return (
      <div className={container_class}>
        <h3 className="text-sm font-bold">Kompas GPS Offline (Tanpa Sinyal)</h3>
        <p className="mt-1 text-xs text-slate-600">
          Belum ada paket titik aman tersimpan di IndexedDB. Tekan{" "}
          <strong>Amankan Wilayah Ini (Offline)</strong> terlebih dahulu agar kompas
          darurat dapat bekerja tanpa internet.
        </p>
      </div>
    );
  }

  const distance_label =
    distance_m >= 1000
      ? `${(distance_m / 1000).toFixed(2)} km (${distance_m} m)`
      : `${distance_m} meter`;

  return (
    <div className={container_class}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold">Kompas GPS Offline</h3>
          <p className={dark_mode ? "text-xs text-slate-300" : "text-xs text-slate-600"}>
            Sumber data: {saved_pack ? `IndexedDB (${saved_pack.label})` : "Koordinat Peta Aktif"}
          </p>
        </div>
        <span
          className={
            gps_status === "locked"
              ? "rounded border border-emerald-700 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-900"
              : "rounded border border-amber-700 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900"
          }
        >
          {gps_status === "locked"
            ? `GPS Terkunci (±${user_coords.accuracy_m || 0}m)`
            : "GPS Fallback (Koordinat Paket)"}
        </span>
      </div>

      {available_points.length > 1 && (
        <div className="mt-3">
          <label className="block text-xs font-semibold">
            Pilih Titik Aman Tujuan:
          </label>
          <select
            value={target_point.point_id}
            onChange={(event) => select_target_point(event.target.value)}
            className={
              dark_mode
                ? "mt-1 w-full rounded border border-slate-600 bg-slate-900 px-2 py-1.5 text-xs text-white"
                : "mt-1 w-full rounded border border-slate-300 bg-slate-50 px-2 py-1.5 text-xs text-slate-900"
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

      <div className="mt-4 flex flex-wrap items-center gap-4">
        <div className="relative flex h-28 w-28 shrink-0 items-center justify-center rounded-full border-4 border-slate-800 bg-slate-100 text-slate-900">
          <span className="absolute top-1 text-[10px] font-bold text-slate-700">U</span>
          <span className="absolute bottom-1 text-[10px] font-bold text-slate-500">S</span>
          <span className="absolute left-1.5 text-[10px] font-bold text-slate-500">B</span>
          <span className="absolute right-1.5 text-[10px] font-bold text-slate-500">T</span>
          <svg
            viewBox="0 0 64 64"
            className="h-16 w-16 transition-transform duration-150"
            style={{ transform: `rotate(${relative_arrow_deg}deg)` }}
            aria-label={`Panah arah ${direction_label_id}`}
          >
            <polygon points="32,4 44,44 32,36 20,44" fill="#B91C1C" />
            <polygon points="32,60 40,40 32,44 24,40" fill="#475569" />
            <circle cx="32" cy="36" r="4" fill="#0F172A" />
          </svg>
        </div>

        <div className="min-w-0 flex-1 space-y-1 text-xs">
          <div className="text-sm font-bold">{target_point.name}</div>
          <div>
            Jarak Garis Lurus: <strong className="text-base">{distance_label}</strong>
          </div>
          <div>
            Arah Tujuan: <strong>{direction_label_id} ({target_bearing_deg}°)</strong>
          </div>
          <div>
            Arah Hadap Perangkat: <strong>{device_heading_deg}°</strong> (
            {orientation_source === "sensor" ? "Sensor Kompas" : "Simulasi Manual"})
          </div>
          <div>
            Elevasi Tujuan: <strong>{target_point.elevation_m} mdpl</strong>{" "}
            {target_point.is_higher_ground ? (
              <span className="font-semibold text-emerald-700">
                (Lebih Tinggi +{target_point.elevation_delta_m} m)
              </span>
            ) : (
              <span className="font-semibold text-amber-700">
                ({target_point.elevation_delta_m} m)
              </span>
            )}
          </div>
        </div>
      </div>

      {orientation_permission_state === "needs_prompt" && (
        <button
          type="button"
          onClick={request_orientation_permission}
          className="mt-3 rounded border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
        >
          Aktifkan Sensor Kompas Perangkat
        </button>
      )}

      {orientation_source === "manual_fallback" && (
        <div className="mt-3 rounded border border-slate-200 bg-slate-50 p-2 text-slate-800">
          <div className="flex items-center justify-between text-xs font-semibold">
            <label htmlFor="manual_heading_slider">
              Simulasi Arah Hadap HP (Desktop/Fallback):
            </label>
            <span>{manual_heading_deg}°</span>
          </div>
          <input
            id="manual_heading_slider"
            type="range"
            min="0"
            max="359"
            value={manual_heading_deg}
            onChange={(event) => set_manual_heading_deg(Number(event.target.value))}
            className="mt-1 w-full"
          />
        </div>
      )}
    </div>
  );
}
