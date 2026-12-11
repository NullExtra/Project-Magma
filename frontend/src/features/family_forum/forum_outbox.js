import { api_post } from "../../shared_api_client.js";
import { get_offline_db } from "../../shared_ui/offline_db.js";

export function build_posts_path(incident_id) {
  return `/api/family-forum/incidents/${encodeURIComponent(incident_id)}/posts`;
}

// Galat HTTP 4xx berarti server menolak isi kiriman (mis. pola NIK), bukan masalah sinyal.
export function is_rejected_by_server(error) {
  return /^HTTP_4\d\d$/.test(error?.message || "");
}

export async function queue_forum_post(incident_id, payload) {
  const db = await get_offline_db();
  await db.put("forum_outbox", {
    client_temp_id: payload.client_temp_id,
    incident_id,
    payload,
    queued_at_iso: new Date().toISOString(),
    sync_status: "pending"
  });
}

export async function list_outbox_items() {
  try {
    const db = await get_offline_db();
    return await db.getAll("forum_outbox");
  } catch {
    return [];
  }
}

export async function remove_outbox_item(client_temp_id) {
  const db = await get_offline_db();
  await db.delete("forum_outbox", client_temp_id);
}

// Kirim ulang antrean. Aman diulang karena server deduplikasi lewat client_temp_id.
export async function flush_forum_outbox() {
  const db = await get_offline_db();
  const pending_items = (await db.getAll("forum_outbox")).filter(
    (item) => item.sync_status === "pending"
  );
  let sent_count = 0;
  for (const item of pending_items) {
    try {
      await api_post(build_posts_path(item.incident_id), item.payload);
      await db.delete("forum_outbox", item.client_temp_id);
      sent_count += 1;
    } catch (error) {
      if (!is_rejected_by_server(error)) break;
      await db.put("forum_outbox", { ...item, sync_status: "failed" });
    }
  }
  return sent_count;
}
