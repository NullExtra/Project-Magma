import { useState } from "react";
import { LandingPageView } from "./features/landing_page/index.js";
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
  LayerStackIcon,
  MegaphoneIcon,
  SafeAssemblyIcon,
  SceneryHeaderBanner,
  VolcanoIcon
} from "./shared_ui/design_system/index.js";

const SIAGA_TABS = [
  {
    tab_id: "beranda",
    label: "Beranda",
    mobile_label: "Beranda",
    icon_component: SafeAssemblyIcon
  },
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
    mobile_label: "Fakta",
    icon_component: FactVerifySealIcon
  }
];

const MOBILE_DOCK_TABS = [
  SIAGA_TABS[0], // Beranda
  SIAGA_TABS[2], // Posko
  { ...SIAGA_TABS[1], is_center_primary: true }, // Peta (anchor tengah ramah ibu jari)
  SIAGA_TABS[3], // Sebar
  SIAGA_TABS[4] // Fakta
];

function resolve_initial_tab() {
  if (typeof window !== "undefined") {
    const params = new URLSearchParams(window.location.search);
    if (params.get("family_lat") && params.get("family_lon")) {
      return "peta";
    }
  }
  return "beranda";
}

export default function App() {
  const [is_genting_mode, set_is_genting_mode] = useState(false);
  const [active_tab, set_active_tab] = useState(resolve_initial_tab);

  const handle_switch_tab = (next_tab_id) => {
    set_active_tab(next_tab_id);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "instant" });
    }
  };

  if (is_genting_mode) {
    return (
      <div className="genting-emergency-mode genting-instant-mode min-h-screen bg-[#000000] text-[#F5F5F2]">
        <GentingModeView on_exit_genting={() => set_is_genting_mode(false)} />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent pb-28 text-[#141413] lg:pb-12">
      <header className="sticky top-0 z-50 border-b border-[#E4E0D6] bg-[#FFFFFF]">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <button
              type="button"
              onClick={() => handle_switch_tab("beranda")}
              className="genting-btn-tactile flex shrink-0 items-center gap-2 rounded-full py-1 pl-1 pr-2 text-left"
              aria-label="Kembali ke Beranda GENTING"
            >
              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#141413] text-[#FFFFFF]">
                <VolcanoIcon size={17} />
              </span>
              <span className="text-base font-bold tracking-tight text-[#141413] sm:text-lg">
                GENTING
              </span>
            </button>
            <div className="min-w-0">
              <OfflineStatusBar />
            </div>
          </div>

          <nav
            aria-label="Navigasi utama"
            className="hidden items-center gap-1 rounded-full border border-[#E4E0D6] bg-[#F4F1EA] p-1 lg:flex"
          >
            {SIAGA_TABS.map((tab_item) => {
              const is_active = active_tab === tab_item.tab_id;
              const TabIcon = tab_item.icon_component;
              return (
                <button
                  key={tab_item.tab_id}
                  type="button"
                  onClick={() => handle_switch_tab(tab_item.tab_id)}
                  aria-current={is_active ? "page" : undefined}
                  className={`genting-btn-tactile inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-semibold ${
                    is_active
                      ? "bg-[#141413] text-[#FFFFFF] shadow-sm"
                      : "text-[#59564F] hover:bg-[#FFFFFF] hover:text-[#141413]"
                  }`}
                >
                  <TabIcon
                    size={15}
                    className={is_active ? "text-[#FFFFFF]" : "text-[#59564F]"}
                  />
                  <span>{tab_item.label}</span>
                </button>
              );
            })}
          </nav>

          <button
            type="button"
            onClick={() => set_is_genting_mode(true)}
            className="genting-btn-tactile inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-full bg-[#C81E1E] px-4 py-2 text-xs font-semibold text-[#FFFFFF] hover:bg-[#A61717] sm:text-sm"
          >
            <AlertOctagonIcon size={16} />
            <span className="sm:hidden">Darurat</span>
            <span className="hidden sm:inline">Mode GENTING</span>
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-3 py-5 sm:px-6 sm:py-7">
        <div key={active_tab} className="genting-panel-enter space-y-6">
          {active_tab === "beranda" && (
            <LandingPageView
              on_navigate_tab={handle_switch_tab}
              on_enter_genting={() => set_is_genting_mode(true)}
            />
          )}

          {active_tab === "peta" && (
            <MapViewPanel sidebar_slot={<FamilyTrackerCard />} />
          )}

          {active_tab === "posko" && <FamilyForumView />}
          {active_tab === "sebar" && <CommunityShareView />}
          {active_tab === "analitik" && (
            <div className="space-y-6">
              <SceneryHeaderBanner
                title="Analitik &amp; Cek Fakta"
                subtitle="Lihat catatan riwayat kejadian resmi PVMBG dan periksa kebenaran pesan berantai."
              />
              <div className="grid items-start gap-6 md:grid-cols-2">
                <AnalyticsViewPanel />
                <FactCheckPanel />
              </div>
            </div>
          )}
        </div>
      </main>

      <nav
        aria-label="Navigasi bawah seluler"
        className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-md rounded-full border border-[#2D2B27] bg-[#141413] p-1.5 shadow-[0_14px_30px_-8px_rgba(20,20,19,0.5)] lg:hidden"
      >
        <div className="grid grid-cols-5 items-center gap-1">
          {MOBILE_DOCK_TABS.map((tab_item) => {
            const is_active = active_tab === tab_item.tab_id;
            const TabIcon = tab_item.icon_component;
            const is_center = Boolean(tab_item.is_center_primary);

            return (
              <button
                key={tab_item.tab_id}
                type="button"
                onClick={() => handle_switch_tab(tab_item.tab_id)}
                aria-current={is_active ? "page" : undefined}
                className={`genting-btn-tactile flex min-h-[46px] min-w-0 flex-col items-center justify-center gap-0.5 rounded-full px-1 py-1 text-[10px] font-semibold ${
                  is_active
                    ? "bg-[#FFFFFF] text-[#141413]"
                    : is_center
                      ? "bg-[#15803D] text-[#FFFFFF] hover:bg-[#116932]"
                      : "text-[#D6D3CB] hover:bg-[#23221F] hover:text-[#FFFFFF]"
                }`}
              >
                <TabIcon
                  size={17}
                  className={
                    is_active
                      ? "text-[#141413]"
                      : is_center
                        ? "text-[#FFFFFF]"
                        : "text-[#D6D3CB]"
                  }
                />
                <span className="max-w-full truncate">{tab_item.mobile_label}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
