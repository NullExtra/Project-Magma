import { describe_elevation_delta } from "../../shared_ui/pack_summary.js";
import { bearing_deg, compass_label, format_distance } from "../../shared_ui/geo_math.js";
import { GO_BAG_CHECKLIST } from "./share_text_builder.js";

// Ukuran A4 potret pada 150 dpi.
export const POSTER_WIDTH = 1240;
export const POSTER_HEIGHT = 1754;
const MARGIN = 64;
const CONTENT_WIDTH = POSTER_WIDTH - MARGIN * 2;
const FONT_FAMILY = '"Plus Jakarta Sans", Arial, Helvetica, sans-serif';
const MONO_FAMILY = '"IBM Plex Mono", ui-monospace, monospace';
const INK = "#181714";
const INK_SECONDARY = "#59564F";
const PAPER_BG = "#F5EFE3";
const CARD_BG = "#FDFBF6";
const CARD_BORDER = "#D7CEBC";

const LEVEL_FALLBACK_MAP = {
  1: "Level I (Normal)",
  2: "Level II (Waspada)",
  3: "Level III (Siaga)",
  4: "Level IV (Awas)"
};

const HOTLINE_CARDS = [
  { code: "112", label: "Darurat Nasional", bg: "#FCF2F2", border: "#E3B4B4", accent: "#C81E1E" },
  { code: "115", label: "Basarnas SAR", bg: "#FAF3E6", border: "#E6CEAA", accent: "#B45309" },
  { code: "117", label: "BNPB / BPBD", bg: "#EFF5F7", border: "#BDD4DC", accent: "#0B6E8A" },
  { code: "119", label: "Ambulans Medis", bg: "#EFF7F2", border: "#B8DBC4", accent: "#15803D" }
];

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
  {
    size = 28,
    weight = "normal",
    color = INK,
    max_width = CONTENT_WIDTH,
    family = FONT_FAMILY,
    line_height_ratio = 1.4
  } = {}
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

function draw_art_card(context, x, y, width, height, fill_color = CARD_BG, stroke_color = CARD_BORDER, radius = 20) {
  context.save();
  context.shadowColor = "rgba(48, 39, 27, 0.08)";
  context.shadowBlur = 18;
  context.shadowOffsetY = 6;
  rounded_rect_path(context, x, y, width, height, radius);
  context.fillStyle = fill_color;
  context.fill();
  context.restore();

  if (stroke_color) {
    rounded_rect_path(context, x, y, width, height, radius);
    context.lineWidth = 1.8;
    context.strokeStyle = stroke_color;
    context.stroke();
  }
}

function draw_top_ribbon(context, x, y, width, color, radius = 20) {
  context.save();
  rounded_rect_path(context, x, y, width, 40, radius);
  context.clip();
  context.fillStyle = color;
  context.fillRect(x, y, width, 7);
  context.restore();
}

function draw_rounded_box(context, x, y, width, height, fill_color, stroke_color = CARD_BORDER, radius = 14) {
  rounded_rect_path(context, x, y, width, height, radius);
  context.fillStyle = fill_color;
  context.fill();
  if (stroke_color) {
    context.lineWidth = 1.6;
    context.strokeStyle = stroke_color;
    context.stroke();
  }
}

function draw_paper_topography(context) {
  context.fillStyle = PAPER_BG;
  context.fillRect(0, 0, POSTER_WIDTH, POSTER_HEIGHT);

  // Garis kontur topografi tipis di atas kertas arsip hangat.
  context.save();
  context.strokeStyle = "rgba(176, 158, 128, 0.22)";
  context.lineWidth = 1.8;
  for (let i = 0; i < 7; i += 1) {
    const base_y = 330 + i * 205;
    context.beginPath();
    context.moveTo(-20, base_y);
    context.bezierCurveTo(
      310,
      base_y - 54 + (i % 2) * 32,
      780,
      base_y + 48 - (i % 2) * 24,
      POSTER_WIDTH + 20,
      base_y - 18
    );
    context.stroke();
  }
  context.restore();

  // Bingkai kartografi luar & marka koordinat tepi kiri-kanan.
  context.strokeStyle = "#D5CBB7";
  context.lineWidth = 1.6;
  context.strokeRect(24, 24, POSTER_WIDTH - 48, POSTER_HEIGHT - 48);

  context.strokeStyle = "#BEB29B";
  context.lineWidth = 1.4;
  for (let ty = 340; ty < POSTER_HEIGHT - 120; ty += 120) {
    context.beginPath();
    context.moveTo(24, ty);
    context.lineTo(36, ty);
    context.moveTo(POSTER_WIDTH - 36, ty);
    context.lineTo(POSTER_WIDTH - 24, ty);
    context.stroke();
  }
}

function draw_corner_marks(context, top_y, bottom_y) {
  const inset = 34;
  const arm = 18;
  context.strokeStyle = "#9E937E";
  context.lineWidth = 2;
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

function draw_scenic_header(context, header_top, header_height, { family_name, header_region, is_compact }) {
  context.save();
  context.beginPath();
  context.rect(0, header_top, POSTER_WIDTH, header_height);
  context.clip();

  // Langit fajar vulkanik Nusantara dari arang gelap di kiri ke umber hangat di kanan.
  const sky_grad = context.createLinearGradient(0, header_top, POSTER_WIDTH, header_top + header_height);
  sky_grad.addColorStop(0, "#181714");
  sky_grad.addColorStop(0.55, "#2E2720");
  sky_grad.addColorStop(1, "#593E2A");
  context.fillStyle = sky_grad;
  context.fillRect(0, header_top, POSTER_WIDTH, header_height);

  // Matahari fajar dengan cincin halo konsentris lembut di kanan atas.
  const sun_x = POSTER_WIDTH - 205;
  const sun_y = header_top + 112;
  [84, 62, 44].forEach((r, idx) => {
    context.beginPath();
    context.arc(sun_x, sun_y, r, 0, Math.PI * 2);
    context.fillStyle = `rgba(232, 168, 92, ${0.12 + idx * 0.14})`;
    context.fill();
  });
  context.beginPath();
  context.arc(sun_x, sun_y, 26, 0, Math.PI * 2);
  context.fillStyle = "#F0BA75";
  context.fill();

  const bottom_y = header_top + header_height;

  // Lapisan gunung 1 (jauh) + kepulan tipis kawah.
  context.beginPath();
  context.moveTo(340, bottom_y);
  context.lineTo(540, bottom_y - 96);
  context.lineTo(695, bottom_y - 54);
  context.lineTo(905, bottom_y - 165);
  context.lineTo(1065, bottom_y - 82);
  context.lineTo(POSTER_WIDTH, bottom_y - 118);
  context.lineTo(POSTER_WIDTH, bottom_y);
  context.closePath();
  context.fillStyle = "#463E35";
  context.fill();

  // Lapisan gunung 2 (kerucut gunung api tengah dengan garis punggungan halus).
  context.beginPath();
  context.moveTo(490, bottom_y);
  context.lineTo(740, bottom_y - 92);
  context.lineTo(892, bottom_y - 196);
  context.lineTo(926, bottom_y - 194);
  context.lineTo(1088, bottom_y - 78);
  context.lineTo(POSTER_WIDTH, bottom_y - 42);
  context.lineTo(POSTER_WIDTH, bottom_y);
  context.closePath();
  context.fillStyle = "#2D382F";
  context.fill();

  // Garis kontur lereng gunung api.
  context.strokeStyle = "rgba(235, 224, 204, 0.18)";
  context.lineWidth = 1.6;
  context.beginPath();
  context.moveTo(906, bottom_y - 188);
  context.quadraticCurveTo(852, bottom_y - 115, 765, bottom_y - 52);
  context.moveTo(918, bottom_y - 186);
  context.quadraticCurveTo(968, bottom_y - 110, 1055, bottom_y - 48);
  context.stroke();

  // Siluet kabut tipis di sekitar puncak.
  context.strokeStyle = "rgba(245, 239, 227, 0.25)";
  context.lineWidth = 4;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(908, bottom_y - 205);
  context.quadraticCurveTo(932, bottom_y - 224, 965, bottom_y - 216);
  context.stroke();

  // Lapisan gunung 3 (punggungan pinus latar depan).
  context.beginPath();
  context.moveTo(0, bottom_y);
  context.lineTo(0, bottom_y - 28);
  context.quadraticCurveTo(320, bottom_y - 56, 620, bottom_y - 34);
  context.quadraticCurveTo(880, bottom_y - 78, POSTER_WIDTH, bottom_y - 48);
  context.lineTo(POSTER_WIDTH, bottom_y);
  context.closePath();
  context.fillStyle = "#1B211C";
  context.fill();

  // Siluet pepohonan pinus kecil di tepi kanan bawah banner.
  context.fillStyle = "#141915";
  for (let px = 670; px < POSTER_WIDTH - 30; px += 46) {
    const ph = 18 + (px % 13);
    const py = bottom_y - 36 - Math.sin(px * 0.015) * 10;
    context.beginPath();
    context.moveTo(px, py - ph);
    context.lineTo(px - 10, py + 8);
    context.lineTo(px + 10, py + 8);
    context.closePath();
    context.fill();
  }

  // Emblem Perisai-Gunung GENTING di kiri atas.
  const emblem_x = MARGIN;
  const emblem_y = header_top + 28;
  draw_rounded_box(context, emblem_x, emblem_y, 56, 56, "#2A241E", "#7B6B54", 14);
  context.beginPath();
  context.moveTo(emblem_x + 28, emblem_y + 11);
  context.lineTo(emblem_x + 43, emblem_y + 17);
  context.lineTo(emblem_x + 43, emblem_y + 30);
  context.quadraticCurveTo(emblem_x + 43, emblem_y + 41, emblem_x + 28, emblem_y + 46);
  context.quadraticCurveTo(emblem_x + 13, emblem_y + 41, emblem_x + 13, emblem_y + 30);
  context.lineTo(emblem_x + 13, emblem_y + 17);
  context.closePath();
  context.strokeStyle = "#F0BA75";
  context.lineWidth = 2.2;
  context.stroke();
  context.beginPath();
  context.moveTo(emblem_x + 18, emblem_y + 35);
  context.lineTo(emblem_x + 28, emblem_y + 20);
  context.lineTo(emblem_x + 38, emblem_y + 35);
  context.closePath();
  context.fillStyle = "#FAF8F3";
  context.fill();

  const eyebrow_label = family_name
    ? `GENTING · KARTU SIAGA: ${family_name.toUpperCase()}`
    : "GENTING · KARTU SIAGA GEOLOGI";
  draw_paragraph(context, eyebrow_label, MARGIN + 74, header_top + 52, {
    size: 19,
    weight: "bold",
    color: "#E8C38E",
    family: MONO_FAMILY,
    max_width: CONTENT_WIDTH - 320
  });
  draw_paragraph(context, "Navigasi Evakuasi Warga & Keluarga", MARGIN + 74, header_top + 78, {
    size: 18,
    color: "#D5CCBC",
    max_width: CONTENT_WIDTH - 320
  });

  // Pill kanan atas mode cetak.
  draw_rounded_box(context, POSTER_WIDTH - MARGIN - 210, header_top + 30, 210, 40, "#24201B", "#7B6B54", 20);
  context.font = `bold 17px ${MONO_FAMILY}`;
  context.fillStyle = "#FAF5EA";
  context.fillText(is_compact ? "CETAK RINGKAS" : "SIAP CETAK A4", POSTER_WIDTH - MARGIN - 183, header_top + 56);

  draw_paragraph(context, "POSTER SIAGA KELUARGA", MARGIN, header_top + 146, {
    size: 52,
    weight: "bold",
    color: "#FFFFFF",
    max_width: CONTENT_WIDTH - 240
  });
  draw_paragraph(context, header_region, MARGIN, header_top + 190, {
    size: 25,
    color: "#EFE8DA",
    max_width: CONTENT_WIDTH - 260,
    line_height_ratio: 1.38
  });

  context.restore();
}

function draw_mini_terrain_card_art(context, x, y, width, height, origin_m, target_m, delta_m) {
  const is_downhill = Number(delta_m || 0) < 0;
  const stroke_color = is_downhill ? "#B45309" : "#15803D";
  const fill_color = is_downhill ? "#F2DFC6" : "#D4E6D8";

  draw_rounded_box(context, x, y, width, height, "#F7F2E7", "#E2D9C7", 14);

  const p1x = x + 26;
  const p2x = x + width - 28;
  const p1y = is_downhill ? y + 36 : y + height - 24;
  const p2y = is_downhill ? y + height - 24 : y + 30;
  const cx = x + width * 0.5;
  const cy = (p1y + p2y) * 0.5 - 4;

  context.save();
  rounded_rect_path(context, x, y, width, height, 14);
  context.clip();

  context.beginPath();
  context.moveTo(x, p1y + 4);
  context.lineTo(p1x, p1y);
  context.quadraticCurveTo(cx, cy, p2x, p2y);
  context.lineTo(x + width, p2y - 4);
  context.lineTo(x + width, y + height);
  context.lineTo(x, y + height);
  context.closePath();
  context.fillStyle = fill_color;
  context.fill();

  context.beginPath();
  context.moveTo(p1x, p1y);
  context.quadraticCurveTo(cx, cy, p2x, p2y);
  context.strokeStyle = stroke_color;
  context.lineWidth = 3.5;
  context.lineCap = "round";
  context.stroke();

  context.beginPath();
  context.arc(p1x, p1y, 7, 0, Math.PI * 2);
  context.fillStyle = INK;
  context.fill();
  context.strokeStyle = "#FDFBF6";
  context.lineWidth = 2;
  context.stroke();

  context.beginPath();
  context.arc(p2x, p2y, 8, 0, Math.PI * 2);
  context.fillStyle = stroke_color;
  context.fill();
  context.strokeStyle = "#FDFBF6";
  context.lineWidth = 2;
  context.stroke();

  context.font = `bold 15px ${MONO_FAMILY}`;
  context.fillStyle = INK_SECONDARY;
  context.fillText(`${Math.round(Number(origin_m || 0))}`, p1x - 10, y + 20);
  context.fillStyle = stroke_color;
  context.fillText(`${Math.round(Number(target_m || 0))}`, p2x - 18, y + 20);
  context.restore();
}

function draw_compass_rose_dial(context, cx, cy, radius, bearing_value, dir_label) {
  draw_rounded_box(context, cx - 78, cy - 62, 156, 146, "#F7F2E7", "#E2D9C7", 14);

  const dial_y = cy - 4;
  context.beginPath();
  context.arc(cx, dial_y, radius, 0, Math.PI * 2);
  context.fillStyle = "#FDFBF6";
  context.fill();
  context.strokeStyle = "#CBBFA9";
  context.lineWidth = 2;
  context.stroke();

  // Tanda derajat keliling kompas.
  for (let deg = 0; deg < 360; deg += 45) {
    const rad = ((deg - 90) * Math.PI) / 180;
    const inner = deg % 90 === 0 ? radius - 9 : radius - 6;
    context.beginPath();
    context.moveTo(cx + Math.cos(rad) * inner, dial_y + Math.sin(rad) * inner);
    context.lineTo(cx + Math.cos(rad) * (radius - 2), dial_y + Math.sin(rad) * (radius - 2));
    context.strokeStyle = deg === 0 ? "#C81E1E" : "#8E8574";
    context.lineWidth = deg % 90 === 0 ? 2 : 1.2;
    context.stroke();
  }

  context.font = `bold 11px ${MONO_FAMILY}`;
  context.textAlign = "center";
  context.fillStyle = "#C81E1E";
  context.fillText("U", cx, dial_y - radius + 18);
  context.fillStyle = "#6F695E";
  context.fillText("S", cx, dial_y + radius - 10);
  context.fillText("T", cx + radius - 13, dial_y + 4);
  context.fillText("B", cx - radius + 13, dial_y + 4);

  // Jarum kompas sesuai sudut tujuan.
  const needle_rad = ((bearing_value - 90) * Math.PI) / 180;
  const perp_rad = needle_rad + Math.PI / 2;
  const tip_r = radius - 14;
  const tail_r = radius - 22;

  context.beginPath();
  context.moveTo(cx + Math.cos(needle_rad) * tip_r, dial_y + Math.sin(needle_rad) * tip_r);
  context.lineTo(cx + Math.cos(perp_rad) * 5.5, dial_y + Math.sin(perp_rad) * 5.5);
  context.lineTo(cx - Math.cos(perp_rad) * 5.5, dial_y - Math.sin(perp_rad) * 5.5);
  context.closePath();
  context.fillStyle = "#C81E1E";
  context.fill();

  context.beginPath();
  context.moveTo(cx - Math.cos(needle_rad) * tail_r, dial_y - Math.sin(needle_rad) * tail_r);
  context.lineTo(cx + Math.cos(perp_rad) * 5, dial_y + Math.sin(perp_rad) * 5);
  context.lineTo(cx - Math.cos(perp_rad) * 5, dial_y - Math.sin(perp_rad) * 5);
  context.closePath();
  context.fillStyle = INK;
  context.fill();

  context.beginPath();
  context.arc(cx, dial_y, 4, 0, Math.PI * 2);
  context.fillStyle = "#FDFBF6";
  context.fill();

  context.font = `bold 14px ${MONO_FAMILY}`;
  context.fillStyle = INK;
  context.fillText(`${dir_label} · ${Math.round(bearing_value)}°`, cx, cy + 68);
  context.textAlign = "left";
}

function draw_status_emblem(context, x, y) {
  draw_rounded_box(context, x, y, 42, 42, "#FCF2F2", "#E3B4B4", 11);
  context.beginPath();
  context.moveTo(x + 21, y + 9);
  context.lineTo(x + 33, y + 31);
  context.lineTo(x + 9, y + 31);
  context.closePath();
  context.strokeStyle = "#C81E1E";
  context.lineWidth = 2.4;
  context.lineJoin = "round";
  context.stroke();
  context.fillStyle = "#C81E1E";
  context.fillRect(x + 19.8, y + 17, 2.4, 7.5);
  context.fillRect(x + 19.8, y + 26.5, 2.4, 2.4);
}

function draw_wind_arrow_icon(context, x, y) {
  context.strokeStyle = "#0B6E8A";
  context.lineWidth = 2.2;
  context.lineCap = "round";
  context.beginPath();
  context.moveTo(x, y + 7);
  context.quadraticCurveTo(x + 9, y + 1, x + 17, y + 6);
  context.moveTo(x, y + 14);
  context.lineTo(x + 21, y + 14);
  context.moveTo(x + 16, y + 10);
  context.lineTo(x + 22, y + 14);
  context.lineTo(x + 16, y + 18);
  context.stroke();
}

function draw_step_pictogram(context, idx, x, y) {
  draw_rounded_box(context, x, y, 46, 46, "#FCF9F2", "#DFD7C8", 12);
  context.strokeStyle = idx === 0 ? "#C81E1E" : idx === 1 ? "#B45309" : "#15803D";
  context.lineWidth = 2.4;
  context.lineCap = "round";
  context.lineJoin = "round";

  if (idx === 0) {
    // Arah menjauh dari gunung.
    context.beginPath();
    context.moveTo(x + 10, y + 33);
    context.lineTo(x + 18, y + 19);
    context.lineTo(x + 26, y + 33);
    context.moveTo(x + 25, y + 20);
    context.lineTo(x + 36, y + 20);
    context.moveTo(x + 32, y + 15);
    context.lineTo(x + 37, y + 20);
    context.lineTo(x + 32, y + 25);
    context.stroke();
  } else if (idx === 1) {
    // Saklar matikan daya/gas.
    context.beginPath();
    context.arc(x + 23, y + 25, 11, -0.8, Math.PI + 0.8);
    context.moveTo(x + 23, y + 12);
    context.lineTo(x + 23, y + 23);
    context.stroke();
  } else {
    // Kompas tujuan aman.
    context.beginPath();
    context.arc(x + 23, y + 23, 12, 0, Math.PI * 2);
    context.moveTo(x + 23, y + 15);
    context.lineTo(x + 27, y + 25);
    context.lineTo(x + 19, y + 25);
    context.closePath();
    context.stroke();
  }
}

function draw_gobag_tile_icon(context, idx, x, y) {
  const palette = ["#15803D", "#C81E1E", "#B45309", "#0B6E8A"];
  const tint = palette[idx % palette.length];
  draw_rounded_box(context, x, y, 52, 52, "#FDFBF6", "#D7CEBC", 14);
  context.strokeStyle = tint;
  context.lineWidth = 2.6;
  context.lineCap = "round";
  context.lineJoin = "round";

  if (idx === 0) {
    // Air & Pangan
    context.beginPath();
    context.moveTo(x + 26, y + 12);
    context.quadraticCurveTo(x + 37, y + 25, x + 37, y + 31);
    context.arc(x + 26, y + 31, 11, 0, Math.PI);
    context.quadraticCurveTo(x + 15, y + 25, x + 26, y + 12);
    context.stroke();
  } else if (idx === 1) {
    // Obat & Masker
    context.fillStyle = tint;
    context.fillRect(x + 23, y + 14, 6, 24);
    context.fillRect(x + 14, y + 23, 24, 6);
  } else if (idx === 2) {
    // Senter & Baterai
    context.beginPath();
    context.rect(x + 15, y + 20, 14, 12);
    context.moveTo(x + 29, y + 21);
    context.lineTo(x + 37, y + 16);
    context.lineTo(x + 37, y + 36);
    context.lineTo(x + 29, y + 31);
    context.stroke();
  } else {
    // Dokumen & HP
    context.beginPath();
    context.rect(x + 17, y + 13, 18, 26);
    context.moveTo(x + 22, y + 20);
    context.lineTo(x + 30, y + 20);
    context.moveTo(x + 22, y + 26);
    context.lineTo(x + 30, y + 26);
    context.stroke();
  }
}

function draw_hotline_strip(context, x, y, width, height) {
  const gap = 14;
  const col_w = (width - gap * 3) / 4;
  HOTLINE_CARDS.forEach((item, idx) => {
    const cx = x + idx * (col_w + gap);
    draw_rounded_box(context, cx, y, col_w, height, item.bg, item.border, 12);
    context.fillStyle = item.accent;
    context.fillRect(cx + 14, y, col_w - 28, 4);
    context.font = `bold ${height >= 72 ? 26 : 22}px ${MONO_FAMILY}`;
    context.fillStyle = item.accent;
    context.fillText(item.code, cx + 16, y + (height >= 72 ? 36 : 30));
    context.font = `bold 15px ${FONT_FAMILY}`;
    context.fillStyle = INK;
    context.fillText(item.label, cx + 16, y + (height >= 72 ? 58 : 50));
  });
}

function draw_scenic_footer(context, footer_h, has_coords) {
  const footer_y = POSTER_HEIGHT - footer_h;

  // Siluet punggungan gunung lembut tepat di atas garis footer.
  context.beginPath();
  context.moveTo(0, footer_y);
  context.lineTo(0, footer_y - 8);
  context.quadraticCurveTo(220, footer_y - 24, 480, footer_y - 6);
  context.quadraticCurveTo(790, footer_y - 26, 1020, footer_y - 9);
  context.lineTo(POSTER_WIDTH, footer_y - 16);
  context.lineTo(POSTER_WIDTH, footer_y);
  context.closePath();
  context.fillStyle = "#2A332B";
  context.fill();

  context.fillStyle = INK;
  context.fillRect(0, footer_y, POSTER_WIDTH, footer_h);

  // Panah Utara mini + teks atribusi resmi.
  const nx = MARGIN + 12;
  const ny = footer_y + 44;
  context.beginPath();
  context.arc(nx, ny, 16, 0, Math.PI * 2);
  context.strokeStyle = "#8C8375";
  context.lineWidth = 1.6;
  context.stroke();
  context.beginPath();
  context.moveTo(nx, ny - 10);
  context.lineTo(nx + 5, ny + 4);
  context.lineTo(nx, ny + 1);
  context.lineTo(nx - 5, ny + 4);
  context.closePath();
  context.fillStyle = "#E8A85C";
  context.fill();

  draw_paragraph(
    context,
    `GENTING · Dicetak ${new Date().toLocaleDateString("id-ID")} · Data zona resmi PVMBG ditampilkan apa adanya`,
    MARGIN + 42,
    footer_y + 51,
    { size: 20, color: "#FAF5EA", max_width: CONTENT_WIDTH - 265 }
  );

  const scale_x = POSTER_WIDTH - MARGIN - 160;
  const scale_y = footer_y + 46;
  for (let seg = 0; seg < 4; seg += 1) {
    context.fillStyle = seg % 2 === 0 ? "#FAF5EA" : "#6D675B";
    context.fillRect(scale_x + seg * 40, scale_y, 40, 8);
  }
  context.font = `14px ${MONO_FAMILY}`;
  context.fillStyle = "#CEC7B8";
  context.fillText(has_coords ? "0       500    1000m" : "SKALA EVAKUASI", scale_x, scale_y - 8);
}

export function draw_poster(canvas, summary, poster_options = {}) {
  const family_name = String(poster_options.family_name || "").trim();
  const local_contact = String(poster_options.local_contact || "").trim();
  const is_compact = poster_options.layout_mode === "compact";

  canvas.width = POSTER_WIDTH;
  canvas.height = POSTER_HEIGHT;
  const context = canvas.getContext("2d");
  context.textBaseline = "alphabetic";

  draw_paper_topography(context);

  // Strip keselamatan ISO di tepi atas.
  context.fillStyle = "#C81E1E";
  context.fillRect(0, 0, POSTER_WIDTH, 12);
  context.fillStyle = "#D97706";
  context.fillRect(0, 12, POSTER_WIDTH, 5);

  const region_base =
    [summary.label, summary.area_label].filter(Boolean).join(" — ") || "Wilayah Siaga Keluarga";
  const header_region = family_name ? `${family_name} · ${region_base}` : region_base;
  const region_metrics = measure_paragraph(context, header_region, {
    size: 25,
    max_width: CONTENT_WIDTH - 260,
    line_height_ratio: 1.38
  });
  const header_top = 17;
  const header_height = Math.max(268, 184 + region_metrics.total_height + 26);

  draw_scenic_header(context, header_top, header_height, {
    family_name,
    header_region,
    is_compact
  });

  draw_corner_marks(context, header_top + header_height + 16, POSTER_HEIGHT - 102);

  // Blok 1: 2 Kartu Statistik Visual (Mini Lereng Elevasi + Dial Kompas Arah)
  const stat_y = header_top + header_height + 22;
  const gap = 22;
  const stat_w = (CONTENT_WIDTH - gap) / 2;
  const stat_h = is_compact ? 236 : 206;
  const point = summary.nearest_point;

  draw_art_card(context, MARGIN, stat_y, stat_w, stat_h);
  draw_top_ribbon(context, MARGIN, stat_y, stat_w, "#15803D");
  draw_paragraph(context, "ELEVASI TITIK AMAN", MARGIN + 26, stat_y + 42, {
    size: 19,
    weight: "bold",
    color: INK_SECONDARY,
    max_width: 280
  });
  draw_paragraph(
    context,
    point ? `${Math.round(point.elevation_m)} mdpl` : "Cek Peta",
    MARGIN + 26,
    stat_y + (is_compact ? 114 : 104),
    { size: is_compact ? 50 : 46, weight: "bold", color: INK, family: MONO_FAMILY, max_width: 300 }
  );
  draw_paragraph(
    context,
    point ? describe_elevation_delta(summary.elevation_delta_m) : "Titik kumpul aman terdekat",
    MARGIN + 26,
    stat_y + (is_compact ? 166 : 152),
    { size: 22, weight: "bold", color: "#15803D", max_width: 295 }
  );
  draw_mini_terrain_card_art(
    context,
    MARGIN + stat_w - 196,
    stat_y + 28,
    172,
    stat_h - 52,
    summary.elevation_m ?? 412,
    point?.elevation_m ?? 468,
    summary.elevation_delta_m ?? 56
  );

  const right_x = MARGIN + stat_w + gap;
  draw_art_card(context, right_x, stat_y, stat_w, stat_h);
  draw_top_ribbon(context, right_x, stat_y, stat_w, "#D97706");
  draw_paragraph(context, "JARAK, WAKTU & ARAH", right_x + 26, stat_y + 42, {
    size: 19,
    weight: "bold",
    color: INK_SECONDARY,
    max_width: 280
  });
  draw_paragraph(
    context,
    point ? format_distance(point.distance_m) : "-",
    right_x + 26,
    stat_y + (is_compact ? 114 : 104),
    { size: is_compact ? 50 : 46, weight: "bold", color: INK, family: MONO_FAMILY, max_width: 290 }
  );
  const time_note = point?.golden_time_minutes
    ? `Dewasa ±${point.golden_time_minutes.fast_adult} mnt\nLansia ±${point.golden_time_minutes.with_elderly_child} mnt`
    : "Berjalan tenang ke dataran aman";
  const time_lines = time_note.split("\n");
  time_lines.forEach((line, l_idx) => {
    draw_paragraph(context, line, right_x + 26, stat_y + (is_compact ? 160 : 148) + l_idx * 28, {
      size: 21,
      weight: "bold",
      color: INK_SECONDARY,
      max_width: 295
    });
  });

  const has_coords =
    Number.isFinite(Number(summary.lat)) &&
    Number.isFinite(Number(summary.lng)) &&
    point?.lat != null &&
    point?.lng != null;
  const route_bearing = has_coords
    ? bearing_deg(Number(summary.lat), Number(summary.lng), Number(point.lat), Number(point.lng))
    : 143;
  const route_dir = compass_label(route_bearing);
  draw_compass_rose_dial(
    context,
    right_x + stat_w - 96,
    stat_y + stat_h / 2 - 4,
    is_compact ? 45 : 40,
    route_bearing,
    route_dir
  );

  // Blok 2: Tujuan Evakuasi & Status Resmi PVMBG
  const status_y = stat_y + stat_h + 20;
  const destination_text = point ? point.name : "Posko / Lapangan Aman Desa";
  const dest_size = is_compact ? 32 : 28;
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
  const status_font_size = is_compact ? 25 : 23;
  const status_metrics = measure_paragraph(context, combined_status_text, {
    size: status_font_size,
    max_width: CONTENT_WIDTH - 64,
    line_height_ratio: 1.42
  });

  const weather_strip_h = summary.weather_text ? 56 : 0;
  const status_card_h =
    82 + dest_metrics.total_height + 10 + status_metrics.total_height + 22 + weather_strip_h;

  draw_art_card(context, MARGIN, status_y, CONTENT_WIDTH, status_card_h);
  draw_top_ribbon(context, MARGIN, status_y, CONTENT_WIDTH, "#C81E1E");
  draw_status_emblem(context, MARGIN + 26, status_y + 22);

  draw_paragraph(context, "TUJUAN EVAKUASI & STATUS RESMI PVMBG", MARGIN + 82, status_y + 49, {
    size: 20,
    weight: "bold",
    color: "#C81E1E",
    max_width: CONTENT_WIDTH - 290
  });
  draw_rounded_box(context, MARGIN + CONTENT_WIDTH - 178, status_y + 24, 152, 34, "#F5EFE3", "#D7CEBC", 10);
  context.font = `bold 17px ${MONO_FAMILY}`;
  context.fillStyle = INK_SECONDARY;
  context.fillText("RESMI PVMBG", MARGIN + CONTENT_WIDTH - 159, status_y + 47);

  let y = status_y + 98;
  y = draw_paragraph(context, `Tujuan: ${destination_text}`, MARGIN + 28, y, {
    size: dest_size,
    weight: "bold",
    max_width: CONTENT_WIDTH - 60,
    line_height_ratio: 1.32
  });
  y += 4;
  draw_paragraph(context, combined_status_text, MARGIN + 28, y, {
    size: status_font_size,
    color: INK,
    max_width: CONTENT_WIDTH - 60,
    line_height_ratio: 1.42
  });

  if (summary.weather_text) {
    const strip_y = status_y + status_card_h - weather_strip_h;
    context.save();
    rounded_rect_path(context, MARGIN + 1, status_y + 1, CONTENT_WIDTH - 2, status_card_h - 2, 19);
    context.clip();
    context.fillStyle = "#F3ECE0";
    context.fillRect(MARGIN, strip_y, CONTENT_WIDTH, weather_strip_h);
    context.beginPath();
    context.moveTo(MARGIN, strip_y);
    context.lineTo(MARGIN + CONTENT_WIDTH, strip_y);
    context.strokeStyle = "#E0D6C4";
    context.lineWidth = 1.4;
    context.stroke();
    draw_wind_arrow_icon(context, MARGIN + 28, strip_y + 18);
    draw_paragraph(context, `Cuaca Open-Meteo (terpisah): ${summary.weather_text}`, MARGIN + 62, strip_y + 36, {
      size: 20,
      color: INK_SECONDARY,
      max_width: CONTENT_WIDTH - 92
    });
    context.restore();
  }

  // Blok 3: 3 Langkah Darurat (60 Detik) dengan Piktogram Keselamatan
  const steps_y = status_y + status_card_h + 20;
  const steps_list = (summary.action_steps && summary.action_steps.length > 0
    ? summary.action_steps
    : [
        "Jauhi zona bahaya resmi dan periksa arah angin pembawa abu.",
        "Matikan kompor, gas, dan sekring listrik sebelum keluar rumah.",
        "Ikuti Kompas GPS menuju titik kumpul aman terdekat."
      ]
  ).slice(0, 3);

  const step_font_size = is_compact ? 27 : 23;
  const step_gap = is_compact ? 18 : 12;
  const step_measurements = steps_list.map((raw_step) => {
    const clean_step = String(raw_step).replace(/^\d+\.\s*/, "");
    const metrics = measure_paragraph(context, clean_step, {
      size: step_font_size,
      weight: "bold",
      max_width: CONTENT_WIDTH - 208,
      line_height_ratio: 1.38
    });
    const row_h = Math.max(metrics.total_height + 22, 66);
    return { clean_step, row_h, ...metrics };
  });
  const steps_content_h = step_measurements.reduce(
    (sum, item, idx) => sum + item.row_h + (idx < 2 ? step_gap : 0),
    0
  );
  const steps_card_h = 74 + steps_content_h + 22;

  draw_art_card(context, MARGIN, steps_y, CONTENT_WIDTH, steps_card_h);
  draw_top_ribbon(context, MARGIN, steps_y, CONTENT_WIDTH, "#D97706");
  draw_paragraph(context, "3 LANGKAH DARURAT (60 DETIK)", MARGIN + 28, steps_y + 44, {
    size: 20,
    weight: "bold",
    color: "#B45309"
  });

  let sy = steps_y + 68;
  step_measurements.forEach((step_item, idx) => {
    draw_rounded_box(
      context,
      MARGIN + 24,
      sy,
      CONTENT_WIDTH - 48,
      step_item.row_h,
      idx % 2 === 0 ? "#F8F3E8" : "#F4EFE3",
      "#E5DEC9",
      14
    );

    const cy = sy + step_item.row_h / 2;
    context.beginPath();
    context.arc(MARGIN + 58, cy, 20, 0, Math.PI * 2);
    context.fillStyle = INK;
    context.fill();
    context.strokeStyle = "#E8C38E";
    context.lineWidth = 2;
    context.stroke();
    context.font = `bold 20px ${MONO_FAMILY}`;
    context.fillStyle = "#FFFFFF";
    context.fillText(String(idx + 1), MARGIN + 52, cy + 7);

    const text_y = sy + (step_item.row_h - step_item.total_height) / 2 + step_item.line_height * 0.72;
    draw_paragraph(context, step_item.clean_step, MARGIN + 94, text_y, {
      size: step_font_size,
      weight: "bold",
      max_width: CONTENT_WIDTH - 208,
      line_height_ratio: 1.38
    });

    draw_step_pictogram(context, idx, MARGIN + CONTENT_WIDTH - 80, sy + (step_item.row_h - 46) / 2);
    sy += step_item.row_h + step_gap;
  });

  let next_block_y = steps_y + steps_card_h + 20;

  if (!is_compact) {
    // Blok 4 (Mode Lengkap): Checklist Tas Siaga Keluarga
    const column_width = (CONTENT_WIDTH - 64) / 2;
    const checklist_rows = [];
    for (let idx = 0; idx < GO_BAG_CHECKLIST.length; idx += 2) {
      const pair = GO_BAG_CHECKLIST.slice(idx, idx + 2).map((item_text) => ({
        text: item_text,
        ...measure_paragraph(context, item_text, {
          size: 21,
          max_width: column_width - 56,
          line_height_ratio: 1.35
        })
      }));
      const row_h = Math.max(...pair.map((col) => col.total_height), 30);
      checklist_rows.push({ pair, row_h });
    }
    const checklist_body_h = checklist_rows.reduce(
      (sum, row, idx) => sum + row.row_h + (idx < checklist_rows.length - 1 ? 12 : 0),
      0
    );
    const bag_h = 68 + checklist_body_h + 20;

    draw_art_card(context, MARGIN, next_block_y, CONTENT_WIDTH, bag_h);
    draw_top_ribbon(context, MARGIN, next_block_y, CONTENT_WIDTH, "#15803D");
    draw_paragraph(context, "CHECKLIST TAS SIAGA KELUARGA", MARGIN + 28, next_block_y + 42, {
      size: 20,
      weight: "bold",
      color: "#15803D"
    });

    let by = next_block_y + 78;
    checklist_rows.forEach((row) => {
      row.pair.forEach((col, col_idx) => {
        const col_x = MARGIN + 28 + col_idx * column_width;
        draw_rounded_box(context, col_x, by - 19, 24, 24, "#F5EFE3", INK, 6);
        draw_paragraph(context, col.text, col_x + 36, by, {
          size: 21,
          color: INK,
          max_width: column_width - 56,
          line_height_ratio: 1.35
        });
      });
      by += row.row_h + 12;
    });

    next_block_y += bag_h + 18;
  } else {
    // Blok 4 (Mode Ringkas): 4 Barang Wajib Tas Siaga Berikon Visual
    const strip_h = 166;
    draw_art_card(context, MARGIN, next_block_y, CONTENT_WIDTH, strip_h);
    draw_top_ribbon(context, MARGIN, next_block_y, CONTENT_WIDTH, "#15803D");
    draw_paragraph(context, "4 BARANG WAJIB TAS SIAGA", MARGIN + 28, next_block_y + 42, {
      size: 20,
      weight: "bold",
      color: "#15803D"
    });

    const essential_items = [
      "Air & Pangan 3 Hari",
      "Obat & Masker Abu",
      "Senter & Baterai",
      "Dokumen & HP"
    ];
    const tile_gap = 16;
    const tile_w = (CONTENT_WIDTH - 56 - tile_gap * 3) / 4;
    essential_items.forEach((item_label, idx) => {
      const tx = MARGIN + 28 + idx * (tile_w + tile_gap);
      const ty = next_block_y + 58;
      draw_rounded_box(context, tx, ty, tile_w, 90, "#F6F1E5", "#E2D9C7", 14);
      draw_gobag_tile_icon(context, idx, tx + 14, ty + 19);
      draw_paragraph(context, item_label, tx + 78, ty + 42, {
        size: 18,
        weight: "bold",
        color: INK,
        max_width: tile_w - 88,
        line_height_ratio: 1.25
      });
    });

    next_block_y += strip_h + 20;
  }

  // Blok 5: Catatan Keluarga & Kartu Hotline Darurat Berwarna
  const footer_h = 88;
  const notes_max_bottom = POSTER_HEIGHT - footer_h - 18;
  const notes_h = notes_max_bottom - next_block_y;

  if (notes_h >= 120) {
    draw_art_card(context, MARGIN, next_block_y, CONTENT_WIDTH, notes_h);
    draw_top_ribbon(context, MARGIN, next_block_y, CONTENT_WIDTH, INK);
    draw_paragraph(context, "CATATAN KELUARGA & NOMOR DARURAT", MARGIN + 28, next_block_y + 40, {
      size: 20,
      weight: "bold",
      color: INK_SECONDARY
    });

    const box_y = next_block_y + 56;
    const half_w = (CONTENT_WIDTH - 72) / 2;
    const box_h = is_compact ? 72 : 52;

    draw_rounded_box(context, MARGIN + 28, box_y, half_w, box_h, "#F7F2E7", "#E2D9C7", 12);
    draw_rounded_box(context, MARGIN + 44 + half_w, box_y, half_w, box_h, "#F7F2E7", "#E2D9C7", 12);

    draw_paragraph(context, "Keluarga / Titik:", MARGIN + 44, box_y + (is_compact ? 26 : 33), {
      size: is_compact ? 18 : 20,
      weight: "bold",
      color: INK_SECONDARY
    });
    if (family_name) {
      draw_paragraph(
        context,
        family_name,
        MARGIN + (is_compact ? 44 : 230),
        box_y + (is_compact ? 54 : 33),
        {
          size: is_compact ? 23 : 20,
          weight: "bold",
          color: "#15803D",
          max_width: half_w - (is_compact ? 32 : 215)
        }
      );
    } else if (is_compact) {
      draw_paragraph(context, "................................................", MARGIN + 44, box_y + 56, {
        size: 18,
        color: "#ABA08B"
      });
    }

    draw_paragraph(context, "Kontak RT / Posko:", MARGIN + 60 + half_w, box_y + (is_compact ? 26 : 33), {
      size: is_compact ? 18 : 20,
      weight: "bold",
      color: INK_SECONDARY
    });
    if (local_contact) {
      draw_paragraph(
        context,
        local_contact,
        MARGIN + (is_compact ? 60 + half_w : 44 + half_w + 206),
        box_y + (is_compact ? 54 : 33),
        {
          size: is_compact ? 23 : 20,
          weight: "bold",
          color: "#15803D",
          max_width: half_w - (is_compact ? 32 : 220)
        }
      );
    } else if (is_compact) {
      draw_paragraph(context, "................................................", MARGIN + 60 + half_w, box_y + 56, {
        size: 18,
        color: "#ABA08B"
      });
    }

    if (is_compact && notes_h >= 250) {
      const backup_y = box_y + box_h + 14;
      draw_rounded_box(context, MARGIN + 28, backup_y, CONTENT_WIDTH - 56, 52, "#FAF6EE", "#E5DEC9", 12);
      draw_paragraph(
        context,
        "Titik Kumpul Cadangan / Catatan:",
        MARGIN + 44,
        backup_y + 33,
        { size: 19, weight: "bold", color: INK_SECONDARY }
      );
    }

    const hotline_h = notes_h >= 210 ? 74 : 60;
    const hotline_y = next_block_y + notes_h - hotline_h - 18;
    if (hotline_y > box_y + box_h + 8) {
      draw_hotline_strip(context, MARGIN + 28, hotline_y, CONTENT_WIDTH - 56, hotline_h);
    } else {
      draw_paragraph(
        context,
        "112 Darurat Nasional  ·  115 Basarnas  ·  117 BNPB  ·  119 Ambulans",
        MARGIN + 28,
        next_block_y + notes_h - 22,
        {
          size: 20,
          weight: "bold",
          color: "#C81E1E",
          family: MONO_FAMILY,
          max_width: CONTENT_WIDTH - 56
        }
      );
    }
  }

  draw_scenic_footer(context, footer_h, has_coords);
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
