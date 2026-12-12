import { useState } from "react";
import { MapViewPanel } from "./features/map_view/index.js";
import { OfflineStatusBar } from "./features/offline_engine/index.js";
import { GentingModeView } from "./features/genting_mode/index.js";
import { FamilyForumView } from "./features/family_forum/index.js";
import { CommunityShareView } from "./features/community_share/index.js";
import { FamilyTrackerCard } from "./features/family_tracker/index.js";
import { AnalyticsViewPanel } from "./features/analytics_view/index.js";
import { FactCheckPanel } from "./features/fact_check/index.js";

const SIAGA_TABS = [
  { tab_id: "peta", label: "Peta & Lokasi" },
  { tab_id: "posko", label: "Posko Keluarga" },
  { tab_id: "sebar", label: "Sebar Warga" },
  { tab_id: "analitik", label: "Analitik & Cek Fakta" }
];

export default function App() {
  const [is_genting_mode, set_is_genting_mode] = useState(false);
  const [active_tab, set_active_tab] = useState("peta");

  if (is_genting_mode) {
    return (
      <GentingModeView on_exit_genting={() => set_is_genting_mode(false)} />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 text-slate-900">
      <header className="border-b border-slate-300 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xl font-extrabold tracking-tight text-slate-900">
              GENTING
            </span>
            <OfflineStatusBar />
          </div>
          <button
            type="button"
            onClick={() => set_is_genting_mode(true)}
            className="rounded-md bg-red-700 px-4 py-2 text-sm font-bold text-white hover:bg-red-800"
          >
            MODE GENTING (DARURAT)
          </button>
        </div>

        <nav className="mx-auto mt-3 flex max-w-6xl flex-wrap gap-2">
          {SIAGA_TABS.map((tab_item) => (
            <button
              key={tab_item.tab_id}
              type="button"
              onClick={() => set_active_tab(tab_item.tab_id)}
              className={`rounded-md border px-3 py-1.5 text-sm font-semibold ${
                active_tab === tab_item.tab_id
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-slate-50 text-slate-800 hover:bg-slate-200"
              }`}
            >
              {tab_item.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-6xl space-y-4 p-4">
        {active_tab === "peta" && (
          <div className="grid gap-4 lg:grid-cols-3">
            <div className="lg:col-span-2">
              <MapViewPanel />
            </div>
            <FamilyTrackerCard />
          </div>
        )}

        {active_tab === "posko" && <FamilyForumView />}
        {active_tab === "sebar" && <CommunityShareView />}
        {active_tab === "analitik" && (
          <div className="grid gap-4 md:grid-cols-2">
            <AnalyticsViewPanel />
            <FactCheckPanel />
          </div>
        )}
      </main>
    </div>
  );
}
