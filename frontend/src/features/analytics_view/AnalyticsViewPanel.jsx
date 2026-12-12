import { useCallback, useEffect, useMemo, useState } from "react";
import { api_get } from "../../shared_api_client.js";

const DEFAULT_DISCLAIMER_TEXT =
  "Hasil ini merupakan analisis deskriptif fakta kejadian historis, bukan prediksi bencana, bukan penilaian risiko, dan bukan pengganti atau perhitungan ulang peta resmi KRB, ZKGT, maupun Peta Potensi PVMBG.";

const DOMAIN_FILTER_OPTIONS = [
  { value: "all", label: "Semua Kejadian" },
  { value: "volcano_eruption", label: "Erupsi Gunung Api" },
  { value: "earthquake", label: "Gempa Bumi" },
  { value: "ground_movement", label: "Gerakan Tanah" }
];

const DOMAIN_DISPLAY_META = {
  volcano_eruption: {
    label: "Erupsi Gunung Api",
    badge_class: "border-orange-300 bg-orange-50 text-orange-900",
    bar_color: "#c2410c"
  },
  earthquake: {
    label: "Gempa Bumi",
    badge_class: "border-teal-300 bg-teal-50 text-teal-900",
    bar_color: "#0f766e"
  },
  ground_movement: {
    label: "Gerakan Tanah",
    badge_class: "border-amber-300 bg-amber-50 text-amber-900",
    bar_color: "#b45309"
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

function MonthlyTrendChart({ trends }) {
  const chart_height = 190;
  const chart_width = Math.max(360, trends.length * 64 + 48);
  const plot_top = 20;
  const plot_bottom = 148;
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
      <div className="flex flex-wrap items-center gap-4 text-xs font-medium text-slate-800">
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-3 rounded-sm"
            style={{ backgroundColor: DOMAIN_DISPLAY_META.volcano_eruption.bar_color }}
          />
          Erupsi Gunung Api
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-3 rounded-sm"
            style={{ backgroundColor: DOMAIN_DISPLAY_META.earthquake.bar_color }}
          />
          Gempa Bumi
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span
            className="inline-block h-3 w-3 rounded-sm"
            style={{ backgroundColor: DOMAIN_DISPLAY_META.ground_movement.bar_color }}
          />
          Gerakan Tanah
        </span>
      </div>

      <div className="overflow-x-auto rounded-md border border-slate-200 bg-slate-50 p-2">
        <svg
          viewBox={`0 0 ${chart_width} ${chart_height}`}
          className="h-48 w-full min-w-[320px]"
          role="img"
          aria-label="Grafik tren bulanan frekuensi kejadian tercatat historis"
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
                  stroke="#cbd5e1"
                  strokeDasharray="3 3"
                />
                <text
                  x="28"
                  y={y_pos + 4}
                  textAnchor="end"
                  fontSize="10"
                  fill="#475569"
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
                  y={Math.max(12, volcano_y - 5)}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="700"
                  fill="#0f172a"
                >
                  {item.total_events}
                </text>
                <text
                  x={x_pos + bar_width / 2}
                  y={plot_bottom + 18}
                  textAnchor="middle"
                  fontSize="10"
                  fill="#334155"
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
            "Gagal memuat data analitik fakta historis dari server backend. Pastikan server FastAPI aktif."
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
    DEFAULT_DISCLAIMER_TEXT;

  return (
    <section
      aria-labelledby="analytics-panel-heading"
      className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 text-slate-900"
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 id="analytics-panel-heading" className="text-lg font-extrabold text-slate-900">
            Analitik Fakta Historis
          </h2>
          <p className="text-xs text-slate-700">
            Tren bulanan &amp; klaster kejadian historis (DBSCAN) dari arsip PVMBG.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded border border-slate-300 bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800">
            {analytics_data?.data_source === "mock" ? "Mode Mock (Snapshot)" : "Arsip Historis"}
          </span>
          <button
            type="button"
            onClick={trigger_reload}
            disabled={is_loading}
            className="rounded border border-slate-300 bg-white px-2.5 py-1 text-xs font-semibold text-slate-800 hover:bg-slate-100 disabled:opacity-50"
          >
            {is_loading ? "Memuat..." : "Muat Ulang"}
          </button>
        </div>
      </div>

      {/* Banner Disclaimer Wajib Pemisahan KRB/ZKGT */}
      <div
        role="note"
        aria-label="Penafian pemisahan data resmi PVMBG"
        className="rounded-md border-l-4 border-amber-600 bg-amber-50 p-3 text-xs leading-relaxed text-amber-950"
      >
        <p className="font-bold uppercase tracking-wide text-amber-900">
          Pemisahan Data Resmi PVMBG (Bukan Peta Bahaya &amp; Bukan Prediksi)
        </p>
        <p className="mt-1">{disclaimer_copy}</p>
      </div>

      {/* Filter Jenis Kejadian */}
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter jenis kejadian historis">
        {DOMAIN_FILTER_OPTIONS.map((opt) => {
          const is_selected = selected_domain === opt.value;
          return (
            <button
              key={opt.value}
              type="button"
              aria-pressed={is_selected}
              onClick={() => set_selected_domain(opt.value)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                is_selected
                  ? "bg-slate-900 text-white"
                  : "border border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-200"
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>

      {is_loading && (
        <div
          role="status"
          aria-live="polite"
          className="rounded-md border border-slate-200 bg-slate-50 p-6 text-center text-sm font-medium text-slate-700"
        >
          Memuat data riwayat kejadian dan menghitung klaster historis...
        </div>
      )}

      {!is_loading && error_message && (
        <div
          role="alert"
          className="space-y-2 rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-900"
        >
          <p className="font-semibold">{error_message}</p>
          <button
            type="button"
            onClick={trigger_reload}
            className="rounded bg-red-800 px-3 py-1 text-xs font-bold text-white hover:bg-red-900"
          >
            Coba Lagi
          </button>
        </div>
      )}

      {!is_loading && !error_message && trends.length === 0 && clusters.length === 0 && (
        <div className="rounded-md border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-700">
          Belum ada data riwayat kejadian historis yang tersedia untuk filter yang dipilih.
        </div>
      )}

      {!is_loading && !error_message && (trends.length > 0 || clusters.length > 0) && (
        <div className="space-y-4">
          {/* Ringkasan Periode & Frekuensi Kejadian Tercatat */}
          <div className="grid gap-2 sm:grid-cols-3">
            <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
              <p className="text-[11px] font-semibold uppercase text-slate-600">
                Periode Data
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">
                {data_period?.start_month && data_period?.end_month
                  ? `${data_period.start_month} s.d. ${data_period.end_month}`
                  : "-"}
              </p>
              <p className="text-[11px] text-slate-600">
                {data_period?.months_covered || 0} bulan cakupan
              </p>
            </div>

            <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
              <p className="text-[11px] font-semibold uppercase text-slate-600">
                Frekuensi Kejadian Tercatat
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">
                {total_recorded_events} kejadian
              </p>
              <p className="text-[11px] text-slate-600">
                {clustering_meta?.data_granularity === "snapshot_preaggregated"
                  ? "Agregasi ringkasan snapshot"
                  : "Data riwayat kejadian"}
              </p>
            </div>

            <div className="rounded-md border border-slate-200 bg-slate-50 p-2.5">
              <p className="text-[11px] font-semibold uppercase text-slate-600">
                Parameter DBSCAN
              </p>
              <p className="mt-0.5 text-sm font-bold text-slate-900">
                eps {clustering_meta?.eps_km ?? 50} km • min {clustering_meta?.min_samples ?? 2}
              </p>
              <p className="text-[11px] text-slate-600">
                Metrik {clustering_meta?.distance_metric || "haversine"} •{" "}
                {dbscan_exec?.noise_points ?? 0} titik noise
              </p>
            </div>
          </div>

          {data_period?.period_note && (
            <p className="text-xs text-slate-700">{data_period.period_note}</p>
          )}

          {/* Grafik Tren Musiman Bulanan */}
          {trends.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-900">
                Tren Bulanan Kejadian Tercatat
              </h3>
              <MonthlyTrendChart trends={trends} />
            </div>
          )}

          {/* Daftar Klaster Kejadian Historis */}
          <div className="space-y-2">
            <h3 className="text-sm font-bold text-slate-900">
              Klaster Kejadian Historis Berulang ({clusters.length})
            </h3>
            {clusters.length === 0 ? (
              <p className="rounded border border-slate-200 bg-slate-50 p-3 text-xs text-slate-700">
                Tidak ditemukan klaster kejadian historis berulang untuk filter ini.
              </p>
            ) : (
              <ul className="space-y-2">
                {clusters.map((cluster) => {
                  const meta = DOMAIN_DISPLAY_META[cluster.domain] || {
                    label: cluster.domain,
                    badge_class: "border-slate-300 bg-slate-100 text-slate-900"
                  };
                  return (
                    <li
                      key={`${cluster.domain}-${cluster.cluster_id}`}
                      className="rounded-md border border-slate-200 bg-slate-50 p-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-bold text-slate-900">
                          {cluster.region_label}
                        </span>
                        <span
                          className={`rounded border px-2 py-0.5 text-[11px] font-bold ${meta.badge_class}`}
                        >
                          {meta.label}
                        </span>
                      </div>
                      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
                        <span>
                          Frekuensi kejadian tercatat:{" "}
                          <strong className="text-slate-900">{cluster.event_count} kejadian</strong>
                        </span>
                        <span className="font-mono text-[11px] text-slate-600">
                          Pusat: {cluster.centroid_lat}, {cluster.centroid_lng}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
