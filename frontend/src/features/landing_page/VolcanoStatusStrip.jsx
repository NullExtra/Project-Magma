import { useEffect, useState } from "react";
import { VolcanoIcon } from "../../shared_ui/design_system/index.js";
import { fetch_national_volcano_summary } from "./volcano_status_service.js";

const STATUS_TIERS = [
  {
    key: "awas",
    short_label: "Awas",
    level_label: "Lv. IV",
    bar_bg: "bg-[#C81E1E]",
    bar_text: "text-[#FFFFFF]",
    dot_color: "bg-[#C81E1E]",
    ring_border: "border-[#F1D2D2]"
  },
  {
    key: "siaga",
    short_label: "Siaga",
    level_label: "Lv. III",
    bar_bg: "bg-[#D97706]",
    bar_text: "text-[#FFFFFF]",
    dot_color: "bg-[#D97706]",
    ring_border: "border-[#EFE0C7]"
  },
  {
    key: "waspada",
    short_label: "Waspada",
    level_label: "Lv. II",
    bar_bg: "bg-[#FACC15]",
    bar_text: "text-[#141413]",
    dot_color: "bg-[#FACC15]",
    ring_border: "border-[#EDE4BE]"
  },
  {
    key: "normal",
    short_label: "Normal",
    level_label: "Lv. I",
    bar_bg: "bg-[#15803D]",
    bar_text: "text-[#FFFFFF]",
    dot_color: "bg-[#15803D]",
    ring_border: "border-[#CBE3D2]"
  }
];

export default function VolcanoStatusStrip() {
  const [summary_state, set_summary_state] = useState({
    is_loading: true,
    is_live_reachable: false,
    counts: null,
    source_note: "Memuat status gunung api..."
  });

  useEffect(() => {
    const controller = new AbortController();
    let is_cancelled = false;

    async function load_summary() {
      const result = await fetch_national_volcano_summary(controller.signal);
      if (!is_cancelled) {
        set_summary_state({
          is_loading: false,
          is_live_reachable: result.is_live_reachable,
          counts: result.counts,
          source_note: result.source_note
        });
      }
    }

    load_summary();
    return () => {
      is_cancelled = true;
      controller.abort();
    };
  }, []);

  const total_count = summary_state.counts
    ? STATUS_TIERS.reduce((sum, tier) => sum + Number(summary_state.counts[tier.key] || 0), 0)
    : 0;

  return (
    <section
      aria-label="Status Gunung Api Nasional"
      className="genting-surface-card rounded-3xl p-5 sm:p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[0.08em] text-[#141413]">
          <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-[#F4F1EA] text-[#141413]">
            <VolcanoIcon size={14} />
          </span>
          <span>Status Gunung Api Nasional</span>
        </div>
        <span className="rounded-full border border-[#E4E0D6] bg-[#FAF8F4] px-3 py-1 text-xs font-medium text-[#59564F]">
          {summary_state.source_note}
        </span>
      </div>

      {/* Indikator Proporsi Horizontal Bergaya Pil Segmented */}
      <div className="mt-4">
        {total_count > 0 ? (
          <div
            className="flex h-10 w-full items-center gap-1.5"
            role="img"
            aria-label="Proporsi tingkat aktivitas gunung api Indonesia"
          >
            {STATUS_TIERS.map((tier) => {
              const count = Number(summary_state.counts?.[tier.key] || 0);
              if (count <= 0) return null;
              const pct = Math.max(8, Math.round((count / total_count) * 100));
              return (
                <div
                  key={tier.key}
                  style={{ width: `${pct}%` }}
                  title={`${tier.short_label} (${tier.level_label}): ${count}`}
                  className={`flex h-full min-w-[44px] items-center justify-between gap-1 rounded-full px-3 text-xs font-bold ${tier.bar_bg} ${tier.bar_text}`}
                >
                  <span className="truncate">{tier.short_label}</span>
                  <span className="genting-tabular font-mono">{count}</span>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="flex h-10 w-full items-center justify-between rounded-full border border-[#E4E0D6] bg-[#FAF8F4] px-4 text-xs font-medium text-[#59564F]">
            <span>
              {summary_state.is_loading
                ? "Menghubungkan ringkasan aktivitas gunung api..."
                : "Ringkasan langsung belum terjangkau — fitur peta & panduan offline tetap siap"}
            </span>
            <span className="genting-tabular font-mono font-semibold text-[#141413]">
              PVMBG
            </span>
          </div>
        )}
      </div>

      {/* 4 Pil Ringkas per Tingkat Bahaya */}
      <div className="mt-3.5 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {STATUS_TIERS.map((tier) => {
          const metric_value = summary_state.counts ? summary_state.counts[tier.key] : null;
          return (
            <div
              key={tier.key}
              className={`flex items-center justify-between gap-2 rounded-2xl border bg-[#FAF8F4] px-3.5 py-2.5 ${tier.ring_border}`}
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#141413]">
                  <span
                    aria-hidden="true"
                    className={`inline-block h-2.5 w-2.5 shrink-0 rounded-full ${tier.dot_color}`}
                  />
                  <span className="truncate">{tier.short_label}</span>
                </div>
                <div className="pl-4 text-[11px] font-medium text-[#59564F]">
                  {tier.level_label}
                </div>
              </div>
              <div className="genting-tabular font-mono text-2xl font-bold leading-none text-[#141413]">
                {summary_state.is_loading ? "--" : metric_value !== null ? metric_value : "-"}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
