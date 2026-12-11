import { useState } from "react";
import { FORUM_CATEGORIES, VULNERABLE_TAGS } from "./forum_validation.js";

const EMPTY_FORM = {
  category: "safe",
  reporter_name: "",
  person_name: "",
  location_note: "",
  vulnerable_tags: [],
  message: "",
  contact_hint: ""
};

const INPUT_CLASS = "mt-1 w-full rounded border border-slate-400 px-3 py-2 text-base";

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
    <form onSubmit={handle_submit} className="space-y-3">
      <fieldset>
        <legend className="text-sm font-bold">Jenis kabar</legend>
        <div className="mt-1 flex flex-wrap gap-2">
          {FORUM_CATEGORIES.map((item) => (
            <label
              key={item.category}
              className={`cursor-pointer rounded border px-3 py-2 text-sm font-semibold ${
                form_values.category === item.category
                  ? "border-slate-900 bg-slate-900 text-white"
                  : "border-slate-400 bg-white"
              }`}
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
          <legend className="text-sm font-bold">Kelompok rentan (centang bila ada)</legend>
          <div className="mt-1 flex flex-wrap gap-3">
            {VULNERABLE_TAGS.map((item) => (
              <label key={item.tag} className="flex items-center gap-2 text-sm">
                <input
                  type="checkbox"
                  checked={form_values.vulnerable_tags.includes(item.tag)}
                  onChange={() => toggle_tag(item.tag)}
                  className="h-5 w-5"
                />
                {item.label}
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <label className="text-sm font-bold">
          Nama orang / keluarga yang dikabarkan *
          <input value={form_values.person_name} onChange={update_field("person_name")} maxLength={80} className={INPUT_CLASS} />
        </label>
        <label className="text-sm font-bold">
          Nama pelapor
          <input value={form_values.reporter_name} onChange={update_field("reporter_name")} maxLength={60} className={INPUT_CLASS} />
        </label>
        <label className="text-sm font-bold">
          Lokasi / patokan
          <input value={form_values.location_note} onChange={update_field("location_note")} maxLength={120} className={INPUT_CLASS} />
        </label>
        <label className="text-sm font-bold">
          Petunjuk kontak (mis. HP Ketua RT)
          <input value={form_values.contact_hint} onChange={update_field("contact_hint")} maxLength={60} className={INPUT_CLASS} />
        </label>
      </div>

      <label className="block text-sm font-bold">
        Pesan *
        <textarea value={form_values.message} onChange={update_field("message")} maxLength={500} rows={3} className={INPUT_CLASS} />
      </label>

      <p className="text-xs text-slate-600">Jangan menulis NIK, nomor KK, atau data KTP.</p>

      <button
        type="submit"
        disabled={is_sending}
        className="w-full rounded-md bg-slate-900 px-4 py-3 text-base font-bold text-white disabled:opacity-50"
      >
        {is_sending ? "Mengirim…" : "Kirim Kabar"}
      </button>
    </form>
  );
}
