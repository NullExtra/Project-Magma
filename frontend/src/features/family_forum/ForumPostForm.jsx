import { useState } from "react";
import { FORUM_CATEGORIES, VULNERABLE_TAGS } from "./forum_validation.js";
import { INK_BUTTON } from "../../shared_ui/ui_classes.js";

const EMPTY_FORM = {
  category: "safe",
  reporter_name: "",
  person_name: "",
  location_note: "",
  vulnerable_tags: [],
  message: "",
  contact_hint: ""
};

const COMPACT_CATEGORY_LABELS = {
  safe: "Kabar Selamat",
  missing: "Cari Keluarga",
  need_help: "Butuh Bantuan"
};

const CATEGORY_DOT_COLORS = {
  safe: "bg-[#15803D]",
  missing: "bg-[#D97706]",
  need_help: "bg-[#C81E1E]"
};

const LABEL_CLASS = "text-xs font-bold uppercase tracking-wider text-[#59564F]";
const WARM_INPUT =
  "mt-1.5 w-full rounded-2xl border border-[#DDD5C5] bg-[#F3EEE3] px-3.5 py-2.5 text-sm font-medium text-[#141413] placeholder:text-[#8A8478] focus:border-[#141413] focus:bg-[#FCF9F2] focus:outline-none";

export default function ForumPostForm({ on_submit_post, is_sending }) {
  const [form_values, set_form_values] = useState(EMPTY_FORM);

  const update_field = (field_name) => (event) =>
    set_form_values((prev) => ({ ...prev, [field_name]: event.target.value }));

  function toggle_tag(tag) {
    set_form_values((prev) => ({
      ...prev,
      vulnerable_tags: prev.vulnerable_tags.includes(tag)
        ? prev.vulnerable_tags.filter((item) => item !== tag)
        : [...prev.vulnerable_tags, tag]
    }));
  }

  async function handle_submit(event) {
    event.preventDefault();
    const is_accepted = await on_submit_post(form_values);
    if (is_accepted) set_form_values(EMPTY_FORM);
  }

  return (
    <form onSubmit={handle_submit} className="space-y-4">
      <fieldset>
        <legend className={LABEL_CLASS}>Jenis kabar</legend>
        <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
          {FORUM_CATEGORIES.map((item) => {
            const is_selected = form_values.category === item.category;
            const dot_color = CATEGORY_DOT_COLORS[item.category] || "bg-[#59564F]";
            return (
              <label
                key={item.category}
                className={`genting-btn-tactile flex min-h-[42px] cursor-pointer items-center justify-center gap-1.5 rounded-full border px-3 py-1.5 text-center text-xs font-semibold whitespace-nowrap ${
                  is_selected
                    ? "border-[#141413] bg-[#141413] text-[#FFFFFF]"
                    : "border-[#DDD5C5] bg-[#F4EFE4] text-[#4D4A43] hover:border-[#C5BA9F] hover:text-[#141413]"
                }`}
              >
                <input
                  type="radio"
                  name="category"
                  value={item.category}
                  checked={is_selected}
                  onChange={update_field("category")}
                  className="sr-only"
                />
                <span aria-hidden="true" className={`h-2 w-2 shrink-0 rounded-full ${dot_color}`} />
                <span>{COMPACT_CATEGORY_LABELS[item.category] || item.label}</span>
              </label>
            );
          })}
        </div>
      </fieldset>

      {form_values.category === "need_help" && (
        <fieldset className="rounded-2xl border border-[#E6CEAA] bg-[#FAF3E6] p-3.5">
          <legend className="px-1 text-xs font-bold text-[#141413]">
            Kelompok rentan (centang bila ada)
          </legend>
          <div className="mt-1 grid grid-cols-2 gap-2">
            {VULNERABLE_TAGS.map((item) => (
              <label
                key={item.tag}
                className="flex min-h-[38px] cursor-pointer items-center gap-2 rounded-xl px-1 text-xs font-medium text-[#141413]"
              >
                <input
                  type="checkbox"
                  checked={form_values.vulnerable_tags.includes(item.tag)}
                  onChange={() => toggle_tag(item.tag)}
                  className="h-4 w-4 accent-[#141413]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="grid gap-3.5 sm:grid-cols-2">
        <label className="block">
          <span className={LABEL_CLASS}>Nama orang / keluarga *</span>
          <input
            value={form_values.person_name}
            onChange={update_field("person_name")}
            maxLength={80}
            placeholder="mis. Keluarga Ibu Sari"
            className={WARM_INPUT}
          />
        </label>
        <label className="block">
          <span className={LABEL_CLASS}>Nama pelapor</span>
          <input
            value={form_values.reporter_name}
            onChange={update_field("reporter_name")}
            maxLength={60}
            placeholder="mis. Ahmad"
            className={WARM_INPUT}
          />
        </label>
        <label className="block">
          <span className={LABEL_CLASS}>Lokasi / patokan</span>
          <input
            value={form_values.location_note}
            onChange={update_field("location_note")}
            maxLength={120}
            placeholder="mis. Balai Desa RT 02"
            className={WARM_INPUT}
          />
        </label>
        <label className="block">
          <span className={LABEL_CLASS}>Petunjuk kontak</span>
          <input
            value={form_values.contact_hint}
            onChange={update_field("contact_hint")}
            maxLength={60}
            placeholder="mis. HP Ketua RT"
            className={WARM_INPUT}
          />
        </label>
      </div>

      <label className="block">
        <span className={LABEL_CLASS}>Pesan *</span>
        <textarea
          value={form_values.message}
          onChange={update_field("message")}
          maxLength={500}
          rows={3}
          placeholder="Tulis kabar kondisi singkat dan jelas..."
          className={WARM_INPUT}
        />
      </label>

      <p className="text-xs text-[#59564F]">
        Jangan menulis NIK, nomor KK, atau data KTP.
      </p>

      <button type="submit" disabled={is_sending} className={`${INK_BUTTON} min-h-[48px] w-full text-base`}>
        {is_sending ? "Mengirim..." : "Kirim Kabar"}
      </button>
    </form>
  );
}
