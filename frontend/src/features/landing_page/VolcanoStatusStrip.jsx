import { useEffect, useState } from "react";
import { VolcanoIcon } from "../../shared_ui/design_system/index.js";
import { fetch_national_volcano_summary } from "./volcano_status_service.js";

const STATUS_TIERS = [
  {
    key: "awas",
    label: "Awas (Lv. IV)",
    accent_bar: "border-t-2 border-t-[#C81E1E]",
    dot_color: "bg-[#C81E1E]"
  },
  {
    key: "siaga",
    label: "Siaga (Lv. III)",
    accent_bar: "border-t-2 border-t-[#B45309]",
    dot_color: "bg-[#B45309]"
  },
  {
    key: "waspada",
    label: "Waspada (Lv. II)",
    accent_bar: "border-t-2 border-t-[#B45309]",
    dot_color: "bg-[#B45309]"
  },
  {
    key: "normal",
    label: "Normal (Lv. I)",
    accent_bar: "border-t-2 border-t-[#15803D]",
    dot_color: "bg-[#15803D]"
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

  return (
    <div className="relative z-10 min-h-[116px] border-t border-[#E2DDD2] bg-[#FAF8F3] px-4 py-4 sm:px-8 sm:py-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.06em] text-[#161513]">
          <VolcanoIcon size={15} className="text-[#161513]" />
          <span>Status Gunung Api Nasional</span>
        </div>
        <span className="text-xs text-[#59564F]">{summary_state.source_note}</span>
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3">
        {STATUS_TIERS.map((tier) => {
          const metric_value = summary_state.counts
            ? summary_state.counts[tier.key]
            : null;
          return (
            <div
              key={tier.key}
              className={`rounded-lg border border-[#E2DDD2] bg-[#FFFFFF] px-3.5 py-2.5 ${tier.accent_bar}`}
            >
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#59564F]">
                <span
                  aria-hidden="true"
                  className={`inline-block h-2 w-2 shrink-0 rounded-full ${tier.dot_color}`}
                />
                <span className="truncate">{tier.label}</span>
              </div>
              <div className="genting-tabular mt-1 font-mono text-2xl font-semibold leading-tight text-[#161513]">
                {summary_state.is_loading
                  ? "--"
                  : metric_value !== null
                    ? metric_value
                    : "-"}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
