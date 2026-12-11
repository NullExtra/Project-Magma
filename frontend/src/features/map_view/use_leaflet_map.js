import { useEffect, useRef } from "react";
import L from "leaflet";
import {
  OSM_ATTRIBUTION,
  OSM_TILE_URL,
  WMS_BASE_URL,
  WMS_DEFAULT_OPTIONS
} from "./wms_layers_config.js";
import {
  GET_FEATURE_INFO_DEBOUNCE_MS,
  query_wms_feature_info
} from "./wms_query_service.js";
import { build_wind_ash_sector_polygon } from "./golden_time_utils.js";

function escape_html_text(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function create_svg_div_icon(kind, is_selected = false) {
  if (kind === "origin") {
    return L.divIcon({
      className: "genting_marker_origin",
      html: `<svg width="28" height="28" viewBox="0 0 28 28" xmlns="http://www.w3.org/2000/svg">
        <circle cx="14" cy="14" r="11" fill="#0F172A" stroke="#FFFFFF" stroke-width="3"/>
        <circle cx="14" cy="14" r="4" fill="#F97316"/>
      </svg>`,
      iconSize: [28, 28],
      iconAnchor: [14, 14]
    });
  }

  if (kind === "health_facility") {
    const fill_color = is_selected ? "#B91C1C" : "#DC2626";
    return L.divIcon({
      className: "genting_marker_health",
      html: `<svg width="30" height="30" viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg">
        <rect x="2" y="2" width="26" height="26" rx="6" fill="${fill_color}" stroke="#FFFFFF" stroke-width="2.5"/>
        <path d="M12 8H18V12H22V18H18V22H12V18H8V12H12V8Z" fill="#FFFFFF"/>
      </svg>`,
      iconSize: [30, 30],
      iconAnchor: [15, 15]
    });
  }

  const safe_fill = is_selected ? "#047857" : "#0F766E";
  return L.divIcon({
    className: "genting_marker_safe",
    html: `<svg width="30" height="30" viewBox="0 0 30 30" xmlns="http://www.w3.org/2000/svg">
      <circle cx="15" cy="15" r="12" fill="${safe_fill}" stroke="#FFFFFF" stroke-width="2.5"/>
      <path d="M9 15.5L13.2 19.5L21 11.5" fill="none" stroke="#FFFFFF" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15]
  });
}

export function use_leaflet_map({
  map_container_ref,
  center_coords,
  wms_catalog,
  active_wms_ids,
  is_online,
  evacuation_points,
  selected_point_id,
  on_select_point,
  weather_context,
  show_wind_sector,
  on_feature_info_start,
  on_feature_info_result,
  on_map_pick_coords
}) {
  const map_ref = useRef(null);
  const wms_layers_map_ref = useRef(new Map());
  const vector_group_ref = useRef(null);
  const wind_group_ref = useRef(null);
  const debounce_timer_ref = useRef(null);
  const abort_controller_ref = useRef(null);

  const active_wms_names_ref = useRef([]);
  const on_feature_info_start_ref = useRef(on_feature_info_start);
  const on_feature_info_result_ref = useRef(on_feature_info_result);
  const on_map_pick_coords_ref = useRef(on_map_pick_coords);

  useEffect(() => {
    active_wms_names_ref.current = wms_catalog
      .filter((item) => active_wms_ids.includes(item.layer_id))
      .map((item) => item.layer_name);
  }, [wms_catalog, active_wms_ids]);

  useEffect(() => {
    on_feature_info_start_ref.current = on_feature_info_start;
    on_feature_info_result_ref.current = on_feature_info_result;
    on_map_pick_coords_ref.current = on_map_pick_coords;
  }, [on_feature_info_start, on_feature_info_result, on_map_pick_coords]);

  // 1. Inisialisasi Leaflet vanilla sekali
  useEffect(() => {
    const container_el = map_container_ref.current;
    if (!container_el || map_ref.current) {
      return undefined;
    }

    const map_instance = L.map(container_el, {
      center: [center_coords.lat, center_coords.lng],
      zoom: 12,
      zoomControl: true
    });

    L.tileLayer(OSM_TILE_URL, {
      maxZoom: 19,
      attribution: OSM_ATTRIBUTION
    }).addTo(map_instance);

    vector_group_ref.current = L.layerGroup().addTo(map_instance);
    wind_group_ref.current = L.layerGroup().addTo(map_instance);
    map_ref.current = map_instance;

    const handle_map_click = (event) => {
      const clicked_latlng = event.latlng;
      if (debounce_timer_ref.current) {
        window.clearTimeout(debounce_timer_ref.current);
      }

      debounce_timer_ref.current = window.setTimeout(async () => {
        if (on_map_pick_coords_ref.current) {
          on_map_pick_coords_ref.current({
            lat: Number(clicked_latlng.lat.toFixed(5)),
            lng: Number(clicked_latlng.lng.toFixed(5))
          });
        }

        const active_names = active_wms_names_ref.current;
        if (active_names.length === 0) {
          if (on_feature_info_result_ref.current) {
            on_feature_info_result_ref.current({
              layer_name: "-",
              lat: clicked_latlng.lat,
              lng: clicked_latlng.lng,
              status: "no_layer",
              features: [],
              sanitized_html: "",
              message_id:
                "Aktifkan minimal 1 layer WMS pmbgi:* untuk menanyakan atribut poligon (GetFeatureInfo)."
            });
          }
          return;
        }

        if (abort_controller_ref.current) {
          abort_controller_ref.current.abort();
        }
        abort_controller_ref.current = new AbortController();

        const target_layer_name = active_names[active_names.length - 1];
        if (on_feature_info_start_ref.current) {
          on_feature_info_start_ref.current(target_layer_name, clicked_latlng);
        }

        const info_result = await query_wms_feature_info(
          map_instance,
          clicked_latlng,
          target_layer_name,
          abort_controller_ref.current.signal
        );

        if (info_result && on_feature_info_result_ref.current) {
          on_feature_info_result_ref.current(info_result);
        }
      }, GET_FEATURE_INFO_DEBOUNCE_MS);
    };

    map_instance.on("click", handle_map_click);

    return () => {
      if (debounce_timer_ref.current) {
        window.clearTimeout(debounce_timer_ref.current);
      }
      if (abort_controller_ref.current) {
        abort_controller_ref.current.abort();
      }
      map_instance.off("click", handle_map_click);
      map_instance.remove();
      map_ref.current = null;
      wms_layers_map_ref.current.clear();
      vector_group_ref.current = null;
      wind_group_ref.current = null;
    };
  }, [map_container_ref]);

  // 2. Pusatkan peta saat koordinat utama berubah
  useEffect(() => {
    const map_instance = map_ref.current;
    if (!map_instance || !center_coords) {
      return;
    }
    map_instance.setView([center_coords.lat, center_coords.lng], map_instance.getZoom(), {
      animate: true
    });
  }, [center_coords.lat, center_coords.lng]);

  // 3. Sinkronkan 7 layer WMS pmbgi:* (tanpa caching/scraping offline)
  useEffect(() => {
    const map_instance = map_ref.current;
    if (!map_instance) {
      return;
    }

    const layer_instances = wms_layers_map_ref.current;
    const desired_names = new Set(
      is_online
        ? wms_catalog
            .filter((item) => active_wms_ids.includes(item.layer_id))
            .map((item) => item.layer_name)
        : []
    );

    // Hapus layer yang tidak lagi aktif atau saat offline
    for (const [layer_name, leaflet_layer] of layer_instances.entries()) {
      if (!desired_names.has(layer_name)) {
        map_instance.removeLayer(leaflet_layer);
        layer_instances.delete(layer_name);
      }
    }

    // Tambahkan layer WMS aktif saat online
    if (is_online) {
      for (const layer_name of desired_names) {
        if (!layer_instances.has(layer_name)) {
          const wms_tile_layer = L.tileLayer.wms(WMS_BASE_URL, {
            ...WMS_DEFAULT_OPTIONS,
            layers: layer_name
          });
          wms_tile_layer.addTo(map_instance);
          layer_instances.set(layer_name, wms_tile_layer);
        }
      }
    }
  }, [wms_catalog, active_wms_ids, is_online]);

  // 4. Render overlay vektor rute evakuasi OSRM + marker faskes & titik aman (06/MED ACCESS)
  useEffect(() => {
    const vector_group = vector_group_ref.current;
    if (!vector_group) {
      return;
    }
    vector_group.clearLayers();

    if (center_coords) {
      const origin_marker = L.marker([center_coords.lat, center_coords.lng], {
        icon: create_svg_div_icon("origin", true)
      });
      origin_marker.bindPopup(
        `<strong>Lokasi Aktif / Rumah</strong><br/>${center_coords.lat.toFixed(
          4
        )}, ${center_coords.lng.toFixed(4)}`
      );
      origin_marker.addTo(vector_group);
    }

    if (!Array.isArray(evacuation_points)) {
      return;
    }

    evacuation_points.forEach((point) => {
      const is_selected = point.point_id === selected_point_id;

      if (point.route_geojson && point.route_geojson.type === "LineString") {
        const is_compass_fallback = point.routing_source === "compass_fallback";
        const route_layer = L.geoJSON(point.route_geojson, {
          style: {
            color: is_selected
              ? point.category === "health_facility"
                ? "#B91C1C"
                : "#047857"
              : "#475569",
            weight: is_selected ? 5 : 3,
            opacity: is_selected ? 0.95 : 0.65,
            dashArray: is_compass_fallback ? "8, 8" : undefined
          }
        });
        route_layer.on("click", () => {
          if (on_select_point) {
            on_select_point(point.point_id);
          }
        });
        route_layer.addTo(vector_group);
      }

      const point_marker = L.marker([point.lat, point.lng], {
        icon: create_svg_div_icon(point.category, is_selected)
      });

      const category_label =
        point.category === "health_facility"
          ? "Fasilitas Kesehatan (06/MED ACCESS)"
          : "Titik Aman / Evakuasi";
      const elev_sign = point.elevation_delta_m > 0 ? "+" : "";
      const route_label =
        point.routing_source === "compass_fallback"
          ? "Garis Kompas Langsung (Fallback)"
          : "Rute Jalan Kaki OSRM";

      point_marker.bindPopup(
        `<div style="font-size:12px;line-height:1.4">
          <strong>${escape_html_text(point.name)}</strong><br/>
          <span>${category_label}</span><br/>
          Jarak: <strong>${escape_html_text(point.distance_m)} m</strong> | Elevasi: <strong>${escape_html_text(
            point.elevation_m
          )} mdpl</strong> (${elev_sign}${escape_html_text(point.elevation_delta_m)} m)<br/>
          Rute: ${route_label}
        </div>`
      );

      point_marker.on("click", () => {
        if (on_select_point) {
          on_select_point(point.point_id);
        }
      });

      point_marker.addTo(vector_group);
    });
  }, [center_coords, evacuation_points, selected_point_id, on_select_point]);

  // 5. Render sektor arah angin pembawa abu vulkanik (terpisah dari layer resmi KRB/ZKGT)
  useEffect(() => {
    const wind_group = wind_group_ref.current;
    if (!wind_group) {
      return;
    }
    wind_group.clearLayers();

    if (
      !show_wind_sector ||
      !center_coords ||
      !weather_context ||
      typeof weather_context.wind_direction_deg !== "number"
    ) {
      return;
    }

    const sector = build_wind_ash_sector_polygon(
      center_coords.lat,
      center_coords.lng,
      weather_context.wind_direction_deg,
      weather_context.wind_speed_kmh
    );

    const sector_polygon = L.polygon(sector.polygon_points, {
      color: "#C2410C",
      weight: 2,
      dashArray: "6, 4",
      fillColor: "#F97316",
      fillOpacity: 0.2
    });

    sector_polygon.bindPopup(
      `<div style="font-size:12px;line-height:1.4">
        <strong>Sektor Arah Angin Pembawa Abu (Konteks Open-Meteo)</strong><br/>
        <span>Terpisah tegas dari zona KRB/ZKGT resmi PVMBG.</span><br/>
        Kecepatan: <strong>${escape_html_text(
          weather_context.wind_speed_kmh
        )} km/jam</strong><br/>
        Arah Sebaran: <strong>${escape_html_text(
          weather_context.wind_direction_label || `${sector.ash_spread_bearing_deg}°`
        )}</strong> (radius visual ${sector.sector_radius_km} km)
      </div>`
    );

    const direction_line = L.polyline(sector.centerline, {
      color: "#9A3412",
      weight: 3,
      dashArray: "4, 6"
    });

    sector_polygon.addTo(wind_group);
    direction_line.addTo(wind_group);
  }, [center_coords, weather_context, show_wind_sector]);

  return { map_ref };
}
