import { openDB } from "idb";

// Skema mengikuti docs/CONTRACTS.md bagian 4 (genting_offline_db).
// Store dibuat hanya bila belum ada, sehingga aman dibuka bersama modul offline_engine.
export const OFFLINE_DB_NAME = "genting_offline_db";
export const OFFLINE_DB_VERSION = 1;
export const OFFLINE_PACK_UPDATED_EVENT = "genting_offline_pack_updated";

let db_promise = null;

export function get_offline_db() {
  if (!db_promise) {
    db_promise = openDB(OFFLINE_DB_NAME, OFFLINE_DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains("offline_packs")) {
          db.createObjectStore("offline_packs", { keyPath: "pack_id" });
        }
        if (!db.objectStoreNames.contains("family_locations")) {
          db.createObjectStore("family_locations", { keyPath: "slot_id" });
        }
        if (!db.objectStoreNames.contains("forum_outbox")) {
          db.createObjectStore("forum_outbox", { keyPath: "client_temp_id" });
        }
      }
    });
  }
  return db_promise;
}

// Paket disimpan datar: seluruh field paket + fetched_at_epoch, ttl_seconds, sync_source.
export async function read_latest_offline_pack() {
  try {
    const db = await get_offline_db();
    const all_packs = await db.getAll("offline_packs");
    all_packs.sort((a, b) => (b.fetched_at_epoch || 0) - (a.fetched_at_epoch || 0));
    return all_packs[0] || null;
  } catch {
    return null;
  }
}

export async function save_offline_pack(pack, sync_source = "manual") {
  const db = await get_offline_db();
  const pack_record = {
    ...pack,
    fetched_at_epoch: Math.floor(Date.now() / 1000),
    ttl_seconds: pack.ttl_seconds || 7200,
    sync_source
  };
  await db.put("offline_packs", pack_record);
  if (typeof window !== "undefined" && typeof window.dispatchEvent === "function") {
    window.dispatchEvent(new CustomEvent(OFFLINE_PACK_UPDATED_EVENT, { detail: { pack_record } }));
  }
}
