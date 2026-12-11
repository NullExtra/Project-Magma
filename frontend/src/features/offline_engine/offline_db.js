import { openDB } from "idb";

export const OFFLINE_DB_NAME = "genting_offline_db";
export const OFFLINE_DB_VERSION = 1;
export const MAX_PACK_SIZE_BYTES = 2 * 1024 * 1024;
export const MAX_SAVED_LOCATIONS = 3;

export const OFFLINE_PACK_UPDATED_EVENT = "genting_offline_pack_updated";
export const FORUM_OUTBOX_UPDATED_EVENT = "genting_forum_outbox_updated";
export const SAVED_LOCATIONS_UPDATED_EVENT = "genting_saved_locations_updated";

const STORE_OFFLINE_PACKS = "offline_packs";
const STORE_FORUM_OUTBOX = "forum_outbox";
const STORE_SAVED_LOCATIONS = "saved_locations";
const STORE_FAMILY_LOCATIONS = "family_locations";

let db_instance_promise = null;

function dispatch_local_event(event_name, detail = {}) {
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    window.dispatchEvent(new CustomEvent(event_name, { detail }));
  }
}

export function calculate_json_byte_size(payload) {
  const serialized = JSON.stringify(payload);
  if (typeof Blob !== "undefined") {
    return new Blob([serialized]).size;
  }
  return serialized.length * 2;
}

export function open_offline_db() {
  if (!db_instance_promise) {
    db_instance_promise = openDB(OFFLINE_DB_NAME, OFFLINE_DB_VERSION, {
      upgrade(database) {
        if (!database.objectStoreNames.contains(STORE_OFFLINE_PACKS)) {
          const pack_store = database.createObjectStore(STORE_OFFLINE_PACKS, {
            keyPath: "pack_id"
          });
          pack_store.createIndex("fetched_at_epoch", "fetched_at_epoch");
        }

        if (!database.objectStoreNames.contains(STORE_FORUM_OUTBOX)) {
          const outbox_store = database.createObjectStore(STORE_FORUM_OUTBOX, {
            keyPath: "client_temp_id"
          });
          outbox_store.createIndex("sync_status", "sync_status");
          outbox_store.createIndex("queued_at_iso", "queued_at_iso");
        }

        if (!database.objectStoreNames.contains(STORE_SAVED_LOCATIONS)) {
          database.createObjectStore(STORE_SAVED_LOCATIONS, {
            keyPath: "slot_id"
          });
        }

        if (!database.objectStoreNames.contains(STORE_FAMILY_LOCATIONS)) {
          database.createObjectStore(STORE_FAMILY_LOCATIONS, {
            keyPath: "slot_id"
          });
        }
      }
    });
  }
  return db_instance_promise;
}

export async function save_offline_pack(pack_data, sync_source = "manual") {
  const now_epoch = Date.now();
  const safe_evacuation_points = Array.isArray(pack_data.evacuation_points)
    ? pack_data.evacuation_points.slice(0, 3)
    : [];

  const pack_record = {
    pack_id: pack_data.pack_id || `pack_${now_epoch}`,
    pack_hash: pack_data.pack_hash || `hash_${now_epoch}`,
    label: pack_data.label || "Wilayah Tersimpan",
    lat: Number(pack_data.lat ?? pack_data.location_risk?.coordinates?.lat ?? -7.542),
    lng: Number(pack_data.lng ?? pack_data.location_risk?.coordinates?.lng ?? 110.446),
    generated_at_iso: pack_data.generated_at_iso || new Date(now_epoch).toISOString(),
    fetched_at_epoch: pack_data.fetched_at_epoch || now_epoch,
    ttl_seconds: Number(pack_data.ttl_seconds || 7200),
    sync_source: sync_source === "wifi_auto" ? "wifi_auto" : "manual",
    location_risk: pack_data.location_risk || null,
    latest_alerts: pack_data.latest_alerts || {
      var_summary: [],
      ven_latest: null,
      cap_entries: []
    },
    evacuation_points: safe_evacuation_points,
    action_guide_60s: Array.isArray(pack_data.action_guide_60s)
      ? pack_data.action_guide_60s
      : [],
    emergency_sms_template: pack_data.emergency_sms_template || ""
  };

  const size_bytes = calculate_json_byte_size(pack_record);
  if (size_bytes > MAX_PACK_SIZE_BYTES) {
    throw new Error("OFFLINE_PACK_EXCEEDS_2MB_LIMIT");
  }

  pack_record.size_bytes = size_bytes;

  const db = await open_offline_db();
  await db.put(STORE_OFFLINE_PACKS, pack_record);
  dispatch_local_event(OFFLINE_PACK_UPDATED_EVENT, { pack_record });
  return pack_record;
}

export async function get_offline_pack(pack_id) {
  const db = await open_offline_db();
  return db.get(STORE_OFFLINE_PACKS, pack_id);
}

export async function list_offline_packs() {
  const db = await open_offline_db();
  const all_packs = await db.getAll(STORE_OFFLINE_PACKS);
  return all_packs.sort((a, b) => (b.fetched_at_epoch || 0) - (a.fetched_at_epoch || 0));
}

export async function get_latest_offline_pack() {
  const all_packs = await list_offline_packs();
  return all_packs.length > 0 ? all_packs[0] : null;
}

export async function delete_offline_pack(pack_id) {
  const db = await open_offline_db();
  await db.delete(STORE_OFFLINE_PACKS, pack_id);
  dispatch_local_event(OFFLINE_PACK_UPDATED_EVENT, { deleted_pack_id: pack_id });
}

export async function enqueue_forum_outbox(incident_id, payload) {
  const client_temp_id =
    payload.client_temp_id ||
    `offline_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  const outbox_record = {
    client_temp_id,
    incident_id: String(incident_id || "inc_default"),
    payload: {
      ...payload,
      client_temp_id
    },
    queued_at_iso: new Date().toISOString(),
    sync_status: "pending",
    last_error: null,
    synced_at_iso: null
  };

  const db = await open_offline_db();
  await db.put(STORE_FORUM_OUTBOX, outbox_record);
  dispatch_local_event(FORUM_OUTBOX_UPDATED_EVENT, { outbox_record });
  return outbox_record;
}

export async function list_forum_outbox(sync_status = null) {
  const db = await open_offline_db();
  const all_items = sync_status
    ? await db.getAllFromIndex(STORE_FORUM_OUTBOX, "sync_status", sync_status)
    : await db.getAll(STORE_FORUM_OUTBOX);
  return all_items.sort((a, b) =>
    String(b.queued_at_iso || "").localeCompare(String(a.queued_at_iso || ""))
  );
}

export async function update_forum_outbox_status(
  client_temp_id,
  sync_status,
  last_error = null
) {
  const db = await open_offline_db();
  const existing = await db.get(STORE_FORUM_OUTBOX, client_temp_id);
  if (!existing) {
    return null;
  }

  const updated = {
    ...existing,
    sync_status,
    last_error,
    synced_at_iso: sync_status === "synced" ? new Date().toISOString() : existing.synced_at_iso
  };
  await db.put(STORE_FORUM_OUTBOX, updated);
  dispatch_local_event(FORUM_OUTBOX_UPDATED_EVENT, { outbox_record: updated });
  return updated;
}

export async function delete_forum_outbox_item(client_temp_id) {
  const db = await open_offline_db();
  await db.delete(STORE_FORUM_OUTBOX, client_temp_id);
  dispatch_local_event(FORUM_OUTBOX_UPDATED_EVENT, { deleted_id: client_temp_id });
}

export async function save_location_slot(location_data) {
  const db = await open_offline_db();
  const existing_list = await db.getAll(STORE_SAVED_LOCATIONS);
  const slot_id = location_data.slot_id || `slot_${Math.min(existing_list.length + 1, MAX_SAVED_LOCATIONS)}`;

  const slot_record = {
    slot_id,
    lat: Number(location_data.lat),
    lng: Number(location_data.lng),
    label: location_data.label || "Lokasi Tersimpan",
    last_risk_summary: location_data.last_risk_summary || "",
    updated_at_iso: new Date().toISOString()
  };

  const tx = db.transaction([STORE_SAVED_LOCATIONS, STORE_FAMILY_LOCATIONS], "readwrite");
  await tx.objectStore(STORE_SAVED_LOCATIONS).put(slot_record);
  await tx.objectStore(STORE_FAMILY_LOCATIONS).put(slot_record);
  await tx.done;

  dispatch_local_event(SAVED_LOCATIONS_UPDATED_EVENT, { slot_record });
  return slot_record;
}

export async function list_saved_locations() {
  const db = await open_offline_db();
  const saved_list = await db.getAll(STORE_SAVED_LOCATIONS);
  return saved_list.sort((a, b) => String(a.slot_id).localeCompare(String(b.slot_id)));
}

export async function delete_saved_location(slot_id) {
  const db = await open_offline_db();
  const tx = db.transaction([STORE_SAVED_LOCATIONS, STORE_FAMILY_LOCATIONS], "readwrite");
  await tx.objectStore(STORE_SAVED_LOCATIONS).delete(slot_id);
  await tx.objectStore(STORE_FAMILY_LOCATIONS).delete(slot_id);
  await tx.done;

  dispatch_local_event(SAVED_LOCATIONS_UPDATED_EVENT, { deleted_slot_id: slot_id });
}
