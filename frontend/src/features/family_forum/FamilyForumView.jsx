import { useCallback, useEffect, useState } from "react";
import { api_get, api_post } from "../../shared_api_client.js";
import { create_client_temp_id } from "../../shared_ui/copy_text.js";
import CopyButton from "../../shared_ui/CopyButton.jsx";
import {
  AlertOctagonIcon,
  CivicCard,
  FamilyBeaconIcon,
  HazardStatusBadge,
  LandslideIcon,
  MorphPillGroup,
  SafeAssemblyIcon,
  SceneryHeaderBanner,
  SeismicWaveIcon,
  VolcanoIcon,
  WifiSyncIcon
} from "../../shared_ui/design_system/index.js";
import {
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

// Warna + bentuk + teks + medali ikon (double-encoding) untuk tiap kategori laporan warga.
const CATEGORY_DISPLAY = {
  safe: {
    card_tone: "aman",
    badge_level: "normal",
    badge_label: "KABAR SELAMAT",
    icon_component: SafeAssemblyIcon,
    medallion_bg: "bg-[#EFF7F2]",
    medallion_border: "border-[#CBE3D2]",
    medallion_ink: "text-[#15803D]"
  },
  missing: {
    card_tone: "siaga",
    badge_level: "siaga",
    badge_label: "CARI KELUARGA",
    icon_component: FamilyBeaconIcon,
    medallion_bg: "bg-[#FAF3E6]",
    medallion_border: "border-[#EBD5B3]",
    medallion_ink: "text-[#B45309]"
  },
  need_help: {
    card_tone: "awas",
    badge_level: "awas",
    badge_label: "BUTUH BANTUAN",
    icon_component: AlertOctagonIcon,
    medallion_bg: "bg-[#FCF2F2]",
    medallion_border: "border-[#EABABA]",
    medallion_ink: "text-[#C81E1E]"
  }
};

const HAZARD_ICON = {
  volcano_eruption: VolcanoIcon,
  earthquake: SeismicWaveIcon,
  ground_movement: LandslideIcon
};

function ForumPostCard({ post, outbox_status, children }) {
  const display = CATEGORY_DISPLAY[post.category] || CATEGORY_DISPLAY.safe;
  const CategoryIcon = display.icon_component;
  const meta_text = [
    post.reporter_name && `Pelapor: ${post.reporter_name}`,
    post.contact_hint && `Kontak: ${post.contact_hint}`
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <CivicCard status_tone={display.card_tone} padding="compact" interactive>
      <div className="flex flex-wrap items-start justify-between gap-2.5">
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            aria-hidden="true"
            className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border ${display.medallion_bg} ${display.medallion_border} ${display.medallion_ink}`}
          >
            <CategoryIcon size={18} />
          </span>
          <div className="min-w-0 flex-1">
            <h3 className="truncate text-lg font-bold leading-snug text-[#141413]">
              {post.person_name}
            </h3>
            {post.location_note ? (
              <p className="truncate text-xs font-medium text-[#59564F]">{post.location_note}</p>
            ) : null}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <HazardStatusBadge level={display.badge_level} label={display.badge_label} compact />
          {post.vulnerable_tags?.map((tag) => (
            <HazardStatusBadge key={tag} level="awas" label={TAG_LABEL[tag] || tag} compact />
          ))}
        </div>
      </div>

      <p className="mt-3 text-sm leading-relaxed text-[#1F1D1A]">{post.message}</p>

      {meta_text ? (
        <p className="mt-3.5 rounded-2xl border border-[#E5DEC9] bg-[#F4EFE4] px-3.5 py-2 text-xs font-medium text-[#4D4A43]">
          {meta_text}
        </p>
      ) : null}

      {outbox_status && (
        <div className="mt-3 flex flex-wrap items-center gap-2 border-t border-[#E7DFD0] pt-3">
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
    </CivicCard>
  );
}

export default function FamilyForumView() {
  const [incidents, set_incidents] = useState([]);
  const [is_loading_incidents, set_is_loading_incidents] = useState(true);
  const [is_loading_posts, set_is_loading_posts] = useState(false);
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
    set_is_loading_posts(true);
    try {
      const data = await api_get(build_posts_path(incident_id), { allow_mock_fallback: false });
      set_posts(data.posts || []);
    } catch {
      set_posts(MOCK_FORUM_DATA.posts.filter((post) => post.incident_id === incident_id));
    } finally {
      set_is_loading_posts(false);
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
    let is_cancelled = false;
    (async () => {
      set_is_loading_incidents(true);
      try {
        const data = await api_get("/api/family-forum/incidents", { allow_mock_fallback: false });
        if (!is_cancelled) {
          set_incidents(data.incidents || []);
          set_active_incident_id(data.incidents?.[0]?.incident_id || null);
        }
      } catch {
        if (!is_cancelled) {
          set_incidents(MOCK_FORUM_DATA.incidents);
          set_active_incident_id(MOCK_FORUM_DATA.incidents[0]?.incident_id || null);
          set_is_mock_data(true);
        }
      } finally {
        if (!is_cancelled) {
          set_is_loading_incidents(false);
        }
      }
    })();
    sync_outbox();
    window.addEventListener("online", sync_outbox);
    return () => {
      is_cancelled = true;
      window.removeEventListener("online", sync_outbox);
    };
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
      <SceneryHeaderBanner
        title="Posko Kabar Keluarga"
        subtitle="Pantau dan kirim kabar keluarga untuk tiap kejadian."
        banner_src="/assets/banner_posko_brush.webp"
        meta_right={<HazardStatusBadge level="unverified" label={UNVERIFIED_DISCLAIMER} compact />}
      >
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {is_loading_incidents ? (
            <>
              <p role="status" className="col-span-full text-sm font-medium text-[#59564F]">
                Memuat daftar posko aktif...
              </p>
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  aria-hidden="true"
                  className="flex min-h-[56px] animate-pulse items-center gap-3 rounded-2xl border border-[#DDD5C5] bg-[#FCF9F2] p-3.5"
                >
                  <span className="h-5 w-5 shrink-0 rounded-full bg-[#E5DEC9]" />
                  <span className="flex-1 space-y-1.5">
                    <span className="block h-3.5 w-3/4 rounded-full bg-[#E5DEC9]" />
                    <span className="block h-2.5 w-1/2 rounded-full bg-[#F4EFE4]" />
                  </span>
                </div>
              ))}
            </>
          ) : (
            <>
              {incidents.map((incident) => {
                const is_active = incident.incident_id === active_incident_id;
                const IncidentIcon = HAZARD_ICON[incident.hazard_type] || AlertOctagonIcon;
                return (
                  <button
                    key={incident.incident_id}
                    type="button"
                    onClick={() => set_active_incident_id(incident.incident_id)}
                    aria-pressed={is_active}
                    className={`genting-btn-tactile flex min-h-[56px] items-center gap-3 rounded-2xl border px-4 py-3 text-left ${
                      is_active
                        ? "border-[#141413] bg-[#141413] text-[#FFFFFF]"
                        : "border-[#DDD5C5] bg-[#FCF9F2] text-[#141413] hover:bg-[#F4EFE4]"
                    }`}
                  >
                    <IncidentIcon size={20} className="shrink-0" />
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-semibold">{incident.title}</span>
                      <span className={`block truncate text-xs ${is_active ? "text-[#E2DDD2]" : "text-[#59564F]"}`}>
                        {incident.location_name}
                      </span>
                    </span>
                  </button>
                );
              })}
              {incidents.length === 0 && (
                <p className="text-sm text-[#59564F]">Belum ada posko aktif.</p>
              )}
            </>
          )}
        </div>
        {is_mock_data && (
          <details className="mt-3 text-xs text-[#59564F]">
            <summary className="cursor-pointer select-none font-medium">Info Sumber &amp; Teknis</summary>
            <p className="mt-1">Server posko belum terjangkau, sehingga yang tampil adalah contoh kabar.</p>
          </details>
        )}
      </SceneryHeaderBanner>

      {active_incident && (
        <div className="grid items-start gap-6 lg:grid-cols-12">
          <section className="space-y-3 lg:col-span-7">
            <MorphPillGroup
              role_mode="group"
              aria_label="Filter kategori kabar warga"
              size="sm"
              active_id={category_filter}
              on_select={set_category_filter}
              tray_class="inline-flex flex-wrap items-center gap-1 rounded-full border border-[#DDD5C5] bg-[#FCF9F2] p-1"
              options={[{ category: "all", label: "Semua" }, ...FORUM_CATEGORIES].map((item) => ({
                id: item.category,
                label: item.label
              }))}
            />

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

            {is_loading_posts && posts.length === 0 ? (
              <p
                role="status"
                className="rounded-2xl border border-[#DDD5C5] bg-[#FCF9F2] p-4 text-sm font-medium text-[#59564F]"
              >
                Memuat kabar warga...
              </p>
            ) : (
              <>
                {posts.filter(matches_filter).map((post) => (
                  <ForumPostCard key={post.post_id || post.client_temp_id} post={post} />
                ))}
                {!is_loading_posts && posts.filter(matches_filter).length === 0 && (
                  <p className="rounded-2xl border border-dashed border-[#CBC1AE] bg-[#FCF9F2] p-4 text-sm text-[#59564F]">
                    Belum ada kabar pada kategori ini.
                  </p>
                )}
              </>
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
