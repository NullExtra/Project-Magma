import {
  evaluate_elevation_safety,
  resolve_point_golden_time
} from "./golden_time_utils.js";
import {
  ClockGoldenIcon,
  ElevationSlopeIcon,
  HazardStatusBadge,
  MedicalCrossIcon,
  SafeAssemblyIcon
} from "../../shared_ui/design_system/index.js";

export default function GoldenTimePanel({
  origin_elevation_m,
  evacuation_points = [],
  selected_point_id,
  on_select_point,
  hazard_type = "volcano",
  embedded = false
}) {
  const wrapper_class = embedded
    ? "p-4 sm:p-5"
    : "rounded-3xl border border-[#E4E0D6] bg-[#FFFFFF] p-4 sm:p-5";

  if (!Array.isArray(evacuation_points) || evacuation_points.length === 0) {
    return (
      <section className={wrapper_class}>
        <h3 className="inline-flex items-center gap-2 text-base font-bold text-[#161513]">
          <ClockGoldenIcon size={18} />
          <span>Waktu Tempuh Evakuasi</span>
        </h3>
        <p className="mt-1 text-xs text-[#59564F]">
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
      label: "Dewasa Cepat",
      minutes: golden_time.fast_adult,
      hint: "Jalan cepat kondisi bugar",
      accent_border: "border-l-[#15803D]"
    },
    {
      profile_id: "elderly",
      label: "Bersama Lansia & Anak",
      minutes: golden_time.with_elderly_child,
      hint: "Langkah aman keluarga",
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

  const delta_formatted =
    elevation_eval.elevation_delta_m > 0
      ? `+${elevation_eval.elevation_delta_m} m`
      : `${elevation_eval.elevation_delta_m} m`;

  return (
    <section className={wrapper_class}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h3 className="inline-flex items-center gap-2 text-base font-bold text-[#161513]">
            <ClockGoldenIcon size={18} />
            <span>Waktu Tempuh Evakuasi</span>
          </h3>
          <p className="mt-0.5 text-xs text-[#5C5C57]">
            Pilih titik aman atau fasilitas kesehatan terdekat untuk melihat estimasi jalan kaki.
          </p>
        </div>
      </div>

      {/* Pilihan Titik Aman & Faskes */}
      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
        {evacuation_points.map((point) => {
          const is_active = point.point_id === selected_point.point_id;
          const is_health = point.category === "health_facility";
          return (
            <button
              key={point.point_id}
              type="button"
              onClick={() => on_select_point(point.point_id)}
              aria-pressed={is_active}
              className={`genting-btn-tactile min-w-0 rounded-2xl border border-l-[3px] p-3.5 text-left text-xs ${
                is_health ? "border-l-[#C81E1E]" : "border-l-[#15803D]"
              } ${
                is_active
                  ? "border-[#141413] bg-[#FAF8F4]"
                  : "border-[#E4E0D6] bg-[#FFFFFF] hover:bg-[#FAF8F4]"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-semibold uppercase tracking-wider ${
                    is_health ? "text-[#C81E1E]" : "text-[#15803D]"
                  }`}
                >
                  {is_health ? (
                    <MedicalCrossIcon size={12} />
                  ) : (
                    <SafeAssemblyIcon size={12} />
                  )}
                  <span>{is_health ? "Faskes" : "Titik Aman"}</span>
                </span>
                <span className="genting-tabular shrink-0 font-mono text-[11px] font-medium text-[#5C5C57]">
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

      {/* 3 Profil Waktu Tempuh (Putih bersih + aksen tepi kiri 3px, tanpa kotak pastel) */}
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        {walking_profiles.map((profile) => (
          <div
            key={profile.profile_id}
            className={`min-w-0 rounded-2xl border border-[#E4E0D6] border-l-[3px] bg-[#FFFFFF] p-3.5 ${profile.accent_border}`}
          >
            <div className="text-xs font-semibold text-[#141413]">
              {profile.label}
            </div>
            <div className="genting-tabular mt-1 font-mono text-2xl font-semibold text-[#141413]">
              {profile.minutes}{" "}
              <span className="font-sans text-xs font-medium text-[#59564F]">
                menit
              </span>
            </div>
            <div className="mt-0.5 text-[11px] text-[#59564F]">{profile.hint}</div>
          </div>
        ))}
      </div>

      {/* Perbandingan Ketinggian Rumah vs Titik Aman */}
      <div className="mt-4 rounded-2xl border border-[#E4E0D6] bg-[#FFFFFF] p-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 font-bold text-[#141413]">
            <ElevationSlopeIcon size={16} />
            <span>Perbandingan Ketinggian (mdpl)</span>
          </span>
          <HazardStatusBadge
            level={elevation_eval.is_higher_ground ? "normal" : "waspada"}
            label={
              elevation_eval.is_higher_ground
                ? `Lebih Tinggi (${delta_formatted})`
                : `Lebih Rendah (${delta_formatted})`
            }
            compact
          />
        </div>

        <div className="mt-3 grid grid-cols-2 gap-2.5">
          <div className="min-w-0 rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] p-3">
            <div className="text-[11px] font-medium text-[#59564F]">
              Lokasi Rumah / Anda
            </div>
            <div className="genting-tabular mt-1 font-mono text-lg font-bold text-[#141413]">
              {elevation_eval.origin_elevation_m}{" "}
              <span className="font-sans text-xs font-medium text-[#59564F]">mdpl</span>
            </div>
          </div>

          <div
            className={`min-w-0 rounded-2xl border border-[#E4E0D6] border-l-[3px] bg-[#FAF8F4] p-3 ${
              elevation_eval.is_higher_ground
                ? "border-l-[#15803D]"
                : "border-l-[#B45309]"
            }`}
          >
            <div className="truncate text-[11px] font-medium text-[#59564F]">
              Titik Aman: {selected_point.name}
            </div>
            <div className="genting-tabular mt-1 font-mono text-lg font-bold text-[#141413]">
              {elevation_eval.target_elevation_m}{" "}
              <span className="font-sans text-xs font-medium text-[#59564F]">mdpl</span>
            </div>
          </div>
        </div>

        <p className="mt-2.5 text-xs leading-relaxed text-[#59564F]">
          {elevation_eval.recommendation_id}
        </p>

        <div className="mt-3 rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] p-3">
          <div className="mb-1.5 flex items-center justify-between text-[10px] font-semibold uppercase tracking-wider text-[#5C5C57]">
            <span>Rumah ({Math.round(elevation_eval.origin_elevation_m)} mdpl)</span>
            <span>Titik Aman ({Math.round(elevation_eval.target_elevation_m)} mdpl)</span>
          </div>
          <div className="flex h-14 items-end gap-1.5 rounded-md border border-[#E6E5E0] bg-[#FFFFFF] p-2">
            {profile_samples.map((sample_val, idx) => {
              const height_pct = Math.round(
                25 + ((sample_val - min_sample) / sample_span) * 75
              );
              return (
                <div
                  key={`${selected_point.point_id}_elev_${idx}`}
                  className="flex min-w-0 flex-1 flex-col items-center justify-end"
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
      </div>
    </section>
  );
}
