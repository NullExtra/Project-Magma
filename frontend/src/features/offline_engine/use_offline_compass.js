import { useCallback, useEffect, useMemo, useState } from "react";
import {
  get_latest_offline_pack,
  OFFLINE_PACK_UPDATED_EVENT
} from "./offline_db.js";
import { calculate_haversine_m } from "./mock_offline_data.js";

export function calculate_bearing_deg(lat_1, lng_1, lat_2, lng_2) {
  const to_rad = (deg) => (deg * Math.PI) / 180;
  const to_deg = (rad) => (rad * 180) / Math.PI;
  const phi_1 = to_rad(lat_1);
  const phi_2 = to_rad(lat_2);
  const d_lambda = to_rad(lng_2 - lng_1);

  const y = Math.sin(d_lambda) * Math.cos(phi_2);
  const x =
    Math.cos(phi_1) * Math.sin(phi_2) -
    Math.sin(phi_1) * Math.cos(phi_2) * Math.cos(d_lambda);

  const raw_deg = to_deg(Math.atan2(y, x));
  return Math.round((raw_deg + 360) % 360);
}

export function calculate_relative_arrow_deg(target_bearing_deg, device_heading_deg) {
  return Math.round((target_bearing_deg - device_heading_deg + 360) % 360);
}

export function format_cardinal_direction_id(bearing_deg) {
  const directions = [
    "Utara",
    "Timur Laut",
    "Timur",
    "Tenggara",
    "Selatan",
    "Barat Daya",
    "Barat",
    "Barat Laut"
  ];
  const index = Math.round(((bearing_deg % 360) / 45)) % 8;
  return directions[index];
}

export function use_offline_compass(options = {}) {
  const { override_points = null, override_origin = null } = options;

  const [saved_pack, set_saved_pack] = useState(null);
  const [selected_point_id, set_selected_point_id] = useState(null);
  const [gps_coords, set_gps_coords] = useState(null);
  const [gps_status, set_gps_status] = useState("idle");
  const [sensor_heading_deg, set_sensor_heading_deg] = useState(null);
  const [manual_heading_deg, set_manual_heading_deg] = useState(0);
  const [orientation_permission_state, set_orientation_permission_state] =
    useState("unknown");

  const reload_pack_from_db = useCallback(async () => {
    try {
      const latest = await get_latest_offline_pack();
      set_saved_pack(latest);
    } catch {
      set_saved_pack(null);
    }
  }, []);

  useEffect(() => {
    reload_pack_from_db();
    window.addEventListener(OFFLINE_PACK_UPDATED_EVENT, reload_pack_from_db);
    return () => {
      window.removeEventListener(OFFLINE_PACK_UPDATED_EVENT, reload_pack_from_db);
    };
  }, [reload_pack_from_db]);

  const start_gps_watch = useCallback(() => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      set_gps_status("unsupported");
      return () => {};
    }

    set_gps_status("watching");
    const watch_id = navigator.geolocation.watchPosition(
      (position) => {
        set_gps_coords({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          accuracy_m: Math.round(position.coords.accuracy || 0)
        });
        set_gps_status("locked");
      },
      () => {
        set_gps_status("fallback_saved");
      },
      {
        enableHighAccuracy: true,
        maximumAge: 15000,
        timeout: 10000
      }
    );

    return () => {
      navigator.geolocation.clearWatch(watch_id);
    };
  }, []);

  useEffect(() => {
    const stop_watch = start_gps_watch();
    return stop_watch;
  }, [start_gps_watch]);

  const handle_device_orientation = useCallback((event) => {
    if (typeof event.webkitCompassHeading === "number" && !Number.isNaN(event.webkitCompassHeading)) {
      set_sensor_heading_deg(Math.round(event.webkitCompassHeading % 360));
      set_orientation_permission_state("granted");
    } else if (typeof event.alpha === "number" && !Number.isNaN(event.alpha)) {
      const normalized = Math.round((360 - event.alpha) % 360);
      set_sensor_heading_deg(normalized);
      set_orientation_permission_state("granted");
    }
  }, []);

  useEffect(() => {
    if (typeof window === "undefined" || !("DeviceOrientationEvent" in window)) {
      set_orientation_permission_state("manual_fallback");
      return undefined;
    }

    const requires_explicit_permission =
      typeof window.DeviceOrientationEvent.requestPermission === "function";

    if (requires_explicit_permission) {
      set_orientation_permission_state("needs_prompt");
      return undefined;
    }

    window.addEventListener("deviceorientationabsolute", handle_device_orientation, true);
    window.addEventListener("deviceorientation", handle_device_orientation, true);

    return () => {
      window.removeEventListener("deviceorientationabsolute", handle_device_orientation, true);
      window.removeEventListener("deviceorientation", handle_device_orientation, true);
    };
  }, [handle_device_orientation]);

  const request_orientation_permission = useCallback(async () => {
    if (
      typeof window !== "undefined" &&
      window.DeviceOrientationEvent &&
      typeof window.DeviceOrientationEvent.requestPermission === "function"
    ) {
      try {
        const result = await window.DeviceOrientationEvent.requestPermission();
        if (result === "granted") {
          set_orientation_permission_state("granted");
          window.addEventListener("deviceorientation", handle_device_orientation, true);
          return true;
        }
        set_orientation_permission_state("denied");
        return false;
      } catch {
        set_orientation_permission_state("manual_fallback");
        return false;
      }
    }
    return false;
  }, [handle_device_orientation]);

  const available_points = useMemo(() => {
    if (Array.isArray(override_points) && override_points.length > 0) {
      return override_points;
    }
    if (Array.isArray(saved_pack?.evacuation_points) && saved_pack.evacuation_points.length > 0) {
      return saved_pack.evacuation_points;
    }
    return [];
  }, [override_points, saved_pack]);

  const target_point = useMemo(() => {
    if (available_points.length === 0) {
      return null;
    }
    const found = available_points.find((pt) => pt.point_id === selected_point_id);
    return found || available_points[0];
  }, [available_points, selected_point_id]);

  const user_coords = useMemo(() => {
    if (gps_coords) {
      return gps_coords;
    }
    if (override_origin && typeof override_origin.lat === "number") {
      return {
        lat: override_origin.lat,
        lng: override_origin.lng,
        accuracy_m: null,
        is_fallback: true
      };
    }
    if (saved_pack) {
      return {
        lat: saved_pack.lat,
        lng: saved_pack.lng,
        accuracy_m: null,
        is_fallback: true
      };
    }
    return null;
  }, [gps_coords, override_origin, saved_pack]);

  const device_heading_deg =
    sensor_heading_deg !== null ? sensor_heading_deg : manual_heading_deg;
  const orientation_source =
    sensor_heading_deg !== null ? "sensor" : "manual_fallback";

  const navigation_metrics = useMemo(() => {
    if (!user_coords || !target_point) {
      return {
        distance_m: null,
        target_bearing_deg: 0,
        relative_arrow_deg: 0,
        direction_label_id: "-"
      };
    }

    const distance_m = calculate_haversine_m(
      user_coords.lat,
      user_coords.lng,
      target_point.lat,
      target_point.lng
    );
    const target_bearing_deg = calculate_bearing_deg(
      user_coords.lat,
      user_coords.lng,
      target_point.lat,
      target_point.lng
    );
    const relative_arrow_deg = calculate_relative_arrow_deg(
      target_bearing_deg,
      device_heading_deg
    );

    return {
      distance_m,
      target_bearing_deg,
      relative_arrow_deg,
      direction_label_id: format_cardinal_direction_id(target_bearing_deg)
    };
  }, [user_coords, target_point, device_heading_deg]);

  return {
    saved_pack,
    available_points,
    target_point,
    user_coords,
    gps_status,
    device_heading_deg,
    manual_heading_deg,
    orientation_source,
    orientation_permission_state,
    ...navigation_metrics,
    set_manual_heading_deg,
    select_target_point: set_selected_point_id,
    request_orientation_permission,
    reload_pack_from_db
  };
}
