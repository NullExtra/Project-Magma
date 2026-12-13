import { describe_elevation_delta } from "../../shared_ui/pack_summary.js";
import { format_distance } from "../../shared_ui/geo_math.js";
import { GO_BAG_CHECKLIST } from "./share_text_builder.js";

// Ukuran A4 potret pada 150 dpi.
export const POSTER_WIDTH = 1240;
export const POSTER_HEIGHT = 1754;
const MARGIN = 64;
const CONTENT_WIDTH = POSTER_WIDTH - MARGIN * 2;
const FONT_FAMILY = '"Plus Jakarta Sans", Arial, Helvetica, sans-serif';
const MONO_FAMILY = '"IBM Plex Mono", ui-monospace, monospace';
const INK = "#141413";
const INK_SECONDARY = "#59564F";
const PAPER_BG = "#FAF8F3";
const CARD_BORDER = "#DDD6C7";

const LEVEL_FALLBACK_MAP = {
  1: "Level I (Normal)",
  2: "Level II (Waspada)",
  3: "Level III (Siaga)",
  4: "Level IV (Awas)"
};

function resolve_volcano_status_text(volcano_status) {
  if (!volcano_status) return "";
  const name = volcano_status.volcano_name || "Gunung Api";
  const level_num = Number(volcano_status.status_level);
  const label =
    volcano_status.status_label ||
    volcano_status.activity_level ||
    LEVEL_FALLBACK_MAP[level_num] ||
    "Status Resmi PVMBG";
  return `G. ${name}: ${label}`;
}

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

function measure_paragraph(
  context,
  text,
  { size = 26, weight = "normal", max_width = CONTENT_WIDTH, family = FONT_FAMILY, line_height_ratio = 1.4 } = {}
) {
  context.font = `${weight} ${size}px ${family}`;
  const lines = wrap_lines(context, text, max_width);
  const line_height = Math.round(size * line_height_ratio);
  return { lines, line_height, total_height: lines.length * line_height };
}

function draw_paragraph(
  context,
  text,
  x,
  y,
  { size = 28, weight = "normal", color = INK, max_width = CONTENT_WIDTH, family = FONT_FAMILY, line_height_ratio = 1.4 } = {}
) {
  const { lines, line_height } = measure_paragraph(context, text, {
    size,
    weight,
    max_width,
    family,
    line_height_ratio
  });
  context.fillStyle = color;
  lines.forEach((line) => {
    context.fillText(line, x, y);
    y += line_height;
  });
  return y;
}

function rounded_rect_path(context, x, y, width, height, radius) {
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
}

function draw_rounded_box(context, x, y, width, height, fill_color, stroke_color = CARD_BORDER, radius = 16) {
  rounded_rect_path(context, x, y, width, height, radius);
  context.fillStyle = fill_color;
  context.fill();
  if (stroke_color) {
    context.lineWidth = 2;
    context.strokeStyle = stroke_color;
    context.stroke();
  }
}

function draw_corner_marks(context, top_y, bottom_y) {
  const inset = 28;
  const arm = 18;
  context.strokeStyle = "#A59E90";
  context.lineWidth = 2.2;
  const corners = [
    [inset, top_y, 1, 1],
    [POSTER_WIDTH - inset, top_y, -1, 1],
    [inset, bottom_y, 1, -1],
    [POSTER_WIDTH - inset, bottom_y, -1, -1]
  ];
  corners.forEach(([cx, cy, dx, dy]) => {
    context.beginPath();
    context.moveTo(cx + dx * arm, cy);
    context.lineTo(cx, cy);
    context.lineTo(cx, cy + dy * arm);
    context.stroke();
  });
}

function draw_elevation_glyph(context, x, y) {
  draw_rounded_box(context, x, y, 48, 48, "#EDF6F0", "#CBE3D2", 12);
  context.beginPath();
  context.moveTo(x + 10, y + 34);
  context.lineTo(x + 21, y + 18);
  context.lineTo(x + 28, y + 25);
  context.lineTo(x + 38, y + 14);
  context.strokeStyle = "#15803D";
  context.lineWidth = 3;
  context.lineJoin = "round";
  context.lineCap = "round";
  context.stroke();
  context.beginPath();
  context.moveTo(x + 31, y + 14);
  context.lineTo(x + 38, y + 14);
  context.lineTo(x + 38, y + 21);
  context.stroke();
}

function draw_route_glyph(context, x, y) {
  draw_rounded_box(context, x, y, 48, 48, "#FDF4E7", "#EBD5B3", 12);
  context.strokeStyle = "#B45309";
  context.lineWidth = 2.8;
  context.beginPath();
  context.arc(x + 24, y + 24, 13, 0, Math.PI * 2);
  context.stroke();
  context.beginPath();
  context.moveTo(x + 24, y + 16);
  context.lineTo(x + 24, y + 25);
  context.lineTo(x + 30, y + 29);
  context.lineCap = "round";
  context.stroke();
}

export function draw_poster(canvas, summary, poster_options = {}) {
  const family_name = String(poster_options.family_name || "").trim();
  const local_contact = String(poster_options.local_contact || "").trim();
  const is_compact = poster_options.layout_mode === "compact";

  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  const context = canvas.getContext("2d");
  context.textBaseline = "alphabetic";

  // Latar kertas survei hangat dengan bingkai kartografi
  context.fillStyle = PAPER_BG;
  context.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);
  context.strokeStyle = "#E4DDD0";
  context.lineWidth = 1.5;
  context.strokeRect(22, 22, POSTER_WIDTH - 44, POSTER_HEIGHT - 44);

  // Strip keselamatan ISO di tepi atas & ukur tinggi header dinamis
  context.fillStyle = "#C81E1E";
  context.fillRect(0, 0, POSTER_WIDTH, 14);
  context.fillStyle = "#D97706";
  context.fillRect(0, 14, POSTER_WIDTH, 5);

  const region_base =
    [summary.label, summary.area_label].filter(Boolean).join(" — ") || "Wilayah Siaga Keluarga";
  const header_region = family_name ? `${family_name} · ${region_base}` : region_base;
  const region_metrics = measure_paragraph(context, header_region, {
    size: 27,
    max_width: CONTENT_WIDTH - 20,
    line_height_ratio: 1.38
  });
  const header_top = 19;
  const header_height = Math.max(208, 146 + region_metrics.total_height + 24);
  context.fillStyle = INK;
  context.fillRect(0, header_top, POSTER_WIDTH, header_height);

  const eyebrow_label = family_name
    ? `GENTING · KARTU SIAGA: ${family_name.toUpperCase()}`
    : "GENTING · KARTU SIAGA GEOLOGI";
  draw_paragraph(context, eyebrow_label, MARGIN, header_top + 48, {
    size: 20,
    weight: "bold",
    color: "#CEC7B8",
    family: MONO_FAMILY,
    max_width: CONTENT_WIDTH - 230
  });
  draw_rounded_box(context, POSTER_WIDTH - MARGIN - 208, header_top + 24, 208, 36, "#24221F", "#4D4942", 8);
  context.font = `bold 18px ${MONO_FAMILY}`;
  context.fillStyle = "#FAF8F3";
  context.fillText(is_compact ? "CETAK RINGKAS" : "SIAP CETAK A4", POSTER_WIDTH - MARGIN - 186, header_top + 48);

  draw_paragraph(context, "POSTER SIAGA KELUARGA", MARGIN, header_top + 108, {
    size: 54,
    weight: "bold",
    color: "#FFFFFF"
  });
  draw_paragraph(context, header_region, MARGIN, header_top + 152, {
    size: 27,
    color: "#E6E0D3",
    max_width: CONTENT_WIDTH - 20,
    line_height_ratio: 1.38
  });

  draw_corner_marks(context, header_top + header_height + 16, POSTER_HEIGHT - 100);

  // Blok 1: 2 Kartu Angka Besar
  const stat_y = header_top + header_height + 24;
  const gap = 24;
  const stat_w = (CONTENT_WIDTH - gap) / 2;
  const stat_h = is_compact ? 218 : 192;
  const point = summary.nearest_point;

  draw_rounded_box(context, MARGIN, stat_y, stat_w, stat_h, "#FFFFFF");
  context.fillStyle = "#15803D";
  context.fillRect(MARGIN + 22, stat_y, stat_w - 44, 6);
  draw_elevation_glyph(context, MARGIN + stat_w - 72, stat_y + 20);
  draw_paragraph(context, "ELEVASI TITIK AMAN", MARGIN + 28, stat_y + 44, {
    size: 21,
    weight: "bold",
    color: INK_SECONDARY,
    max_width: stat_w - 110
  });
  draw_paragraph(
    context,
    point ? `${Math.round(point.elevation_m)} mdpl` : "Cek Peta",
    MARGIN + 28,
    stat_y + (is_compact ? 124 : 114),
    { size: is_compact ? 58 : 52, weight: "bold", color: INK, family: MONO_FAMILY, max_width: stat_w - 56 }
  );
  draw_paragraph(
    context,
    point ? describe_elevation_delta(summary.elevation_delta_m) : "Titik kumpul aman terdekat",
    MARGIN + 28,
    stat_y + (is_compact ? 178 : 162),
    { size: 24, weight: "bold", color: "#15803D", max_width: stat_w - 56 }
  );

  const right_x = MARGIN + stat_w + gap;
  draw_rounded_box(context, right_x, stat_y, stat_w, stat_h, "#FFFFFF");
  context.fillStyle = "#B45309";
  context.fillRect(right_x + 22, stat_y, stat_w - 44, 6);
  draw_route_glyph(context, right_x + stat_w - 72, stat_y + 20);
  draw_paragraph(context, "JARAK & WAKTU JALAN", right_x + 28, stat_y + 44, {
    size: 21,
    weight: "bold",
    color: INK_SECONDARY,
    max_width: stat_w - 110
  });
  draw_paragraph(
    context,
    point ? format_distance(point.distance_m) : "-",
    right_x + 28,
    stat_y + (is_compact ? 124 : 114),
    { size: is_compact ? 58 : 52, weight: "bold", color: INK, family: MONO_FAMILY, max_width: stat_w - 56 }
  );
  const time_note = point?.golden_time_minutes
    ? `Dewasa ±${point.golden_time_minutes.fast_adult} mnt · Lansia ±${point.golden_time_minutes.with_elderly_child} mnt`
    : "Berjalan tenang ke dataran aman";
  draw_paragraph(context, time_note, right_x + 28, stat_y + (is_compact ? 178 : 162), {
    size: 23,
    weight: "bold",
    color: INK_SECONDARY,
    max_width: stat_w - 56
  });

  // Blok 2: Tujuan Evakuasi & Status Resmi PVMBG
  const status_y = stat_y + stat_h + 22;
  const destination_text = point ? point.name : "Posko / Lapangan Aman Desa";
  const dest_size = is_compact ? 35 : 30;
  const dest_metrics = measure_paragraph(context, `Tujuan: ${destination_text}`, {
    size: dest_size,
    weight: "bold",
    max_width: CONTENT_WIDTH - 64,
    line_height_ratio: 1.32
  });

  const status_lines = [];
  const volcano_line = resolve_volcano_status_text(summary.volcano_status);
  if (volcano_line) status_lines.push(volcano_line);
  summary.hazard_lines.slice(0, 2).forEach((line) => status_lines.push(line));
  if (status_lines.length === 0) {
    status_lines.push("Status wilayah: Pantau informasi resmi PVMBG dan perangkat desa.");
  }
  const combined_status_text = status_lines.join(" · ");
  const status_font_size = is_compact ? 28 : 25;
  const status_metrics = measure_paragraph(context, combined_status_text, {
    size: status_font_size,
    max_width: CONTENT_WIDTH - 64,
    line_height_ratio: 1.44
  });

  const weather_strip_h = summary.weather_text ? 58 : 0;
  const status_card_h =
    78 + dest_metrics.total_height + 12 + status_metrics.total_height + 24 + weather_strip_h;

  draw_rounded_box(context, MARGIN, status_y, CONTENT_WIDTH, status_card_h, "#FFFFFF");
  context.fillStyle = "#C81E1E";
  context.fillRect(MARGIN, status_y + 20, 7, status_card_h - weather_strip_h - 36);

  draw_paragraph(context, "TUJUAN EVAKUASI & STATUS RESMI PVMBG", MARGIN + 30, status_y + 46, {
    size: 22,
    weight: "bold",
    color: "#C81E1E",
    max_width: CONTENT_WIDTH - 230
  });
  draw_rounded_box(context, MARGIN + CONTENT_WIDTH - 178, status_y + 22, 152, 34, "#FAF8F3", "#E2DDD2", 8);
  context.font = `bold 17px ${MONO_FAMILY}`;
  context.fillStyle = INK_SECONDARY;
  context.fillText("RESMI PVMBG", MARGIN + CONTENT_WIDTH - 159, status_y + 45);

  let y = status_y + 88;
  y = draw_paragraph(context, `Tujuan: ${destination_text}`, MARGIN + 30, y, {
    size: dest_size,
    weight: "bold",
    max_width: CONTENT_WIDTH - 64,
    line_height_ratio: 1.32
  });
  y += 6;
  draw_paragraph(context, combined_status_text, MARGIN + 30, y, {
    size: status_font_size,
    color: INK,
    max_width: CONTENT_WIDTH - 64,
    line_height_ratio: 1.44
  });

  if (summary.weather_text) {
    const strip_y = status_y + status_card_h - weather_strip_h;
    context.fillStyle = "#F4F1EA";
    context.fillRect(MARGIN + 2, strip_y, CONTENT_WIDTH - 4, weather_strip_h - 2);
    context.beginPath();
    context.moveTo(MARGIN, strip_y);
    context.lineTo(MARGIN + CONTENT_WIDTH, strip_y);
    context.strokeStyle = "#E2DDD2";
    context.lineWidth = 1.5;
    context.stroke();
    draw_paragraph(context, `Cuaca Open-Meteo (terpisah): ${summary.weather_text}`, MARGIN + 30, strip_y + 37, {
      size: 21,
      color: INK_SECONDARY,
      max_width: CONTENT_WIDTH - 60
    });
  }

  // Blok 3: 3 Langkah Darurat (60 Detik)
  const steps_y = status_y + status_card_h + 22;
  const steps_list = (summary.action_steps && summary.action_steps.length > 0
    ? summary.action_steps
    : [
        "Jauhi zona bahaya resmi dan periksa arah angin pembawa abu.",
        "Matikan kompor, gas, dan sekring listrik sebelum keluar rumah.",
        "Ikuti Kompas GPS menuju titik kumpul aman terdekat."
      ]
  ).slice(0, 3);

  const step_font_size = is_compact ? 30 : 25;
  const step_gap = is_compact ? 26 : 16;
  const step_measurements = steps_list.map((raw_step) => {
    const clean_step = String(raw_step).replace(/^\d+\.\s*/, "");
    const metrics = measure_paragraph(context, clean_step, {
      size: step_font_size,
      weight: "bold",
      max_width: CONTENT_WIDTH - 126,
      line_height_ratio: 1.4
    });
    return { clean_step, ...metrics };
  });
  const steps_content_h = step_measurements.reduce(
    (sum, item, idx) => sum + Math.max(item.total_height, 44) + (idx < 2 ? step_gap : 0),
    0
  );
  const steps_card_h = 84 + steps_content_h + 24;

  draw_rounded_box(context, MARGIN, steps_y, CONTENT_WIDTH, steps_card_h, "#FFFFFF");
  context.fillStyle = "#B45309";
  context.fillRect(MARGIN, steps_y + 18, 7, steps_card_h - 36);
  draw_paragraph(context, "3 LANGKAH DARURAT (60 DETIK)", MARGIN + 30, steps_y + 46, {
    size: 22,
    weight: "bold",
    color: "#B45309"
  });

  let sy = steps_y + 96;
  const circle_centers = [];
  step_measurements.forEach((step_item) => {
    circle_centers.push(sy - 9);
    sy += Math.max(step_item.total_height, 44) + step_gap;
  });

  if (circle_centers.length >= 2) {
    context.beginPath();
    context.moveTo(MARGIN + 50, circle_centers[0]);
    context.lineTo(MARGIN + 50, circle_centers[circle_centers.length - 1]);
    context.strokeStyle = "#DDD6C7";
    context.lineWidth = 2.5;
    context.stroke();
  }

  sy = steps_y + 96;
  step_measurements.forEach((step_item, idx) => {
    context.beginPath();
    context.arc(MARGIN + 50, sy - 9, 20, 0, Math.PI * 2);
    context.fillStyle = INK;
    context.fill();
    context.font = `bold 22px ${MONO_FAMILY}`;
    context.fillStyle = "#FFFFFF";
    context.fillText(String(idx + 1), MARGIN + 43, sy - 1);
    draw_paragraph(context, step_item.clean_step, MARGIN + 90, sy, {
      size: step_font_size,
      weight: "bold",
      max_width: CONTENT_WIDTH - 126,
      line_height_ratio: 1.4
    });
    sy += Math.max(step_item.total_height, 44) + step_gap;
  });

  let next_block_y = steps_y + steps_card_h + 22;

  // Blok 4 (Khusus Mode Lengkap): Checklist Tas Siaga Keluarga
  if (!is_compact) {
    const column_width = (CONTENT_WIDTH - 64) / 2;
    const checklist_rows = [];
    for (let idx = 0; idx < GO_BAG_CHECKLIST.length; idx += 2) {
      const pair = GO_BAG_CHECKLIST.slice(idx, idx + 2).map((item_text) => ({
        text: item_text,
        ...measure_paragraph(context, item_text, {
          size: 23,
          max_width: column_width - 56,
          line_height_ratio: 1.4
        })
      }));
      const row_h = Math.max(...pair.map((col) => col.total_height), 32);
      checklist_rows.push({ pair, row_h });
    }
    const checklist_body_h = checklist_rows.reduce(
      (sum, row, idx) => sum + row.row_h + (idx < checklist_rows.length - 1 ? 16 : 0),
      0
    );
    const bag_h = 78 + checklist_body_h + 22;

    draw_rounded_box(context, MARGIN, next_block_y, CONTENT_WIDTH, bag_h, "#FFFFFF");
    draw_paragraph(context, "CHECKLIST TAS SIAGA KELUARGA", MARGIN + 30, next_block_y + 44, {
      size: 22,
      weight: "bold",
      color: INK
    });

    let by = next_block_y + 84;
    checklist_rows.forEach((row) => {
      row.pair.forEach((col, col_idx) => {
        const col_x = MARGIN + 30 + col_idx * column_width;
        draw_rounded_box(context, col_x, by - 21, 26, 26, "#FAF8F3", INK, 5);
        draw_paragraph(context, col.text, col_x + 38, by, {
          size: 23,
          color: INK,
          max_width: column_width - 56,
          line_height_ratio: 1.4
        });
      });
      by += row.row_h + 16;
    });

    next_block_y += bag_h + 20;
  }

  // Blok 5: Catatan Keluarga & Nomor Darurat (mengisi ruang rapi di atas footer)
  const footer_h = 84;
  const notes_max_bottom = POSTER_HEIGHT - footer_h - 20;
  const notes_h = notes_max_bottom - next_block_y;

  if (notes_h >= 110) {
    draw_rounded_box(context, MARGIN, next_block_y, CONTENT_WIDTH, notes_h, "#FFFFFF");
    draw_paragraph(context, "CATATAN KELUARGA & NOMOR DARURAT", MARGIN + 30, next_block_y + 42, {
      size: 22,
      weight: "bold",
      color: INK_SECONDARY
    });

    const line_y1 = next_block_y + (is_compact ? 94 : 78);
    draw_paragraph(context, "Keluarga / Titik:", MARGIN + 30, line_y1, {
      size: is_compact ? 25 : 22,
      weight: "bold",
      color: INK
    });
    if (family_name) {
      draw_paragraph(context, family_name, MARGIN + 228, line_y1, {
        size: is_compact ? 25 : 22,
        weight: "bold",
        color: "#15803D",
        max_width: CONTENT_WIDTH / 2 - 240
      });
    } else {
      context.beginPath();
      context.moveTo(MARGIN + 220, line_y1 + 4);
      context.lineTo(MARGIN + CONTENT_WIDTH / 2 - 20, line_y1 + 4);
      context.strokeStyle = "#CCC5B7";
      context.lineWidth = 2;
      context.stroke();
    }

    draw_paragraph(context, "Kontak RT:", MARGIN + CONTENT_WIDTH / 2 + 10, line_y1, {
      size: is_compact ? 25 : 22,
      weight: "bold",
      color: INK
    });
    if (local_contact) {
      draw_paragraph(context, local_contact, MARGIN + CONTENT_WIDTH / 2 + 150, line_y1, {
        size: is_compact ? 25 : 22,
        weight: "bold",
        color: "#15803D",
        max_width: CONTENT_WIDTH / 2 - 175
      });
    } else {
      context.beginPath();
      context.moveTo(MARGIN + CONTENT_WIDTH / 2 + 145, line_y1 + 4);
      context.lineTo(MARGIN + CONTENT_WIDTH - 30, line_y1 + 4);
      context.strokeStyle = "#CCC5B7";
      context.lineWidth = 2;
      context.stroke();
    }

    draw_paragraph(
      context,
      "112 Darurat Nasional  ·  115 Basarnas  ·  117 BNPB  ·  119 Ambulans",
      MARGIN + 30,
      next_block_y + notes_h - 24,
      {
        size: is_compact ? 24 : 21,
        weight: "bold",
        color: "#C81E1E",
        family: MONO_FAMILY,
        max_width: CONTENT_WIDTH - 60
      }
    );
  }

  // Footer resmi + skala kartografi
  const footer_y = POSTER_HEIGHT - footer_h;
  context.fillStyle = INK;
  context.fillRect(0, footer_y, POSTER_WIDTH, footer_h);
  draw_paragraph(
    context,
    `GENTING · Dicetak ${new Date().toLocaleDateString("id-ID")} · Data zona resmi PVMBG ditampilkan apa adanya`,
    MARGIN,
    footer_y + 50,
    { size: 22, color: "#FAF8F3", max_width: CONTENT_WIDTH - 220 }
  );

  const scale_x = POSTER_WIDTH - MARGIN - 160;
  const scale_y = footer_y + 42;
  for (let seg = 0; seg < 4; seg += 1) {
    context.fillStyle = seg % 2 === 0 ? "#FAF8F3" : "#59564F";
    context.fillRect(scale_x + seg * 40, scale_y, 40, 8);
  }
  context.font = `14px ${MONO_FAMILY}`;
  context.fillStyle = "#CEC7B8";
  context.fillText("0       500    1000m", scale_x, scale_y - 6);

  return next_block_y;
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
