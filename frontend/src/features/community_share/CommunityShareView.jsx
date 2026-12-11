import { useEffect, useRef } from "react";
import { use_offline_pack } from "../../shared_ui/use_offline_pack.js";
import { use_voice_guide } from "../../shared_ui/use_voice_guide.js";
import { summarize_pack } from "../../shared_ui/pack_summary.js";
import CopyButton from "../../shared_ui/CopyButton.jsx";
import {
  WA_MAX_BYTES,
  build_loudspeaker_script,
  build_wa_link,
  build_wa_message,
  byte_length
} from "./share_text_builder.js";
import { download_canvas_png, draw_poster } from "./poster_canvas.js";

const CARD_CLASS = "rounded-lg border border-slate-300 bg-white p-4";
const ACTION_BUTTON = "rounded-md border border-slate-900 px-3 py-2 text-sm font-bold";

export default function CommunityShareView() {
  const { pack, is_mock } = use_offline_pack();
  const voice_guide = use_voice_guide();
  const poster_ref = useRef(null);

  const summary = summarize_pack(pack);
  const loudspeaker_script = build_loudspeaker_script(summary);
  const wa_message = build_wa_message(summary);
  const wa_bytes = byte_length(wa_message);

  useEffect(() => {
    if (poster_ref.current) draw_poster(poster_ref.current, summary);
  }, [pack]);

  const poster_file_name = `kartu_siaga_${summary.label.toLowerCase().replace(/[^a-z0-9]+/g, "_")}.png`;

  return (
    <div className="space-y-4">
      <div className={CARD_CLASS}>
        <h2 className="text-base font-bold text-slate-900">Sebar ke Warga — 1 HP untuk 1 RT</h2>
        <p className="text-sm text-slate-700">
          {is_mock
            ? "Memakai data contoh karena belum ada paket offline tersimpan."
            : `Berdasarkan paket offline: ${summary.label}`}
        </p>
      </div>

      <section className={CARD_CLASS}>
        <h3 className="font-bold">1. Naskah Pengeras Suara (±30 detik)</h3>
        <p className="mt-2 rounded bg-slate-100 p-3 text-base leading-relaxed">{loudspeaker_script}</p>
        <div className="mt-3 flex flex-wrap gap-2">
          <CopyButton text={loudspeaker_script} label="Salin Naskah" class_name={ACTION_BUTTON} />
          <button
            type="button"
            disabled={!voice_guide.is_supported}
            onClick={() =>
              voice_guide.is_speaking
                ? voice_guide.stop_speaking()
                : voice_guide.start_speaking([loudspeaker_script])
            }
            className={`${ACTION_BUTTON} disabled:opacity-40`}
          >
            {voice_guide.is_speaking ? "Hentikan Suara" : "Bacakan dengan Suara"}
          </button>
        </div>
            {voice_guide.has_failed && (
              <p className="mt-2 text-sm font-semibold text-red-800">Suara gagal diputar. Pasang suara Bahasa Indonesia di pengaturan Text-to-Speech HP.</p>
            )}
      </section>

      <section className={CARD_CLASS}>
        <h3 className="font-bold">2. Pesan WA Grup RT (ringan untuk sinyal 2G)</h3>
        <pre className="mt-2 whitespace-pre-wrap rounded bg-slate-100 p-3 font-sans text-sm">{wa_message}</pre>
        <p className="mt-1 text-xs text-slate-600">
          Ukuran {wa_bytes} byte (batas {WA_MAX_BYTES} byte)
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <CopyButton text={wa_message} label="Salin Pesan" class_name={ACTION_BUTTON} />
          <a href={build_wa_link(wa_message)} target="_blank" rel="noopener noreferrer" className={ACTION_BUTTON}>
            Kirim lewat WhatsApp
          </a>
        </div>
      </section>

      <section className={CARD_CLASS}>
        <h3 className="font-bold">3. Kartu/Poster Siaga Keluarga (PNG ukuran A4)</h3>
        <canvas
          ref={poster_ref}
          className="mt-2 h-auto w-full max-w-sm border border-slate-300"
          aria-label="Pratinjau kartu siaga keluarga"
        />
        <button
          type="button"
          onClick={() => download_canvas_png(poster_ref.current, poster_file_name)}
          className={`${ACTION_BUTTON} mt-3`}
        >
          Unduh PNG
        </button>
      </section>
    </div>
  );
}
