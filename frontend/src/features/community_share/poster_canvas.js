import { describe_elevation_delta } from "../../shared_ui/pack_summary.js";
import { format_distance } from "../../shared_ui/geo_math.js";
import { GO_BAG_CHECKLIST } from "./share_text_builder.js";

// Ukuran A4 potret pada 150 dpi.
export const POSTER_WIDTH = 1240;
export const POSTER_HEIGHT = 1754;
const MARGIN = 70;
const CONTENT_WIDTH = POSTER_WIDTH - MARGIN * 2;
const FONT_FAMILY = '"Plus Jakarta Sans", Arial, Helvetica, sans-serif';
const INK = "#141413";
const INK_SECONDARY = "#5C5C57";

function wrap_lines(context, text, max_width) {
  const words = String(text).split(/\s+/);
  const lines = [];
  let current = "";
  words.forEach((word) => {
    const candidate = current ? `${current} ${word}` : word;
    if (context.measureText(candidate).width > max_width && current) {
      lines.push(current);
      current = word;
    } else {
      current = candidate;
    }
  });
  if (current) lines.push(current);
  return lines;
}

// Menulis paragraf terbungkus; mengembalikan posisi y berikutnya.
function draw_paragraph(context, text, x, y, { size = 30, weight = "normal", color = INK, max_width = CONTENT_WIDTH } = {}) {
  context.font = `${weight} ${size}px ${FONT_FAMILY}`;
  context.fillStyle = color;
  const line_height = Math.round(size * 1.3);
  wrap_lines(context, text, max_width).forEach((line) => {
    context.fillText(line, x, y);
    y += line_height;
  });
  return y;
}

function draw_section_title(context, title, y, accent_color) {
  context.fillStyle = accent_color;
  context.fillRect(MARGIN, y - 32, 12, 40);
  context.font = `bold 34px ${FONT_FAMILY}`;
  context.fillStyle = INK;
  context.fillText(title, MARGIN + 26, y);
  return y + 46;
}

export function draw_poster(canvas, summary) {
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  const context = canvas.getContext("2d");
  context.textBaseline = "alphabetic";
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  context.fillStyle = INK;
  context.fillRect(0, 0, POSTER_WIDTH, 210);
  draw_paragraph(context, "KARTU SIAGA KELUARGA", MARGIN, 95, { size: 62, weight: "bold", color: "#ffffff" });
  draw_paragraph(context, [summary.label, summary.area_label].filter(Boolean).join(" — "), MARGIN, 160, { size: 34, color: "#F1F0EC" });

  let y = 290;
  y = draw_section_title(context, "STATUS ZONA RESMI PVMBG", y, "#C81E1E");
  const status_lines = [...summary.hazard_lines];
  if (summary.volcano_status) {
    status_lines.unshift(`G. ${summary.volcano_status.volcano_name}: ${summary.volcano_status.status_label}`);
  }
  if (status_lines.length === 0) status_lines.push("Tidak tercatat di kawasan rawan bencana resmi.");
  status_lines.forEach((line) => {
    y = draw_paragraph(context, `• ${line}`, MARGIN, y, { size: 32, weight: "bold" });
  });
  y = draw_paragraph(context, "Sumber: PVMBG, Badan Geologi", MARGIN, y, { size: 24, color: INK_SECONDARY }) + 30;

  y = draw_section_title(context, "TITIK AMAN TERDEKAT", y, "#15803D");
  const point = summary.nearest_point;
  if (point) {
    y = draw_paragraph(context, point.name, MARGIN, y, { size: 36, weight: "bold" });
    y = draw_paragraph(
      context,
      `Elevasi ${Math.round(point.elevation_m)} mdpl (${describe_elevation_delta(summary.elevation_delta_m)}) · Jarak ${format_distance(point.distance_m)}`,
      MARGIN,
      y,
      { size: 30 }
    );
    if (point.golden_time_minutes) {
      y = draw_paragraph(
        context,
        `Waktu tempuh jalan kaki: ±${point.golden_time_minutes.fast_adult} menit (dewasa), ±${point.golden_time_minutes.with_elderly_child} menit (bersama lansia/anak)`,
        MARGIN,
        y,
        { size: 28 }
      );
    }
  } else {
    y = draw_paragraph(context, "Tanyakan titik kumpul ke petugas desa/RT.", MARGIN, y, { size: 30 });
  }
  y += 30;

  if (summary.weather_text) {
    y = draw_section_title(context, "KONTEKS CUACA & ANGIN", y, "#5C5C57");
    y = draw_paragraph(context, summary.weather_text, MARGIN, y, { size: 30 });
    y = draw_paragraph(context, "Sumber: Open-Meteo, terpisah dari peta bahaya resmi", MARGIN, y, { size: 24, color: INK_SECONDARY }) + 30;
  }

  if (summary.action_steps.length > 0) {
    y = draw_section_title(context, "LANGKAH 60 DETIK", y, "#B45309");
    summary.action_steps.forEach((step_text) => {
      y = draw_paragraph(context, step_text, MARGIN, y, { size: 29 });
    });
    y += 30;
  }

  y = draw_section_title(context, "CHECKLIST TAS SIAGA", y, INK);
  // Tinggi tiap baris checklist mengikuti item terpanjang (yang terbungkus 2 baris)
  // agar teks tidak menabrak item di bawahnya.
  const column_width = CONTENT_WIDTH / 2;
  const box_size = 32;
  let row_baseline = y;
  for (let item_index = 0; item_index < GO_BAG_CHECKLIST.length; item_index += 2) {
    let row_end_y = row_baseline;
    GO_BAG_CHECKLIST.slice(item_index, item_index + 2).forEach((item_text, column_index) => {
      const column_x = MARGIN + column_index * column_width;
      context.strokeStyle = INK;
      context.lineWidth = 3;
      context.strokeRect(column_x, row_baseline - 27, box_size, box_size);
      const text_end_y = draw_paragraph(context, item_text, column_x + 50, row_baseline, {
        size: 27,
        max_width: column_width - 80
      });
      row_end_y = Math.max(row_end_y, text_end_y);
    });
    row_baseline = row_end_y + 24;
  }

  context.fillStyle = INK;
  context.fillRect(0, POSTER_HEIGHT - 90, POSTER_WIDTH, 90);
  draw_paragraph(
    context,
    `Dibuat ${new Date().toLocaleDateString("id-ID")} dengan GENTING · Data zona resmi PVMBG ditampilkan apa adanya`,
    MARGIN,
    POSTER_HEIGHT - 35,
    { size: 24, color: "#ffffff" }
  );
  // Batas bawah isi, dipakai untuk memastikan isi tidak menabrak footer.
  return row_baseline;
}

export function download_canvas_png(canvas, file_name) {
  canvas.toBlob((blob) => {
    if (!blob) return;
    const blob_url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = blob_url;
    link.download = file_name;
    link.click();
    setTimeout(() => URL.revokeObjectURL(blob_url), 1000);
  }, "image/png");
}
