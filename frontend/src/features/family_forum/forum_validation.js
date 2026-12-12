import DOMPurify from "dompurify";

export const UNVERIFIED_DISCLAIMER =
  "Laporan Warga (Belum Terverifikasi Petugas) — Terpisah dari Data Resmi PVMBG";

export const FORUM_CATEGORIES = [
  { category: "safe", label: "Kabar Selamat" },
  { category: "missing", label: "Cari Keluarga" },
  { category: "need_help", label: "Butuh Bantuan / Kelompok Rentan" }
];

export const VULNERABLE_TAGS = [
  { tag: "elderly", label: "Lansia" },
  { tag: "toddler", label: "Balita" },
  { tag: "pregnant", label: "Ibu Hamil" },
  { tag: "disability", label: "Disabilitas" }
];

const TEXT_LIMITS = {
  reporter_name: 60,
  person_name: 80,
  location_note: 120,
  message: 500,
  contact_hint: 60
};

// 16 digit berurutan (boleh dipisah spasi/titik/strip) dianggap pola NIK/No. KK.
const NIK_PATTERN = /(?:\d[\s.-]?){15}\d/;
const SENSITIVE_KEYWORD_PATTERN = /\b(nik|ktp|no\.?\s*kk|nomor\s*kk|kartu\s*keluarga)\b/i;

// Buang seluruh tag HTML dan ambil teks polosnya saja.
export function sanitize_text(value) {
  const fragment = DOMPurify.sanitize(String(value ?? ""), {
    ALLOWED_TAGS: [],
    ALLOWED_ATTR: [],
    RETURN_DOM_FRAGMENT: true
  });
  return fragment.textContent.replace(/\s+/g, " ").trim();
}

export function build_post_payload(form_values, client_temp_id) {
  const payload = { client_temp_id, category: form_values.category };
  Object.keys(TEXT_LIMITS).forEach((field_name) => {
    payload[field_name] = sanitize_text(form_values[field_name]);
  });
  const allowed_tags = VULNERABLE_TAGS.map((item) => item.tag);
  payload.vulnerable_tags =
    form_values.category === "need_help"
      ? form_values.vulnerable_tags.filter((tag) => allowed_tags.includes(tag))
      : [];
  return payload;
}

// Mengembalikan pesan galat bahasa awam, atau null bila valid.
export function validate_post_payload(payload) {
  if (!FORUM_CATEGORIES.some((item) => item.category === payload.category)) {
    return "Pilih kategori kabar terlebih dahulu.";
  }
  if (!payload.person_name) return "Isi nama orang/keluarga yang dikabarkan.";
  if (payload.message.length < 5) return "Isi pesan minimal 5 huruf.";
  for (const [field_name, max_length] of Object.entries(TEXT_LIMITS)) {
    if (payload[field_name].length > max_length) {
      return `Teks terlalu panjang (maksimal ${max_length} huruf).`;
    }
  }
  const all_text = Object.keys(TEXT_LIMITS)
    .map((field_name) => payload[field_name])
    .join(" | ");
  if (NIK_PATTERN.test(all_text) || SENSITIVE_KEYWORD_PATTERN.test(all_text)) {
    return "Demi keamanan, jangan tulis NIK, nomor KK, atau data KTP. Hapus angka/kata tersebut lalu kirim ulang.";
  }
  return null;
}

export function build_post_sms_text(payload) {
  const category_label =
    FORUM_CATEGORIES.find((item) => item.category === payload.category)?.label || "";
  const location_text = payload.location_note ? ` - ${payload.location_note}` : "";
  const contact_text = payload.contact_hint ? ` Kontak: ${payload.contact_hint}` : "";
  return `POSKO GENTING [${category_label}] ${payload.person_name}${location_text}: ${payload.message}${contact_text}`;
}
