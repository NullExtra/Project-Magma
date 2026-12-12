import { useCallback, useEffect, useState } from "react";
import { api_get, api_post } from "../../shared_api_client.js";
import { create_client_temp_id } from "../../shared_ui/copy_text.js";
import CopyButton from "../../shared_ui/CopyButton.jsx";
import {
  AlertOctagonIcon,
  CivicCard,
  HazardStatusBadge,
  LandslideIcon,
  SeismicWaveIcon,
  VolcanoIcon,
  WifiSyncIcon
} from "../../shared_ui/design_system/index.js";
import {
  CHIP_ACTIVE,
  CHIP_IDLE,
  NOTICE_BASE,
  NOTICE_TONE,
  OUTLINE_BUTTON
} from "../../shared_ui/ui_classes.js";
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

const TAG_LABEL = Object.fromEntries(VULNERABLE_TAGS.map((item) => [item.tag, item.label]));

// Warna + bentuk + teks (double-encoding) untuk tiap kategori laporan warga.
const CATEGORY_DISPLAY = {
  safe: { rail_color: "bg-[#15803D]", badge_level: "normal", badge_label: "KABAR SELAMAT" },
  missing: { rail_color: "bg-[#B45309]", badge_level: "siaga", badge_label: "CARI KELUARGA" },
  need_help: { rail_color: "bg-[#C81E1E]", badge_level: "awas", badge_label: "BUTUH BANTUAN" }
};

const HAZARD_ICON = {
  volcano_eruption: VolcanoIcon,
  earthquake: SeismicWaveIcon,
  ground_movement: LandslideIcon
};

function ForumPostCard({ post, outbox_status, children }) {
  const display = CATEGORY_DISPLAY[post.category] || CATEGORY_DISPLAY.safe;
  const meta_text = [
    post.reporter_name && `Pelapor: ${post.reporter_name}`,
    post.contact_hint && `Kontak: ${post.contact_hint}`
  ]
    .filter(Boolean)
    .join(" · ");

  // Rel kiri digambar sebagai elemen sendiri karena border bawaan kartu menimpa border-l.
  return (
    <article className="relative overflow-hidden rounded-xl border border-[#E6E5E0] bg-[#FFFFFF] py-3.5 pl-5 pr-4">
      <span aria-hidden="true" className={`absolute inset-y-0 left-0 w-1 ${display.rail_color}`} />
      <div className="flex flex-wrap items-center gap-1.5">
        <HazardStatusBadge level={display.badge_level} label={display.badge_label} compact />
        {post.vulnerable_tags?.map((tag) => (
          <HazardStatusBadge key={tag} level="awas" label={TAG_LABEL[tag] || tag} compact />
        ))}
      </div>
      <h3 className="mt-2 text-base font-bold text-[#141413]">{post.person_name}</h3>
      {post.location_note && <p className="text-xs text-[#5C5C57]">{post.location_note}</p>}
      <div className="mt-2 border-t border-[#E6E5E0] pt-2">
        <p className="text-sm text-[#141413]">{post.message}</p>
        {meta_text && <p className="mt-1.5 text-xs text-[#5C5C57]">{meta_text}</p>}
      </div>
      {outbox_status && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E6E5E0] pt-3">
          {outbox_status === "pending" ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B45309]">
              <WifiSyncIcon size={16} />
              Menunggu Sinyal — Akan Terkirim Otomatis
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#C81E1E]">
              <AlertOctagonIcon size={16} />
              Ditolak server — periksa isi pesan
            </span>
          )}
          <div className="ml-auto flex gap-2">{children}</div>
        </div>
      )}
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-[#E6E5E0] border-l-[3px] border-l-[#B45309] bg-[#FFFFFF] px-4 py-3">
        <HazardStatusBadge level="unverified" />
        <p className="text-sm font-semibold text-[#141413]">{UNVERIFIED_DISCLAIMER}</p>
      </div>

      <CivicCard title="Posko Kabar & Pencarian Keluarga" subtitle="Pilih kejadian untuk melihat dan mengirim kabar.">
        <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {incidents.map((incident) => {
            const is_active = incident.incident_id === active_incident_id;
            const IncidentIcon = HAZARD_ICON[incident.hazard_type] || AlertOctagonIcon;
            return (
              <button
                key={incident.incident_id}
                type="button"
                onClick={() => set_active_incident_id(incident.incident_id)}
                aria-pressed={is_active}
                className={`genting-btn-tactile flex min-h-[56px] items-center gap-3 rounded-lg border px-3 py-2 text-left ${
                  is_active
                    ? "border-[#141413] bg-[#141413] text-[#FFFFFF]"
                    : "border-[#E6E5E0] bg-[#FFFFFF] text-[#141413] hover:bg-[#F7F7F5]"
                }`}
              >
                <IncidentIcon size={22} className="shrink-0" />
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{incident.title}</span>
                  <span className={`block truncate text-xs ${is_active ? "text-[#E6E5E0]" : "text-[#5C5C57]"}`}>
                    {incident.location_name}
                  </span>
                </span>
              </button>
            );
          })}
          {incidents.length === 0 && <p className="text-sm text-[#5C5C57]">Belum ada posko aktif.</p>}
        </div>
        {is_mock_data && (
          <details className="mt-3 text-xs text-[#5C5C57]">
            <summary className="cursor-pointer select-none font-medium">Info Sumber & Teknis</summary>
            <p className="mt-1">Server posko belum terjangkau, sehingga yang tampil adalah contoh kabar.</p>
          </details>
        )}
      </CivicCard>

      {active_incident && (
        <div className="grid gap-6 lg:grid-cols-12">
          <section className="space-y-3 lg:col-span-7">
            <div className="flex flex-wrap gap-2">
              {[{ category: "all", label: "Semua" }, ...FORUM_CATEGORIES].map((item) => (
                <button
                  key={item.category}
                  type="button"
                  onClick={() => set_category_filter(item.category)}
                  aria-pressed={category_filter === item.category}
                  className={category_filter === item.category ? CHIP_ACTIVE : CHIP_IDLE}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {incident_outbox
              .filter((item) => matches_filter(item.payload))
              .map((item) => (
                <ForumPostCard key={item.client_temp_id} post={item.payload} outbox_status={item.sync_status}>
                  <CopyButton text={build_post_sms_text(item.payload)} label="Salin ke SMS 2G" class_name={OUTLINE_BUTTON} />
                  {item.sync_status === "failed" && (
                    <button
                      type="button"
                      onClick={() => remove_outbox_item(item.client_temp_id).then(refresh_outbox)}
                      className={OUTLINE_BUTTON}
                    >
                      Hapus
                    </button>
                  )}
                </ForumPostCard>
              ))}

            {posts.filter(matches_filter).map((post) => (
              <ForumPostCard key={post.post_id || post.client_temp_id} post={post} />
            ))}
            {posts.filter(matches_filter).length === 0 && (
              <p className="rounded-lg border border-dashed border-[#CFCDC6] bg-[#FFFFFF] p-4 text-sm text-[#5C5C57]">
                Belum ada kabar pada kategori ini.
              </p>
            )}
          </section>

          <div className="lg:col-span-5">
            <CivicCard title="Kirim Kabar" subtitle={active_incident.title} className="lg:sticky lg:top-[84px]">
              {form_message && (
                <p role="status" className={`mb-4 ${NOTICE_BASE} ${NOTICE_TONE[form_message.type]}`}>
                  {form_message.text}
                </p>
              )}
              <ForumPostForm on_submit_post={handle_submit_post} is_sending={is_sending} />
            </CivicCard>
          </div>
        </div>
      )}
    </div>
  );
}
