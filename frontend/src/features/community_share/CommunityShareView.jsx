import { useEffect, useRef, useState } from "react";
import { use_offline_pack } from "../../shared_ui/use_offline_pack.js";
import { use_voice_guide } from "../../shared_ui/use_voice_guide.js";
import { summarize_pack } from "../../shared_ui/pack_summary.js";
import CopyButton from "../../shared_ui/CopyButton.jsx";
import {
  CivicCard,
  MegaphoneIcon,
  SceneryHeaderBanner,
  SmsSignalIcon,
  VoiceSpeakerIcon
} from "../../shared_ui/design_system/index.js";
import { CHIP_ACTIVE, CHIP_IDLE, INK_BUTTON, OUTLINE_BUTTON } from "../../shared_ui/ui_classes.js";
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

export default function CommunityShareView() {
  const { pack, is_mock } = use_offline_pack();
  const voice_guide = use_voice_guide();
  const poster_ref = useRef(null);
  const [active_format, set_active_format] = useState("loudspeaker");

  const summary = summarize_pack(pack);
  const loudspeaker_script = build_loudspeaker_script(summary);
  const wa_message = build_wa_message(summary);
  const wa_bytes = byte_length(wa_message);

  useEffect(() => {
    if (!poster_ref.current) return;
    draw_poster(poster_ref.current, summary);
    // Gambar ulang setelah huruf web siap; tanpa internet tetap memakai huruf sistem.
    document.fonts?.ready.then(() => {
      if (poster_ref.current) draw_poster(poster_ref.current, summary);
    });
  }, [pack]);

  const poster_file_name = `kartu_siaga_${summary.label.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.png`;

  return (
    <div className="space-y-6">
      <SceneryHeaderBanner
        title="Sebar ke Warga"
        subtitle="Siap dipakai Ketua RT, pengurus masjid, atau keluarga untuk ditempel di pintu rumah dan dibagikan ke grup WA."
        meta_right={
          <span className="inline-flex items-center rounded-full border border-[#E4E0D6] bg-[#FFFFFF] px-3 py-1 text-xs font-semibold text-[#141413]">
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
          <div role="tablist" aria-label="Format pesan" className="flex flex-wrap gap-2">
            {TEXT_FORMATS.map((format_item) => {
              const FormatIcon = format_item.icon_component;
              const is_active = active_format === format_item.format_id;
              return (
                <button
                  key={format_item.format_id}
                  type="button"
                  role="tab"
                  aria-selected={is_active}
                  onClick={() => set_active_format(format_item.format_id)}
                  className={is_active ? CHIP_ACTIVE : CHIP_IDLE}
                >
                  <FormatIcon size={16} />
                  {format_item.label}
                </button>
              );
            })}
          </div>

          {active_format === "loudspeaker" ? (
            <div role="tabpanel" className="mt-4 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#5C5C57]">
                Naskah ±30 detik
              </p>
              <p className="rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] p-4 text-base leading-relaxed text-[#141413]">
                {loudspeaker_script}
              </p>
              {voice_guide.has_failed && (
                <p className="text-sm font-semibold text-[#C81E1E]">
                  Suara gagal diputar. Pasang suara Bahasa Indonesia di pengaturan Text-to-Speech HP.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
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
                  {voice_guide.is_speaking ? "Hentikan Suara" : "Bacakan dengan Suara"}
                </button>
                <CopyButton text={loudspeaker_script} label="Salin Naskah" class_name={OUTLINE_BUTTON} />
              </div>
            </div>
          ) : (
            <div role="tabpanel" className="mt-4 space-y-3">
              <p className="flex items-center justify-between text-xs font-semibold uppercase tracking-wider text-[#5C5C57]">
                <span>Ringan untuk sinyal 2G</span>
                <span className="genting-tabular font-mono normal-case tracking-normal">
                  {wa_bytes} / {WA_MAX_BYTES} byte
                </span>
              </p>
              <pre className="max-h-72 overflow-y-auto whitespace-pre-wrap rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] p-4 font-sans text-sm text-[#141413]">
                {wa_message}
              </pre>
              <div className="flex flex-wrap gap-2">
                <a href={build_wa_link(wa_message)} target="_blank" rel="noopener noreferrer" className={INK_BUTTON}>
                  <SmsSignalIcon size={18} />
                  Kirim lewat WhatsApp
                </a>
                <CopyButton text={wa_message} label="Salin Pesan" class_name={OUTLINE_BUTTON} />
              </div>
            </div>
          )}
        </CivicCard>

        <CivicCard
          className="lg:col-span-6"
          title="Poster Siaga Keluarga (A4)"
          subtitle="Tempel di pintu rumah atau bagikan ke grup RT."
        >
          <canvas
            ref={poster_ref}
            className="h-auto w-full rounded-2xl border border-[#E4E0D6]"
            aria-label="Pratinjau poster siaga keluarga"
          />
          <button
            type="button"
            onClick={() => download_canvas_png(poster_ref.current, poster_file_name)}
            className={`${INK_BUTTON} mt-3 w-full`}
          >
            Unduh Poster (PNG)
          </button>
        </CivicCard>
      </div>
    </div>
  );
}
