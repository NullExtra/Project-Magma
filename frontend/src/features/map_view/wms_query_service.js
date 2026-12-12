import L from "leaflet";
import DOMPurify from "dompurify";
import { WMS_BASE_URL } from "./wms_layers_config.js";

export const GET_FEATURE_INFO_DEBOUNCE_MS = 600;
const FEATURE_INFO_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_FEATURE_CACHE_ENTRIES = 100;

const feature_info_memory_cache = new Map();

function build_cache_key(layer_name, lat, lng) {
  return `${layer_name}:${Number(lat).toFixed(4)}:${Number(lng).toFixed(4)}`;
}

function get_cached_feature_info(cache_key) {
  const entry = feature_info_memory_cache.get(cache_key);
  if (!entry) {
    return null;
  }
  if (Date.now() - entry.cached_at_epoch > FEATURE_INFO_CACHE_TTL_MS) {
    feature_info_memory_cache.delete(cache_key);
    return null;
  }
  return entry.data;
}

function set_cached_feature_info(cache_key, data) {
  if (feature_info_memory_cache.size >= MAX_FEATURE_CACHE_ENTRIES) {
    const oldest_key = feature_info_memory_cache.keys().next().value;
    if (oldest_key) {
      feature_info_memory_cache.delete(oldest_key);
    }
  }
  feature_info_memory_cache.set(cache_key, {
    cached_at_epoch: Date.now(),
    data
  });
}

export function build_feature_info_url(map_instance, latlng, layer_name) {
  const size = map_instance.getSize();
  const bounds = map_instance.getBounds();
  const sw_mercator = L.CRS.EPSG3857.project(bounds.getSouthWest());
  const ne_mercator = L.CRS.EPSG3857.project(bounds.getNorthEast());
  const click_point = map_instance.latLngToContainerPoint(latlng);

  const bbox = [
    sw_mercator.x.toFixed(2),
    sw_mercator.y.toFixed(2),
    ne_mercator.x.toFixed(2),
    ne_mercator.y.toFixed(2)
  ].join(",");

  const params = new URLSearchParams({
    service: "WMS",
    version: "1.1.1",
    request: "GetFeatureInfo",
    layers: layer_name,
    query_layers: layer_name,
    styles: "",
    bbox,
    srs: "EPSG:3857",
    width: String(Math.max(1, Math.round(size.x))),
    height: String(Math.max(1, Math.round(size.y))),
    x: String(Math.max(0, Math.round(click_point.x))),
    y: String(Math.max(0, Math.round(click_point.y))),
    info_format: "application/json",
    feature_count: "5"
  });

  return `${WMS_BASE_URL}?${params.toString()}`;
}

export async function query_wms_feature_info(
  map_instance,
  latlng,
  layer_name,
  signal = undefined
) {
  if (!map_instance || !latlng || !layer_name) {
    return null;
  }

  const cache_key = build_cache_key(layer_name, latlng.lat, latlng.lng);
  const cached_result = get_cached_feature_info(cache_key);
  if (cached_result) {
    return {
      ...cached_result,
      from_memory_cache: true
    };
  }

  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      layer_name,
      lat: latlng.lat,
      lng: latlng.lng,
      status: "offline",
      features: [],
      sanitized_html: "",
      message_id:
        "Mode offline: GetFeatureInfo WMS tidak dipanggil. Gunakan ringkasan paket offline.",
      from_memory_cache: false
    };
  }

  const request_url = build_feature_info_url(map_instance, latlng, layer_name);

  try {
    const response = await fetch(request_url, {
      method: "GET",
      signal
    });

    if (!response.ok) {
      throw new Error(`HTTP_${response.status}`);
    }

    const content_type = response.headers.get("content-type") || "";
    let parsed_result;

    if (content_type.includes("application/json")) {
      const json_body = await response.json();
      const features = Array.isArray(json_body.features)
        ? json_body.features.map((feat) => ({
            id: feat.id || "",
            properties: feat.properties || {}
          }))
        : [];
      parsed_result = {
        layer_name,
        lat: latlng.lat,
        lng: latlng.lng,
        status: features.length > 0 ? "ok" : "empty",
        features,
        sanitized_html: "",
        message_id:
          features.length > 0
            ? `Ditemukan ${features.length} atribut zona pada layer ${layer_name}.`
            : `Tidak ada poligon bahaya pada titik ini untuk layer ${layer_name}.`,
        from_memory_cache: false
      };
    } else {
      const raw_text = await response.text();
      const sanitized_html = DOMPurify.sanitize(raw_text);
      parsed_result = {
        layer_name,
        lat: latlng.lat,
        lng: latlng.lng,
        status: sanitized_html.trim() ? "ok_html" : "empty",
        features: [],
        sanitized_html,
        message_id: `Respons atribut layer ${layer_name} diterima.`,
        from_memory_cache: false
      };
    }

    set_cached_feature_info(cache_key, parsed_result);
    return parsed_result;
  } catch (error) {
    if (error?.name === "AbortError") {
      return null;
    }
    return {
      layer_name,
      lat: latlng.lat,
      lng: latlng.lng,
      status: "unavailable",
      features: [],
      sanitized_html: "",
      message_id:
        "Atribut poligon WMS langsung belum dapat diakses dari browser (CORS/jaringan). Ringkasan risiko resmi tetap tersedia pada panel status lokasi.",
      from_memory_cache: false
    };
  }
}
