import { useState } from "react";
import { api_post } from "../../shared_api_client.js";
import {
  ChevronRailIcon,
  CivicCard,
  FactVerifySealIcon,
  HazardStatusBadge,
  ListRowRail,
  MapScaleDivider
} from "../../shared_ui/design_system/index.js";
import {
  CHIP_IDLE,
  INK_BUTTON,
  INPUT_FIELD,
  NOTICE_BASE,
  NOTICE_TONE,
  OUTLINE_BUTTON
} from "../../shared_ui/ui_classes.js";

const MAX_QUERY_LENGTH = 2000;

const VOLCANO_SELECT_OPTIONS = [
  { code: "", label: "Deteksi Otomatis dari Pesan" },
  { code: "MER", label: "Gunung Merapi (MER)" },
  { code: "SMR", label: "Gunung Semeru (SMR)" },
  { code: "LWT", label: "Gunung Lewotobi Laki-laki (LWT)" },
  { code: "KRA", label: "Gunung Anak Krakatau (KRA)" },
  { code: "LEW", label: "Gunung Ili Lewotolok (LEW)" },
  { code: "AGU", label: "Gunung Agung (AGU)" }
];

const QUICK_SAMPLE_CLAIMS = [
  {
    id: "merapi_awas",
    chip_label: "Cek klaim: Merapi berstatus Awas",
    query_text: "Benarkah Gunung Merapi statusnya Awas hari ini?",
    volcano_code: "MER"
  },
  {
    id: "merapi_siaga",
    chip_label: "Cek klaim: Merapi Level III Siaga",
    query_text: "Status Gunung Merapi saat ini Level III Siaga sesuai data resmi.",
    volcano_code: "MER"
  },
  {
    id: "gempa_tanimbar",
    chip_label: "Cek klaim: Gempa Tanimbar M 5.5",
    query_text: "Gempa bumi M 5.5 di Tanimbar tidak berpotensi tsunami.",
    volcano_code: ""
  }
];

const VERDICT_META = {
  matched_official: {
    badge_level: "normal",
    badge_label: "Cocok",
    card_tone: "aman"
  },
  mismatch_or_outdated: {
    badge_level: "awas",
    badge_label: "Tidak Sesuai atau Kedaluwarsa",
    card_tone: "awas"
  },
  unverified_claim: {
    badge_level: "unverified",
    badge_label: "Belum Terverifikasi",
    card_tone: "neutral"
  }
};

function is_safe_http_url(raw_url) {
  if (typeof raw_url !== "string" || !raw_url.trim()) {
    return false;
  }
  try {
    const parsed = new URL(raw_url.trim());
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export default function FactCheckPanel() {
  const [query_text, set_query_text] = useState("");
  const [selected_volcano, set_selected_volcano] = useState("");
  const [is_submitting, set_is_submitting] = useState(false);
  const [validation_error, set_validation_error] = useState("");
  const [api_error, set_api_error] = useState("");
  const [verification_result, set_verification_result] = useState(null);

  async function run_verification(raw_query, volcano_override) {
    if (is_submitting) {
      return;
    }

    const trimmed_query = raw_query.trim();
    if (!trimmed_query) {
      set_validation_error("Tempelkan teks pesan atau kabar yang ingin diperiksa terlebih dahulu.");
      return;
    }
    if (trimmed_query.length > MAX_QUERY_LENGTH) {
      set_validation_error(`Panjang teks maksimal ${MAX_QUERY_LENGTH} karakter.`);
      return;
    }

    set_validation_error("");
    set_api_error("");
    set_is_submitting(true);

    try {
      const response_json = await api_post(
        "/api/fact-check",
        {
          query_text: trimmed_query,
          volcano_code: volcano_override || null
        },
        { allow_mock_fallback: false }
      );
      set_verification_result(response_json);
    } catch {
      set_api_error(
        "Tidak dapat terhubung ke layanan data. Coba muat ulang beberapa saat lagi."
      );
    } finally {
      set_is_submitting(false);
    }
  }

  function handle_submit(event) {
    event.preventDefault();
    run_verification(query_text, selected_volcano);
  }

  function handle_quick_claim(sample_item) {
    if (is_submitting) {
      return;
    }
    set_query_text(sample_item.query_text);
    set_selected_volcano(sample_item.volcano_code);
    run_verification(sample_item.query_text, sample_item.volcano_code);
  }

  function handle_reset() {
    set_query_text("");
    set_selected_volcano("");
    set_validation_error("");
    set_api_error("");
    set_verification_result(null);
  }

  const status_key = verification_result?.verification_status || "unverified_claim";
  const verdict_meta = VERDICT_META[status_key] || VERDICT_META.unverified_claim;

  const safe_references = (verification_result?.official_references || []).filter(
    (ref_item) => ref_item && is_safe_http_url(ref_item.url)
  );

  return (
    <CivicCard
      title="Cek Fakta Pesan Berantai"
      subtitle="Cocokkan pesan atau kabar bencana dengan catatan resmi PVMBG."
    >
      <section aria-label="Cek Fakta Pesan Berantai" className="space-y-4">
        {/* Contoh klaim cepat 1-klik */}
        <div className="space-y-2.5 rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-4">
          <p className="text-xs font-bold text-[#141413]">
            Contoh klaim cepat (1 klik)
          </p>
          <div className="flex flex-wrap gap-2">
            {QUICK_SAMPLE_CLAIMS.map((sample) => (
              <button
                key={sample.id}
                type="button"
                disabled={is_submitting}
                onClick={() => handle_quick_claim(sample)}
                className={`${CHIP_IDLE} whitespace-nowrap text-xs disabled:opacity-50`}
              >
                <FactVerifySealIcon size={14} className="text-[#59564F]" />
                <span>{sample.chip_label}</span>
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={handle_submit} className="space-y-3.5" noValidate>
          <div>
            <label
              htmlFor="fact_check_query_input"
              className="block text-xs font-bold uppercase tracking-wider text-[#59564F]"
            >
              Teks Pesan Berantai atau Kabar Kebencanaan
            </label>
            <textarea
              id="fact_check_query_input"
              rows={4}
              maxLength={MAX_QUERY_LENGTH}
              value={query_text}
              onChange={(e) => {
                set_query_text(e.target.value);
                if (validation_error) {
                  set_validation_error("");
                }
              }}
              placeholder="Contoh: Katanya Gunung Merapi berstatus Awas dan meletus hari ini..."
              className={`${INPUT_FIELD} bg-[#F3EEE3] text-sm placeholder:text-[#8A8478]`}
              aria-describedby="fact_check_char_count"
            />
            <div className="mt-1.5 flex items-center justify-between text-xs text-[#59564F]">
              <span>Tempelkan pesan WhatsApp atau kabar untuk dicocokkan dengan data PVMBG.</span>
              <span id="fact_check_char_count" className="genting-tabular font-mono">
                {query_text.length}/{MAX_QUERY_LENGTH}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <div className="min-w-0 flex-1">
              <label
                htmlFor="fact_check_volcano_select"
                className="block text-xs font-bold uppercase tracking-wider text-[#59564F]"
              >
                Fokus Gunung Api (Opsional)
              </label>
              <select
                id="fact_check_volcano_select"
                value={selected_volcano}
                onChange={(e) => set_selected_volcano(e.target.value)}
                className={`${INPUT_FIELD} bg-[#F3EEE3] text-sm font-medium`}
              >
                {VOLCANO_SELECT_OPTIONS.map((opt) => (
                  <option key={opt.code || "auto"} value={opt.code}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div className="flex shrink-0 flex-wrap items-center gap-2">
              <button
                type="submit"
                disabled={is_submitting}
                className={`${INK_BUTTON} whitespace-nowrap`}
              >
                <FactVerifySealIcon size={17} />
                <span>{is_submitting ? "Memeriksa..." : "Periksa Fakta"}</span>
              </button>
              <button
                type="button"
                onClick={handle_reset}
                disabled={is_submitting}
                className={`${OUTLINE_BUTTON} whitespace-nowrap`}
              >
                Bersihkan
              </button>
            </div>
          </div>

          {validation_error && (
            <p role="alert" className={`${NOTICE_BASE} ${NOTICE_TONE.error}`}>
              {validation_error}
            </p>
          )}
        </form>

        {api_error && (
          <div role="alert" className={`${NOTICE_BASE} ${NOTICE_TONE.error} p-3.5`}>
            {api_error}
          </div>
        )}

        {verification_result && (
          <CivicCard
            status_tone={verdict_meta.card_tone}
            title="Hasil Pemeriksaan Fakta"
            badge={
              <HazardStatusBadge
                level={verdict_meta.badge_level}
                label={verdict_meta.badge_label}
              />
            }
          >
            <article aria-live="polite" className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#59564F]">
                    Pesan yang Diperiksa
                  </p>
                  <p className="mt-1.5 whitespace-pre-wrap break-words text-sm text-[#141413]">
                    {verification_result.claim_summary}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-3.5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[#59564F]">
                    Catatan Resmi PVMBG
                  </p>
                  <p className="mt-1.5 text-sm text-[#141413]">
                    {verification_result.official_fact_summary}
                  </p>
                  {verification_result.matched_official_status && (
                    <p className="mt-2 rounded-xl border border-[#E4E0D6] bg-[#FFFFFF] px-3 py-1.5 text-xs font-semibold text-[#141413]">
                      {verification_result.matched_official_status.volcano_name}:{" "}
                      {verification_result.matched_official_status.activity_level}
                      {verification_result.matched_official_status.effective_date && (
                        <span className="genting-tabular ml-1 font-mono font-normal text-[#59564F]">
                          (sejak {verification_result.matched_official_status.effective_date})
                        </span>
                      )}
                    </p>
                  )}
                </div>
              </div>

              <div className="rounded-2xl border border-[#E4E0D6] bg-[#FFFFFF] p-4">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#59564F]">
                  Penjelasan Hasil Pemeriksaan
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-[#141413]">
                  {verification_result.verification_reason || verification_result.explanation_id}
                </p>
              </div>

              {safe_references.length > 0 && (
                <div className="space-y-2.5">
                  <MapScaleDivider
                    label="Referensi Resmi PVMBG"
                    scale_text={`${safe_references.length} TAUTAN`}
                  />
                  <div className="space-y-2">
                    {safe_references.map((ref_item, idx) => (
                      <a
                        key={ref_item.url}
                        href={ref_item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="block rounded-lg focus:outline-none focus:ring-2 focus:ring-[#141413]"
                      >
                        <ListRowRail
                          status_tone={verdict_meta.card_tone}
                          stagger_index={idx}
                          icon={<FactVerifySealIcon size={17} className="text-[#141413]" />}
                          title={ref_item.title}
                          subtitle={
                            ref_item.date
                              ? `${ref_item.source || "PVMBG / MAGMA Indonesia"} • ${ref_item.date}`
                              : ref_item.source || "PVMBG / MAGMA Indonesia"
                          }
                          meta_right={
                            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#141413]">
                              Buka
                              <ChevronRailIcon size={14} />
                            </span>
                          }
                        />
                      </a>
                    ))}
                  </div>
                </div>
              )}

              <details className="rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] px-4 py-3 text-xs text-[#59564F]">
                <summary className="cursor-pointer font-semibold text-[#141413]">
                  Info Sumber &amp; Teknis
                </summary>
                <div className="mt-2 space-y-1 leading-relaxed">
                  <p>{verification_result.data_freshness_note}</p>
                  {verification_result.official_data_timestamp && (
                    <p className="genting-tabular font-mono text-[11px] text-[#141413]">
                      Waktu data: {verification_result.official_data_timestamp} • Sumber:{" "}
                      {verification_result.data_source}
                    </p>
                  )}
                  <p>{verification_result.disclaimer}</p>
                </div>
              </details>
            </article>
          </CivicCard>
        )}
      </section>
    </CivicCard>
  );
}
