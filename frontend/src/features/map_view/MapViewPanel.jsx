import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  download_and_save_offline_pack,
  get_latest_offline_pack,
  OfflineCompassWidget,
  use_wifi_auto_sync
} from "../offline_engine/index.js";
import {
  ClockGoldenIcon,
  CompassArrowIcon,
  GpsTargetIcon,
  LayerStackIcon,
  OfflineShieldIcon,
  SearchPinIcon,
  WindDirectionIcon
} from "../../shared_ui/design_system/index.js";
import { build_wms_layers_catalog } from "./wms_layers_config.js";
import {
  fetch_location_and_evacuation_data,
  search_address_nominatim
} from "./geo_search_service.js";
import { use_leaflet_map } from "./use_leaflet_map.js";
import WmsLayerControlPanel from "./WmsLayerControlPanel.jsx";
import GoldenTimePanel from "./GoldenTimePanel.jsx";

const DEFAULT_LOCATION = {
  lat: -7.542,
  lng: 110.446,
  label: "Cangkringan, Sleman"
};

function derive_primary_hazard_summary(official_hazard) {
  if (!official_hazard) {
    return {
      tone: "neutral",
      headline: "Memeriksa status wilayah...",
      action_line: "Menghubungkan data resmi kebencanaan untuk titik ini."
    };
  }
  if (official_hazard.volcano_krb) {
    const level_raw = String(official_hazard.volcano_krb.krb_level || "").toUpperCase();
    const is_critical = level_raw.includes("III") || level_raw.includes("3");
    return {
      tone: is_critical ? "awas" : "siaga",
      headline: `KRB-${official_hazard.volcano_krb.krb_level} ${official_hazard.volcano_krb.volcano_name}`,
      action_line:
        official_hazard.volcano_krb.remark ||
        "Ikuti jalur evakuasi gunungapi menuju titik aman terdekat."
    };
  }
  if (official_hazard.tsunami_krb) {
    return {
      tone: "awas",
      headline: official_hazard.tsunami_krb.class_name,
      action_line:
        official_hazard.tsunami_krb.remark ||
        "Segera menjauh dari pantai ke dataran yang lebih tinggi."
    };
  }
  if (official_hazard.ground_movement_zkgt) {
    const level_lower = String(official_hazard.ground_movement_zkgt.level || "").toLowerCase();
    return {
      tone: level_lower.includes("tinggi") ? "awas" : "siaga",
      headline: `Gerakan Tanah ${official_hazard.ground_movement_zkgt.level}`,
      action_line:
        official_hazard.ground_movement_zkgt.description ||
        "Waspadai retakan tanah saat hujan deras berkepanjangan."
    };
  }
  if (official_hazard.earthquake_krb) {
    return {
      tone: "waspada",
      headline: official_hazard.earthquake_krb.class_name,
      action_line:
        official_hazard.earthquake_krb.mmi_description ||
        "Kenali ruang aman di bangunan dan jalur keluar tercepat."
    };
  }
  return {
    tone: "aman",
    headline: "Zona Risiko Rendah",
    action_line: "Tetap simpan panduan offline dan pantau informasi resmi sekitar Anda."
  };
}

const TONE_LEFT_BORDER = {
  awas: "border-l-[#C81E1E]",
  siaga: "border-l-[#B45309]",
  waspada: "border-l-[#B45309]",
  aman: "border-l-[#15803D]",
  neutral: "border-l-[#CFCDC6]"
};

export default function MapViewPanel({ sidebar_slot = null }) {
  const map_container_ref = useRef(null);
  const now_date = new Date();

  const { is_online } = use_wifi_auto_sync();

  const [active_location, set_active_location] = useState(DEFAULT_LOCATION);
  const [forecast_year, set_forecast_year] = useState(now_date.getFullYear());
  const [forecast_month, set_forecast_month] = useState(now_date.getMonth() + 1);
  const [active_wms_ids, set_active_wms_ids] = useState(["krb_gunungapi"]);
  const [show_wind_sector, set_show_wind_sector] = useState(true);
  const [is_layer_popover_open, set_is_layer_popover_open] = useState(false);

  const [search_input, set_search_input] = useState("");
  const [search_results, set_search_results] = useState([]);
  const [search_message, set_search_message] = useState("");
  const [is_searching, set_is_searching] = useState(false);

  const [gps_feedback, set_gps_feedback] = useState("");
  const [location_risk, set_location_risk] = useState(null);
  const [evacuation_data, set_evacuation_data] = useState(null);
  const [selected_point_id, set_selected_point_id] = useState(null);
  const [active_evac_tool, set_active_evac_tool] = useState("rute");
  const [data_origin, set_data_origin] = useState("loading");
  const [is_loading_location, set_is_loading_location] = useState(false);

  const [feature_info_loading, set_feature_info_loading] = useState(false);
  const [feature_info_result, set_feature_info_result] = useState(null);

  const [is_saving_pack, set_is_saving_pack] = useState(false);
  const [save_pack_feedback, set_save_pack_feedback] = useState("");

  const wms_catalog = useMemo(
    () => build_wms_layers_catalog(forecast_year, forecast_month),
    [forecast_year, forecast_month]
  );

  // Muat paket offline tersimpan jika aplikasi dibuka tanpa sinyal
  useEffect(() => {
    let is_cancelled = false;
    async function hydrate_from_saved_pack() {
      const stored_pack = await get_latest_offline_pack();
      if (!is_cancelled && stored_pack && navigator.onLine === false) {
        set_active_location({
          lat: stored_pack.lat,
          lng: stored_pack.lng,
          label: stored_pack.label
        });
      }
    }
    hydrate_from_saved_pack();
    return () => {
      is_cancelled = true;
    };
  }, []);

  // Ambil risiko lokasi & titik evakuasi ketika koordinat aktif berubah
  useEffect(() => {
    let is_cancelled = false;

    async function load_location_bundle() {
      set_is_loading_location(true);
      try {
        const hazard_type =
          Math.abs(active_location.lat - -0.949) < 0.35 ? "tsunami" : "volcano";
        const bundle = await fetch_location_and_evacuation_data(
          active_location.lat,
          active_location.lng,
          hazard_type
        );
        if (is_cancelled) {
          return;
        }
        set_location_risk(bundle.location_risk);
        set_evacuation_data(bundle.evacuation_data);
        set_data_origin(bundle.data_origin);
        const first_point = bundle.evacuation_data?.points?.[0];
        set_selected_point_id(first_point ? first_point.point_id : null);
      } finally {
        if (!is_cancelled) {
          set_is_loading_location(false);
        }
      }
    }

    load_location_bundle();
    return () => {
      is_cancelled = true;
    };
  }, [active_location.lat, active_location.lng, is_online]);

  const handle_toggle_wms_layer = useCallback((layer_id) => {
    set_active_wms_ids((prev) =>
      prev.includes(layer_id)
        ? prev.filter((id) => id !== layer_id)
        : [...prev, layer_id]
    );
  }, []);

  const handle_change_forecast_period = useCallback((year_val, month_val) => {
    set_forecast_year(year_val);
    set_forecast_month(month_val);
  }, []);

  const handle_feature_info_start = useCallback(() => {
    set_feature_info_loading(true);
  }, []);

  const handle_feature_info_result = useCallback((result) => {
    set_feature_info_loading(false);
    set_feature_info_result(result);
  }, []);

  const handle_map_pick_coords = useCallback((picked_coords) => {
    set_active_location({
      lat: picked_coords.lat,
      lng: picked_coords.lng,
      label: `Titik Pilihan (${picked_coords.lat.toFixed(4)}, ${picked_coords.lng.toFixed(4)})`
    });
  }, []);

  const evacuation_points = evacuation_data?.points || [];
  const origin_elevation_m = Number(
    evacuation_data?.origin?.elevation_m ??
      location_risk?.coordinates?.elevation_m ??
      412.0
  );

  use_leaflet_map({
    map_container_ref,
    center_coords: active_location,
    wms_catalog,
    active_wms_ids,
    is_online,
    evacuation_points,
    selected_point_id,
    on_select_point: set_selected_point_id,
    weather_context: location_risk?.weather_context || null,
    show_wind_sector,
    on_feature_info_start: handle_feature_info_start,
    on_feature_info_result: handle_feature_info_result,
    on_map_pick_coords: handle_map_pick_coords
  });

  const handle_search_submit = async (event) => {
    event.preventDefault();
    set_is_searching(true);
    set_search_message("");
    try {
      const response = await search_address_nominatim(search_input);
      set_search_results(response.results);
      set_search_message(response.message_id);
    } finally {
      set_is_searching(false);
    }
  };

  const handle_select_search_result = (item) => {
    set_active_location({
      lat: item.lat,
      lng: item.lng,
      label: item.label || item.display_name
    });
    set_search_results([]);
    set_search_message("");
  };

  const handle_use_gps_location = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      set_gps_feedback("Perangkat ini belum mendukung layanan lokasi GPS.");
      return;
    }

    set_gps_feedback("Mencari lokasi Anda...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(5));
        const lng = Number(position.coords.longitude.toFixed(5));
        set_active_location({
          lat,
          lng,
          label: "Lokasi Saya"
        });
        set_gps_feedback(`Lokasi GPS terkunci (±${Math.round(position.coords.accuracy || 0)} m).`);
      },
      () => {
        set_gps_feedback("Izin GPS ditolak atau sinyal lemah. Ketuk peta atau cari alamat.");
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  const handle_save_offline_pack = async () => {
    set_is_saving_pack(true);
    set_save_pack_feedback("");
    try {
      const saved = await download_and_save_offline_pack({
        lat: active_location.lat,
        lng: active_location.lng,
        label: active_location.label,
        sync_source: "manual",
        location_risk_override: location_risk,
        evacuation_points_override: evacuation_points
      });
      set_save_pack_feedback(
        `Panduan "${saved.label}" disimpan untuk akses tanpa sinyal (${saved.evacuation_points.length} titik aman).`
      );
    } catch (error) {
      set_save_pack_feedback(
        error.message === "OFFLINE_CANNOT_DOWNLOAD_NEW_PACK"
          ? "Sedang tanpa sinyal. Memakai panduan yang sudah tersimpan."
          : "Gagal menyimpan panduan offline. Coba lagi saat sinyal stabil."
      );
    } finally {
      set_is_saving_pack(false);
    }
  };

  const official_hazard = location_risk?.official_hazard || null;
  const weather_context = location_risk?.weather_context || null;
  const active_hazard_type = official_hazard?.tsunami_krb ? "tsunami" : "volcano";
  const hazard_summary = derive_primary_hazard_summary(official_hazard);

  const active_layer_names = wms_catalog
    .filter((item) => active_wms_ids.includes(item.layer_id))
    .map((item) => item.layer_name);

  return (
    <div className="grid items-start gap-6 lg:grid-cols-12">
      {/* Kolom Utama Peta-Pertama (Terinspirasi Map-First Floating Solid Pills) */}
      <div className="space-y-6 lg:col-span-8">
        <section className="overflow-hidden rounded-3xl border border-[#E4E0D6] bg-[#FFFFFF]">
          {/* Bar Pencarian Kompak Khusus Layar Kecil (< 640px) agar Peta Tetap Lega */}
          <div className="space-y-2.5 border-b border-[#E4E0D6] bg-[#FFFFFF] p-3.5 sm:hidden">
            <form onSubmit={handle_search_submit} className="flex items-center gap-1.5 rounded-full border border-[#E4E0D6] bg-[#FAF8F4] p-1">
              <SearchPinIcon size={15} className="ml-2 shrink-0 text-[#59564F]" />
              <input
                type="text"
                value={search_input}
                onChange={(event) => set_search_input(event.target.value)}
                placeholder="Cari desa, kecamatan..."
                aria-label="Cari alamat atau wilayah"
                className="min-w-0 flex-1 bg-transparent px-1.5 py-1.5 text-sm text-[#141413] placeholder:text-[#59564F] focus:outline-none"
              />
              <button
                type="submit"
                disabled={is_searching}
                className="genting-btn-tactile min-h-[36px] shrink-0 rounded-full bg-[#141413] px-3.5 text-xs font-semibold text-[#FFFFFF] disabled:opacity-50"
              >
                {is_searching ? "..." : "Cari"}
              </button>
              <button
                type="button"
                onClick={handle_use_gps_location}
                aria-label="Gunakan lokasi GPS"
                className="genting-btn-tactile inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full border border-[#E4E0D6] bg-[#FFFFFF] px-3 text-xs font-semibold text-[#141413]"
              >
                <GpsTargetIcon size={13} />
                <span>GPS</span>
              </button>
            </form>

            {search_results.length > 0 && (
              <ul className="divide-y divide-[#E4E0D6] overflow-hidden rounded-2xl border border-[#E4E0D6] bg-[#FFFFFF]">
                {search_results.map((item, idx) => (
                  <li key={`${item.lat}_${item.lng}_${idx}`}>
                    <button
                      type="button"
                      onClick={() => handle_select_search_result(item)}
                      className="w-full px-3.5 py-2.5 text-left text-xs text-[#141413] hover:bg-[#FAF8F4]"
                    >
                      <div className="font-semibold">{item.display_name}</div>
                      <div className="genting-tabular font-mono text-[11px] text-[#59564F]">
                        {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Stage Peta Terisolasi (isolation: isolate; z-index: 0) */}
          <div className="genting-map-stage h-[450px] w-full bg-[#F1F0EC] sm:h-[560px]">
            <div
              ref={map_container_ref}
              className="h-full w-full"
              aria-label="Peta interaktif wilayah dan rute evakuasi"
            />

            {/* Baris Kontrol Pil Mengambang Atas (Solid Kontras Tinggi, Offset dari Zoom Leaflet) */}
            <div className="pointer-events-none absolute inset-x-3 top-3 z-[1000] flex items-start justify-end gap-2 sm:left-14 sm:justify-between">
              {/* Pil Pencarian Alamat Mengambang (Desktop/Tablet) */}
              <div className="pointer-events-auto relative hidden w-full max-w-md sm:block">
                <form
                  onSubmit={handle_search_submit}
                  className="flex items-center gap-1.5 rounded-full border border-[#E4E0D6] bg-[#FFFFFF] p-1 shadow-[0_8px_20px_-6px_rgba(20,20,19,0.22)]"
                >
                  <SearchPinIcon size={15} className="ml-2.5 shrink-0 text-[#59564F]" />
                  <input
                    type="text"
                    value={search_input}
                    onChange={(event) => set_search_input(event.target.value)}
                    placeholder="Cari desa, kecamatan, atau kota..."
                    aria-label="Cari alamat atau wilayah di peta"
                    className="min-w-0 flex-1 bg-transparent px-1.5 py-1.5 text-sm text-[#141413] placeholder:text-[#59564F] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={is_searching}
                    className="genting-btn-tactile min-h-[36px] shrink-0 rounded-full bg-[#141413] px-4 text-xs font-semibold text-[#FFFFFF] hover:bg-[#2A2926] disabled:opacity-50"
                  >
                    {is_searching ? "..." : "Cari"}
                  </button>
                  <button
                    type="button"
                    onClick={handle_use_gps_location}
                    className="genting-btn-tactile inline-flex min-h-[36px] shrink-0 items-center gap-1 rounded-full border border-[#E4E0D6] bg-[#FAF8F4] px-3 text-xs font-semibold text-[#141413] hover:bg-[#EFECE3]"
                  >
                    <GpsTargetIcon size={13} />
                    <span>GPS</span>
                  </button>
                </form>

                {search_results.length > 0 && (
                  <ul className="mt-2 divide-y divide-[#E4E0D6] overflow-hidden rounded-2xl border border-[#E4E0D6] bg-[#FFFFFF] shadow-lg">
                    {search_results.map((item, idx) => (
                      <li key={`desktop_${item.lat}_${item.lng}_${idx}`}>
                        <button
                          type="button"
                          onClick={() => handle_select_search_result(item)}
                          className="w-full px-3.5 py-2.5 text-left text-xs text-[#141413] hover:bg-[#FAF8F4]"
                        >
                          <div className="font-semibold">{item.display_name}</div>
                          <div className="genting-tabular font-mono text-[11px] text-[#59564F]">
                            {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {/* Pil Aksi Kanan Atas: Layer Peta & Amankan Offline */}
              <div className="pointer-events-auto flex shrink-0 flex-wrap items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => set_is_layer_popover_open((prev) => !prev)}
                  aria-expanded={is_layer_popover_open}
                  className="genting-btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-full border border-[#E4E0D6] bg-[#FFFFFF] px-3.5 py-1.5 text-xs font-semibold text-[#141413] shadow-[0_8px_20px_-6px_rgba(20,20,19,0.2)] hover:bg-[#FAF8F4]"
                >
                  <LayerStackIcon size={15} />
                  <span>Layer Peta</span>
                  <span className="genting-tabular rounded-full bg-[#141413] px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#FFFFFF]">
                    {active_wms_ids.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handle_save_offline_pack}
                  disabled={is_saving_pack || !is_online}
                  className="genting-btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#15803D] px-3.5 py-1.5 text-xs font-semibold text-[#FFFFFF] shadow-[0_8px_20px_-6px_rgba(21,128,61,0.35)] hover:bg-[#116932] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <OfflineShieldIcon size={15} />
                  <span>{is_saving_pack ? "Menyimpan..." : "Amankan Offline"}</span>
                </button>
              </div>
            </div>

            {/* Pil Lokasi Aktif Kiri Bawah */}
            {!feature_info_loading && !feature_info_result && (
              <div className="pointer-events-none absolute bottom-3 left-3 z-[900] max-w-[calc(100%-6rem)]">
                <div className="inline-flex max-w-full items-center gap-2 rounded-full border border-[#E4E0D6] bg-[#FFFFFF] px-3.5 py-1.5 text-xs shadow-[0_8px_20px_-6px_rgba(20,20,19,0.2)]">
                  <SearchPinIcon size={14} className="shrink-0 text-[#15803D]" />
                  <span className="truncate font-semibold text-[#141413]">
                    {active_location.label}
                  </span>
                  <span className="genting-tabular shrink-0 rounded-full bg-[#FAF8F4] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#59564F]">
                    {Math.round(origin_elevation_m)} mdpl
                  </span>
                </div>
              </div>
            )}

            {/* Popover Layer & Legenda Responsif (Pas di layar 360px maupun desktop) */}
            {is_layer_popover_open && (
              <div className="absolute inset-x-3 top-16 z-[1000] max-h-[calc(100%-4.75rem)] overflow-y-auto sm:left-auto sm:right-3 sm:w-80">
                <WmsLayerControlPanel
                  wms_catalog={wms_catalog}
                  active_wms_ids={active_wms_ids}
                  on_toggle_wms_layer={handle_toggle_wms_layer}
                  forecast_year={forecast_year}
                  forecast_month={forecast_month}
                  on_change_forecast_period={handle_change_forecast_period}
                  show_wind_sector={show_wind_sector}
                  on_toggle_wind_sector={set_show_wind_sector}
                  is_online={is_online}
                  on_close={() => set_is_layer_popover_open(false)}
                />
              </div>
            )}

            {/* Info Ringkas Titik yang Diketuk */}
            {(feature_info_loading || feature_info_result) && (
              <div className="absolute bottom-3 left-3 right-3 z-[1000] rounded-2xl border border-[#E4E0D6] bg-[#FFFFFF] p-3.5 text-xs text-[#141413] shadow-lg sm:right-auto sm:max-w-sm">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-[#141413]">
                    Info Titik Peta
                  </span>
                  <button
                    type="button"
                    onClick={() => set_feature_info_result(null)}
                    className="rounded-full border border-[#E4E0D6] px-2.5 py-0.5 text-[11px] font-semibold text-[#59564F] hover:bg-[#FAF8F4]"
                  >
                    Tutup
                  </button>
                </div>
                {feature_info_loading ? (
                  <p className="mt-1 text-[#59564F]">Memeriksa kondisi zona di titik ini...</p>
                ) : (
                  <div className="mt-1.5 space-y-1.5">
                    <p className="text-[#59564F]">{feature_info_result.message_id}</p>
                    {Array.isArray(feature_info_result.features) &&
                      feature_info_result.features.slice(0, 1).map((feat, idx) => (
                        <div
                          key={`${feat.id}_${idx}`}
                          className="rounded-xl border border-[#E4E0D6] bg-[#FAF8F4] p-2.5 text-[11px]"
                        >
                          {Object.entries(feat.properties || {})
                            .slice(0, 4)
                            .map(([prop_key, prop_val]) => (
                              <div key={prop_key} className="truncate">
                                <span className="font-medium text-[#59564F]">
                                  {prop_key}:
                                </span>{" "}
                                <span className="font-semibold text-[#141413]">
                                  {String(prop_val ?? "-")}
                                </span>
                              </div>
                            ))}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="space-y-1.5 border-t border-[#E4E0D6] bg-[#FAF8F4] px-4 py-2.5 text-xs text-[#59564F]">
            <p>
              Ketuk peta untuk cek zona di titik tersebut, atau klik penanda titik aman untuk rute.
            </p>
            {save_pack_feedback ? (
              <p className="border-l-2 border-[#15803D] pl-2.5 font-semibold text-[#141413]">
                {save_pack_feedback}
              </p>
            ) : null}
            {gps_feedback ? <p>{gps_feedback}</p> : null}
            {search_message ? <p>{search_message}</p> : null}
            {!is_online && (
              <p className="border-l-2 border-[#B45309] pl-2.5 font-medium text-[#141413]">
                Mode offline aktif — rute evakuasi tersimpan dan kompas tetap dapat dipakai.
              </p>
            )}
          </div>
        </section>

        {/* Panel Instrumen Evakuasi Terpadu (Rute & Waktu | Kompas Offline) */}
        <section className="overflow-hidden rounded-3xl border border-[#E4E0D6] bg-[#FFFFFF]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E4E0D6] bg-[#FAF8F4] px-4 py-3">
            <div
              role="tablist"
              aria-label="Alat bantu evakuasi"
              className="inline-flex items-center gap-1 rounded-full border border-[#E4E0D6] bg-[#FFFFFF] p-1"
            >
              <button
                type="button"
                role="tab"
                aria-selected={active_evac_tool === "rute"}
                onClick={() => set_active_evac_tool("rute")}
                className={`genting-btn-tactile inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold ${
                  active_evac_tool === "rute"
                    ? "bg-[#141413] text-[#FFFFFF]"
                    : "text-[#59564F] hover:text-[#141413]"
                }`}
              >
                <ClockGoldenIcon size={15} />
                <span>Rute &amp; Waktu</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={active_evac_tool === "kompas"}
                onClick={() => set_active_evac_tool("kompas")}
                className={`genting-btn-tactile inline-flex min-h-[36px] items-center gap-1.5 rounded-full px-3.5 py-1 text-xs font-semibold ${
                  active_evac_tool === "kompas"
                    ? "bg-[#141413] text-[#FFFFFF]"
                    : "text-[#59564F] hover:text-[#141413]"
                }`}
              >
                <CompassArrowIcon size={15} />
                <span>Kompas Offline</span>
              </button>
            </div>

            {evacuation_points.length > 0 && (
              <span className="genting-tabular rounded-full border border-[#E4E0D6] bg-[#FFFFFF] px-3 py-1 font-mono text-[11px] font-semibold text-[#59564F]">
                {evacuation_points.length} titik terdekat siap
              </span>
            )}
          </div>

          {active_evac_tool === "rute" ? (
            <GoldenTimePanel
              origin_elevation_m={origin_elevation_m}
              evacuation_points={evacuation_points}
              selected_point_id={selected_point_id}
              on_select_point={set_selected_point_id}
              hazard_type={active_hazard_type}
              embedded
            />
          ) : (
            <OfflineCompassWidget
              override_points={evacuation_points}
              override_origin={active_location}
              embedded
            />
          )}
        </section>

        {/* Accordion Teknis Tertutup Default */}
        <details className="rounded-2xl border border-[#E4E0D6] bg-[#FFFFFF] px-4 py-3 text-xs text-[#59564F]">
          <summary className="cursor-pointer select-none font-semibold text-[#141413]">
            Info Sumber &amp; Teknis
          </summary>
          <div className="mt-3 space-y-1.5 border-t border-[#E4E0D6] pt-3">
            <div>
              Sumber status bahaya resmi:{" "}
              <span className="font-medium text-[#141413]">
                {official_hazard?.source_label || "PVMBG Badan Geologi ESDM (data asli tidak dimodifikasi)"}
              </span>
            </div>
            <div>
              Sumber cuaca &amp; elevasi:{" "}
              <span className="font-medium text-[#141413]">
                {weather_context?.source_label || "Open-Meteo (terpisah dari klasifikasi KRB/ZKGT)"}
              </span>
            </div>
            <div className="genting-tabular font-mono">
              Koordinat aktif: {active_location.lat.toFixed(5)}, {active_location.lng.toFixed(5)}
            </div>
            <div>
              Status muat lokasi:{" "}
              <span className="font-mono text-[#141413]">
                {is_loading_location ? "loading" : data_origin}
              </span>
            </div>
            <div>
              Kode layer peta aktif:{" "}
              <span className="font-mono text-[#141413]">
                {active_layer_names.length > 0 ? active_layer_names.join(", ") : "-"}
              </span>
            </div>
          </div>
        </details>
      </div>

      {/* Kolom Pendamping Sticky (Status Bahaya + Cuaca + 3 Titik Keluarga) */}
      <aside className="space-y-5 lg:sticky lg:top-[84px] lg:col-span-4">
        <section className="rounded-3xl border border-[#E4E0D6] bg-[#FFFFFF] p-5 sm:p-6">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#59564F]">
              Status Bahaya
            </h2>
            <span className="rounded-full border border-[#E4E0D6] bg-[#FAF8F4] px-2.5 py-0.5 text-[11px] font-semibold text-[#59564F]">
              Resmi PVMBG
            </span>
          </div>

          <div
            className={`mt-3.5 border-l-[3px] pl-3.5 ${
              TONE_LEFT_BORDER[hazard_summary.tone] || TONE_LEFT_BORDER.neutral
            }`}
          >
            <div className="text-lg font-bold leading-snug text-[#141413]">
              {hazard_summary.headline}
            </div>
            <p className="mt-1 text-xs leading-relaxed text-[#59564F]">
              {hazard_summary.action_line}
            </p>
          </div>

          {official_hazard && (
            <details className="mt-3.5 border-t border-[#E4E0D6] pt-3 text-xs">
              <summary className="cursor-pointer select-none font-medium text-[#59564F] hover:text-[#141413]">
                Lihat rincian zona lainnya
              </summary>
              <div className="mt-2.5 space-y-2 text-[#141413]">
                {official_hazard.volcano_krb && (
                  <div className="rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] p-3">
                    <div className="font-semibold">
                      Gunungapi: {official_hazard.volcano_krb.volcano_name} (KRB-
                      {official_hazard.volcano_krb.krb_level})
                    </div>
                    <p className="mt-0.5 text-[#59564F]">
                      {official_hazard.volcano_krb.remark}
                    </p>
                  </div>
                )}
                {official_hazard.ground_movement_zkgt && (
                  <div className="rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] p-3">
                    <div className="font-semibold">
                      Gerakan Tanah: {official_hazard.ground_movement_zkgt.level}
                    </div>
                    <p className="mt-0.5 text-[#59564F]">
                      {official_hazard.ground_movement_zkgt.description}
                    </p>
                  </div>
                )}
                {official_hazard.earthquake_krb && (
                  <div className="rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] p-3">
                    <div className="font-semibold">
                      {official_hazard.earthquake_krb.class_name}
                    </div>
                    <p className="mt-0.5 text-[#59564F]">
                      {official_hazard.earthquake_krb.mmi_description}
                    </p>
                  </div>
                )}
                {official_hazard.tsunami_krb && (
                  <div className="rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] p-3">
                    <div className="font-semibold">
                      {official_hazard.tsunami_krb.class_name}
                    </div>
                    <p className="mt-0.5 text-[#59564F]">
                      {official_hazard.tsunami_krb.remark}
                    </p>
                  </div>
                )}
                {official_hazard.volcano_advisory?.remark && (
                  <div className="rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] p-3">
                    <div className="font-semibold">Informasi Tambahan</div>
                    <p className="mt-0.5 text-[#59564F]">
                      {official_hazard.volcano_advisory.remark}
                    </p>
                  </div>
                )}
              </div>
            </details>
          )}

          <div className="my-4 border-t border-[#E4E0D6]" />

          <div className="flex items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#59564F]">
              <WindDirectionIcon size={14} />
              <span>Cuaca &amp; Angin</span>
            </h3>
            <span className="text-[11px] font-medium text-[#59564F]">Terpisah</span>
          </div>

          {weather_context ? (
            <div className="mt-3 grid grid-cols-2 divide-y divide-[#E4E0D6] overflow-hidden rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="min-w-0 p-3">
                <div className="text-[11px] text-[#59564F]">Hujan</div>
                <div className="genting-tabular mt-0.5 font-mono text-sm font-bold text-[#141413]">
                  {weather_context.rain_current_mm} mm
                </div>
                <div className="genting-tabular font-mono text-[10px] text-[#59564F]">
                  24j: {weather_context.rain_24h_mm} mm
                </div>
              </div>
              <div className="min-w-0 border-l border-[#E4E0D6] p-3 sm:border-l-0">
                <div className="text-[11px] text-[#59564F]">Angin</div>
                <div className="genting-tabular mt-0.5 font-mono text-sm font-bold text-[#141413]">
                  {weather_context.wind_speed_kmh} km/j
                </div>
                <div className="text-[10px] text-[#59564F]">Kecepatan</div>
              </div>
              <div className="col-span-2 min-w-0 p-3 sm:col-span-1">
                <div className="text-[11px] text-[#59564F]">Arah Abu</div>
                <div className="mt-0.5 break-words text-sm font-bold text-[#141413]">
                  {weather_context.wind_direction_label}
                </div>
                <div className="genting-tabular font-mono text-[10px] text-[#59564F]">
                  {weather_context.wind_direction_deg}°
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-xs text-[#59564F]">Memuat data cuaca...</p>
          )}
        </section>

        {sidebar_slot}
      </aside>
    </div>
  );
}
