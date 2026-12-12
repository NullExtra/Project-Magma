import { useState } from "react";
import { MapViewPanel } from "./features/map_view/index.js";
import { OfflineStatusBar } from "./features/offline_engine/index.js";
import { GentingModeView } from "./features/genting_mode/index.js";
import { FamilyForumView } from "./features/family_forum/index.js";
import { CommunityShareView } from "./features/community_share/index.js";
import { FamilyTrackerCard } from "./features/family_tracker/index.js";
import { AnalyticsViewPanel } from "./features/analytics_view/index.js";
import { FactCheckPanel } from "./features/fact_check/index.js";
import {
  AlertOctagonIcon,
  FactVerifySealIcon,
  FamilyBeaconIcon,
  HazardStripeAccent,
  LayerStackIcon,
  MegaphoneIcon,
  TactileButton,
  VolcanoIcon
} from "./shared_ui/design_system/index.js";

const SIAGA_TABS = [
  {
    tab_id: "peta",
    label: "Peta & Lokasi",
    mobile_label: "Peta",
    icon_component: LayerStackIcon
  },
  {
    tab_id: "posko",
    label: "Posko Keluarga",
    mobile_label: "Posko",
    icon_component: FamilyBeaconIcon
  },
  {
    tab_id: "sebar",
    label: "Sebar Warga",
    mobile_label: "Sebar",
    icon_component: MegaphoneIcon
  },
  {
    tab_id: "analitik",
    label: "Analitik & Cek Fakta",
    mobile_label: "Cek Fakta",
    icon_component: FactVerifySealIcon
  }
];

export default function App() {
  const [is_genting_mode, set_is_genting_mode] = useState(false);
  const [active_tab, set_active_tab] = useState("peta");

  if (is_genting_mode) {
    return (
      <div className="genting-emergency-mode genting-instant-mode min-h-screen bg-[#000000] text-[#F5F5F2]">
        <GentingModeView on_exit_genting={() => set_is_genting_mode(false)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F6F5F0] pb-24 text-[#121311] md:pb-8">
      <header className="sticky top-0 z-30 border-b-[1.5px] border-[#D4D0C5] bg-[#FFFFFF] shadow-[0_2px_8px_rgba(18,19,17,0.06)]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-cover bg-center opacity-55"
          style={{ backgroundImage: "url('/assets/geo_relief_backdrop.svg')" }}
        />
        <div className="relative bg-[#FFFFFF]/[0.92]">
          <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-3 py-2.5 sm:px-4 sm:py-3">
            <div className="flex min-w-0 flex-wrap items-center gap-2.5 sm:gap-3">
              <div className="flex items-center gap-2.5">
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md border-[1.5px] border-[#121311] bg-[#121311] text-[#F6F5F0] shadow-[inset_0_1px_0_rgba(255,255,255,0.2)]">
                  <VolcanoIcon size={20} />
                </span>
                <div className="leading-tight">
                  <span className="block text-lg font-extrabold tracking-tight text-[#121311] sm:text-xl">
                    GENTING
                  </span>
                  <span className="hidden font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#3D403A] sm:block">
                    Navigasi Geologi Siaga
                  </span>
                </div>
              </div>
              <div className="min-w-0">
                <OfflineStatusBar />
              </div>
            </div>

            <div className="shrink-0 overflow-hidden rounded-md border border-[#991515] bg-[#FFFFFF] shadow-[0_2px_6px_rgba(200,30,30,0.18)]">
              <HazardStripeAccent variant="emergency" height_px={4} />
              <TactileButton
                variant="primary_emergency"
                size="lg"
                show_notch={false}
                icon_left={<AlertOctagonIcon size={18} />}
                onClick={() => set_is_genting_mode(true)}
                className="rounded-none border-0 border-b-0 px-3 py-2 text-xs sm:px-4 sm:text-sm"
              >
                <span className="sm:hidden">GENTING</span>
                <span className="hidden sm:inline">MODE GENTING (DARURAT)</span>
              </TactileButton>
            </div>
          </div>

          <nav
            aria-label="Navigasi utama Mode Siaga"
            className="mx-auto hidden max-w-6xl items-center gap-1.5 border-t border-[#D4D0C5] px-4 py-2 md:flex"
          >
            {SIAGA_TABS.map((tab_item) => {
              const is_active = active_tab === tab_item.tab_id;
              const TabIcon = tab_item.icon_component;
              return (
                <button
                  key={tab_item.tab_id}
                  type="button"
                  onClick={() => set_active_tab(tab_item.tab_id)}
                  aria-current={is_active ? "page" : undefined}
                  className={`genting-btn-tactile relative inline-flex min-h-[44px] items-center gap-2 rounded-md border-[1.5px] px-3.5 py-2 text-sm font-bold ${
                    is_active
                      ? "border-[#121311] bg-[#121311] text-[#FFFFFF]"
                      : "border-[#D4D0C5] bg-[#FFFFFF] text-[#121311] hover:border-[#9E9A8E] hover:bg-[#EFEDE6]"
                  }`}
                >
                  <TabIcon
                    size={18}
                    className={is_active ? "text-[#FFD60A]" : "text-[#3D403A]"}
                  />
                  <span>{tab_item.label}</span>
                  {is_active ? (
                    <span
                      aria-hidden="true"
                      className="absolute inset-x-3 bottom-0 h-[3px] rounded-t-sm bg-[#D95300]"
                    />
                  ) : null}
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-4">
        <div key={active_tab} className="genting-panel-enter space-y-4">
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
        </div>
      </main>

      <nav
        aria-label="Navigasi bawah seluler"
        className="fixed inset-x-0 bottom-0 z-30 border-t-[1.5px] border-[#D4D0C5] bg-[#FFFFFF] shadow-[0_-2px_10px_rgba(18,19,17,0.08)] md:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {SIAGA_TABS.map((tab_item) => {
            const is_active = active_tab === tab_item.tab_id;
            const TabIcon = tab_item.icon_component;
            return (
              <button
                key={tab_item.tab_id}
                type="button"
                onClick={() => set_active_tab(tab_item.tab_id)}
                aria-current={is_active ? "page" : undefined}
                className={`genting-btn-tactile relative flex min-h-[56px] flex-col items-center justify-center gap-1 border-r border-[#EFEDE6] px-1 py-1.5 text-[11px] font-bold last:border-r-0 ${
                  is_active
                    ? "bg-[#F6F5F0] text-[#121311]"
                    : "bg-[#FFFFFF] text-[#3D403A] hover:bg-[#F6F5F0]"
                }`}
              >
                {is_active ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-2 top-0 h-[3px] rounded-b-sm bg-[#D95300]"
                  />
                ) : null}
                <TabIcon
                  size={20}
                  className={is_active ? "text-[#C81E1E]" : "text-[#3D403A]"}
                />
                <span className="truncate">{tab_item.mobile_label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
