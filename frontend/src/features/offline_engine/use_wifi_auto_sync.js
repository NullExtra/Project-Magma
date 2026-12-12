import { useCallback, useEffect, useRef, useState } from "react";
import {
  get_latest_offline_pack,
  normalize_epoch_seconds,
  OFFLINE_PACK_UPDATED_EVENT
} from "./offline_db.js";
import {
  check_offline_pack_update,
  download_and_save_offline_pack
} from "./offline_pack_service.js";

const AUTO_SYNC_STORAGE_KEY = "genting_wifi_auto_sync_enabled";
const MIN_AUTO_SYNC_TTL_SECONDS = 3600;
const RELATIVE_TIME_TICK_MS = 60000;

function read_initial_auto_sync_setting() {
  if (typeof window === "undefined") {
    return true;
  }
  const saved = window.localStorage.getItem(AUTO_SYNC_STORAGE_KEY);
  return saved === null ? true : saved === "true";
}

export function detect_network_profile() {
  if (typeof navigator === "undefined") {
    return {
      is_online: true,
      is_wifi_eligible: true,
      save_data: false,
      connection_type: "unknown",
      supports_connection_api: false
    };
  }

  const is_online = navigator.onLine !== false;
  const connection =
    navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;

  if (!connection) {
    return {
      is_online,
      is_wifi_eligible: is_online,
      save_data: false,
      connection_type: is_online ? "browser_fallback" : "offline",
      supports_connection_api: false
    };
  }

  const save_data = Boolean(connection.saveData);
  const raw_type = connection.type || "";
  const effective_type = connection.effectiveType || "";

  let is_wifi_eligible = false;
  if (is_online && !save_data) {
    if (raw_type === "wifi" || raw_type === "ethernet") {
      is_wifi_eligible = true;
    } else if (!raw_type && effective_type !== "slow-2g" && effective_type !== "2g") {
      // Browser desktop sering tidak mengisi connection.type namun tetap non-saveData
      is_wifi_eligible = true;
    }
  }

  return {
    is_online,
    is_wifi_eligible,
    save_data,
    connection_type: raw_type || effective_type || "unknown",
    supports_connection_api: true
  };
}

export function format_relative_age_id(fetched_at_epoch, now_epoch = Date.now()) {
  const fetched_seconds = normalize_epoch_seconds(fetched_at_epoch);
  if (!fetched_seconds) {
    return "belum tersimpan";
  }
  const now_seconds = normalize_epoch_seconds(now_epoch);
  const diff_seconds = Math.max(0, now_seconds - fetched_seconds);
  if (diff_seconds < 60) {
    return "baru saja";
  }
  const diff_minutes = Math.floor(diff_seconds / 60);
  if (diff_minutes < 60) {
    return `${diff_minutes} menit lalu`;
  }
  const diff_hours = Math.floor(diff_minutes / 60);
  if (diff_hours < 24) {
    return `${diff_hours} jam lalu`;
  }
  const diff_days = Math.floor(diff_hours / 24);
  return `${diff_days} hari lalu`;
}

export function use_wifi_auto_sync() {
  const [latest_pack, set_latest_pack] = useState(null);
  const [network_profile, set_network_profile] = useState(() => detect_network_profile());
  const [is_auto_sync_enabled, set_is_auto_sync_enabled] = useState(() =>
    read_initial_auto_sync_setting()
  );
  const [is_syncing, set_is_syncing] = useState(false);
  const [last_sync_message, set_last_sync_message] = useState("");
  const [clock_epoch, set_clock_epoch] = useState(() => Date.now());
  const sync_in_flight_ref = useRef(false);

  const refresh_local_pack = useCallback(async () => {
    try {
      const pack = await get_latest_offline_pack();
      set_latest_pack(pack);
      return pack;
    } catch {
      return null;
    }
  }, []);

  const toggle_auto_sync = useCallback((next_value) => {
    set_is_auto_sync_enabled((prev) => {
      const resolved = typeof next_value === "boolean" ? next_value : !prev;
      if (typeof window !== "undefined") {
        window.localStorage.setItem(AUTO_SYNC_STORAGE_KEY, String(resolved));
      }
      return resolved;
    });
  }, []);

  const run_wifi_sync_check = useCallback(
    async ({ force_manual = false } = {}) => {
      if (sync_in_flight_ref.current) {
        return { updated: false, reason: "already_syncing" };
      }

      const current_net = detect_network_profile();
      set_network_profile(current_net);

      if (!current_net.is_online) {
        set_last_sync_message("Sedang offline. Pembaruan ditunda sampai sinyal/Wi-Fi kembali.");
        return { updated: false, reason: "offline" };
      }

      if (!force_manual && (!is_auto_sync_enabled || !current_net.is_wifi_eligible)) {
        return { updated: false, reason: "wifi_policy_skip" };
      }

      const existing_pack = await refresh_local_pack();
      if (!existing_pack) {
        return { updated: false, reason: "no_saved_pack" };
      }

      const age_seconds = Math.max(
        0,
        Math.floor(Date.now() / 1000) -
          normalize_epoch_seconds(existing_pack.fetched_at_epoch)
      );
      const effective_ttl_seconds = Math.max(
        Number(existing_pack.ttl_seconds || 7200),
        MIN_AUTO_SYNC_TTL_SECONDS
      );

      if (!force_manual && age_seconds < effective_ttl_seconds) {
        set_last_sync_message("Paket masih segar sesuai TTL (belum perlu unduh ulang).");
        return { updated: false, reason: "ttl_fresh" };
      }

      sync_in_flight_ref.current = true;
      set_is_syncing(true);

      try {
        const update_check = await check_offline_pack_update({
          lat: existing_pack.lat,
          lng: existing_pack.lng,
          current_hash: existing_pack.pack_hash
        });

        const hash_changed =
          update_check.latest_pack_hash &&
          update_check.latest_pack_hash !== existing_pack.pack_hash;

        if (!force_manual && !update_check.has_update && !hash_changed) {
          set_last_sync_message("Hash paket sama dengan server. Tidak perlu unduh ulang.");
          return { updated: false, reason: "hash_unchanged" };
        }

        const updated_pack = await download_and_save_offline_pack({
          lat: existing_pack.lat,
          lng: existing_pack.lng,
          label: existing_pack.label,
          sync_source: force_manual ? "manual" : "wifi_auto"
        });

        set_latest_pack(updated_pack);
        set_clock_epoch(Date.now());
        set_last_sync_message(
          force_manual
            ? "Paket offline diperbarui secara manual."
            : "Paket offline otomatis diperbarui via Wi-Fi."
        );
        return { updated: true, pack: updated_pack };
      } catch (error) {
        set_last_sync_message(`Gagal sinkronisasi: ${error.message || "jaringan terputus"}`);
        return { updated: false, reason: "error" };
      } finally {
        sync_in_flight_ref.current = false;
        set_is_syncing(false);
      }
    },
    [is_auto_sync_enabled, refresh_local_pack]
  );

  useEffect(() => {
    refresh_local_pack();

    const handle_pack_event = () => {
      refresh_local_pack();
      set_clock_epoch(Date.now());
    };

    const handle_online = () => {
      set_network_profile(detect_network_profile());
      run_wifi_sync_check({ force_manual: false });
    };

    const handle_offline = () => {
      set_network_profile(detect_network_profile());
    };

    const handle_visibility_change = () => {
      if (document.visibilityState === "visible") {
        set_network_profile(detect_network_profile());
        set_clock_epoch(Date.now());
        run_wifi_sync_check({ force_manual: false });
      }
    };

    window.addEventListener(OFFLINE_PACK_UPDATED_EVENT, handle_pack_event);
    window.addEventListener("online", handle_online);
    window.addEventListener("offline", handle_offline);
    document.addEventListener("visibilitychange", handle_visibility_change);

    const connection =
      navigator.connection || navigator.mozConnection || navigator.webkitConnection || null;
    if (connection && typeof connection.addEventListener === "function") {
      connection.addEventListener("change", handle_online);
    }

    const relative_timer = window.setInterval(() => {
      set_clock_epoch(Date.now());
    }, RELATIVE_TIME_TICK_MS);

    run_wifi_sync_check({ force_manual: false });

    return () => {
      window.removeEventListener(OFFLINE_PACK_UPDATED_EVENT, handle_pack_event);
      window.removeEventListener("online", handle_online);
      window.removeEventListener("offline", handle_offline);
      document.removeEventListener("visibilitychange", handle_visibility_change);
      if (connection && typeof connection.removeEventListener === "function") {
        connection.removeEventListener("change", handle_online);
      }
      window.clearInterval(relative_timer);
    };
  }, [refresh_local_pack, run_wifi_sync_check]);

  const age_label_id = latest_pack
    ? format_relative_age_id(latest_pack.fetched_at_epoch, clock_epoch)
    : null;

  const is_stale = latest_pack
    ? Math.max(
        0,
        normalize_epoch_seconds(clock_epoch) -
          normalize_epoch_seconds(latest_pack.fetched_at_epoch)
      ) >= Math.max(Number(latest_pack.ttl_seconds || 7200), MIN_AUTO_SYNC_TTL_SECONDS)
    : false;

  let freshness_status_text = "Belum Ada Paket Offline — Simpan wilayah di peta";
  if (latest_pack) {
    if (!network_profile.is_online) {
      freshness_status_text = `Mode Offline — Data ${age_label_id}, otomatis diperbarui saat ada Wi-Fi`;
    } else if (is_stale) {
      freshness_status_text = `Paket Offline Perlu Segar — Data ${age_label_id}`;
    } else {
      const source_text =
        latest_pack.sync_source === "wifi_auto" ? "via Wi-Fi" : "secara manual";
      freshness_status_text = `Paket Offline Segar — Diperbarui ${source_text} ${age_label_id}`;
    }
  }

  return {
    latest_pack,
    network_profile,
    is_online: network_profile.is_online,
    is_auto_sync_enabled,
    is_syncing,
    is_stale,
    age_label_id,
    freshness_status_text,
    last_sync_message,
    toggle_auto_sync,
    run_wifi_sync_check,
    refresh_local_pack
  };
}
