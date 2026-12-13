import { useState } from "react";
import { build_legend_graphic_url } from "./wms_layers_config.js";
import {
  LayerStackIcon,
  WindDirectionIcon
} from "../../shared_ui/design_system/index.js";

const HUMAN_LAYER_TITLES = {
  krb_gunungapi: "Kawasan Rawan Gunungapi",
  ga_rek: "Zona Rekomendasi Gunungapi",
  zkgt_indonesia: "Kerentanan Gerakan Tanah",
  krb_gempa: "Kawasan Rawan Gempabumi",
  krb_tsunami: "Kawasan Rawan Tsunami",
  potensi_tsunami: "Potensi Tsunami",
  prakiraan_bulanan: "Prakiraan Gerakan Tanah"
};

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
  on_close = null
}) {
  const [active_section, set_active_section] = useState("layers");
  const [failed_legends, set_failed_legends] = useState({});

  const active_layers = wms_catalog.filter((item) =>
    active_wms_ids.includes(item.layer_id)
  );

  return (
    <div className="space-y-3 rounded-2xl border border-[#DFD7C8] bg-[#FCF9F2] p-4 text-xs text-[#141413] shadow-xl">
      <div className="flex items-center justify-between gap-2 border-b border-[#DFD7C8] pb-2.5">
        <div className="min-w-0">
          <h3 className="inline-flex items-center gap-1.5 text-sm font-bold text-[#141413]">
            <LayerStackIcon size={15} />
            <span>Layer &amp; Legenda Peta</span>
          </h3>
          <p className="text-[11px] text-[#59564F]">
            Atur peta bahaya resmi dan keterangan warna.
          </p>
        </div>
        {on_close ? (
          <button
            type="button"
            onClick={on_close}
            className="genting-btn-tactile min-h-[34px] shrink-0 rounded-full border border-[#DFD7C8] bg-[#F4EFE4] px-3 py-1 text-xs font-semibold text-[#141413] hover:bg-[#EAE2D3]"
          >
            Tutup
          </button>
        ) : null}
      </div>

      {/* Switcher Layer vs Legenda agar nyaman di layar HP 360px */}
      <div
        role="tablist"
        aria-label="Bagian kontrol peta"
        className="grid grid-cols-2 gap-1 rounded-full border border-[#DFD7C8] bg-[#F4EFE4] p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={active_section === "layers"}
          onClick={() => set_active_section("layers")}
          className={`min-h-[34px] rounded-full px-2 py-1 text-xs font-semibold transition-colors ${
            active_section === "layers"
              ? "bg-[#141413] text-[#FFFFFF] shadow-sm"
              : "text-[#59564F] hover:text-[#141413]"
          }`}
        >
          Layer ({active_layers.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={active_section === "legend"}
          onClick={() => set_active_section("legend")}
          className={`min-h-[34px] rounded-full px-2 py-1 text-xs font-semibold transition-colors ${
            active_section === "legend"
              ? "bg-[#141413] text-[#FFFFFF] shadow-sm"
              : "text-[#59564F] hover:text-[#141413]"
          }`}
        >
          Legenda ({active_layers.length})
        </button>
      </div>

      {active_section === "layers" ? (
        <div className="space-y-2.5">
          <div className="space-y-1.5">
            {wms_catalog.map((layer_item) => {
              const is_checked = active_wms_ids.includes(layer_item.layer_id);
              const clean_title =
                HUMAN_LAYER_TITLES[layer_item.layer_id] || layer_item.title;
              return (
                <label
                  key={layer_item.layer_id}
                  className={`flex min-h-[40px] cursor-pointer items-start gap-2.5 rounded-2xl border px-3 py-2 transition-colors ${
                    is_checked
                      ? "border-[#141413] bg-[#F4EFE4]"
                      : "border-[#DFD7C8] bg-[#FCF9F2] hover:bg-[#F4EFE4]"
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={is_checked}
                    onChange={() => on_toggle_wms_layer(layer_item.layer_id)}
                    className="mt-0.5 h-4 w-4 shrink-0 accent-[#141413]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="font-semibold leading-snug text-[#141413]">
                      {clean_title}
                    </div>
                    {layer_item.is_monthly_forecast && is_checked && (
                      <div
                        className="mt-2 flex flex-wrap items-center gap-1.5"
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
                          className="rounded-xl border border-[#DFD7C8] bg-[#FCF9F2] px-2 py-1 text-[11px] text-[#141413]"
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
                          className="genting-tabular w-16 rounded-xl border border-[#DFD7C8] bg-[#FCF9F2] px-2 py-1 font-mono text-[11px] text-[#141413]"
                        />
                      </div>
                    )}
                  </div>
                </label>
              );
            })}
          </div>

          <div className="border-t border-[#DFD7C8] pt-2.5">
            <label className="flex min-h-[44px] cursor-pointer items-center justify-between gap-2 rounded-2xl border border-[#DFD7C8] bg-[#FCF9F2] px-3 py-2 hover:bg-[#F4EFE4]">
              <div className="min-w-0 flex-1">
                <div className="inline-flex items-center gap-1.5 font-semibold text-[#141413]">
                  <WindDirectionIcon size={13} className="shrink-0 text-[#59564F]" />
                  <span>Arah Angin &amp; Sebaran Abu</span>
                </div>
                <div className="text-[11px] text-[#59564F]">
                  Data cuaca terpisah dari peta bahaya resmi
                </div>
              </div>
              <input
                type="checkbox"
                checked={show_wind_sector}
                onChange={(event) => on_toggle_wind_sector(event.target.checked)}
                className="h-4 w-4 shrink-0 accent-[#141413]"
              />
            </label>
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          {!is_online ? (
            <p className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-2.5 text-[11px] text-[#59564F]">
              Legenda peta hanya tersedia saat terhubung internet.
            </p>
          ) : active_layers.length === 0 ? (
            <p className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-2.5 text-[11px] text-[#59564F]">
              Aktifkan minimal satu layer bahaya pada tab Layer untuk menampilkan legenda.
            </p>
          ) : (
            active_layers.map((layer_item) => {
              const legend_url = build_legend_graphic_url(layer_item.layer_name);
              const is_failed = Boolean(failed_legends[layer_item.layer_name]);
              const clean_title =
                HUMAN_LAYER_TITLES[layer_item.layer_id] || layer_item.title;
              return (
                <div
                  key={layer_item.layer_name}
                  className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-2.5"
                >
                  <div className="text-[11px] font-semibold text-[#141413]">
                    {clean_title}
                  </div>
                  {is_failed ? (
                    <div className="mt-1 text-[11px] text-[#59564F]">
                      Legenda sedang tidak tersedia saat ini.
                    </div>
                  ) : (
                    <img
                      src={legend_url}
                      alt={`Legenda ${clean_title}`}
                      loading="lazy"
                      onError={() =>
                        set_failed_legends((prev) => ({
                          ...prev,
                          [layer_item.layer_name]: true
                        }))
                      }
                      className="mt-1.5 max-h-36 max-w-full rounded-xl border border-[#DFD7C8] bg-[#FFFFFF] p-1"
                    />
                  )}
                </div>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}
