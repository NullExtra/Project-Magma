import { useState } from "react";
import { FORUM_CATEGORIES, VULNERABLE_TAGS } from "./forum_validation.js";
import { CHIP_ACTIVE, CHIP_IDLE, INK_BUTTON, INPUT_FIELD } from "../../shared_ui/ui_classes.js";

const EMPTY_FORM = {
  category: "safe",
  reporter_name: "",
  person_name: "",
  location_note: "",
  vulnerable_tags: [],
  message: "",
  contact_hint: ""
};

const LABEL_CLASS = "text-sm font-semibold text-[#141413]";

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
        <div className="mt-1.5 flex flex-wrap gap-2">
          {FORUM_CATEGORIES.map((item) => (
            <label
              key={item.category}
              className={`cursor-pointer ${form_values.category === item.category ? CHIP_ACTIVE : CHIP_IDLE}`}
            >
              <input
                type="radio"
                name="category"
                value={item.category}
                checked={form_values.category === item.category}
                onChange={update_field("category")}
                className="sr-only"
              />
              {item.label}
            </label>
          ))}
        </div>
      </fieldset>

      {form_values.category === "need_help" && (
        <fieldset>
          <legend className={LABEL_CLASS}>Kelompok rentan (centang bila ada)</legend>
          <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-2">
            {VULNERABLE_TAGS.map((item) => (
              <label key={item.tag} className="flex min-h-[40px] items-center gap-2 text-sm text-[#141413]">
                <input
                  type="checkbox"
                  checked={form_values.vulnerable_tags.includes(item.tag)}
                  onChange={() => toggle_tag(item.tag)}
                  className="h-5 w-5 accent-[#141413]"
                />
                {item.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className={LABEL_CLASS}>
          Nama orang / keluarga *
          <input value={form_values.person_name} onChange={update_field("person_name")} maxLength={80} className={INPUT_FIELD} />
        </label>
        <label className={LABEL_CLASS}>
          Nama pelapor
          <input value={form_values.reporter_name} onChange={update_field("reporter_name")} maxLength={60} className={INPUT_FIELD} />
        </label>
        <label className={LABEL_CLASS}>
          Lokasi / patokan
          <input value={form_values.location_note} onChange={update_field("location_note")} maxLength={120} className={INPUT_FIELD} />
        </label>
        <label className={LABEL_CLASS}>
          Petunjuk kontak
          <input
            value={form_values.contact_hint}
            onChange={update_field("contact_hint")}
            maxLength={60}
            placeholder="mis. HP Ketua RT"
            className={INPUT_FIELD}
          />
        </label>
      </div>

      <label className={`block ${LABEL_CLASS}`}>
        Pesan *
        <textarea value={form_values.message} onChange={update_field("message")} maxLength={500} rows={3} className={INPUT_FIELD} />
      </label>

      <p className="text-xs text-[#5C5C57]">Jangan menulis NIK, nomor KK, atau data KTP.</p>

      <button type="submit" disabled={is_sending} className={`${INK_BUTTON} min-h-[48px] w-full text-base`}>
        {is_sending ? "Mengirim…" : "Kirim Kabar"}
      </button>
    </form>
  );
}
