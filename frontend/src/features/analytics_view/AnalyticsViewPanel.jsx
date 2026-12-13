import { useCallback, useEffect, useMemo, useState } from "react";
import { api_get } from "../../shared_api_client.js";
import {
  AlertOctagonIcon,
  CivicCard,
  LandslideIcon,
  ListRowRail,
  MapScaleDivider,
  MorphPillGroup,
  SeismicWaveIcon,
  VolcanoIcon
} from "../../shared_ui/design_system/index.js";
import { OUTLINE_BUTTON } from "../../shared_ui/ui_classes.js";

const DEFAULT_SEPARATION_NOTICE =
  "Ringkasan ini hanya menampilkan catatan kejadian historis resmi PVMBG untuk edukasi. Data ini bukan prediksi bencana dan tidak menggantikan atau menghitung ulang peta resmi KRB maupun ZKGT PVMBG.";

const DOMAIN_FILTER_OPTIONS = [
  { value: "all", label: "Semua Kejadian" },
  { value: "volcano_eruption", label: "Erupsi Gunung Api" },
  { value: "earthquake", label: "Gempa Bumi" },
  { value: "ground_movement", label: "Gerakan Tanah" }
];

const DOMAIN_DISPLAY_META = {
  volcano_eruption: {
    label: "Erupsi Gunung Api",
    bar_color: "#C81E1E",
    row_tone: "awas",
    icon_component: VolcanoIcon
  },
  earthquake: {
    label: "Gempa Bumi",
    bar_color: "#141413",
    row_tone: "neutral",
    icon_component: SeismicWaveIcon
  },
  ground_movement: {
    label: "Gerakan Tanah",
    bar_color: "#B45309",
    row_tone: "siaga",
    icon_component: LandslideIcon
  }
};

function format_month_short(month_key) {
  if (!month_key || typeof month_key !== "string") {
    return "-";
  }
  const parts = month_key.split("-");
  if (parts.length !== 2) {
    return month_key;
  }
  const month_names = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des"
  ];
  const month_idx = Number.parseInt(parts[1], 10) - 1;
  const short_year = parts[0].slice(-2);
  if (month_idx >= 0 && month_idx < month_names.length) {
    return `${month_names[month_idx]} '${short_year}`;
  }
  return month_key;
}

function HistoricalDistributionArc({ trends, total_recorded_events }) {
  const totals = useMemo(() => {
    const volcano = trends.reduce((acc, row) => acc + (row.volcano_eruptions || 0), 0);
    const earthquake = trends.reduce((acc, row) => acc + (row.earthquakes || 0), 0);
    const ground_movement = trends.reduce((acc, row) => acc + (row.ground_movements || 0), 0);
    const total = Math.max(0, volcano + earthquake + ground_movement);
    return { volcano, earthquake, ground_movement, total };
  }, [trends]);

  const segments = useMemo(() => {
    const slot_count = 12;
    const items = [
      { key: "volcano_eruption", count: totals.volcano, color: "#C81E1E", label: "Erupsi" },
      { key: "earthquake", count: totals.earthquake, color: "#141413", label: "Gempa" },
      { key: "ground_movement", count: totals.ground_movement, color: "#D97706", label: "Gerakan Tanah" }
    ];
    if (totals.total <= 0) {
      return Array.from({ length: slot_count }, (_, idx) => ({
        idx,
        color: "#E4E0D6"
      }));
    }

    const allocated = items.map((item) => ({
      ...item,
      slots: item.count > 0 ? Math.max(1, Math.round((item.count / totals.total) * slot_count)) : 0
    }));

    let sum_slots = allocated.reduce((acc, it) => acc + it.slots, 0);
    while (sum_slots > slot_count) {
      const largest = [...allocated].sort((a, b) => b.slots - a.slots)[0];
      if (!largest || largest.slots <= 1) break;
      largest.slots -= 1;
      sum_slots -= 1;
    }
    while (sum_slots < slot_count) {
      const largest = [...allocated].sort((a, b) => b.count - a.count)[0];
      if (!largest) break;
      largest.slots += 1;
      sum_slots += 1;
    }

    const palette = [];
    allocated.forEach((it) => {
      for (let i = 0; i < it.slots; i += 1) {
        palette.push(it.color);
      }
    });

    return Array.from({ length: slot_count }, (_, idx) => ({
      idx,
      color: palette[idx] || "#E4E0D6"
    }));
  }, [totals]);

  const cx = 140;
  const cy = 128;
  const r_inner = 74;
  const r_outer = 104;

  const domain_pills = [
    { label: "Erupsi", count: totals.volcano, bg: "bg-[#C81E1E]", text: "text-[#FFFFFF]" },
    { label: "Gempa", count: totals.earthquake, bg: "bg-[#141413]", text: "text-[#FFFFFF]" },
    { label: "Longsor/GT", count: totals.ground_movement, bg: "bg-[#D97706]", text: "text-[#FFFFFF]" }
  ];

  return (
    <div className="rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] p-4 sm:p-5">
      <div className="grid items-center gap-4 sm:grid-cols-12">
        <div className="relative flex flex-col items-center sm:col-span-5">
          <svg
            viewBox="0 0 280 144"
            className="w-full max-w-[240px]"
            role="img"
            aria-label={`Busur proporsi ${total_recorded_events} kejadian historis resmi`}
          >
            {segments.map((seg) => {
              const angle_deg = 172 - seg.idx * (164 / 11);
              const rad = (angle_deg * Math.PI) / 180;
              const x1 = cx + r_inner * Math.cos(rad);
              const y1 = cy - r_inner * Math.sin(rad);
              const x2 = cx + r_outer * Math.cos(rad);
              const y2 = cy - r_outer * Math.sin(rad);
              return (
                <line
                  key={seg.idx}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={seg.color}
                  strokeWidth="13"
                  strokeLinecap="round"
                />
              );
            })}
            <text
              x={cx}
              y={104}
              textAnchor="middle"
              fontSize="28"
              fontWeight="700"
              fontFamily="IBM Plex Mono, monospace"
              fill="#141413"
            >
              {total_recorded_events}
            </text>
            <text
              x={cx}
              y={124}
              textAnchor="middle"
              fontSize="11"
              fontWeight="600"
              fill="#59564F"
            >
              kejadian historis
            </text>
          </svg>
        </div>

        <div className="space-y-3 sm:col-span-7">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-[#59564F]">
              Distribusi Kejadian Resmi
            </p>
            <p className="mt-0.5 text-xs text-[#59564F]">
              Proporsi catatan arsip PVMBG pada periode terpantau.
            </p>
          </div>

          {totals.total > 0 ? (
            <div className="flex h-8 w-full items-center gap-1.5">
              {domain_pills.map((item) => {
                if (item.count <= 0) return null;
                const pct = Math.max(14, Math.round((item.count / totals.total) * 100));
                return (
                  <div
                    key={item.label}
                    style={{ width: `${pct}%` }}
                    className={`flex h-full min-w-[54px] items-center justify-between gap-1 rounded-full px-3 text-[11px] font-bold ${item.bg} ${item.text}`}
                  >
                    <span className="truncate">{item.label}</span>
                    <span className="genting-tabular font-mono">{item.count}</span>
                  </div>
                );
              })}
            </div>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {domain_pills.map((item) => (
              <span
                key={`pill_${item.label}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#E4E0D6] bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#141413]"
              >
                <span className={`h-2 w-2 rounded-full ${item.bg}`} aria-hidden="true" />
                <span>{item.label}:</span>
                <span className="genting-tabular font-mono">{item.count}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function MonthlyTrendChart({ trends }) {
  const chart_height = 196;
  const chart_width = Math.max(360, trends.length * 64 + 48);
  const plot_top = 22;
  const plot_bottom = 152;
  const plot_height = plot_bottom - plot_top;

  const max_total = useMemo(() => {
    const highest = trends.reduce(
      (max_val, item) => Math.max(max_val, item.total_events || 0),
      0
    );
    return Math.max(1, highest);
  }, [trends]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-[#141413]">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: DOMAIN_DISPLAY_META.volcano_eruption.bar_color }}
          />
          Erupsi Gunung Api
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: DOMAIN_DISPLAY_META.earthquake.bar_color }}
          />
          Gempa Bumi
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-2.5 w-2.5 rounded-sm"
            style={{ backgroundColor: DOMAIN_DISPLAY_META.ground_movement.bar_color }}
          />
          Gerakan Tanah
        </span>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] p-3.5">
        <svg
          viewBox={`0 0 ${chart_width} ${chart_height}`}
          className="h-48 w-full min-w-[320px]"
          role="img"
          aria-label="Grafik tren bulanan jumlah kejadian resmi tercatat"
        >
          {[0, 0.5, 1].map((ratio) => {
            const y_pos = plot_bottom - ratio * plot_height;
            const tick_val = Math.round(max_total * ratio);
            return (
              <g key={ratio}>
                <line
                  x1="34"
                  y1={y_pos}
                  x2={chart_width - 12}
                  y2={y_pos}
                  stroke="#E6E5E0"
                  strokeDasharray="3 3"
                />
                <text
                  x="28"
                  y={y_pos + 4}
                  textAnchor="end"
                  fontSize="10"
                  fontFamily="IBM Plex Mono, monospace"
                  fill="#5C5C57"
                >
                  {tick_val}
                </text>
              </g>
            );
          })}

          {trends.map((item, idx) => {
            const slot_width = (chart_width - 48) / Math.max(1, trends.length);
            const bar_width = Math.min(34, Math.max(18, slot_width * 0.56));
            const x_pos = 40 + idx * slot_width + (slot_width - bar_width) / 2;

            const volcano_h = ((item.volcano_eruptions || 0) / max_total) * plot_height;
            const eq_h = ((item.earthquakes || 0) / max_total) * plot_height;
            const gm_h = ((item.ground_movements || 0) / max_total) * plot_height;

            const gm_y = plot_bottom - gm_h;
            const eq_y = gm_y - eq_h;
            const volcano_y = eq_y - volcano_h;

            return (
              <g key={item.month}>
                <title>
                  {`${item.month}: Erupsi ${item.volcano_eruptions}, Gempa ${item.earthquakes}, Gerakan Tanah ${item.ground_movements} (Total ${item.total_events})`}
                </title>
                {gm_h > 0 && (
                  <rect
                    x={x_pos}
                    y={gm_y}
                    width={bar_width}
                    height={gm_h}
                    fill={DOMAIN_DISPLAY_META.ground_movement.bar_color}
                  />
                )}
                {eq_h > 0 && (
                  <rect
                    x={x_pos}
                    y={eq_y}
                    width={bar_width}
                    height={eq_h}
                    fill={DOMAIN_DISPLAY_META.earthquake.bar_color}
                  />
                )}
                {volcano_h > 0 && (
                  <rect
                    x={x_pos}
                    y={volcano_y}
                    width={bar_width}
                    height={volcano_h}
                    fill={DOMAIN_DISPLAY_META.volcano_eruption.bar_color}
                  />
                )}
                <text
                  x={x_pos + bar_width / 2}
                  y={Math.max(12, volcano_y - 6)}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fontFamily="IBM Plex Mono, monospace"
                  fill="#141413"
                >
                  {item.total_events}
                </text>
                <text
                  x={x_pos + bar_width / 2}
                  y={plot_bottom + 18}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#5C5C57"
                >
                  {format_month_short(item.month)}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

export default function AnalyticsViewPanel() {
  const [selected_domain, set_selected_domain] = useState("all");
  const [analytics_data, set_analytics_data] = useState(null);
  const [is_loading, set_is_loading] = useState(true);
  const [error_message, set_error_message] = useState("");
  const [reload_nonce, set_reload_nonce] = useState(0);

  const trigger_reload = useCallback(() => {
    set_reload_nonce((prev) => prev + 1);
  }, []);

  useEffect(() => {
    const abort_controller = new AbortController();
    let is_active = true;

    async function load_analytics() {
      set_is_loading(true);
      set_error_message("");
      try {
        const response_json = await api_get(
          `/api/analytics/historical-patterns?domain=${encodeURIComponent(selected_domain)}`,
          { allow_mock_fallback: false, signal: abort_controller.signal }
        );
        if (is_active) {
          set_analytics_data(response_json);
        }
      } catch (err) {
        if (err && err.name === "AbortError") {
          return;
        }
        if (is_active) {
          set_error_message(
            "Tidak dapat terhubung ke layanan data. Coba muat ulang beberapa saat lagi."
          );
        }
      } finally {
        if (is_active) {
          set_is_loading(false);
        }
      }
    }

    load_analytics();
    return () => {
      is_active = false;
      abort_controller.abort();
    };
  }, [selected_domain, reload_nonce]);

  const trends = analytics_data?.historical_trends || [];
  const clusters = analytics_data?.spatial_clusters || [];
  const data_period = analytics_data?.data_period;
  const clustering_meta = analytics_data?.clustering_metadata;
  const dbscan_exec = analytics_data?.dbscan_execution;

  const total_recorded_events = useMemo(
    () => trends.reduce((acc, row) => acc + (row.total_events || 0), 0),
    [trends]
  );

  const disclaimer_copy =
    analytics_data?.disclaimer_text ||
    analytics_data?.disclaimer ||
    DEFAULT_SEPARATION_NOTICE;

  return (
    <CivicCard
      title="Riwayat Kejadian Resmi PVMBG"
      subtitle="Tren bulanan dan wilayah dengan kejadian berulang."
      header_rail={
        <button
          type="button"
          onClick={trigger_reload}
          disabled={is_loading}
          className={OUTLINE_BUTTON}
        >
          {is_loading ? "Memuat..." : "Muat Ulang"}
        </button>
      }
    >
      <section aria-label="Riwayat Kejadian Resmi PVMBG" className="space-y-4">
        {/* Banner pemisahan tegas KRB/ZKGT resmi PVMBG */}
        <div
          role="note"
          aria-label="Penafian pemisahan peta resmi PVMBG"
          className="relative overflow-hidden rounded-2xl border border-[#E2D5BE] bg-[#F6F0E3] p-4 pl-5"
        >
          <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-[#B45309]" />
          <div className="flex items-start gap-3">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFE2CC] text-[#B45309]">
              <AlertOctagonIcon size={17} />
            </span>
            <div className="space-y-0.5">
              <p className="text-xs font-bold uppercase tracking-wider text-[#141413]">
                Bukan Peta Bahaya &amp; Bukan Prediksi
              </p>
              <p className="text-xs leading-relaxed text-[#59564F]">{disclaimer_copy}</p>
            </div>
          </div>
        </div>

        {/* Filter jenis kejadian dengan morphed active pill */}
        <MorphPillGroup
          role_mode="group"
          aria_label="Filter kategori riwayat kejadian"
          size="sm"
          active_id={selected_domain}
          on_select={set_selected_domain}
          tray_class="inline-flex flex-wrap items-center gap-1 rounded-full border border-[#DFD7C8] bg-[#F4EFE4] p-1"
          options={DOMAIN_FILTER_OPTIONS.map((opt) => ({
            id: opt.value,
            label: opt.label
          }))}
        />

        {is_loading && (
          <div
            role="status"
            aria-live="polite"
            className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-6 text-center text-sm font-medium text-[#59564F]"
          >
            Memuat catatan riwayat kejadian...
          </div>
        )}

        {!is_loading && error_message && (
          <div
            role="alert"
            className="relative flex flex-wrap items-center justify-between gap-3 overflow-hidden rounded-2xl border border-[#E2D5BE] bg-[#F6F0E3] p-4 pl-5"
          >
            <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1.5 bg-[#B45309]" />
            <div className="flex min-w-0 flex-1 items-start gap-3">
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#EFE2CC] text-[#B45309]">
                <AlertOctagonIcon size={16} />
              </span>
              <div className="min-w-0 space-y-0.5">
                <p className="text-xs font-bold text-[#141413]">Layanan Data Belum Terjangkau</p>
                <p className="text-xs text-[#59564F]">{error_message}</p>
              </div>
            </div>
            <button type="button" onClick={trigger_reload} className={`${OUTLINE_BUTTON} shrink-0 whitespace-nowrap`}>
              Muat Ulang
            </button>
          </div>
        )}

        {!is_loading && !error_message && trends.length === 0 && clusters.length === 0 && (
          <div className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-6 text-center text-sm text-[#59564F]">
            Belum ada catatan riwayat kejadian untuk kategori yang dipilih.
          </div>
        )}

        {!is_loading && !error_message && (trends.length > 0 || clusters.length > 0) && (
          <div className="space-y-5">
            <HistoricalDistributionArc
              trends={trends}
              total_recorded_events={total_recorded_events}
            />

            {/* Ringkasan periode & total kejadian */}
            <div className="grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#59564F]">
                  Periode Catatan
                </p>
                <p className="genting-tabular mt-1 font-mono text-sm font-bold text-[#141413]">
                  {data_period?.start_month && data_period?.end_month
                    ? `${data_period.start_month} s.d. ${data_period.end_month}`
                    : "-"}
                </p>
                <p className="mt-0.5 text-xs text-[#59564F]">
                  Cakupan {data_period?.months_covered || 0} bulan
                </p>
              </div>

              <div className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#59564F]">
                  Total Kejadian Tercatat
                </p>
                <p className="genting-tabular mt-1 font-mono text-sm font-bold text-[#141413]">
                  {total_recorded_events} kejadian
                </p>
                <p className="mt-0.5 text-xs text-[#59564F]">Catatan arsip resmi PVMBG</p>
              </div>

              <div className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-3.5">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#59564F]">
                  Wilayah Terkonsentrasi
                </p>
                <p className="genting-tabular mt-1 font-mono text-sm font-bold text-[#141413]">
                  {clusters.length} wilayah
                </p>
                <p className="mt-0.5 text-xs text-[#59564F]">Riwayat kejadian berulang</p>
              </div>
            </div>

            {trends.length > 0 && (
              <div className="space-y-2.5">
                <MapScaleDivider
                  label="Tren Bulanan"
                  scale_text={`${trends.length} BULAN`}
                />
                <MonthlyTrendChart trends={trends} />
              </div>
            )}

            <div className="space-y-2.5">
              <MapScaleDivider
                label="Wilayah dengan Riwayat Kejadian Berulang"
                scale_text={`${clusters.length} WILAYAH`}
              />
              {clusters.length === 0 ? (
                <p className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-4 text-xs text-[#59564F]">
                  Tidak ada wilayah dengan kejadian berulang untuk kategori ini.
                </p>
              ) : (
                <div className="space-y-2">
                  {clusters.map((cluster, idx) => {
                    const meta = DOMAIN_DISPLAY_META[cluster.domain] || {
                      label: cluster.domain,
                      row_tone: "neutral",
                      icon_component: VolcanoIcon
                    };
                    const DomainIcon = meta.icon_component;
                    return (
                      <ListRowRail
                        key={`${cluster.domain}-${cluster.cluster_id}`}
                        status_tone={meta.row_tone}
                        stagger_index={idx}
                        icon={<DomainIcon size={18} className="text-[#141413]" />}
                        title={cluster.region_label}
                        subtitle={`Tercatat ${cluster.event_count} kejadian • Koordinat ${cluster.centroid_lat}, ${cluster.centroid_lng}`}
                        meta_right={
                          <span className="rounded-full border border-[#DFD7C8] bg-[#F4EFE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#141413]">
                            {meta.label}
                          </span>
                        }
                      />
                    );
                  })}
                </div>
              )}
            </div>

            <details className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] px-4 py-3 text-xs text-[#59564F]">
              <summary className="cursor-pointer font-semibold text-[#141413]">
                Info Sumber &amp; Teknis
              </summary>
              <div className="mt-2 space-y-1 leading-relaxed">
                <p>
                  Sumber data:{" "}
                  <span className="font-mono text-[#141413]">
                    {analytics_data?.data_source === "mock"
                      ? "Arsip lokal PVMBG"
                      : analytics_data?.data_source || "Arsip resmi PVMBG"}
                  </span>
                </p>
                {data_period?.period_note && <p>{data_period.period_note}</p>}
                {clustering_meta && (
                  <p className="font-mono text-[11px]">
                    Pengelompokan wilayah: radius {clustering_meta.eps_km ?? 50} km, minimal{" "}
                    {clustering_meta.min_samples ?? 2} titik ({clustering_meta.distance_metric || "haversine"}
                    {typeof dbscan_exec?.noise_points === "number"
                      ? `, ${dbscan_exec.noise_points} titik tunggal di luar kelompok`
                      : ""}
                    ).
                  </p>
                )}
              </div>
            </details>
          </div>
        )}
      </section>
    </CivicCard>
  );
}
