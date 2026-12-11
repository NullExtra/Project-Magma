import { useCallback, useEffect, useRef, useState } from "react";
import { api_post } from "../../shared_api_client.js";
import {
  enqueue_forum_outbox,
  list_forum_outbox,
  update_forum_outbox_status,
  delete_forum_outbox_item,
  FORUM_OUTBOX_UPDATED_EVENT
} from "./offline_db.js";
import { detect_network_profile } from "./use_wifi_auto_sync.js";

const VALID_CATEGORIES = new Set(["safe", "missing", "need_help"]);
const SENSITIVE_NIK_REGEX = /\b\d{16}\b/;

export function validate_forum_post_payload(payload) {
  if (!payload || typeof payload !== "object") {
    return { is_valid: false, error_message: "Payload laporan tidak valid." };
  }

  if (!VALID_CATEGORIES.has(payload.category)) {
    return {
      is_valid: false,
      error_message: "Kategori harus salah satu dari: safe, missing, atau need_help."
    };
  }

  const combined_text = [
    payload.reporter_name,
    payload.person_name,
    payload.location_note,
    payload.message,
    payload.contact_hint
  ]
    .filter(Boolean)
    .join(" ");

  if (SENSITIVE_NIK_REGEX.test(combined_text)) {
    return {
      is_valid: false,
      error_message:
        "Demi privasi, dilarang memasukkan 16 digit NIK / nomor KTP pada Posko Forum."
    };
  }

  if (!String(payload.reporter_name || "").trim() || !String(payload.message || "").trim()) {
    return {
      is_valid: false,
      error_message: "Nama pelapor dan isi pesan wajib diisi."
    };
  }

  return { is_valid: true, error_message: null };
}

export function build_forum_sms_2g_text(payload) {
  const category_label =
    payload.category === "safe"
      ? "SELAMAT"
      : payload.category === "missing"
        ? "CARI KELUARGA"
        : "BUTUH BANTUAN";

  return `GENTING [${category_label}] Pelapor: ${payload.reporter_name || "-"} | Nama: ${
    payload.person_name || "-"
  } | Lokasi: ${payload.location_note || "-"} | Pesan: ${payload.message || "-"}`;
}

export async function queue_forum_post_offline(incident_id, raw_payload) {
  const validation = validate_forum_post_payload(raw_payload);
  if (!validation.is_valid) {
    throw new Error(validation.error_message);
  }

  const client_temp_id =
    raw_payload.client_temp_id ||
    `offline_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const payload = {
    client_temp_id,
    category: raw_payload.category,
    reporter_name: String(raw_payload.reporter_name).trim(),
    person_name: String(raw_payload.person_name || "").trim(),
    location_note: String(raw_payload.location_note || "").trim(),
    vulnerable_tags: Array.isArray(raw_payload.vulnerable_tags)
      ? raw_payload.vulnerable_tags
      : [],
    message: String(raw_payload.message).trim(),
    contact_hint: String(raw_payload.contact_hint || "").trim()
  };

  const queued_item = await enqueue_forum_outbox(incident_id, payload);

  if (typeof navigator !== "undefined" && navigator.onLine) {
    try {
      await api_post(
        `/api/family-forum/incidents/${encodeURIComponent(incident_id)}/posts`,
        payload,
        { allow_mock_fallback: false }
      );
      const synced_item = await update_forum_outbox_status(client_temp_id, "synced", null);
      return {
        status: "synced",
        item: synced_item || queued_item,
        sms_fallback_text: build_forum_sms_2g_text(payload)
      };
    } catch (error) {
      const error_msg = error?.message || "OFFLINE_QUEUED";
      if (error_msg.startsWith("HTTP_400") || error_msg.startsWith("HTTP_422")) {
        const failed_item = await update_forum_outbox_status(
          client_temp_id,
          "failed",
          error_msg
        );
        return {
          status: "failed",
          item: failed_item || queued_item,
          sms_fallback_text: build_forum_sms_2g_text(payload)
        };
      }
      return {
        status: "pending",
        item: queued_item,
        sms_fallback_text: build_forum_sms_2g_text(payload)
      };
    }
  }

  return {
    status: "pending",
    item: queued_item,
    sms_fallback_text: build_forum_sms_2g_text(payload)
  };
}

export async function sync_pending_forum_outbox() {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return { synced_count: 0, failed_count: 0, remaining_count: 0, skipped_offline: true };
  }

  const pending_items = await list_forum_outbox("pending");
  let synced_count = 0;
  let failed_count = 0;
  let remaining_count = 0;

  for (const item of pending_items) {
    try {
      await api_post(
        `/api/family-forum/incidents/${encodeURIComponent(item.incident_id)}/posts`,
        item.payload,
        { allow_mock_fallback: false }
      );
      await update_forum_outbox_status(item.client_temp_id, "synced", null);
      synced_count += 1;
    } catch (error) {
      const error_msg = error?.message || "NETWORK_ERROR";
      if (error_msg.startsWith("HTTP_400") || error_msg.startsWith("HTTP_422")) {
        await update_forum_outbox_status(item.client_temp_id, "failed", error_msg);
        failed_count += 1;
      } else {
        remaining_count += 1;
      }
    }
  }

  return { synced_count, failed_count, remaining_count, skipped_offline: false };
}

export function use_forum_outbox() {
  const [outbox_items, set_outbox_items] = useState([]);
  const [is_syncing_outbox, set_is_syncing_outbox] = useState(false);
  const [last_outbox_sync_result, set_last_outbox_sync_result] = useState(null);
  const syncing_ref = useRef(false);

  const refresh_outbox = useCallback(async () => {
    try {
      const items = await list_forum_outbox();
      set_outbox_items(items);
      return items;
    } catch {
      return [];
    }
  }, []);

  const sync_outbox_now = useCallback(async () => {
    if (syncing_ref.current) {
      return null;
    }
    const net = detect_network_profile();
    if (!net.is_online) {
      return { synced_count: 0, failed_count: 0, remaining_count: 0, skipped_offline: true };
    }

    syncing_ref.current = true;
    set_is_syncing_outbox(true);
    try {
      const result = await sync_pending_forum_outbox();
      set_last_outbox_sync_result(result);
      await refresh_outbox();
      return result;
    } finally {
      syncing_ref.current = false;
      set_is_syncing_outbox(false);
    }
  }, [refresh_outbox]);

  const submit_forum_post = useCallback(
    async (incident_id, payload) => {
      const result = await queue_forum_post_offline(incident_id, payload);
      await refresh_outbox();
      return result;
    },
    [refresh_outbox]
  );

  const remove_outbox_item = useCallback(
    async (client_temp_id) => {
      await delete_forum_outbox_item(client_temp_id);
      await refresh_outbox();
    },
    [refresh_outbox]
  );

  useEffect(() => {
    refresh_outbox();

    const handle_outbox_event = () => {
      refresh_outbox();
    };

    const handle_online_sync = () => {
      sync_outbox_now();
    };

    const handle_visibility_sync = () => {
      if (document.visibilityState === "visible" && navigator.onLine) {
        sync_outbox_now();
      }
    };

    window.addEventListener(FORUM_OUTBOX_UPDATED_EVENT, handle_outbox_event);
    window.addEventListener("online", handle_online_sync);
    document.addEventListener("visibilitychange", handle_visibility_sync);

    if (navigator.onLine) {
      sync_outbox_now();
    }

    return () => {
      window.removeEventListener(FORUM_OUTBOX_UPDATED_EVENT, handle_outbox_event);
      window.removeEventListener("online", handle_online_sync);
      document.removeEventListener("visibilitychange", handle_visibility_sync);
    };
  }, [refresh_outbox, sync_outbox_now]);

  const pending_count = outbox_items.filter((item) => item.sync_status === "pending").length;

  return {
    outbox_items,
    pending_count,
    is_syncing_outbox,
    last_outbox_sync_result,
    submit_forum_post,
    sync_outbox_now,
    remove_outbox_item,
    refresh_outbox
  };
}
