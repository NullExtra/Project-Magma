import {
  evaluate_elevation_safety,
  resolve_point_golden_time
} from "./golden_time_utils.js";
import { ClockGoldenIcon, ElevationSlopeIcon } from "../../shared_ui/design_system/index.js";

export default function GoldenTimePanel({
  origin_elevation_m,
  evacuation_points = [],
  selected_point_id,
  on_select_point,
  hazard_type = "volcano"
}) {
  if (!Array.isArray(evacuation_points) || evacuation_points.length === 0) {
    return (
      <section className="rounded-xl border border-[#E6E5E0] bg-[#FFFFFF] p-5">
        <h3 className="text-base font-bold text-[#141413]">
          Waktu Tempuh Evakuasi
        </h3>
        <p className="mt-1 text-xs text-[#5C5C57]">
          Belum ada titik aman atau fasilitas kesehatan termuat untuk lokasi ini.
        </p>
      </section>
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

  const walking_profiles = [
    {
      profile_id: "fast",
      label: "Jalan Cepat",
      minutes: golden_time.fast_adult,
      hint: "Kondisi fisik bugar",
      accent_border: "border-l-[#15803D]"
    },
    {
      profile_id: "elderly",
      label: "Lansia & Anak",
      minutes: golden_time.with_elderly_child,
      hint: "Ritme keluarga aman",
      accent_border: "border-l-[#B45309]"
    },
    {
      profile_id: "night",
      label: "Malam Hari",
      minutes: golden_time.night_mode,
      hint: "Penerangan terbatas",
      accent_border: "border-l-[#5C5C57]"
    }
  ];

  return (
    <section className="rounded-xl border border-[#E6E5E0] bg-[#FFFFFF] p-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="inline-flex items-center gap-2 text-base font-bold text-[#141413]">
            <ClockGoldenIcon size={18} />
            <span>Waktu Tempuh Evakuasi</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#5C5C57]">
            Pilih titik aman atau fasilitas kesehatan terdekat.
          </p>
        </div>
      </div>

      {/* Pilihan Titik Aman & Faskes */}
      <div className="mt-4 grid gap-2.5 sm:grid-cols-3">
        {evacuation_points.map((point) => {
          const is_active = point.point_id === selected_point.point_id;
          const is_health = point.category === "health_facility";
          return (
            <button
              key={point.point_id}
              type="button"
              onClick={() => on_select_point(point.point_id)}
              className={`genting-btn-tactile rounded-lg border border-l-[3px] p-3 text-left text-xs ${
                is_health ? "border-l-[#C81E1E]" : "border-l-[#15803D]"
              } ${
                is_active
                  ? "border-[#141413] bg-[#F7F7F5]"
                  : "border-[#E6E5E0] bg-[#FFFFFF] hover:bg-[#F7F7F5]"
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={`text-[10px] font-semibold uppercase tracking-wider ${
                    is_health ? "text-[#C81E1E]" : "text-[#15803D]"
                  }`}
                >
                  {is_health ? "Faskes" : "Titik Aman"}
                </span>
                <span className="genting-tabular font-mono text-[11px] font-medium text-[#5C5C57]">
                  {(point.distance_m / 1000).toFixed(2)} km
                </span>
              </div>
              <div className="mt-1.5 font-semibold leading-snug text-[#141413]">
                {point.name}
              </div>
              <div className="genting-tabular mt-1 font-mono text-[11px] text-[#5C5C57]">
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

      {/* 3 Profil Waktu Tempuh */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {walking_profiles.map((profile) => (
          <div
            key={profile.profile_id}
            className={`rounded-lg border border-[#E6E5E0] border-l-[3px] bg-[#FFFFFF] p-3.5 ${profile.accent_border}`}
          >
            <div className="text-xs font-semibold text-[#141413]">
              {profile.label}
            </div>
            <div className="genting-tabular mt-1 font-mono text-2xl font-semibold text-[#141413]">
              {profile.minutes}{" "}
              <span className="font-sans text-xs font-medium text-[#5C5C57]">
                menit
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-[#5C5C57]">{profile.hint}</div>
          </div>
        ))}
      </div>

      {/* Perbandingan Ketinggian */}
      <div className="mt-4 rounded-lg border border-[#E6E5E0] bg-[#F7F7F5] p-3.5 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-semibold text-[#141413]">
            <ElevationSlopeIcon size={15} />
            <span>Ketinggian Rute</span>
          </span>
          <span
            className={`font-semibold ${
              elevation_eval.is_higher_ground ? "text-[#15803D]" : "text-[#B45309]"
            }`}
          >
            {elevation_eval.badge_text}
          </span>
        </div>

        <div className="mt-2.5 grid grid-cols-2 gap-2.5">
          <div className="rounded-lg border border-[#E6E5E0] bg-[#FFFFFF] p-2.5">
            <div className="text-[11px] text-[#5C5C57]">Lokasi Anda</div>
            <div className="genting-tabular mt-0.5 font-mono text-base font-semibold text-[#141413]">
              {elevation_eval.origin_elevation_m} mdpl
            </div>
          </div>
          <div className="rounded-lg border border-[#E6E5E0] bg-[#FFFFFF] p-2.5">
            <div className="truncate text-[11px] text-[#5C5C57]">
              {selected_point.name}
            </div>
            <div className="genting-tabular mt-0.5 font-mono text-base font-semibold text-[#141413]">
              {elevation_eval.target_elevation_m} mdpl
            </div>
          </div>
        </div>

        <p className="mt-2 text-[11px] text-[#5C5C57]">
          {elevation_eval.recommendation_id}
        </p>

        <div className="mt-2.5 flex h-14 items-end gap-1.5 rounded-lg border border-[#E6E5E0] bg-[#FFFFFF] p-2">
          {profile_samples.map((sample_val, idx) => {
            const height_pct = Math.round(
              25 + ((sample_val - min_sample) / sample_span) * 75
            );
            return (
              <div
                key={`${selected_point.point_id}_elev_${idx}`}
                className="flex flex-1 flex-col items-center justify-end"
              >
                <span className="genting-tabular mb-0.5 font-mono text-[10px] font-medium text-[#5C5C57]">
                  {Math.round(sample_val)}
                </span>
                <div
                  className={`w-full rounded-t ${
                    elevation_eval.is_higher_ground ? "bg-[#15803D]" : "bg-[#5C5C57]"
                  }`}
                  style={{ height: `${height_pct}%`, minHeight: "6px" }}
                />
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
