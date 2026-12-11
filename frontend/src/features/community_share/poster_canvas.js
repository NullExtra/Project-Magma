import { describe_elevation_delta } from "../../shared_ui/pack_summary.js";
import { format_distance } from "../../shared_ui/geo_math.js";
import { GO_BAG_CHECKLIST } from "./share_text_builder.js";

// Ukuran A4 potret pada 150 dpi.
export const POSTER_WIDTH = 1240;
export const POSTER_HEIGHT = 1754;
const MARGIN = 70;
const CONTENT_WIDTH = POSTER_WIDTH - MARGIN * 2;
const FONT_FAMILY = "Arial, Helvetica, sans-serif";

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
function draw_paragraph(context, text, x, y, { size = 30, weight = "normal", color = "#111111", max_width = CONTENT_WIDTH } = {}) {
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
  context.fillStyle = "#111111";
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

  context.fillStyle = "#111111";
  context.fillRect(0, 0, POSTER_WIDTH, 210);
  draw_paragraph(context, "KARTU SIAGA KELUARGA", MARGIN, 95, { size: 62, weight: "bold", color: "#ffffff" });
  draw_paragraph(context, [summary.label, summary.area_label].filter(Boolean).join(" — "), MARGIN, 160, { size: 34, color: "#fbbf24" });

  let y = 290;
  y = draw_section_title(context, "STATUS ZONA RESMI PVMBG", y, "#b91c1c");
  const status_lines = [...summary.hazard_lines];
  if (summary.volcano_status) {
    status_lines.unshift(`G. ${summary.volcano_status.volcano_name}: ${summary.volcano_status.status_label}`);
  }
  if (status_lines.length === 0) status_lines.push("Tidak tercatat di kawasan rawan bencana resmi.");
  status_lines.forEach((line) => {
    y = draw_paragraph(context, `• ${line}`, MARGIN, y, { size: 32, weight: "bold" });
  });
  y = draw_paragraph(context, summary.hazard_source_label, MARGIN, y, { size: 24, color: "#555555" }) + 30;

  y = draw_section_title(context, "TITIK AMAN TERDEKAT", y, "#047857");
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
    y = draw_section_title(context, "KONTEKS CUACA & ANGIN", y, "#0369a1");
    y = draw_paragraph(context, summary.weather_text, MARGIN, y, { size: 30 });
    y = draw_paragraph(context, summary.weather_source_label || "Open-Meteo (terpisah dari data resmi PVMBG)", MARGIN, y, { size: 24, color: "#555555" }) + 30;
  }

  if (summary.action_steps.length > 0) {
    y = draw_section_title(context, "LANGKAH 60 DETIK", y, "#b45309");
    summary.action_steps.forEach((step_text) => {
      y = draw_paragraph(context, step_text, MARGIN, y, { size: 29 });
    });
    y += 30;
  }

  y = draw_section_title(context, "CHECKLIST TAS SIAGA", y, "#111111");
  const column_width = CONTENT_WIDTH / 2;
  GO_BAG_CHECKLIST.forEach((item_text, item_index) => {
    const column_x = MARGIN + (item_index % 2) * column_width;
    const row_y = y + Math.floor(item_index / 2) * 70;
    context.strokeStyle = "#111111";
    context.lineWidth = 4;
    context.strokeRect(column_x, row_y - 30, 34, 34);
    draw_paragraph(context, item_text, column_x + 50, row_y, { size: 26, max_width: column_width - 70 });
  });

  context.fillStyle = "#111111";
  context.fillRect(0, POSTER_HEIGHT - 90, POSTER_WIDTH, 90);
  draw_paragraph(
    context,
    `Dibuat ${new Date().toLocaleDateString("id-ID")} dengan GENTING · Data zona resmi PVMBG ditampilkan apa adanya`,
    MARGIN,
    POSTER_HEIGHT - 35,
    { size: 24, color: "#ffffff" }
  );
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
