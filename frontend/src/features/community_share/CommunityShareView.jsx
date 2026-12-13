import { useEffect, useRef, useState } from "react";
import { use_offline_pack } from "../../shared_ui/use_offline_pack.js";
import { use_voice_guide } from "../../shared_ui/use_voice_guide.js";
import { summarize_pack } from "../../shared_ui/pack_summary.js";
import CopyButton from "../../shared_ui/CopyButton.jsx";
import {
  CivicCard,
  MegaphoneIcon,
  MorphPillGroup,
  SceneryHeaderBanner,
  SmsSignalIcon,
  VoiceSpeakerIcon
} from "../../shared_ui/design_system/index.js";
import { INK_BUTTON, OUTLINE_BUTTON } from "../../shared_ui/ui_classes.js";
import {
  WA_MAX_BYTES,
  build_loudspeaker_script,
  build_wa_link,
  build_wa_message,
  byte_length
} from "./share_text_builder.js";
import { download_canvas_png, draw_poster } from "./poster_canvas.js";

const TEXT_FORMATS = [
  { format_id: "loudspeaker", label: "Pengeras Suara", icon_component: MegaphoneIcon },
  { format_id: "whatsapp", label: "Pesan WA RT", icon_component: SmsSignalIcon }
];

const POSTER_MODES = [
  { id: "full", label: "Lengkap" },
  { id: "compact", label: "Ringkas" }
];

export default function CommunityShareView() {
  const { pack, is_mock } = use_offline_pack();
  const voice_guide = use_voice_guide();
  const poster_ref = useRef(null);
  const [active_format, set_active_format] = useState("loudspeaker");
  const [family_name, set_family_name] = useState("");
  const [local_contact, set_local_contact] = useState("");
  const [layout_mode, set_layout_mode] = useState("full");
  const [preview_modal_url, set_preview_modal_url] = useState("");

  const summary = summarize_pack(pack);
  const loudspeaker_script = build_loudspeaker_script(summary);
  const wa_message = build_wa_message(summary);
  const wa_bytes = byte_length(wa_message);

  useEffect(() => {
    if (!poster_ref.current) return;
    const poster_options = { family_name, local_contact, layout_mode };
    draw_poster(poster_ref.current, summary, poster_options);
    document.fonts?.ready.then(() => {
      if (poster_ref.current) {
        draw_poster(poster_ref.current, summary, poster_options);
      }
    });
  }, [pack, family_name, local_contact, layout_mode]);

  useEffect(() => {
    if (!preview_modal_url) return undefined;
    const handle_key_down = (event) => {
      if (event.key === "Escape") {
        set_preview_modal_url("");
      }
    };
    window.addEventListener("keydown", handle_key_down);
    return () => window.removeEventListener("keydown", handle_key_down);
  }, [preview_modal_url]);

  const poster_file_name = `kartu_siaga_${summary.label.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.png`;

  const handle_open_preview = () => {
    if (!poster_ref.current) return;
    set_preview_modal_url(poster_ref.current.toDataURL("image/png"));
  };

  return (
    <div className="space-y-6">
      <SceneryHeaderBanner
        title="Sebar ke Warga"
        subtitle="Naskah pengeras suara, pesan WA RT, dan poster cetak A4."
        banner_src="/assets/banner_sebar_brush.webp"
        meta_right={
          <span className="inline-flex items-center rounded-full border border-[#DFD7C8] bg-[#FCF9F2] px-3 py-1 text-xs font-semibold text-[#141413]">
            {is_mock ? "Contoh: Merapi" : summary.label}
          </span>
        }
      />

      <div className="grid items-start gap-6 lg:grid-cols-12">
        <CivicCard
          className="lg:col-span-6"
          title="Naskah &amp; Pesan Warga"
          subtitle="Pilih format pengumuman suara RT atau pesan singkat WhatsApp."
        >
          <MorphPillGroup
            role_mode="tablist"
            aria_label="Format pesan warga"
            size="sm"
            active_id={active_format}
            on_select={set_active_format}
            tray_class="inline-flex flex-wrap items-center gap-1 rounded-full border border-[#DFD7C8] bg-[#F4EFE4] p-1"
            options={TEXT_FORMATS.map((format_item) => ({
              id: format_item.format_id,
              label: format_item.label,
              icon_component: format_item.icon_component
            }))}
          />

          {active_format === "loudspeaker" ? (
            <div role="tabpanel" className="mt-4 space-y-3.5">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full border border-[#DFD7C8] bg-[#F4EFE4] px-3 py-1 text-xs font-semibold text-[#59564F]">
                  Durasi baca ±30 detik
                </span>
              </div>
              <p className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-4 text-base leading-relaxed text-[#141413]">
                {loudspeaker_script}
              </p>
              {voice_guide.has_failed && (
                <p className="text-sm font-semibold text-[#C81E1E]">
                  Suara gagal diputar. Pasang suara Bahasa Indonesia di pengaturan Text-to-Speech HP.
                </p>
              )}
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  disabled={!voice_guide.is_supported}
                  onClick={() =>
                    voice_guide.is_speaking
                      ? voice_guide.stop_speaking()
                      : voice_guide.start_speaking([loudspeaker_script])
                  }
                  className={INK_BUTTON}
                >
                  <VoiceSpeakerIcon size={18} />
                  <span>{voice_guide.is_speaking ? "Hentikan Suara" : "Bacakan dengan Suara"}</span>
                </button>
                <CopyButton text={loudspeaker_script} label="Salin Naskah" class_name={OUTLINE_BUTTON} />
              </div>
            </div>
          ) : (
            <div role="tabpanel" className="mt-4 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center rounded-full border border-[#DFD7C8] bg-[#F4EFE4] px-3 py-1 text-xs font-semibold text-[#59564F]">
                  Ringan untuk sinyal 2G
                </span>
                <span className="genting-tabular rounded-full border border-[#DFD7C8] bg-[#F4EFE4] px-3 py-1 font-mono text-xs font-semibold text-[#141413]">
                  {wa_bytes} / {WA_MAX_BYTES} byte
                </span>
              </div>
              <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-4 font-sans text-sm leading-relaxed text-[#141413]">
                {wa_message}
              </pre>
              <div className="flex flex-wrap gap-2.5">
                <a href={build_wa_link(wa_message)} target="_blank" rel="noopener noreferrer" className={INK_BUTTON}>
                  <SmsSignalIcon size={18} />
                  <span>Kirim lewat WhatsApp</span>
                </a>
                <CopyButton text={wa_message} label="Salin Pesan" class_name={OUTLINE_BUTTON} />
              </div>
            </div>
          )}
        </CivicCard>

        <CivicCard
          className="lg:col-span-6"
          title="Poster Siaga Keluarga (A4)"
          subtitle="Sesuaikan info keluarga lalu cetak atau bagikan ke grup RT."
        >
          {/* Kontrol Cepat Interaktif Poster (Real-time Canvas Update) */}
          <div className="mb-4 space-y-3 rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-3.5">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#59564F]">
                  Nama Keluarga / RT
                </span>
                <input
                  type="text"
                  value={family_name}
                  onChange={(event) => set_family_name(event.target.value)}
                  maxLength={48}
                  placeholder="mis. Kel. Bpk. Haryono / RT 04"
                  className="mt-1 w-full rounded-xl border border-[#DFD7C8] bg-[#FCF9F2] px-3 py-2 text-xs font-medium text-[#141413] placeholder:text-[#8A8478] focus:border-[#141413] focus:outline-none"
                />
              </label>
              <label className="block">
                <span className="text-[11px] font-bold uppercase tracking-wider text-[#59564F]">
                  Kontak RT / Darurat Lokal
                </span>
                <input
                  type="text"
                  value={local_contact}
                  onChange={(event) => set_local_contact(event.target.value)}
                  maxLength={36}
                  placeholder="mis. 0812-xxxx (Ketua RT)"
                  className="mt-1 w-full rounded-xl border border-[#DFD7C8] bg-[#FCF9F2] px-3 py-2 text-xs font-medium text-[#141413] placeholder:text-[#8A8478] focus:border-[#141413] focus:outline-none"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#59564F]">
                Tampilan Poster
              </span>
              <MorphPillGroup
                role_mode="tablist"
                aria_label="Mode tampilan poster A4"
                size="sm"
                active_id={layout_mode}
                on_select={set_layout_mode}
                tray_class="inline-flex items-center gap-1 rounded-full border border-[#DFD7C8] bg-[#FCF9F2] p-1"
                options={POSTER_MODES}
              />
            </div>
          </div>

          <canvas
            ref={poster_ref}
            className="h-auto w-full rounded-2xl border border-[#D7CEBC]"
            aria-label="Pratinjau poster siaga keluarga"
          />

          <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => download_canvas_png(poster_ref.current, poster_file_name)}
              className={`${INK_BUTTON} flex-1 whitespace-nowrap`}
            >
              Unduh Poster (PNG)
            </button>
            <button
              type="button"
              onClick={handle_open_preview}
              className={`${OUTLINE_BUTTON} whitespace-nowrap`}
            >
              Perbesar Pratinjau
            </button>
          </div>
        </CivicCard>
      </div>

      {/* Modal Pratinjau Poster Penuh (Solid High-Contrast, Tanpa Backdrop-Blur) */}
      {preview_modal_url && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Pratinjau ukuran penuh Poster Siaga Keluarga"
          className="fixed inset-0 z-[70] flex items-center justify-center bg-[#141413]/80 p-4"
          onClick={() => set_preview_modal_url("")}
        >
          <div
            className="genting-popover-morph flex max-h-[92vh] w-full max-w-2xl flex-col overflow-hidden rounded-3xl border border-[#DFD7C8] bg-[#F4EFE4] shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-[#DFD7C8] bg-[#FCF9F2] px-5 py-3.5">
              <div className="min-w-0">
                <h2 className="truncate text-base font-bold text-[#141413]">
                  Pratinjau Poster Siaga (A4)
                </h2>
                <p className="text-xs text-[#59564F]">
                  Siap dicetak atau dibagikan ke grup warga.
                </p>
              </div>
              <button
                type="button"
                onClick={() => set_preview_modal_url("")}
                className="genting-btn-tactile rounded-full border border-[#DFD7C8] bg-[#F4EFE4] px-3.5 py-1.5 text-xs font-semibold text-[#141413] hover:bg-[#EAE2D3]"
              >
                Tutup
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 sm:p-5">
              <img
                src={preview_modal_url}
                alt="Pratinjau ukuran penuh poster siaga keluarga A4"
                className="mx-auto h-auto max-w-full rounded-2xl border border-[#D7CEBC]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[#DFD7C8] bg-[#FCF9F2] px-5 py-3.5">
              <button
                type="button"
                onClick={() => set_preview_modal_url("")}
                className={OUTLINE_BUTTON}
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => download_canvas_png(poster_ref.current, poster_file_name)}
                className={INK_BUTTON}
              >
                Unduh Poster (PNG)
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
