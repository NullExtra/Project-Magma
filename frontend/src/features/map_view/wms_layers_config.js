export const WMS_BASE_URL =
  import.meta.env?.VITE_WMS_BASE_URL ||
  "https://vsi.esdm.go.id/data/api/public/geohazard/map-layer/wms";

export const OSM_TILE_URL = "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png";

export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap</a> contributors (ODbL) | Data Geologi: PVMBG Badan Geologi ESDM';

export const WMS_DEFAULT_OPTIONS = {
  styles: "",
  format: "image/png",
  transparent: true,
  version: "1.1.1",
  tiled: true,
  opacity: 0.72,
  attribution: "PVMBG - Badan Geologi ESDM"
};

export function get_monthly_forecast_layer_name(year_num, month_num) {
  const now_date = new Date();
  const safe_year = Number(year_num) || now_date.getFullYear();
  const safe_month = Math.min(12, Math.max(1, Number(month_num) || now_date.getMonth() + 1));
  return `pmbgi:prakiraan_${safe_year}_${safe_month}`;
}

export function build_wms_layers_catalog(year_num, month_num) {
  const forecast_layer = get_monthly_forecast_layer_name(year_num, month_num);
  return [
    {
      layer_id: "krb_gunungapi",
      layer_name: "pmbgi:KRB_GA_2023_KSP",
      title: "KRB Gunungapi",
      description: "Kawasan Rawan Bencana Gunungapi resmi PVMBG",
      default_active: true
    },
    {
      layer_id: "ga_rek",
      layer_name: "pmbgi:ga_rek",
      title: "Zona Rekomendasi Gunungapi",
      description: "Peta zona rekomendasi resmi sekitar gunung api",
      default_active: false
    },
    {
      layer_id: "zkgt_indonesia",
      layer_name: "pmbgi:zkgt_indonesia",
      title: "ZKGT Gerakan Tanah",
      description: "Zona Kerentanan Gerakan Tanah Indonesia (Longsor)",
      default_active: false
    },
    {
      layer_id: "krb_gempa",
      layer_name: "pmbgi:krb_gempa_bumi_indonesia",
      title: "KRB Gempabumi",
      description: "Kawasan Rawan Bencana Gempabumi Indonesia",
      default_active: false
    },
    {
      layer_id: "krb_tsunami",
      layer_name: "pmbgi:krb_tsunami_indonesia",
      title: "KRB Tsunami",
      description: "Kawasan Rawan Bencana Tsunami Indonesia",
      default_active: false
    },
    {
      layer_id: "potensi_tsunami",
      layer_name: "pmbgi:peta_potensi_tsunami_indonesia",
      title: "Peta Potensi Tsunami",
      description: "Overlay resmi peta potensi tsunami Indonesia",
      default_active: false
    },
    {
      layer_id: "prakiraan_bulanan",
      layer_name: forecast_layer,
      title: "Prakiraan Gerakan Tanah Bulanan",
      description: `Layer bulanan resmi (${forecast_layer})`,
      default_active: false,
      is_monthly_forecast: true
    }
  ];
}

export function build_legend_graphic_url(layer_name) {
  const params = new URLSearchParams({
    service: "WMS",
    version: "1.1.1",
    request: "GetLegendGraphic",
    layer: layer_name,
    format: "image/png"
  });
  return `${WMS_BASE_URL}?${params.toString()}`;
}
