export function calculate_golden_time(distance_m, elevation_delta_m = 0) {
  const safe_distance = Math.max(0, Number(distance_m) || 0);
  const safe_delta = Number(elevation_delta_m) || 0;
  const climb_penalty_min = safe_delta > 0 ? safe_delta / 10 : 0;

  const fast_adult = Math.max(
    3,
    Math.round((safe_distance / 1000 / 4.6) * 60 + climb_penalty_min)
  );
  const with_elderly_child = Math.max(
    5,
    Math.round(fast_adult * 1.52 + (safe_delta > 0 ? 4 : 0))
  );
  const night_mode = Math.max(7, Math.round(fast_adult * 1.72 + 5));

  return {
    fast_adult,
    with_elderly_child,
    night_mode
  };
}

export function resolve_point_golden_time(point) {
  if (
    point?.golden_time_minutes &&
    typeof point.golden_time_minutes.fast_adult === "number" &&
    typeof point.golden_time_minutes.with_elderly_child === "number" &&
    typeof point.golden_time_minutes.night_mode === "number"
  ) {
    return point.golden_time_minutes;
  }
  return calculate_golden_time(point?.distance_m, point?.elevation_delta_m);
}

export function evaluate_elevation_safety(
  origin_elevation_m,
  target_elevation_m,
  hazard_type = "volcano"
) {
  const origin_val = Number(origin_elevation_m ?? 0);
  const target_val = Number(target_elevation_m ?? 0);
  const delta_m = Math.round((target_val - origin_val) * 10) / 10;
  const is_higher_ground = delta_m > 0;

  if (is_higher_ground) {
    return {
      origin_elevation_m: origin_val,
      target_elevation_m: target_val,
      elevation_delta_m: delta_m,
      is_higher_ground: true,
      badge_text: `Titik Lebih Tinggi (+${delta_m} m)`,
      recommendation_id:
        hazard_type === "tsunami"
          ? "Sesuai untuk evakuasi tsunami/banjir lahar karena berada di dataran lebih tinggi."
          : "Menguntungkan untuk menjauhi lembah sungai/jalur lahar."
    };
  }

  return {
    origin_elevation_m: origin_val,
    target_elevation_m: target_val,
    elevation_delta_m: delta_m,
    is_higher_ground: false,
    badge_text: `Titik Lebih Rendah (${delta_m} m)`,
    recommendation_id:
      hazard_type === "tsunami"
        ? "Peringatan: titik ini lebih rendah dari posisi Anda. Prioritaskan titik aman yang lebih tinggi."
        : "Cocok untuk menjauh dari puncak gunung api menuju hilir yang aman, tetap hindari alur sungai."
  };
}

function project_destination_point(lat_deg, lng_deg, bearing_deg, distance_km) {
  const earth_radius_km = 6371;
  const angular_dist = distance_km / earth_radius_km;
  const bearing_rad = (bearing_deg * Math.PI) / 180;
  const lat_1 = (lat_deg * Math.PI) / 180;
  const lng_1 = (lng_deg * Math.PI) / 180;

  const lat_2 = Math.asin(
    Math.sin(lat_1) * Math.cos(angular_dist) +
      Math.cos(lat_1) * Math.sin(angular_dist) * Math.cos(bearing_rad)
  );
  const lng_2 =
    lng_1 +
    Math.atan2(
      Math.sin(bearing_rad) * Math.sin(angular_dist) * Math.cos(lat_1),
      Math.cos(angular_dist) - Math.sin(lat_1) * Math.sin(lat_2)
    );

  return [(lat_2 * 180) / Math.PI, (lng_2 * 180) / Math.PI];
}

export function build_wind_ash_sector_polygon(
  origin_lat,
  origin_lng,
  wind_from_deg,
  wind_speed_kmh = 12
) {
  // wind_direction_deg Open-Meteo adalah arah datangnya angin; arah sebaran abu berlawanan (+180 deg)
  const ash_spread_bearing_deg = (Number(wind_from_deg || 0) + 180) % 360;
  const half_spread_angle = 25;
  const sector_radius_km = Math.min(5.5, Math.max(2.2, Number(wind_speed_kmh || 12) * 0.22));

  const polygon_points = [[origin_lat, origin_lng]];
  const arc_steps = 8;
  for (let i = 0; i <= arc_steps; i += 1) {
    const angle =
      (ash_spread_bearing_deg - half_spread_angle + (half_spread_angle * 2 * i) / arc_steps + 360) %
      360;
    polygon_points.push(
      project_destination_point(origin_lat, origin_lng, angle, sector_radius_km)
    );
  }
  polygon_points.push([origin_lat, origin_lng]);

  const centerline_end = project_destination_point(
    origin_lat,
    origin_lng,
    ash_spread_bearing_deg,
    sector_radius_km
  );

  return {
    ash_spread_bearing_deg,
    sector_radius_km: Math.round(sector_radius_km * 10) / 10,
    polygon_points,
    centerline: [
      [origin_lat, origin_lng],
      centerline_end
    ]
  };
}
