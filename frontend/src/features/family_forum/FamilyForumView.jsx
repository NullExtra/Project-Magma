import { useCallback, useEffect, useState } from "react";
import { api_get, api_post } from "../../shared_api_client.js";
import { create_client_temp_id } from "../../shared_ui/copy_text.js";
import CopyButton from "../../shared_ui/CopyButton.jsx";
import ForumPostForm from "./ForumPostForm.jsx";
import { MOCK_FORUM_DATA } from "./mock_forum_data.js";
import {
  FORUM_CATEGORIES,
  UNVERIFIED_DISCLAIMER,
  VULNERABLE_TAGS,
  build_post_payload,
  build_post_sms_text,
  validate_post_payload
} from "./forum_validation.js";
import {
  build_posts_path,
  flush_forum_outbox,
  is_rejected_by_server,
  list_outbox_items,
  queue_forum_post,
  remove_outbox_item
} from "./forum_outbox.js";

const CATEGORY_LABEL = Object.fromEntries(
  FORUM_CATEGORIES.map((item) => [item.category, item.label])
);
const TAG_LABEL = Object.fromEntries(VULNERABLE_TAGS.map((item) => [item.tag, item.label]));
const CATEGORY_STYLE = {
  safe: "border-emerald-600 bg-emerald-50",
  missing: "border-amber-600 bg-amber-50",
  need_help: "border-red-600 bg-red-50"
};

function ForumPostCard({ post, outbox_status, children }) {
  return (
    <article className={`rounded-lg border-l-4 p-3 ${CATEGORY_STYLE[post.category] || ""}`}>
      <div className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase">
        <span>{CATEGORY_LABEL[post.category]}</span>
        {post.vulnerable_tags?.map((tag) => (
          <span key={tag} className="rounded bg-red-700 px-2 py-0.5 text-white">
            {TAG_LABEL[tag] || tag}
          </span>
        ))}
        {outbox_status === "pending" && (
          <span className="rounded bg-slate-900 px-2 py-0.5 text-white">
            Menunggu Sinyal — Akan Terkirim Otomatis
          </span>
        )}
        {outbox_status === "failed" && (
          <span className="rounded bg-red-800 px-2 py-0.5 text-white">Ditolak server</span>
        )}
      </div>
      <p className="mt-1 text-base font-bold">{post.person_name}</p>
      {post.location_note && <p className="text-sm text-slate-700">{post.location_note}</p>}
      <p className="mt-1 text-sm">{post.message}</p>
      <p className="mt-1 text-xs text-slate-600">
        {[post.reporter_name && `Pelapor: ${post.reporter_name}`, post.contact_hint && `Kontak: ${post.contact_hint}`]
          .filter(Boolean)
          .join(" · ")}
      </p>
      {children}
    </article>
  );
}

export default function FamilyForumView() {
  const [incidents, set_incidents] = useState([]);
  const [is_mock_data, set_is_mock_data] = useState(false);
  const [active_incident_id, set_active_incident_id] = useState(null);
  const [posts, set_posts] = useState([]);
  const [category_filter, set_category_filter] = useState("all");
  const [outbox_items, set_outbox_items] = useState([]);
  const [is_sending, set_is_sending] = useState(false);
  const [form_message, set_form_message] = useState(null);

  const refresh_outbox = useCallback(async () => {
    set_outbox_items(await list_outbox_items());
  }, []);

  const load_posts = useCallback(async (incident_id) => {
    if (!incident_id) return;
    try {
      const data = await api_get(build_posts_path(incident_id), { allow_mock_fallback: false });
      set_posts(data.posts || []);
    } catch {
      set_posts(MOCK_FORUM_DATA.posts.filter((post) => post.incident_id === incident_id));
    }
  }, []);

  const sync_outbox = useCallback(async () => {
    try {
      const sent_count = await flush_forum_outbox();
      if (sent_count > 0) {
        set_form_message({ type: "ok", text: `${sent_count} kabar dari antrean berhasil terkirim.` });
      }
    } catch {
      // IndexedDB tidak tersedia (mis. mode privat); antrean dilewati.
    }
    refresh_outbox();
  }, [refresh_outbox]);

  useEffect(() => {
    (async () => {
      try {
        const data = await api_get("/api/family-forum/incidents", { allow_mock_fallback: false });
        set_incidents(data.incidents || []);
        set_active_incident_id(data.incidents?.[0]?.incident_id || null);
      } catch {
        set_incidents(MOCK_FORUM_DATA.incidents);
        set_active_incident_id(MOCK_FORUM_DATA.incidents[0]?.incident_id || null);
        set_is_mock_data(true);
      }
    })();
    sync_outbox();
    window.addEventListener("online", sync_outbox);
    return () => window.removeEventListener("online", sync_outbox);
  }, [sync_outbox]);

  useEffect(() => {
    load_posts(active_incident_id);
  }, [active_incident_id, load_posts, outbox_items.length]);

  async function handle_submit_post(form_values) {
    const payload = build_post_payload(form_values, create_client_temp_id());
    const validation_error = validate_post_payload(payload);
    if (validation_error) {
      set_form_message({ type: "error", text: validation_error });
      return false;
    }
    set_is_sending(true);
    try {
      if (!navigator.onLine) throw new Error("OFFLINE");
      await api_post(build_posts_path(active_incident_id), payload);
      set_form_message({ type: "ok", text: "Kabar terkirim ke Posko." });
      load_posts(active_incident_id);
      return true;
    } catch (error) {
      if (is_rejected_by_server(error)) {
        set_form_message({ type: "error", text: "Kabar ditolak server. Periksa isi pesan (tanpa NIK/KTP)." });
        return false;
      }
      try {
        await queue_forum_post(active_incident_id, payload);
      } catch {
        set_form_message({ type: "error", text: "Tidak ada sinyal dan penyimpanan offline tidak tersedia. Salin ke SMS." });
        return false;
      }
      set_form_message({ type: "queued", text: "Tidak ada sinyal. Kabar disimpan di antrean dan akan terkirim otomatis." });
      refresh_outbox();
      return true;
    } finally {
      set_is_sending(false);
    }
  }

  const active_incident = incidents.find((item) => item.incident_id === active_incident_id);
  const incident_outbox = outbox_items.filter((item) => item.incident_id === active_incident_id);
  const matches_filter = (post) => category_filter === "all" || post.category === category_filter;

  return (
    <div className="space-y-4">
      <p className="rounded-lg border-2 border-amber-600 bg-amber-50 p-3 text-sm font-bold text-amber-900">
        {UNVERIFIED_DISCLAIMER}
      </p>

      <section className="rounded-lg border border-slate-300 bg-white p-4">
        <h2 className="text-base font-bold">Posko Kabar & Pencarian Keluarga</h2>
        {is_mock_data && (
          <p className="text-xs text-slate-600">Server tidak terjangkau — menampilkan data contoh.</p>
        )}
        <div className="mt-2 flex flex-wrap gap-2">
          {incidents.map((incident) => (
            <button
              key={incident.incident_id}
              type="button"
              onClick={() => set_active_incident_id(incident.incident_id)}
              className={`rounded border px-3 py-2 text-left text-sm ${
                incident.incident_id === active_incident_id
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-300 bg-slate-50"
              }`}
            >
              <span className="block font-bold">{incident.title}</span>
              <span className="block text-xs">{incident.location_name}</span>
            </button>
          ))}
          {incidents.length === 0 && <p className="text-sm">Belum ada ruang posko aktif.</p>}
        </div>
      </section>

      {active_incident && (
        <div className="grid gap-4 lg:grid-cols-2">
          <section className="space-y-3 rounded-lg border border-slate-300 bg-white p-4">
            <div className="flex flex-wrap gap-2">
              {[{ category: "all", label: "Semua" }, ...FORUM_CATEGORIES].map((item) => (
                <button
                  key={item.category}
                  type="button"
                  onClick={() => set_category_filter(item.category)}
                  className={`rounded px-3 py-1.5 text-sm font-semibold ${
                    category_filter === item.category
                      ? "bg-slate-900 text-white"
                      : "border border-slate-300 bg-slate-50"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {incident_outbox
              .filter((item) => matches_filter(item.payload))
              .map((item) => (
                <ForumPostCard key={item.client_temp_id} post={item.payload} outbox_status={item.sync_status}>
                  <div className="mt-2 flex gap-2">
                    <CopyButton
                      text={build_post_sms_text(item.payload)}
                      label="Salin ke SMS 2G"
                      class_name="rounded border border-slate-900 px-3 py-1.5 text-xs font-bold"
                    />
                    {item.sync_status === "failed" && (
                      <button
                        type="button"
                        onClick={() => remove_outbox_item(item.client_temp_id).then(refresh_outbox)}
                        className="rounded border border-red-700 px-3 py-1.5 text-xs font-bold text-red-800"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </ForumPostCard>
              ))}

            {posts.filter(matches_filter).map((post) => (
              <ForumPostCard key={post.post_id || post.client_temp_id} post={post} />
            ))}
            {posts.filter(matches_filter).length === 0 && (
              <p className="text-sm text-slate-600">Belum ada kabar pada kategori ini.</p>
            )}
          </section>

          <section className="rounded-lg border border-slate-300 bg-white p-4">
            <h3 className="mb-3 text-base font-bold">Kirim Kabar — {active_incident.title}</h3>
            {form_message && (
              <p
                role="status"
                className={`mb-3 rounded p-2 text-sm font-semibold ${
                  form_message.type === "error"
                    ? "bg-red-100 text-red-900"
                    : form_message.type === "queued"
                      ? "bg-slate-900 text-white"
                      : "bg-emerald-100 text-emerald-900"
                }`}
              >
                {form_message.text}
              </p>
            )}
            <ForumPostForm on_submit_post={handle_submit_post} is_sending={is_sending} />
          </section>
        </div>
      )}
    </div>
  );
}
