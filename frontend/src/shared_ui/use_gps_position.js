import { useEffect, useState } from "react";

// GPS perangkat bekerja tanpa sinyal internet. watchPosition berbasis event, bukan polling.
export function use_gps_position() {
  const [gps_position, set_gps_position] = useState(null);
  const [gps_error, set_gps_error] = useState(null);

  useEffect(() => {
    if (!("geolocation" in navigator)) {
      set_gps_error("GPS tidak tersedia di perangkat ini.");
      return undefined;
    }
    const watch_id = navigator.geolocation.watchPosition(
      (position) => {
        set_gps_error(null);
        set_gps_position({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
          altitude_m: position.coords.altitude,
          accuracy_m: position.coords.accuracy
        });
      },
      () => set_gps_error("Izin GPS ditolak atau sinyal GPS lemah."),
      { enableHighAccuracy: true, maximumAge: 30000, timeout: 20000 }
    );
    return () => navigator.geolocation.clearWatch(watch_id);
  }, []);

  return { gps_position, gps_error };
}
