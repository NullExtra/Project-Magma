import { useState } from "react";
import { api_post } from "../../shared_api_client.js";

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

const STATUS_BADGE_STYLES = {
  matched_official: {
    label: "Sesuai dengan data resmi",
    container_class: "border-emerald-300 bg-emerald-50 text-emerald-950",
    pill_class: "bg-emerald-800 text-white"
  },
  mismatch_or_outdated: {
    label: "Tidak sesuai atau informasi sudah tidak berlaku",
    container_class: "border-red-300 bg-red-50 text-red-950",
    pill_class: "bg-red-800 text-white"
  },
  unverified_claim: {
    label: "Belum dapat diverifikasi",
    container_class: "border-amber-300 bg-amber-50 text-amber-950",
    pill_class: "bg-amber-800 text-white"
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

  async function handle_submit(event) {
    event.preventDefault();
    if (is_submitting) {
      return;
    }

    const trimmed_query = query_text.trim();
    if (!trimmed_query) {
      set_validation_error("Tempelkan teks pesan atau klaim yang ingin diperiksa terlebih dahulu.");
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
          volcano_code: selected_volcano || null
        },
        { allow_mock_fallback: false }
      );
      set_verification_result(response_json);
    } catch {
      set_api_error(
        "Gagal memverifikasi pesan ke server backend. Pastikan server FastAPI berjalan dan coba lagi."
      );
    } finally {
      set_is_submitting(false);
    }
  }

  function handle_reset() {
    set_query_text("");
    set_selected_volcano("");
    set_validation_error("");
    set_api_error("");
    set_verification_result(null);
  }

  const status_key = verification_result?.verification_status || "unverified_claim";
  const status_style =
    STATUS_BADGE_STYLES[status_key] || STATUS_BADGE_STYLES.unverified_claim;

  const safe_references = (verification_result?.official_references || []).filter(
    (ref_item) => ref_item && is_safe_http_url(ref_item.url)
  );

  return (
    <section
      aria-labelledby="fact-check-heading"
      className="space-y-4 rounded-lg border border-slate-300 bg-white p-4 text-slate-900"
    >
      <div>
        <h2 id="fact-check-heading" className="text-lg font-extrabold text-slate-900">
          Cek Fakta Cepat PVMBG
        </h2>
        <p className="text-xs text-slate-700">
          Cocokkan pesan berantai WhatsApp secara deterministik terhadap arsip siaran pers dan
          status resmi PVMBG.
        </p>
      </div>

      <form onSubmit={handle_submit} className="space-y-3" noValidate>
        <div>
          <label
            htmlFor="fact_check_query_input"
            className="block text-xs font-bold text-slate-800"
          >
            Teks Pesan Berantai / Klaim Kebencanaan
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
            className="mt-1 w-full rounded-md border border-slate-300 bg-white p-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:outline-none focus:ring-1 focus:ring-slate-900"
            aria-describedby="fact_check_char_count"
          />
          <div className="mt-1 flex items-center justify-between text-[11px] text-slate-600">
            <span>Teks dirender sebagai teks polos tanpa eksekusi HTML/skrip.</span>
            <span id="fact_check_char_count">
              {query_text.length}/{MAX_QUERY_LENGTH}
            </span>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label
              htmlFor="fact_check_volcano_select"
              className="block text-xs font-bold text-slate-800"
            >
              Fokus Gunung Api (Opsional)
            </label>
            <select
              id="fact_check_volcano_select"
              value={selected_volcano}
              onChange={(e) => set_selected_volcano(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 bg-white px-2.5 py-2 text-sm text-slate-900 focus:border-slate-900 focus:outline-none"
            >
              {VOLCANO_SELECT_OPTIONS.map((opt) => (
                <option key={opt.code || "auto"} value={opt.code}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-end gap-2">
            <button
              type="submit"
              disabled={is_submitting}
              className="flex-1 rounded-md bg-slate-900 px-4 py-2 text-sm font-bold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {is_submitting ? "Memeriksa..." : "Periksa Fakta"}
            </button>
            <button
              type="button"
              onClick={handle_reset}
              disabled={is_submitting}
              className="rounded-md border border-slate-300 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-200 disabled:opacity-60"
            >
              Bersihkan
            </button>
          </div>
        </div>

        {validation_error && (
          <p
            role="alert"
            className="rounded-md border border-red-300 bg-red-50 px-3 py-2 text-xs font-semibold text-red-900"
          >
            {validation_error}
          </p>
        )}
      </form>

      {api_error && (
        <div
          role="alert"
          className="rounded-md border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-900"
        >
          {api_error}
        </div>
      )}

      {verification_result && (
        <article
          aria-live="polite"
          className={`space-y-3 rounded-md border p-4 ${status_style.container_class}`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-block rounded px-2.5 py-1 text-xs font-extrabold ${status_style.pill_class}`}
            >
              {status_style.label}
            </span>
            {verification_result.official_data_timestamp && (
              <span className="text-[11px] font-semibold">
                Waktu arsip: {verification_result.official_data_timestamp}
              </span>
            )}
          </div>

          <p className="text-xs font-medium leading-relaxed">
            {verification_result.data_freshness_note}
          </p>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded border border-slate-300 bg-white p-3 text-slate-900">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                Ringkasan Klaim Pesan
              </p>
              <p className="mt-1 whitespace-pre-wrap break-words text-sm text-slate-900">
                {verification_result.claim_summary}
              </p>
            </div>

            <div className="rounded border border-slate-300 bg-white p-3 text-slate-900">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                Fakta Resmi Arsip PVMBG
              </p>
              <p className="mt-1 text-sm text-slate-900">
                {verification_result.official_fact_summary}
              </p>
              {verification_result.matched_official_status && (
                <p className="mt-2 rounded bg-slate-100 px-2 py-1 text-xs font-semibold text-slate-800">
                  {verification_result.matched_official_status.volcano_name}:{" "}
                  {verification_result.matched_official_status.activity_level} (sejak{" "}
                  {verification_result.matched_official_status.effective_date || "-"})
                </p>
              )}
            </div>
          </div>

          <div className="rounded border border-slate-300 bg-white p-3 text-slate-900">
            <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
              Alasan Verifikasi Deterministik
            </p>
            <p className="mt-1 text-sm text-slate-800">
              {verification_result.verification_reason || verification_result.explanation_id}
            </p>
          </div>

          {safe_references.length > 0 && (
            <div className="rounded border border-slate-300 bg-white p-3 text-slate-900">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-600">
                Tautan Referensi Resmi PVMBG
              </p>
              <ul className="mt-1.5 space-y-1 text-xs">
                {safe_references.map((ref_item) => (
                  <li key={ref_item.url}>
                    <a
                      href={ref_item.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-teal-800 underline hover:text-teal-950"
                    >
                      {ref_item.title}
                    </a>
                    {ref_item.date && (
                      <span className="ml-1.5 text-slate-600">({ref_item.date})</span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-[11px] font-medium text-slate-800">
            {verification_result.disclaimer}
          </p>
        </article>
      )}
    </section>
  );
}
