import { describe_elevation_delta } from "../../shared_ui/pack_summary.js";
import { format_distance } from "../../shared_ui/geo_math.js";
import { GO_BAG_CHECKLIST } from "./share_text_builder.js";

// Ukuran A4 potret pada 150 dpi.
export const POSTER_WIDTH = 1240;
export const POSTER_HEIGHT = 1754;
const MARGIN = 68;
const CONTENT_WIDTH = POSTER_WIDTH - MARGIN * 2;
const FONT_FAMILY = '"Plus Jakarta Sans", Arial, Helvetica, sans-serif';
const MONO_FAMILY = '"IBM Plex Mono", ui-monospace, monospace';
const INK = "#161513";
const INK_SECONDARY = "#59564F";
const PAPER_BG = "#FAF8F3";
const CARD_BORDER = "#DDD6C7";

function wrap_lines(context, text, max_width) {
  const words = String(text || "").split(/\s+/).filter(Boolean);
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

function draw_paragraph(
  context,
  text,
  x,
  y,
  { size = 30, weight = "normal", color = INK, max_width = CONTENT_WIDTH, family = FONT_FAMILY } = {}
) {
  context.font = `${weight} ${size}px ${family}`;
  context.fillStyle = color;
  const line_height = Math.round(size * 1.32);
  wrap_lines(context, text, max_width).forEach((line) => {
    context.fillText(line, x, y);
    y += line_height;
  });
  return y;
}

function draw_rounded_box(context, x, y, width, height, fill_color, stroke_color = CARD_BORDER, radius = 16) {
  context.beginPath();
  context.moveTo(x + radius, y);
  context.lineTo(x + width - radius, y);
  context.quadraticCurveTo(x + width, y, x + width, y + radius);
  context.lineTo(x + width, y + height - radius);
  context.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  context.lineTo(x + radius, y + height);
  context.quadraticCurveTo(x, y + height, x, y + height - radius);
  context.lineTo(x, y + radius);
  context.quadraticCurveTo(x, y, x + radius, y);
  context.closePath();
  context.fillStyle = fill_color;
  context.fill();
  if (stroke_color) {
    context.lineWidth = 2;
    context.strokeStyle = stroke_color;
    context.stroke();
  }
}

export function draw_poster(canvas, summary) {
  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  const context = canvas.getContext("2d");
  context.textBaseline = "alphabetic";

  // Latar kertas survei hangat agar nyaman dicetak dan mudah dibaca lansia
  context.fillStyle = PAPER_BG;
  context.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  // Header gelap bertepi merah keselamatan
  context.fillStyle = "#C81E1E";
  context.fillRect(0, 0, POSTER_WIDTH, 16);
  context.fillStyle = INK;
  context.fillRect(0, 16, POSTER_WIDTH, 196);
  draw_paragraph(context, "POSTER SIAGA KELUARGA", MARGIN, 102, {
    size: 56,
    weight: "bold",
    color: "#FFFFFF"
  });
  draw_paragraph(
    context,
    [summary.label, summary.area_label].filter(Boolean).join(" — ") || "Wilayah Siaga Keluarga",
    MARGIN,
    164,
    { size: 30, color: "#E6E0D3" }
  );

  // Blok 1: 2 Kartu Angka Besar (Scannable sekali lirik)
  const stat_y = 248;
  const gap = 28;
  const stat_w = (CONTENT_WIDTH - gap) / 2;
  const stat_h = 204;
  const point = summary.nearest_point;

  // Kartu Kiri: Elevasi Titik Aman
  draw_rounded_box(context, MARGIN, stat_y, stat_w, stat_h, "#FFFFFF");
  context.fillStyle = "#15803D";
  context.fillRect(MARGIN, stat_y + 22, 8, stat_h - 44);
  draw_paragraph(context, "ELEVASI TITIK AMAN", MARGIN + 28, stat_y + 46, {
    size: 22,
    weight: "bold",
    color: INK_SECONDARY
  });
  draw_paragraph(
    context,
    point ? `${Math.round(point.elevation_m)} mdpl` : "Cek Peta",
    MARGIN + 28,
    stat_y + 118,
    { size: 54, weight: "bold", color: INK, family: MONO_FAMILY, max_width: stat_w - 48 }
  );
  draw_paragraph(
    context,
    point ? describe_elevation_delta(summary.elevation_delta_m) : "Titik kumpul aman terdekat",
    MARGIN + 28,
    stat_y + 168,
    { size: 25, weight: "bold", color: "#15803D", max_width: stat_w - 48 }
  );

  // Kartu Kanan: Jarak & Waktu Jalan
  const right_x = MARGIN + stat_w + gap;
  draw_rounded_box(context, right_x, stat_y, stat_w, stat_h, "#FFFFFF");
  context.fillStyle = "#B45309";
  context.fillRect(right_x, stat_y + 22, 8, stat_h - 44);
  draw_paragraph(context, "JARAK & WAKTU JALAN", right_x + 28, stat_y + 46, {
    size: 22,
    weight: "bold",
    color: INK_SECONDARY
  });
  draw_paragraph(
    context,
    point ? format_distance(point.distance_m) : "-",
    right_x + 28,
    stat_y + 118,
    { size: 54, weight: "bold", color: INK, family: MONO_FAMILY, max_width: stat_w - 48 }
  );
  const time_note = point?.golden_time_minutes
    ? `±${point.golden_time_minutes.fast_adult} mnt dewasa · ±${point.golden_time_minutes.with_elderly_child} mnt lansia`
    : "Berjalan tenang ke dataran aman";
  draw_paragraph(context, time_note, right_x + 28, stat_y + 168, {
    size: 24,
    weight: "bold",
    color: INK_SECONDARY,
    max_width: stat_w - 48
  });

  // Blok 2: Tujuan Utama & Status Resmi PVMBG (Ringkas)
  const status_y = stat_y + stat_h + 28;
  draw_rounded_box(context, MARGIN, status_y, CONTENT_WIDTH, 250, "#FFFFFF");
  context.fillStyle = "#C81E1E";
  context.fillRect(MARGIN, status_y + 24, 8, 202);
  let y = status_y + 52;
  draw_paragraph(context, "TUJUAN EVAKUASI & STATUS RESMI PVMBG", MARGIN + 30, y, {
    size: 23,
    weight: "bold",
    color: "#C81E1E"
  });
  y += 44;
  draw_paragraph(
    context,
    point ? `Tujuan: ${point.name}` : "Tujuan: Posko / Lapangan Aman Desa",
    MARGIN + 30,
    y,
    { size: 32, weight: "bold", max_width: CONTENT_WIDTH - 56 }
  );
  y += 46;
  const status_lines = [];
  if (summary.volcano_status) {
    status_lines.push(`G. ${summary.volcano_status.volcano_name}: ${summary.volcano_status.status_label}`);
  }
  summary.hazard_lines.slice(0, 2).forEach((line) => status_lines.push(line));
  if (status_lines.length === 0) {
    status_lines.push("Status wilayah: Pantau informasi resmi PVMBG dan perangkat desa.");
  }
  draw_paragraph(context, status_lines.join(" · "), MARGIN + 30, y, {
    size: 26,
    color: INK,
    max_width: CONTENT_WIDTH - 56
  });
  if (summary.weather_text) {
    draw_paragraph(context, `Cuaca Open-Meteo (terpisah): ${summary.weather_text}`, MARGIN + 30, status_y + 224, {
      size: 22,
      color: INK_SECONDARY,
      max_width: CONTENT_WIDTH - 56
    });
  }

  // Blok 3: 3 Langkah Darurat (Lingkaran Nomor Jelas)
  const steps_y = status_y + 278;
  const steps_list = (summary.action_steps && summary.action_steps.length > 0
    ? summary.action_steps
    : [
        "Pakai masker dan pelindung mata bila ada hujan abu.",
        "Matikan kompor, gas, dan sekring listrik rumah.",
        "Berjalan menuju titik aman sambil mendahulukan lansia dan anak."
      ]
  ).slice(0, 3);
  const steps_box_h = 330;
  draw_rounded_box(context, MARGIN, steps_y, CONTENT_WIDTH, steps_box_h, "#FFFFFF");
  let sy = steps_y + 50;
  draw_paragraph(context, "3 LANGKAH DARURAT (60 DETIK)", MARGIN + 28, sy, {
    size: 25,
    weight: "bold",
    color: "#B45309"
  });
  sy += 52;
  steps_list.forEach((raw_step, idx) => {
    const clean_step = String(raw_step).replace(/^\d+\.\s*/, "");
    context.beginPath();
    context.arc(MARGIN + 46, sy - 10, 20, 0, Math.PI * 2);
    context.fillStyle = "#161513";
    context.fill();
    context.font = `bold 24px ${MONO_FAMILY}`;
    context.fillStyle = "#FFFFFF";
    context.fillText(String(idx + 1), MARGIN + 39, sy - 2);
    const next_y = draw_paragraph(context, clean_step, MARGIN + 82, sy, {
      size: 26,
      weight: "bold",
      max_width: CONTENT_WIDTH - 110
    });
    sy = Math.max(next_y + 18, sy + 72);
  });

  // Blok 4: Checklist Tas Siaga (2 Kolom Rapi)
  const bag_y = steps_y + steps_box_h + 28;
  const bag_h = POSTER_HEIGHT - bag_y - 116;
  draw_rounded_box(context, MARGIN, bag_y, CONTENT_WIDTH, bag_h, "#FFFFFF");
  let by = bag_y + 48;
  draw_paragraph(context, "CHECKLIST TAS SIAGA KELUARGA", MARGIN + 28, by, {
    size: 25,
    weight: "bold",
    color: INK
  });
  by += 48;
  const column_width = (CONTENT_WIDTH - 56) / 2;
  const box_size = 28;
  for (let item_index = 0; item_index < GO_BAG_CHECKLIST.length; item_index += 2) {
    let row_end_y = by;
    GO_BAG_CHECKLIST.slice(item_index, item_index + 2).forEach((item_text, column_index) => {
      const column_x = MARGIN + 28 + column_index * column_width;
      context.strokeStyle = INK;
      context.lineWidth = 3;
      context.strokeRect(column_x, by - 23, box_size, box_size);
      const text_end_y = draw_paragraph(context, item_text, column_x + 42, by, {
        size: 25,
        max_width: column_width - 62
      });
      row_end_y = Math.max(row_end_y, text_end_y);
    });
    by = row_end_y + 16;
  }

  // Footer
  context.fillStyle = INK;
  context.fillRect(0, POSTER_HEIGHT - 86, POSTER_WIDTH, 86);
  draw_paragraph(
    context,
    `GENTING · Dicetak ${new Date().toLocaleDateString("id-ID")} · Data zona resmi PVMBG ditampilkan apa adanya`,
    MARGIN,
    POSTER_HEIGHT - 34,
    { size: 23, color: "#FAF8F3" }
  );
  return by;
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
