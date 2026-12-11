import { useState } from "react";
import { build_legend_graphic_url } from "./wms_layers_config.js";

export default function WmsLayerControlPanel({
  wms_catalog,
  active_wms_ids,
  on_toggle_wms_layer,
  forecast_year,
  forecast_month,
  on_change_forecast_period,
  show_wind_sector,
  on_toggle_wind_sector,
  is_online,
  feature_info_loading,
  feature_info_result
}) {
  const [failed_legends, set_failed_legends] = useState({});

  const active_layers = wms_catalog.filter((item) =>
    active_wms_ids.includes(item.layer_id)
  );

  return (
    <div className="space-y-3 rounded-lg border border-slate-300 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-sm font-bold text-slate-900">
            Kontrol 7 Layer Resmi WMS PVMBG (pmbgi:*)
          </h3>
          <p className="text-xs text-slate-600">
            Langsung ke WMS resmi PVMBG (v1.1.1, tiled, transparan). Tanpa scraping tile offline.
          </p>
        </div>
        <span
          className={`rounded px-2 py-0.5 text-xs font-semibold ${
            is_online
              ? "bg-emerald-100 text-emerald-900"
              : "bg-amber-100 text-amber-950"
          }`}
        >
          {is_online ? "WMS Online Aktif" : "Offline: WMS Ditangguhkan"}
        </span>
      </div>

      {/* Checklist 7 layer resmi pmbgi:* */}
      <div className="grid gap-2 sm:grid-cols-2">
        {wms_catalog.map((layer_item) => {
          const is_checked = active_wms_ids.includes(layer_item.layer_id);
          return (
            <label
              key={layer_item.layer_id}
              className={`flex cursor-pointer items-start gap-2 rounded border p-2 text-xs ${
                is_checked
                  ? "border-slate-900 bg-slate-100"
                  : "border-slate-200 bg-white hover:bg-slate-50"
              }`}
            >
              <input
                type="checkbox"
                checked={is_checked}
                onChange={() => on_toggle_wms_layer(layer_item.layer_id)}
                className="mt-0.5 h-4 w-4 accent-slate-900"
              />
              <div className="min-w-0 flex-1">
                <div className="font-bold text-slate-900">{layer_item.title}</div>
                <div className="truncate font-mono text-[10px] text-slate-600">
                  {layer_item.layer_name}
                </div>
                {layer_item.is_monthly_forecast && (
                  <div
                    className="mt-1.5 flex items-center gap-1.5"
                    onClick={(event) => event.preventDefault()}
                  >
                    <select
                      aria-label="Bulan prakiraan gerakan tanah"
                      value={forecast_month}
                      onChange={(event) =>
                        on_change_forecast_period(
                          forecast_year,
                          Number(event.target.value)
                        )
                      }
                      className="rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px]"
                    >
                      {[1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((month_num) => (
                        <option key={month_num} value={month_num}>
                          Bulan {month_num}
                        </option>
                      ))}
                    </select>
                    <input
                      aria-label="Tahun prakiraan gerakan tanah"
                      type="number"
                      min="2020"
                      max="2030"
                      value={forecast_year}
                      onChange={(event) =>
                        on_change_forecast_period(
                          Number(event.target.value),
                          forecast_month
                        )
                      }
                      className="w-16 rounded border border-slate-300 bg-white px-1.5 py-0.5 text-[11px]"
                    />
                  </div>
                )}
              </div>
            </label>
          );
        })}
      </div>

      {/* Sakelar terpisah untuk Sektor Arah Angin Open-Meteo */}
      <div className="rounded border border-orange-300 bg-orange-50 p-2.5 text-xs">
        <label className="flex cursor-pointer items-center justify-between gap-2">
          <div>
            <div className="font-bold text-orange-950">
              Overlay Sektor Arah Angin Abu Vulkanik (Open-Meteo)
            </div>
            <div className="text-[11px] text-orange-900">
              Konteks cuaca tambahan — terpisah tegas dari layer resmi KRB/ZKGT PVMBG di atas.
            </div>
          </div>
          <input
            type="checkbox"
            checked={show_wind_sector}
            onChange={(event) => on_toggle_wind_sector(event.target.checked)}
            className="h-4 w-4 accent-orange-700"
          />
        </label>
      </div>

      {/* Legenda GetLegendGraphic */}
      <div className="border-t border-slate-200 pt-3">
        <div className="text-xs font-bold text-slate-900">
          Legenda Resmi Layer Aktif (GetLegendGraphic)
        </div>
        {!is_online ? (
          <p className="mt-1 text-xs text-amber-900">
            Mode offline: gambar legenda WMS tidak diambil agar patuh larangan scraping tile.
          </p>
        ) : active_layers.length === 0 ? (
          <p className="mt-1 text-xs text-slate-600">
            Centang minimal satu layer WMS di atas untuk menampilkan legenda resmi PVMBG.
          </p>
        ) : (
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            {active_layers.map((layer_item) => {
              const legend_url = build_legend_graphic_url(layer_item.layer_name);
              const is_failed = Boolean(failed_legends[layer_item.layer_name]);
              return (
                <div
                  key={layer_item.layer_name}
                  className="rounded border border-slate-200 bg-slate-50 p-2"
                >
                  <div className="text-[11px] font-bold text-slate-900">
                    {layer_item.title}
                  </div>
                  {is_failed ? (
                    <div className="mt-1 text-[11px] text-slate-600">
                      Gambar legenda sedang tidak tersedia dari server WMS.
                    </div>
                  ) : (
                    <img
                      src={legend_url}
                      alt={`Legenda resmi ${layer_item.title}`}
                      loading="lazy"
                      onError={() =>
                        set_failed_legends((prev) => ({
                          ...prev,
                          [layer_item.layer_name]: true
                        }))
                      }
                      className="mt-1.5 max-h-36 max-w-full rounded border border-slate-200 bg-white p-1"
                    />
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Hasil Klik Peta GetFeatureInfo (debounced + cached) */}
      <div className="border-t border-slate-200 pt-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-900">
            Inspeksi Titik Peta (GetFeatureInfo — Debounce 600ms + Cache Memori)
          </span>
          {feature_info_result?.from_memory_cache && (
            <span className="rounded bg-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-800">
              Dari Cache Memori
            </span>
          )}
        </div>

        {feature_info_loading ? (
          <p className="mt-1 text-xs text-slate-600">
            Mengambil atribut poligon resmi PVMBG pada titik yang diklik...
          </p>
        ) : !feature_info_result ? (
          <p className="mt-1 text-xs text-slate-600">
            Klik titik mana pun di peta untuk memeriksa koordinat &amp; atribut layer WMS aktif.
          </p>
        ) : (
          <div className="mt-1.5 rounded border border-slate-200 bg-slate-50 p-2.5 text-xs">
            <div className="font-mono text-[11px] text-slate-700">
              Layer: {feature_info_result.layer_name} | Titik:{" "}
              {Number(feature_info_result.lat).toFixed(4)},{" "}
              {Number(feature_info_result.lng).toFixed(4)}
            </div>
            <p className="mt-1 text-slate-800">{feature_info_result.message_id}</p>

            {Array.isArray(feature_info_result.features) &&
              feature_info_result.features.length > 0 && (
                <div className="mt-2 space-y-1.5">
                  {feature_info_result.features.map((feat, idx) => (
                    <div
                      key={`${feat.id}_${idx}`}
                      className="rounded border border-slate-200 bg-white p-2 text-[11px]"
                    >
                      {Object.entries(feat.properties || {})
                        .slice(0, 6)
                        .map(([prop_key, prop_val]) => (
                          <div key={prop_key}>
                            <span className="font-semibold text-slate-700">
                              {prop_key}:
                            </span>{" "}
                            <span className="text-slate-900">
                              {String(prop_val ?? "-")}
                            </span>
                          </div>
                        ))}
                    </div>
                  ))}
                </div>
              )}

            {feature_info_result.sanitized_html && (
              <div
                className="mt-2 max-h-32 overflow-auto rounded border border-slate-200 bg-white p-2 text-[11px]"
                dangerouslySetInnerHTML={{
                  __html: feature_info_result.sanitized_html
                }}
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
