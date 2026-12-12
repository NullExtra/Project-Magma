import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  download_and_save_offline_pack,
  get_latest_offline_pack,
  OfflineCompassWidget,
  use_wifi_auto_sync
} from "../offline_engine/index.js";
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
  label: "Cangkringan, Sleman (Lereng Merapi)"
};

export default function MapViewPanel() {
  const map_container_ref = useRef(null);
  const now_date = new Date();

  const { is_online, latest_pack } = use_wifi_auto_sync();

  const [active_location, set_active_location] = useState(DEFAULT_LOCATION);
  const [forecast_year, set_forecast_year] = useState(now_date.getFullYear());
  const [forecast_month, set_forecast_month] = useState(now_date.getMonth() + 1);
  const [active_wms_ids, set_active_wms_ids] = useState(["krb_gunungapi"]);
  const [show_wind_sector, set_show_wind_sector] = useState(true);

  const [search_input, set_search_input] = useState("");
  const [search_results, set_search_results] = useState([]);
  const [search_message, set_search_message] = useState("");
  const [is_searching, set_is_searching] = useState(false);

  const [gps_feedback, set_gps_feedback] = useState("");
  const [location_risk, set_location_risk] = useState(null);
  const [evacuation_data, set_evacuation_data] = useState(null);
  const [selected_point_id, set_selected_point_id] = useState(null);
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

  // Muat paket offline tersimpan jika aplikasi dibuka saat offline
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
      label: `Titik Peta (${picked_coords.lat.toFixed(4)}, ${picked_coords.lng.toFixed(4)})`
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

  // Pencarian alamat hanya saat tombol diklik atau Enter (bukan fetch tiap ketikan)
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
    set_search_message(`Peta dipindahkan ke: ${item.label || item.display_name}`);
  };

  const handle_use_gps_location = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      set_gps_feedback("Browser ini tidak mendukung GPS Geolocation.");
      return;
    }

    set_gps_feedback("Mencari koordinat GPS perangkat...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = Number(position.coords.latitude.toFixed(5));
        const lng = Number(position.coords.longitude.toFixed(5));
        set_active_location({
          lat,
          lng,
          label: `Lokasi GPS Saya (${lat.toFixed(4)}, ${lng.toFixed(4)})`
        });
        set_gps_feedback(`GPS terkunci (±${Math.round(position.coords.accuracy || 0)} m).`);
      },
      () => {
        set_gps_feedback(
          "Izin GPS ditolak atau sinyal tidak tersedia. Anda dapat klik peta atau cari alamat."
        );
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
      const size_kb = ((saved.size_bytes || 0) / 1024).toFixed(1);
      set_save_pack_feedback(
        `Wilayah "${saved.label}" diamankan offline (${size_kb} KB < 2 MB, ${saved.evacuation_points.length} rute evakuasi tersimpan di IndexedDB).`
      );
    } catch (error) {
      set_save_pack_feedback(
        error.message === "OFFLINE_CANNOT_DOWNLOAD_NEW_PACK"
          ? "Sedang offline: tidak dapat mengunduh paket baru. Menggunakan paket yang sudah tersimpan."
          : `Gagal menyimpan paket offline: ${error.message}`
      );
    } finally {
      set_is_saving_pack(false);
    }
  };

  const official_hazard = location_risk?.official_hazard || null;
  const weather_context = location_risk?.weather_context || null;
  const active_hazard_type = official_hazard?.tsunami_krb ? "tsunami" : "volcano";

  return (
    <div className="space-y-4">
      {/* Bar Kontrol Lokasi, Pencarian Nominatim, GPS, & Amankan Wilayah Offline */}
      <section className="rounded-lg border border-slate-300 bg-white p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Peta Multi-Bahaya PVMBG &amp; Golden Time
            </h2>
            <p className="text-xs text-slate-600">
              Lokasi aktif: <strong>{active_location.label}</strong> (
              {active_location.lat.toFixed(4)}, {active_location.lng.toFixed(4)} |{" "}
              {origin_elevation_m} mdpl)
            </p>
          </div>

          <button
            type="button"
            onClick={handle_save_offline_pack}
            disabled={is_saving_pack || !is_online}
            className="rounded-md bg-emerald-800 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-900 disabled:cursor-not-allowed disabled:bg-slate-400"
          >
            {is_saving_pack
              ? "Menyimpan Paket (< 2 MB)..."
              : "Amankan Wilayah Ini (Offline)"}
          </button>
        </div>

        {save_pack_feedback && (
          <div className="mt-2 rounded border border-emerald-700 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-950">
            {save_pack_feedback}
          </div>
        )}

        {/* Pencarian alamat awam (dipicu tombol / Enter) + tombol GPS */}
        <form onSubmit={handle_search_submit} className="mt-3 flex flex-wrap gap-2">
          <input
            type="text"
            value={search_input}
            onChange={(event) => set_search_input(event.target.value)}
            placeholder="Cari desa/kecamatan/kota (mis. Cangkringan, Padang, Lumajang)..."
            aria-label="Cari alamat atau wilayah"
            className="min-w-[200px] flex-1 rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-xs text-slate-900 focus:border-slate-900 focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            disabled={is_searching}
            className="rounded-md bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {is_searching ? "Mencari..." : "Cari Alamat"}
          </button>
          <button
            type="button"
            onClick={handle_use_gps_location}
            className="rounded-md border border-slate-400 bg-white px-3 py-2 text-xs font-semibold text-slate-900 hover:bg-slate-100"
          >
            Lokasi Saya (GPS)
          </button>
        </form>

        {gps_feedback && (
          <p className="mt-1.5 text-xs text-slate-700">{gps_feedback}</p>
        )}

        {search_message && (
          <p className="mt-1.5 text-xs text-slate-700">{search_message}</p>
        )}

        {search_results.length > 0 && (
          <ul className="mt-2 divide-y divide-slate-200 rounded-md border border-slate-300 bg-slate-50">
            {search_results.map((item, idx) => (
              <li key={`${item.lat}_${item.lng}_${idx}`}>
                <button
                  type="button"
                  onClick={() => handle_select_search_result(item)}
                  className="w-full px-3 py-2 text-left text-xs text-slate-900 hover:bg-slate-200"
                >
                  <div className="font-semibold">{item.display_name}</div>
                  <div className="font-mono text-[10px] text-slate-600">
                    {item.lat.toFixed(4)}, {item.lng.toFixed(4)}
                  </div>
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Banner Mode Offline */}
        {!is_online && (
          <div className="mt-3 rounded-md border border-amber-700 bg-amber-50 p-2.5 text-xs text-amber-950">
            <strong>Mode Offline Aktif:</strong> Tile peta WMS tidak disimpan/di-scrape
            demi kepatuhan Fair Use PVMBG. Rute vektor GeoJSON, titik aman, dan Kompas GPS
            Offline tetap berjalan dari IndexedDB
            {latest_pack ? ` (${latest_pack.label})` : ""}.
          </div>
        )}

        {/* Kanvas Peta Leaflet Vanilla */}
        <div className="relative mt-3 overflow-hidden rounded-md border border-slate-300">
          <div
            ref={map_container_ref}
            className="h-[380px] w-full bg-slate-200 sm:h-[430px]"
            aria-label="Peta interaktif Leaflet multi-bahaya PVMBG"
          />
        </div>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-600">
          <span>
            Sumber data lokasi:{" "}
            <strong>
              {is_loading_location ? "Memuat..." : data_origin}
            </strong>
          </span>
          <span>
            Klik titik pada peta untuk memeriksa risiko lokasi &amp; GetFeatureInfo (debounce 600ms).
          </span>
        </div>
      </section>

      {/* Pemisahan Tegas: Data Resmi PVMBG vs Konteks Cuaca Open-Meteo */}
      <div className="grid gap-4 md:grid-cols-2">
        <section className="rounded-lg border border-slate-300 bg-white p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">
              Status Bahaya Resmi PVMBG
            </h3>
            <span className="rounded bg-slate-900 px-2 py-0.5 text-[10px] font-bold text-white">
              TIDAK DIMODIFIKASI
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-slate-600">
            {official_hazard?.source_label || "Data Resmi PVMBG (Tidak Dimodifikasi)"}
          </p>

          {official_hazard ? (
            <div className="mt-3 space-y-2">
              {official_hazard.volcano_krb && (
                <div className="rounded border border-red-300 bg-red-50 p-2">
                  <div className="font-bold text-red-950">
                    KRB Gunungapi: {official_hazard.volcano_krb.volcano_name} (KRB-
                    {official_hazard.volcano_krb.krb_level})
                  </div>
                  <p className="mt-0.5 text-red-900">
                    {official_hazard.volcano_krb.remark}
                  </p>
                </div>
              )}

              {official_hazard.volcano_advisory &&
                (official_hazard.volcano_advisory.is_provisional ||
                  official_hazard.volcano_advisory.remark) && (
                  <div className="rounded border border-amber-500 bg-amber-50 p-2">
                    <div className="font-bold text-amber-950">
                      {official_hazard.volcano_advisory.disclaimer_label ||
                        "Pemodelan / Prakiraan Awal (Bukan Zona KRB Resmi)"}
                    </div>
                    <p className="mt-0.5 text-amber-900">
                      {official_hazard.volcano_advisory.remark}
                    </p>
                  </div>
                )}

              {official_hazard.ground_movement_zkgt && (
                <div className="rounded border border-slate-200 bg-slate-50 p-2">
                  <div className="font-bold text-slate-900">
                    ZKGT Gerakan Tanah: {official_hazard.ground_movement_zkgt.level} (Zona{" "}
                    {official_hazard.ground_movement_zkgt.zone_name})
                  </div>
                  <p className="mt-0.5 text-slate-700">
                    {official_hazard.ground_movement_zkgt.description}
                  </p>
                </div>
              )}

              {official_hazard.earthquake_krb && (
                <div className="rounded border border-slate-200 bg-slate-50 p-2">
                  <div className="font-bold text-slate-900">
                    {official_hazard.earthquake_krb.class_name}
                  </div>
                  <p className="mt-0.5 text-slate-700">
                    {official_hazard.earthquake_krb.mmi_description}
                  </p>
                </div>
              )}

              {official_hazard.tsunami_krb && (
                <div className="rounded border border-blue-300 bg-blue-50 p-2">
                  <div className="font-bold text-blue-950">
                    {official_hazard.tsunami_krb.class_name}
                  </div>
                  <p className="mt-0.5 text-blue-900">
                    {official_hazard.tsunami_krb.remark}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <p className="mt-2 text-slate-600">Memuat status bahaya resmi...</p>
          )}
        </section>

        <section className="rounded-lg border border-orange-300 bg-white p-4 text-xs">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-orange-950">
              Konteks Cuaca &amp; Arah Angin Abu
            </h3>
            <span className="rounded bg-orange-700 px-2 py-0.5 text-[10px] font-bold text-white">
              OPEN-METEO (TERPISAH)
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-orange-900">
            {weather_context?.source_label ||
              "Konteks Cuaca Open-Meteo (Terpisah dari Zona KRB/ZKGT)"}
          </p>

          {weather_context ? (
            <div className="mt-3 grid grid-cols-2 gap-2">
              <div className="rounded border border-orange-200 bg-orange-50 p-2">
                <div className="text-[11px] text-orange-900">Hujan Saat Ini</div>
                <div className="text-base font-extrabold text-orange-950">
                  {weather_context.rain_current_mm} mm
                </div>
              </div>
              <div className="rounded border border-orange-200 bg-orange-50 p-2">
                <div className="text-[11px] text-orange-900">Akumulasi 24j / 72j</div>
                <div className="text-base font-extrabold text-orange-950">
                  {weather_context.rain_24h_mm} / {weather_context.rain_72h_mm} mm
                </div>
              </div>
              <div className="rounded border border-orange-200 bg-orange-50 p-2">
                <div className="text-[11px] text-orange-900">Kecepatan Angin</div>
                <div className="text-base font-extrabold text-orange-950">
                  {weather_context.wind_speed_kmh} km/jam
                </div>
              </div>
              <div className="rounded border border-orange-200 bg-orange-50 p-2">
                <div className="text-[11px] text-orange-900">Arah Sebaran Abu</div>
                <div className="text-xs font-extrabold text-orange-950">
                  {weather_context.wind_direction_label} ({weather_context.wind_direction_deg}°)
                </div>
              </div>
            </div>
          ) : (
            <p className="mt-2 text-slate-600">Memuat konteks cuaca...</p>
          )}
        </section>
      </div>

      {/* Kontrol 7 Layer WMS + Legenda + GetFeatureInfo */}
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
        feature_info_loading={feature_info_loading}
        feature_info_result={feature_info_result}
      />

      {/* Golden Time Evakuasi & Verifikasi Elevasi */}
      <GoldenTimePanel
        origin_elevation_m={origin_elevation_m}
        evacuation_points={evacuation_points}
        selected_point_id={selected_point_id}
        on_select_point={set_selected_point_id}
        hazard_type={active_hazard_type}
      />

      {/* Kompas GPS Offline dari IndexedDB */}
      <OfflineCompassWidget
        override_points={evacuation_points}
        override_origin={active_location}
      />
    </div>
  );
}
