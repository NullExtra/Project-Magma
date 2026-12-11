import {
  evaluate_elevation_safety,
  resolve_point_golden_time
} from "./golden_time_utils.js";

export default function GoldenTimePanel({
  origin_elevation_m,
  evacuation_points = [],
  selected_point_id,
  on_select_point,
  hazard_type = "volcano"
}) {
  if (!Array.isArray(evacuation_points) || evacuation_points.length === 0) {
    return (
      <div className="rounded-lg border border-slate-300 bg-white p-4">
        <h3 className="text-sm font-bold text-slate-900">
          Golden Time Evakuasi &amp; Akses Faskes (06/MED ACCESS)
        </h3>
        <p className="mt-1 text-xs text-slate-600">
          Belum ada titik evakuasi termuat untuk koordinat ini.
        </p>
      </div>
    );
  }

  const selected_point =
    evacuation_points.find((pt) => pt.point_id === selected_point_id) ||
    evacuation_points[0];

  const golden_time = resolve_point_golden_time(selected_point);
  const elevation_eval = evaluate_elevation_safety(
    origin_elevation_m,
    selected_point.elevation_m,
    hazard_type
  );

  const profile_samples =
    Array.isArray(selected_point.elevation_profile_samples) &&
    selected_point.elevation_profile_samples.length > 0
      ? selected_point.elevation_profile_samples
      : [origin_elevation_m, selected_point.elevation_m];

  const min_sample = Math.min(...profile_samples);
  const max_sample = Math.max(...profile_samples);
  const sample_span = Math.max(1, max_sample - min_sample);

  return (
    <section className="rounded-lg border border-slate-300 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Golden Time Evakuasi &amp; Faskes Terdekat (06/MED ACCESS)
          </h3>
          <p className="text-xs text-slate-600">
            Estimasi 3 profil jalan kaki + verifikasi ketinggian lokasi rumah vs titik aman (mdpl).
          </p>
        </div>
        <span className="rounded border border-slate-300 bg-slate-50 px-2 py-0.5 text-xs font-semibold text-slate-800">
          Rute:{" "}
          {selected_point.routing_source === "compass_fallback"
            ? "Fallback Garis Kompas"
            : "OSRM Vektor"}
        </span>
      </div>

      {/* Daftar titik aman & faskes yang bisa dipilih */}
      <div className="mt-3 grid gap-2 sm:grid-cols-3">
        {evacuation_points.map((point) => {
          const is_active = point.point_id === selected_point.point_id;
          const is_health = point.category === "health_facility";
          return (
            <button
              key={point.point_id}
              type="button"
              onClick={() => on_select_point(point.point_id)}
              className={`rounded-md border p-2.5 text-left text-xs transition-colors ${
                is_active
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-slate-50 text-slate-900 hover:bg-slate-100"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`rounded px-1.5 py-0.5 text-[10px] font-bold uppercase ${
                    is_health
                      ? "bg-red-700 text-white"
                      : "bg-emerald-700 text-white"
                  }`}
                >
                  {is_health ? "Faskes" : "Titik Aman"}
                </span>
                <span className="font-semibold">
                  {(point.distance_m / 1000).toFixed(2)} km
                </span>
              </div>
              <div className="mt-1.5 font-bold leading-snug">{point.name}</div>
              <div
                className={`mt-1 text-[11px] ${
                  is_active ? "text-slate-200" : "text-slate-600"
                }`}
              >
                {point.elevation_m} mdpl (
                {point.elevation_delta_m > 0
                  ? `+${point.elevation_delta_m} m`
                  : `${point.elevation_delta_m} m`}
                )
              </div>
            </button>
          );
        })}
      </div>

      {/* 3 Profil Golden Time */}
      <div className="mt-4 grid gap-2 sm:grid-cols-3">
        <div className="rounded-md border border-emerald-700 bg-emerald-50 p-3">
          <div className="text-xs font-semibold text-emerald-950">Dewasa Cepat</div>
          <div className="mt-1 text-2xl font-extrabold text-emerald-900">
            {golden_time.fast_adult} <span className="text-xs font-semibold">menit</span>
          </div>
          <div className="mt-0.5 text-[11px] text-emerald-900">
            Kecepatan jalan cepat + koreksi tanjakan
          </div>
        </div>

        <div className="rounded-md border border-amber-700 bg-amber-50 p-3">
          <div className="text-xs font-semibold text-amber-950">
            Bersama Lansia / Anak
          </div>
          <div className="mt-1 text-2xl font-extrabold text-amber-900">
            {golden_time.with_elderly_child}{" "}
            <span className="text-xs font-semibold">menit</span>
          </div>
          <div className="mt-0.5 text-[11px] text-amber-900">
            Langkah aman keluarga &amp; kelompok rentan
          </div>
        </div>

        <div className="rounded-md border border-slate-700 bg-slate-100 p-3">
          <div className="text-xs font-semibold text-slate-900">Malam Hari / Gelap</div>
          <div className="mt-1 text-2xl font-extrabold text-slate-900">
            {golden_time.night_mode} <span className="text-xs font-semibold">menit</span>
          </div>
          <div className="mt-0.5 text-[11px] text-slate-700">
            Visibilitas terbatas / listrik padam
          </div>
        </div>
      </div>

      {/* Perbandingan Elevasi Rumah vs Titik Aman */}
      <div className="mt-4 rounded-md border border-slate-300 bg-slate-50 p-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="font-bold text-slate-900">
            Perbandingan Elevasi (Open-Meteo Elevation)
          </div>
          <span
            className={`rounded px-2 py-0.5 text-xs font-bold ${
              elevation_eval.is_higher_ground
                ? "bg-emerald-700 text-white"
                : "bg-amber-700 text-white"
            }`}
          >
            {elevation_eval.badge_text}
          </span>
        </div>

        <div className="mt-2 grid grid-cols-2 gap-3">
          <div className="rounded border border-slate-200 bg-white p-2">
            <div className="text-[11px] text-slate-600">Lokasi Rumah / Aktif</div>
            <div className="text-base font-extrabold text-slate-900">
              {elevation_eval.origin_elevation_m} mdpl
            </div>
          </div>
          <div className="rounded border border-slate-200 bg-white p-2">
            <div className="text-[11px] text-slate-600">
              Tujuan: {selected_point.name}
            </div>
            <div className="text-base font-extrabold text-slate-900">
              {elevation_eval.target_elevation_m} mdpl
            </div>
          </div>
        </div>

        <p className="mt-2 text-[11px] text-slate-700">
          {elevation_eval.recommendation_id}
        </p>

        {/* Profil Sampel Elevasi Sepanjang Rute */}
        <div className="mt-3">
          <div className="mb-1 text-[11px] font-semibold text-slate-700">
            Profil Sampel Ketinggian Sepanjang Rute (mdpl):
          </div>
          <div className="flex h-16 items-end gap-1.5 rounded border border-slate-200 bg-white p-2">
            {profile_samples.map((sample_val, idx) => {
              const height_pct = Math.round(
                25 + ((sample_val - min_sample) / sample_span) * 75
              );
              return (
                <div
                  key={`${selected_point.point_id}_elev_${idx}`}
                  className="flex flex-1 flex-col items-center justify-end"
                >
                  <span className="mb-0.5 text-[10px] font-semibold text-slate-700">
                    {Math.round(sample_val)}
                  </span>
                  <div
                    className={`w-full rounded-t ${
                      elevation_eval.is_higher_ground ? "bg-emerald-700" : "bg-slate-600"
                    }`}
                    style={{ height: `${height_pct}%`, minHeight: "8px" }}
                  />
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
