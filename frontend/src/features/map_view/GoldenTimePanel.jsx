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

function ElevationSlopeGraphic({
  origin_m,
  target_m,
  delta_m,
  is_higher,
  is_health = false
}) {
  const safe_origin = Math.round(Number(origin_m || 0));
  const safe_target = Math.round(Number(target_m || 0));
  const safe_delta = Math.round(Number(delta_m ?? safe_target - safe_origin));
  const is_flat = safe_delta === 0;
  const is_downhill = safe_delta < 0;

  // Koordinat lereng tegas agar warga langsung paham mana posisi lebih tinggi.
  const origin_y = is_flat ? 108 : is_downhill ? 76 : 132;
  const target_y = is_flat ? 108 : is_downhill ? 132 : 66;
  const origin_x = 78;
  const target_x = 482;

  const ctrl_x = 280;
  const ctrl_y = Math.round((origin_y + target_y) * 0.5 + (is_flat ? 0 : is_downhill ? 8 : -8));
  const mid_x = 280;
  const mid_y = Math.round(0.25 * origin_y + 0.5 * ctrl_y + 0.25 * target_y);

  const ridge_path = `M ${origin_x} ${origin_y} Q ${ctrl_x} ${ctrl_y} ${target_x} ${target_y}`;
  const terrain_fill_path = `M 0 ${origin_y + 12} L ${origin_x} ${origin_y} Q ${ctrl_x} ${ctrl_y} ${target_x} ${target_y} L 560 ${target_y - 6} L 560 176 L 0 176 Z`;

  const stroke_color = is_downhill ? "#B45309" : "#15803D";
  const terrain_top_fill = is_downhill ? "#F2DFC6" : "#D4E6D8";
  const terrain_bottom_fill = is_downhill ? "#E7CBB0" : "#BFD9C6";
  const target_label = is_health ? "Faskes" : "Titik Aman";

  const delta_badge_text = is_flat
    ? "Sama tinggi"
    : is_downhill
      ? `Turun ${safe_delta} m`
      : `Naik +${safe_delta} m`;

  const origin_pill_y = Math.min(origin_y - 38, 124);
  const target_pill_y = Math.max(12, Math.min(target_y - 42, 120));

  return (
    <div className="overflow-hidden rounded-2xl border border-[#DDD5C5] bg-[#FAF5EA]">
      <svg
        viewBox="0 0 560 176"
        className="block h-auto w-full"
        role="img"
        aria-label={`Perbandingan ketinggian dari Posisi Anda ${safe_origin} mdpl ke ${target_label} ${safe_target} mdpl`}
      >
        <defs>
          <linearGradient id="genting_sky_grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FCF8EE" />
            <stop offset="100%" stopColor="#F0E8D6" />
          </linearGradient>
          <linearGradient id="genting_hill_grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={terrain_top_fill} />
            <stop offset="100%" stopColor={terrain_bottom_fill} />
          </linearGradient>
        </defs>

        {/* Langit fajar & siluet pegunungan jauh */}
        <rect x="0" y="0" width="560" height="176" fill="url(#genting_sky_grad)" />
        <circle cx="486" cy="34" r="18" fill="#EFE0BE" opacity="0.7" />
        <path
          d="M0 124 L95 92 L175 112 L278 68 L365 98 L455 58 L560 88 L560 176 L0 176 Z"
          fill="#E5DCCB"
          opacity="0.75"
        />

        {/* Bidang lereng antara Rumah dan Tujuan */}
        <path d={terrain_fill_path} fill="url(#genting_hill_grad)" />
        <path
          d="M0 156 Q 210 144 370 132 T 560 116"
          fill="none"
          stroke={stroke_color}
          strokeOpacity="0.18"
          strokeWidth="1.5"
        />
        <path
          d="M0 168 Q 250 158 410 146 T 560 138"
          fill="none"
          stroke={stroke_color}
          strokeOpacity="0.14"
          strokeWidth="1.5"
        />

        {/* Garis acuan ketinggian rumah & braket beda tinggi */}
        {!is_flat && (
          <g>
            <line
              x1={origin_x}
              y1={origin_y}
              x2={target_x}
              y2={origin_y}
              stroke="#7A7366"
              strokeWidth="1.4"
              strokeDasharray="4 4"
              opacity="0.65"
            />
            <line
              x1={target_x}
              y1={origin_y}
              x2={target_x}
              y2={target_y}
              stroke={stroke_color}
              strokeWidth="2"
              strokeDasharray="3 3"
            />
          </g>
        )}

        {/* Jalur jalan kaki utama */}
        <path
          d={ridge_path}
          fill="none"
          stroke={stroke_color}
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d={ridge_path}
          fill="none"
          stroke="#FCF9F2"
          strokeWidth="1.5"
          strokeDasharray="5 8"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Pill selisih ketinggian di tengah lintasan */}
        <g transform={`translate(${mid_x}, ${mid_y - 26})`}>
          <rect
            x="-58"
            y="-13"
            width="116"
            height="24"
            rx="12"
            fill="#FCF9F2"
            stroke={stroke_color}
            strokeWidth="1.4"
          />
          {!is_flat && (
            <path
              d={is_downhill ? "M -44 -3 L -39 3 L -34 -3 Z" : "M -44 3 L -39 -3 L -34 3 Z"}
              fill={stroke_color}
            />
          )}
          <text
            x={is_flat ? "0" : "6"}
            y="4"
            textAnchor="middle"
            fontSize="11"
            fontWeight="700"
            fill={stroke_color}
            fontFamily="ui-monospace, monospace"
          >
            {delta_badge_text}
          </text>
        </g>

        {/* Titik Kiri: Posisi Anda / Rumah */}
        <g transform={`translate(${origin_x}, ${origin_y})`}>
          <circle cx="0" cy="0" r="15" fill="#141413" stroke="#FCF9F2" strokeWidth="2.5" />
          <path
            d="M -6.5 1 L 0 -5.5 L 6.5 1 V 6 H -6.5 Z"
            fill="none"
            stroke="#FCF9F2"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
        </g>
        <g transform={`translate(${origin_x}, ${origin_pill_y})`}>
          <rect
            x="-56"
            y="-14"
            width="112"
            height="34"
            rx="10"
            fill="#FCF9F2"
            stroke="#D6CEBE"
            strokeWidth="1.2"
          />
          <text
            x="0"
            y="-1"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill="#59564F"
            fontFamily="sans-serif"
          >
            Posisi Anda
          </text>
          <text
            x="0"
            y="13"
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="700"
            fill="#141413"
            fontFamily="ui-monospace, monospace"
          >
            {safe_origin} mdpl
          </text>
        </g>

        {/* Titik Kanan: Titik Aman / Faskes */}
        <g transform={`translate(${target_x}, ${target_y})`}>
          <circle cx="0" cy="0" r="16" fill={stroke_color} stroke="#FCF9F2" strokeWidth="2.5" />
          {is_health ? (
            <path
              d="M -2 -6 H 2 V -2 H 6 V 2 H 2 V 6 H -2 V 2 H -6 V -2 H -2 Z"
              fill="#FCF9F2"
            />
          ) : (
            <path
              d="M 0 -7 L 6.5 -4 V 0.5 C 6.5 4.2 3.8 6.4 0 7.5 C -3.8 6.4 -6.5 4.2 -6.5 0.5 V -4 Z"
              fill="#FCF9F2"
            />
          )}
        </g>
        <g transform={`translate(${target_x}, ${target_pill_y})`}>
          <rect
            x="-58"
            y="-14"
            width="116"
            height="34"
            rx="10"
            fill="#FCF9F2"
            stroke={stroke_color}
            strokeWidth="1.4"
          />
          <text
            x="0"
            y="-1"
            textAnchor="middle"
            fontSize="10"
            fontWeight="700"
            fill={stroke_color}
            fontFamily="sans-serif"
          >
            {target_label}
          </text>
          <text
            x="0"
            y="13"
            textAnchor="middle"
            fontSize="11.5"
            fontWeight="700"
            fill="#141413"
            fontFamily="ui-monospace, monospace"
          >
            {safe_target} mdpl
          </text>
        </g>
      </svg>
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
    : "genting-surface-card rounded-3xl p-4 sm:p-5";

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

  const delta_formatted =
    elevation_eval.elevation_delta_m > 0
      ? `+${elevation_eval.elevation_delta_m} m lebih tinggi`
      : elevation_eval.elevation_delta_m < 0
        ? `${elevation_eval.elevation_delta_m} m lebih rendah`
        : "Sama tinggi (0 m)";

  const distance_km = (Number(selected_point.distance_m || 0) / 1000).toFixed(2);
  const is_selected_health = selected_point.category === "health_facility";

  return (
    <section className={`${wrapper_class} space-y-4`}>
      <div>
        <h3 className="inline-flex items-center gap-2 text-base font-bold text-[#141413]">
          <ClockGoldenIcon size={18} />
          <span>Waktu Tempuh Evakuasi</span>
        </h3>
        <p className="mt-0.5 text-xs text-[#59564F]">
          Pilih titik tujuan untuk melihat estimasi jalan kaki dan perbandingan ketinggian.
        </p>
      </div>

      {/* Pilihan Titik Aman & Faskes (Strip Atas Rapi, Tanpa Border Samping Membengkok) */}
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
              className={`genting-btn-tactile relative min-w-0 overflow-hidden rounded-2xl border text-left text-xs ${
                is_active
                  ? "border-[#141413] bg-[#F3EDE0] shadow-sm"
                  : "border-[#DFD7C8] bg-[#FCF9F2] hover:border-[#C5BA9F] hover:bg-[#F5EFE4]"
              }`}
            >
              <span
                aria-hidden="true"
                className={`block h-1 w-full ${is_health ? "bg-[#C81E1E]" : "bg-[#15803D]"}`}
              />
              <div className="p-3.5">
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
              </div>
            </button>
          );
        })}
      </div>

      {/* 1 Kartu Estimasi Terpadu + Strip Perbandingan Kondisi */}
      <div className="rounded-2xl border border-[#DDD5C5] bg-[#F6F0E3] p-4 sm:p-5">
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

        <div className="mt-4 grid grid-cols-3 divide-x divide-[#DDD5C5] border-t border-[#DDD5C5] pt-3.5 text-center sm:text-left">
          <div className="pr-2 sm:pr-4">
            <div className="text-[11px] font-semibold text-[#59564F]">Dewasa</div>
            <div className="genting-tabular mt-0.5 font-mono text-base font-bold text-[#141413]">
              {golden_time.fast_adult} mnt
            </div>
            <div className="text-[10px] text-[#6A655C]">Jalan cepat</div>
          </div>
          <div className="px-2 sm:px-4">
            <div className="text-[11px] font-semibold text-[#59564F]">Lansia &amp; Anak</div>
            <div className="genting-tabular mt-0.5 font-mono text-base font-bold text-[#B45309]">
              {golden_time.with_elderly_child} mnt
            </div>
            <div className="text-[10px] text-[#6A655C]">Langkah aman</div>
          </div>
          <div className="pl-2 sm:pl-4">
            <div className="text-[11px] font-semibold text-[#59564F]">Malam Hari</div>
            <div className="genting-tabular mt-0.5 font-mono text-base font-bold text-[#141413]">
              {golden_time.night_mode} mnt
            </div>
            <div className="text-[10px] text-[#6A655C]">Penerangan minim</div>
          </div>
        </div>
      </div>

      {/* Visual Perbandingan Ketinggian Ilustratif yang Intuitif */}
      <div className="rounded-2xl border border-[#DDD5C5] bg-[#FCF9F2] p-4">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-[#141413]">
            <ElevationSlopeIcon size={15} />
            <span>Perbandingan Ketinggian: Rumah ke Tujuan</span>
          </div>
          <span className="text-[11px] font-medium text-[#59564F]">
            {elevation_eval.is_higher_ground
              ? "Jalur menanjak ke tempat aman"
              : "Periksa jalur tinggi sekitar"}
          </span>
        </div>

        <ElevationSlopeGraphic
          origin_m={elevation_eval.origin_elevation_m}
          target_m={elevation_eval.target_elevation_m}
          delta_m={elevation_eval.elevation_delta_m}
          is_higher={elevation_eval.is_higher_ground}
          is_health={is_selected_health}
        />

        <p className="mt-2.5 text-xs leading-relaxed text-[#59564F]">
          {elevation_eval.recommendation_id}
        </p>
      </div>
    </section>
  );
}
