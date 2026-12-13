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

function ElevationSlopeGraphic({ origin_m, target_m, is_higher, samples = [] }) {
  const safe_origin = Math.round(Number(origin_m || 0));
  const safe_target = Math.round(Number(target_m || 0));
  const stroke_color = is_higher ? "#15803D" : "#B45309";
  const fill_color = is_higher ? "#E3EFE7" : "#F6ECDC";

  // Gunakan kurva halus yang intuitif: rumah di kiri, titik aman di kanan.
  const pts =
    Array.isArray(samples) && samples.length >= 2
      ? samples
      : [safe_origin, (safe_origin + safe_target) * 0.5, safe_target];
  const min_val = Math.min(...pts, safe_origin, safe_target);
  const max_val = Math.max(...pts, safe_origin, safe_target);
  const span = Math.max(1, max_val - min_val);

  const svg_pts = pts.map((val, idx) => {
    const x = 32 + (idx / Math.max(1, pts.length - 1)) * 296;
    const y = 64 - ((val - min_val) / span) * 42;
    return [Math.round(x), Math.round(y)];
  });

  const line_path = svg_pts
    .map(([x, y], idx) => `${idx === 0 ? "M" : "L"} ${x} ${y}`)
    .join(" ");
  const first_pt = svg_pts[0];
  const last_pt = svg_pts[svg_pts.length - 1];
  const area_path = `${line_path} L ${last_pt[0]} 74 L ${first_pt[0]} 74 Z`;

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-xs font-semibold text-[#141413]">
        <span>
          Rumah:{" "}
          <span className="genting-tabular font-mono">{safe_origin} mdpl</span>
        </span>
        <span>
          Titik Aman:{" "}
          <span className="genting-tabular font-mono">{safe_target} mdpl</span>
        </span>
      </div>
      <div className="overflow-hidden rounded-2xl border border-[#E4E0D6] bg-[#FFFFFF] px-3 py-2">
        <svg
          viewBox="0 0 360 82"
          className="h-20 w-full"
          role="img"
          aria-label={`Profil lereng dari ${safe_origin} mdpl ke ${safe_target} mdpl`}
        >
          <path d={area_path} fill={fill_color} />
          <path
            d={line_path}
            fill="none"
            stroke={stroke_color}
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx={first_pt[0]} cy={first_pt[1]} r="5" fill="#141413" />
          <circle cx={last_pt[0]} cy={last_pt[1]} r="6" fill={stroke_color} />
        </svg>
      </div>
    </div>
  );
}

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
        <h3 className="inline-flex items-center gap-2 text-base font-bold text-[#141413]">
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

  const delta_formatted =
    elevation_eval.elevation_delta_m > 0
      ? `+${elevation_eval.elevation_delta_m} m lebih tinggi`
      : elevation_eval.elevation_delta_m < 0
        ? `${elevation_eval.elevation_delta_m} m lebih rendah`
        : "Sama tinggi (0 m)";

  const distance_km = (Number(selected_point.distance_m || 0) / 1000).toFixed(2);

  return (
    <section className={`${wrapper_class} space-y-4`}>
      <div>
        <h3 className="inline-flex items-center gap-2 text-base font-bold text-[#141413]">
          <ClockGoldenIcon size={18} />
          <span>Waktu Tempuh Evakuasi</span>
        </h3>
        <p className="mt-0.5 text-xs text-[#59564F]">
          Pilih titik tujuan untuk melihat estimasi jalan kaki dan profil ketinggian.
        </p>
      </div>

      {/* Pilihan Titik Aman & Faskes */}
      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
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
                  ? "border-[#141413] bg-[#FAF7F0]"
                  : "border-[#E4E0D6] bg-[#FFFFFF] hover:bg-[#FAF8F4]"
              }`}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider ${
                    is_health ? "text-[#C81E1E]" : "text-[#15803D]"
                  }`}
                >
                  {is_health ? <MedicalCrossIcon size={12} /> : <SafeAssemblyIcon size={12} />}
                  <span>{is_health ? "Faskes" : "Titik Aman"}</span>
                </span>
                <span className="genting-tabular shrink-0 font-mono text-[11px] font-semibold text-[#59564F]">
                  {(point.distance_m / 1000).toFixed(2)} km
                </span>
              </div>
              <div className="mt-1.5 font-semibold leading-snug text-[#141413]">
                {point.name}
              </div>
            </button>
          );
        })}
      </div>

      {/* 1 Kartu Estimasi Terpadu + Strip Perbandingan Kondisi */}
      <div className="rounded-2xl border border-[#E4E0D6] bg-[#FAF7F0] p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#59564F]">
              Estimasi Utama ({selected_point.name})
            </p>
            <div className="mt-1 flex flex-wrap items-baseline gap-2">
              <span className="genting-tabular font-mono text-3xl font-bold leading-none text-[#141413]">
                ±{golden_time.fast_adult} menit
              </span>
              <span className="text-sm font-medium text-[#59564F]">
                jalan kaki · {distance_km} km
              </span>
            </div>
          </div>
          <HazardStatusBadge
            level={elevation_eval.is_higher_ground ? "normal" : "waspada"}
            label={delta_formatted}
            compact
          />
        </div>

        <div className="mt-4 grid grid-cols-3 divide-x divide-[#E4E0D6] border-t border-[#E4E0D6] pt-3.5 text-center sm:text-left">
          <div className="pr-2 sm:pr-4">
            <div className="text-[11px] font-medium text-[#59564F]">Dewasa</div>
            <div className="genting-tabular mt-0.5 font-mono text-base font-bold text-[#141413]">
              {golden_time.fast_adult} mnt
            </div>
          </div>
          <div className="px-2 sm:px-4">
            <div className="text-[11px] font-medium text-[#59564F]">Lansia &amp; Anak</div>
            <div className="genting-tabular mt-0.5 font-mono text-base font-bold text-[#B45309]">
              {golden_time.with_elderly_child} mnt
            </div>
          </div>
          <div className="pl-2 sm:pl-4">
            <div className="text-[11px] font-medium text-[#59564F]">Malam Hari</div>
            <div className="genting-tabular mt-0.5 font-mono text-base font-bold text-[#141413]">
              {golden_time.night_mode} mnt
            </div>
          </div>
        </div>
      </div>

      {/* Visual Lereng Ketinggian Intuitif */}
      <div className="rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] p-4">
        <div className="mb-3 flex items-center gap-1.5 text-xs font-bold text-[#141413]">
          <ElevationSlopeIcon size={15} />
          <span>Profil Tanjakan Menuju Titik Aman</span>
        </div>

        <ElevationSlopeGraphic
          origin_m={elevation_eval.origin_elevation_m}
          target_m={elevation_eval.target_elevation_m}
          is_higher={elevation_eval.is_higher_ground}
          samples={profile_samples}
        />

        <p className="mt-2.5 text-xs leading-relaxed text-[#59564F]">
          {elevation_eval.recommendation_id}
        </p>
      </div>
    </section>
  );
}
