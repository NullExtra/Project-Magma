import { describe_elevation_delta } from "../../shared_ui/pack_summary.js";
import { format_distance } from "../../shared_ui/geo_math.js";

export const WA_MAX_BYTES = 1024;

export const GO_BAG_CHECKLIST = [
  "Air minum & makanan siap santap (3 hari)",
  "Obat-obatan pribadi & P3K",
  "Masker & kacamata pelindung abu",
  "Senter, baterai cadangan & power bank",
  "Peluit & radio kecil",
  "Salinan dokumen penting dalam plastik",
  "Pakaian ganti & selimut"
];

const KRB_PLAIN_TEXT = {
  3: "paling dekat dengan sumber bahaya",
  2: "berpotensi terlanda bahaya",
  1: "berpotensi terlanda lahar/hujan abu"
};

export function byte_length(text) {
  return new TextEncoder().encode(text).length;
}

// Menerjemahkan status resmi ke bahasa awam tanpa mengubah nilainya.
export function plain_hazard_sentence(summary) {
  const krb_line = summary.hazard_lines[0];
  if (!krb_line) return "Wilayah kita tidak tercatat dalam kawasan rawan bencana resmi.";
  const krb_level = Number(krb_line.match(/KRB (\d)/)?.[1]);
  const plain_text = KRB_PLAIN_TEXT[krb_level];
  return plain_text
    ? `wilayah kita berada di ${krb_line.replace("KRB", "Kawasan Rawan Bencana")}, artinya ${plain_text}.`
    : `wilayah kita tercatat: ${krb_line}.`;
}

function describe_point(point, elevation_delta_m) {
  if (!point) return null;
  return `${point.name} (${Math.round(point.elevation_m)} mdpl, ${describe_elevation_delta(elevation_delta_m)}, ${format_distance(point.distance_m)})`;
}

export function build_loudspeaker_script(summary) {
  const place = summary.area_label || summary.label;
  const status = summary.volcano_status;
  const point_text = describe_point(summary.nearest_point, summary.elevation_delta_m);
  return [
    `Perhatian, perhatian. Kepada seluruh warga ${place}.`,
    `Menurut data resmi PVMBG, Badan Geologi, ${plain_hazard_sentence(summary)}`,
    status && `Status Gunung ${status.volcano_name} saat ini ${status.status_label}.`,
    "Siapkan tas siaga dan ikuti arahan petugas.",
    point_text && `Titik kumpul aman terdekat: ${point_text}.`,
    "Dahulukan lansia, balita, ibu hamil, dan penyandang disabilitas.",
    "Jangan sebarkan kabar yang belum jelas sumbernya. Terima kasih."
  ]
    .filter(Boolean)
    .join(" ");
}

export function build_wa_message(summary) {
  const status = summary.volcano_status;
  const point = summary.nearest_point;
  const required_lines = [
    `*SIAGA ${summary.label.toUpperCase()}*`,
    `Sumber resmi: PVMBG (Badan Geologi)`,
    summary.hazard_lines[0] && `Zona: ${summary.hazard_lines[0]}`,
    status && `Status: G. ${status.volcano_name} ${status.status_label}`,
    point &&
      `Titik aman: ${describe_point(point, summary.elevation_delta_m)}`
  ];
  const optional_lines = [
    ...summary.action_steps,
    summary.weather_text && `Cuaca (Open-Meteo, bukan data PVMBG): ${summary.weather_text}`,
    `Tas siaga: air, obat, masker, senter, peluit, dokumen.`,
    point && `Peta titik aman: https://www.openstreetmap.org/?mlat=${point.lat}&mlon=${point.lng}`
  ];
  const lines = [...required_lines, ...optional_lines].filter(Boolean);
  // Buang baris tambahan dari belakang sampai muat < 1 KB untuk sinyal 2G.
  while (lines.length > 1 && byte_length(lines.join("\n")) > WA_MAX_BYTES) lines.pop();
  return lines.join("\n");
}

export function build_wa_link(message_text) {
  return `https://wa.me/?text=${encodeURIComponent(message_text)}`;
}
