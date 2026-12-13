"""Generator aset ilustrasi dan ikon bergaya lukisan kuas (gouache / ink-wash) lokal.

Menghasilkan lima latar/ilustrasi langkah dan empat ikon emblem fitur `.webp` ke
`frontend/public/assets/` memakai Pillow dan NumPy tanpa panggilan API eksternal,
lalu memverifikasi integritas, dimensi, dan batas ukuran ramah PWA offline.
"""

from __future__ import annotations

import math
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

REPO_ROOT = Path(__file__).resolve().parent.parent
OUTPUT_DIR = REPO_ROOT / "frontend" / "public" / "assets"
MAX_WEBP_BYTES = 148 * 1024
MAX_BANNER_BYTES = 118 * 1024
MAX_ICON_BYTES = 15 * 1024
MAX_CARD_BG_BYTES = 25 * 1024

EXPECTED_SPECS = (
    ("page_backdrop_brush.webp", (1920, 1080), MAX_WEBP_BYTES),
    ("hero_scenery_brush.webp", (1600, 720), MAX_BANNER_BYTES),
    ("banner_posko_brush.webp", (1600, 440), MAX_BANNER_BYTES),
    ("banner_sebar_brush.webp", (1600, 440), MAX_BANNER_BYTES),
    ("banner_analitik_brush.webp", (1600, 440), MAX_BANNER_BYTES),
    ("step_01_zone_brush.webp", (720, 360), MAX_WEBP_BYTES),
    ("step_02_offline_brush.webp", (720, 360), MAX_WEBP_BYTES),
    ("step_03_emergency_brush.webp", (720, 360), MAX_WEBP_BYTES),
    ("icon_map_brush.webp", (160, 160), MAX_ICON_BYTES),
    ("icon_genting_brush.webp", (160, 160), MAX_ICON_BYTES),
    ("icon_family_brush.webp", (160, 160), MAX_ICON_BYTES),
    ("icon_share_brush.webp", (160, 160), MAX_ICON_BYTES),
    ("card_bg_map_brush.webp", (640, 360), MAX_CARD_BG_BYTES),
    ("card_bg_genting_brush.webp", (640, 360), MAX_CARD_BG_BYTES),
    ("card_bg_family_brush.webp", (640, 360), MAX_CARD_BG_BYTES),
    ("card_bg_share_brush.webp", (640, 360), MAX_CARD_BG_BYTES),
)


def create_value_noise(
    width: int,
    height: int,
    grid_x: int,
    grid_y: int,
    rng: np.random.Generator,
) -> np.ndarray:
    """Bangun noise 2D halus memakai interpolasi bicubic."""
    base = rng.random((max(2, grid_y), max(2, grid_x)), dtype=np.float32)
    img = Image.fromarray((base * 255.0).astype(np.uint8), mode="L")
    resized = img.resize((width, height), resample=Image.Resampling.BICUBIC)
    return np.asarray(resized, dtype=np.float32) / 255.0


def create_fbm_noise(
    width: int,
    height: int,
    octaves: tuple[tuple[int, int, float], ...],
    rng: np.random.Generator,
) -> np.ndarray:
    """Gabungkan beberapa oktaf noise agar tekstur organik tidak monoton."""
    acc = np.zeros((height, width), dtype=np.float32)
    weight_sum = 0.0
    for gx, gy, weight in octaves:
        acc += create_value_noise(width, height, gx, gy, rng) * weight
        weight_sum += weight
    if weight_sum > 0.0:
        acc /= weight_sum
    return np.clip(acc, 0.0, 1.0)


def create_bristle_texture(
    width: int,
    height: int,
    angle_deg: float,
    rng: np.random.Generator,
    scale_along: int = 8,
    scale_across: int = 160,
) -> np.ndarray:
    """Buat pola guratan bulu kuas terarah untuk modulasi sapuan gouache."""
    diag = int(math.hypot(width, height)) + 64
    raw = create_fbm_noise(
        diag,
        diag,
        (
            (max(3, scale_along), max(16, scale_across), 0.65),
            (max(6, scale_along * 2), max(32, scale_across * 2), 0.35),
        ),
        rng,
    )
    img = Image.fromarray(np.clip(raw * 255.0, 0, 255).astype(np.uint8), mode="L")
    rotated = img.rotate(angle_deg, resample=Image.Resampling.BILINEAR, expand=False)
    cx, cy = diag // 2, diag // 2
    x0 = max(0, cx - width // 2)
    y0 = max(0, cy - height // 2)
    cropped = rotated.crop((x0, y0, x0 + width, y0 + height))
    arr = np.asarray(cropped, dtype=np.float32) / 255.0
    return np.clip((arr - 0.5) * 1.45 + 0.5, 0.0, 1.0)


def create_mineral_paper(
    width: int,
    height: int,
    base_rgb: tuple[int, int, int],
    rng: np.random.Generator,
    grain_strength: float = 7.5,
) -> Image.Image:
    """Buat tekstur kertas mineral hangat yang bersih namun berkarakter."""
    warm_wash = create_fbm_noise(
        width,
        height,
        ((4, 3, 0.55), (10, 8, 0.30), (24, 18, 0.15)),
        rng,
    )
    fine_grain = rng.normal(0.0, 0.35, size=(height, width)).astype(np.float32)
    fiber_h = create_bristle_texture(width, height, 6.0, rng, scale_along=6, scale_across=110)

    canvas = np.zeros((height, width, 3), dtype=np.float32)
    for idx, channel in enumerate(base_rgb):
        tone = (
            float(channel)
            + (warm_wash - 0.5) * 14.0
            + (fiber_h - 0.5) * 6.0
            + fine_grain * grain_strength
        )
        canvas[:, :, idx] = np.clip(tone, 0.0, 255.0)

    # Gradasi cahaya hangat lembut di sudut kanan atas
    yy, xx = np.mgrid[0:height, 0:width]
    nx = xx / max(1.0, float(width - 1))
    ny = yy / max(1.0, float(height - 1))
    glow = np.exp(-(((nx - 0.85) ** 2) / 0.25 + ((ny - 0.12) ** 2) / 0.28))
    canvas[:, :, 0] = np.clip(canvas[:, :, 0] + glow * 7.0, 0.0, 255.0)
    canvas[:, :, 1] = np.clip(canvas[:, :, 1] + glow * 4.5, 0.0, 255.0)
    canvas[:, :, 2] = np.clip(canvas[:, :, 2] - glow * 4.0, 0.0, 255.0)

    rgb = Image.fromarray(canvas.astype(np.uint8), mode="RGB")
    return rgb.convert("RGBA")


def build_ridge_profile(
    width: int,
    base_y: float,
    amplitude: float,
    harmonics: tuple[tuple[float, float, float], ...],
    rng: np.random.Generator,
    noise_amp: float = 16.0,
) -> np.ndarray:
    """Bangun profil ketinggian punggung gunung organik per kolom X."""
    x_norm = np.linspace(0.0, 1.0, width, dtype=np.float32)
    profile = np.full(width, base_y, dtype=np.float32)
    for freq, amp_ratio, phase in harmonics:
        profile -= amplitude * amp_ratio * np.sin(2.0 * math.pi * freq * x_norm + phase)

    micro_1 = create_value_noise(width, 4, 24, 2, rng)[1] - 0.5
    micro_2 = create_value_noise(width, 4, 72, 2, rng)[2] - 0.5
    profile += micro_1 * noise_amp + micro_2 * (noise_amp * 0.45)
    return profile


def paint_brush_ridge(
    canvas: Image.Image,
    y_profile: np.ndarray,
    color_top: tuple[int, int, int],
    color_bottom: tuple[int, int, int],
    opacity: float,
    bristle_angle: float,
    rng: np.random.Generator,
    edge_darkening: float = 0.22,
    mist_fade_px: float = 70.0,
    dry_brush_jitter: float = 3.2,
) -> Image.Image:
    """Lukis satu lapis lereng gunung bergaya ink-wash/gouache ke kanvas RGBA."""
    width, height = canvas.size
    yy = np.arange(height, dtype=np.float32)[:, None]

    # Sedikit getaran kuas di tepi atas agar kontur terasa dilukis tangan
    edge_noise = create_value_noise(width, 4, 140, 2, rng)[1] - 0.5
    effective_y = y_profile + edge_noise * dry_brush_jitter
    signed_dist = yy - effective_y[None, :]

    # Soft feather 3 px di tepi punggung agar menyatu alami
    silhouette = np.clip((signed_dist + 2.0) / 3.5, 0.0, 1.0)

    bristles = create_bristle_texture(
        width,
        height,
        bristle_angle,
        rng,
        scale_along=10,
        scale_across=170,
    )
    wash = create_fbm_noise(width, height, ((6, 4, 0.6), (18, 12, 0.4)), rng)

    # Gradasi vertikal dari puncak punggung ke kaki gunung
    depth_span = max(80.0, float(height) - float(np.min(y_profile)))
    t_vert = np.clip(signed_dist / depth_span, 0.0, 1.0)

    # Penggelapan tepi basah khas tinta/cat air pada 6-14 px puncak
    edge_band = np.exp(-np.clip(signed_dist, 0.0, 40.0) / 8.0) * (signed_dist >= 0.0)
    pigment_mod = (bristles - 0.5) * 26.0 + (wash - 0.5) * 18.0 - edge_band * (edge_darkening * 95.0)

    layer_arr = np.zeros((height, width, 4), dtype=np.float32)
    for idx in range(3):
        grad_channel = color_top[idx] * (1.0 - t_vert) + color_bottom[idx] * t_vert
        layer_arr[:, :, idx] = np.clip(grad_channel + pigment_mod, 0.0, 255.0)

    alpha = silhouette * opacity * (0.76 + 0.34 * bristles) * (0.85 + 0.25 * wash)
    if mist_fade_px > 0.0:
        # Kabut lembah di dasar lereng atau batas bawah lembut
        valley_fade = np.clip((height - yy) / mist_fade_px, 0.25, 1.0)
        alpha *= valley_fade

    layer_arr[:, :, 3] = np.clip(alpha * 255.0, 0.0, 255.0)
    layer_img = Image.fromarray(layer_arr.astype(np.uint8), mode="RGBA")
    return Image.alpha_composite(canvas, layer_img)


def add_mist_band(
    canvas: Image.Image,
    y_center: float,
    band_height: float,
    mist_rgb: tuple[int, int, int],
    max_alpha: float,
    rng: np.random.Generator,
    x_mask: np.ndarray | None = None,
) -> Image.Image:
    """Tambahkan sapuan kabut tipis horizontal di antara punggung gunung."""
    width, height = canvas.size
    yy = np.arange(height, dtype=np.float32)[:, None]
    dist = (yy - y_center) / max(1.0, band_height)
    band = np.exp(-0.5 * dist * dist)
    wisps = create_fbm_noise(width, height, ((5, 4, 0.6), (14, 10, 0.4)), rng)
    bristles = create_bristle_texture(width, height, 3.0, rng, scale_along=6, scale_across=90)

    alpha = band * (0.45 + 0.55 * wisps) * (0.75 + 0.30 * bristles) * max_alpha
    if x_mask is not None:
        alpha *= x_mask[None, :]

    mist_arr = np.zeros((height, width, 4), dtype=np.float32)
    mist_arr[:, :, 0] = mist_rgb[0]
    mist_arr[:, :, 1] = mist_rgb[1]
    mist_arr[:, :, 2] = mist_rgb[2]
    mist_arr[:, :, 3] = np.clip(alpha * 255.0, 0.0, 255.0)
    return Image.alpha_composite(canvas, Image.fromarray(mist_arr.astype(np.uint8), mode="RGBA"))


def draw_bristle_polyline(
    layer: Image.Image,
    points: list[tuple[float, float]],
    color_rgb: tuple[int, int, int],
    stroke_width: float,
    alpha: int,
    rng: np.random.Generator,
    bristles: int = 7,
    jitter: float = 2.4,
) -> None:
    """Gambar garis kuas berlapis dengan sedikit variasi bulu kuas."""
    draw = ImageDraw.Draw(layer, "RGBA")
    for b_idx in range(bristles):
        frac = (b_idx / max(1, bristles - 1)) - 0.5
        offset_pts: list[tuple[float, float]] = []
        for px, py in points:
            jx = px + rng.normal(0.0, jitter * 0.45) + frac * stroke_width * 0.32
            jy = py + rng.normal(0.0, jitter * 0.45) + frac * stroke_width * 0.25
            offset_pts.append((jx, jy))
        w = max(1, int(round(stroke_width * rng.uniform(0.45, 0.88))))
        a = int(np.clip(alpha * rng.uniform(0.42, 0.85), 10, 255))
        tone_shift = int(rng.integers(-12, 13))
        col = tuple(int(np.clip(c + tone_shift, 0, 255)) for c in color_rgb)
        draw.line(offset_pts, fill=(*col, a), width=w, joint="curve")


def draw_bristle_ellipse(
    layer: Image.Image,
    bbox: tuple[float, float, float, float],
    color_rgb: tuple[int, int, int],
    stroke_width: float,
    alpha: int,
    rng: np.random.Generator,
    start_deg: float = 0.0,
    end_deg: float = 360.0,
    steps: int = 72,
    wobble: float = 2.0,
) -> None:
    """Gambar busur atau cincin kuas organik memakai polyline tersegmentasi."""
    x0, y0, x1, y1 = bbox
    cx = (x0 + x1) * 0.5
    cy = (y0 + y1) * 0.5
    rx = (x1 - x0) * 0.5
    ry = (y1 - y0) * 0.5

    angles = np.linspace(math.radians(start_deg), math.radians(end_deg), steps)
    pts: list[tuple[float, float]] = []
    phase = float(rng.uniform(0.0, 2.0 * math.pi))
    for theta in angles:
        rad_mod = 1.0 + 0.015 * math.sin(3.0 * theta + phase)
        px = cx + rx * rad_mod * math.cos(theta) + float(rng.normal(0.0, wobble * 0.3))
        py = cy + ry * rad_mod * math.sin(theta) + float(rng.normal(0.0, wobble * 0.3))
        pts.append((px, py))

    draw_bristle_polyline(
        layer,
        pts,
        color_rgb,
        stroke_width=stroke_width,
        alpha=alpha,
        rng=rng,
        bristles=6,
        jitter=wobble * 0.8,
    )


def paint_tree_clusters(
    canvas: Image.Image,
    ridge_y: np.ndarray,
    x_start: int,
    x_end: int,
    base_rgb: tuple[int, int, int],
    highlight_rgb: tuple[int, int, int],
    rng: np.random.Generator,
    count: int = 85,
    scale_px: float = 14.0,
) -> Image.Image:
    """Tambahkan totol kuas tajuk pohon pinus/hutan lereng Nusantara."""
    width, height = canvas.size
    dab_layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(dab_layer, "RGBA")

    for _ in range(count):
        cx = int(rng.integers(max(0, x_start), max(x_start + 1, min(width, x_end))))
        cy_base = float(ridge_y[cx]) + float(rng.uniform(2.0, scale_px * 3.4))
        rx = float(rng.uniform(scale_px * 0.55, scale_px * 1.35))
        ry = rx * float(rng.uniform(0.75, 1.3))
        is_lit = rng.random() > 0.62
        rgb = highlight_rgb if is_lit else base_rgb
        alpha = int(rng.integers(95, 175))
        draw.ellipse(
            (cx - rx, cy_base - ry, cx + rx, cy_base + ry),
            fill=(*rgb, alpha),
        )

    dab_layer = dab_layer.filter(ImageFilter.GaussianBlur(radius=1.1))
    return Image.alpha_composite(canvas, dab_layer)


def save_webp_under_limit(
    image: Image.Image,
    output_path: Path,
    max_bytes: int = MAX_WEBP_BYTES,
) -> int:
    """Simpan gambar ke WebP dengan penyesuaian kualitas otomatis di bawah batas ukuran."""
    output_path.parent.mkdir(parents=True, exist_ok=True)
    rgb_image = image.convert("RGB")

    for quality in range(86, 46, -4):
        rgb_image.save(
            output_path,
            format="WEBP",
            quality=quality,
            method=6,
        )
        file_size = output_path.stat().st_size
        if file_size <= max_bytes:
            return file_size

    rgb_image.save(output_path, format="WEBP", quality=46, method=6)
    return output_path.stat().st_size


def generate_page_backdrop_brush(output_path: Path) -> int:
    """1. Latar utama seluruh halaman Mode Siaga (1920x1080)."""
    width, height = 1920, 1080
    rng = np.random.default_rng(1042)
    canvas = create_mineral_paper(width, height, (245, 243, 237), rng, grain_strength=5.2)

    x_norm = np.linspace(0.0, 1.0, width, dtype=np.float32)

    # Siluet gunung jauh di sepertiga bawah + sedikit meninggi di tepi kiri/kanan
    edge_lift = 1.0 + 0.55 * (np.exp(-((x_norm - 0.04) ** 2) / 0.015) + np.exp(-((x_norm - 0.96) ** 2) / 0.018))

    ridge_1 = build_ridge_profile(
        width,
        base_y=height * 0.72,
        amplitude=95.0,
        harmonics=((0.8, 0.55, 0.4), (1.9, 0.35, 1.7), (3.4, 0.22, 2.5)),
        rng=rng,
        noise_amp=14.0,
    ) - (edge_lift - 1.0) * 145.0

    ridge_2 = build_ridge_profile(
        width,
        base_y=height * 0.79,
        amplitude=88.0,
        harmonics=((1.1, 0.50, 1.2), (2.4, 0.32, 0.3), (4.6, 0.18, 2.9)),
        rng=rng,
        noise_amp=12.0,
    ) - (edge_lift - 1.0) * 115.0

    ridge_3 = build_ridge_profile(
        width,
        base_y=height * 0.85,
        amplitude=76.0,
        harmonics=((1.3, 0.48, 2.2), (2.9, 0.30, 0.9), (5.5, 0.14, 1.4)),
        rng=rng,
        noise_amp=10.0,
    ) - (edge_lift - 1.0) * 85.0

    ridge_4 = build_ridge_profile(
        width,
        base_y=height * 0.91,
        amplitude=58.0,
        harmonics=((1.5, 0.45, 0.6), (3.1, 0.26, 2.1)),
        rng=rng,
        noise_amp=8.0,
    ) - (edge_lift - 1.0) * 50.0

    canvas = paint_brush_ridge(
        canvas, ridge_1, (214, 206, 190), (229, 222, 209), opacity=0.72, bristle_angle=-12.0, rng=rng, edge_darkening=0.14, mist_fade_px=0.0
    )
    canvas = add_mist_band(canvas, height * 0.76, 34.0, (245, 243, 237), 0.36, rng)
    canvas = paint_brush_ridge(
        canvas, ridge_2, (182, 174, 158), (208, 200, 186), opacity=0.78, bristle_angle=15.0, rng=rng, edge_darkening=0.18, mist_fade_px=0.0
    )
    canvas = add_mist_band(canvas, height * 0.83, 30.0, (245, 243, 237), 0.34, rng)
    canvas = paint_brush_ridge(
        canvas, ridge_3, (132, 134, 118), (168, 165, 148), opacity=0.82, bristle_angle=-18.0, rng=rng, edge_darkening=0.20, mist_fade_px=0.0
    )
    canvas = paint_brush_ridge(
        canvas, ridge_4, (92, 104, 88), (122, 130, 112), opacity=0.86, bristle_angle=10.0, rng=rng, edge_darkening=0.22, mist_fade_px=0.0
    )

    # Garis kontur topografi halus sapuan kuas tipis di tepi atas kiri/kanan
    contour_layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    for k in range(3):
        c_pts = []
        for x in range(0, 460, 22):
            y = 110 + k * 34 + 38 * math.sin(x * 0.011 + k * 0.8)
            c_pts.append((float(x), float(y)))
        draw_bristle_polyline(contour_layer, c_pts, (186, 176, 158), stroke_width=1.8, alpha=45, rng=rng, bristles=4)
    contour_layer = contour_layer.filter(ImageFilter.GaussianBlur(radius=0.5))
    canvas = Image.alpha_composite(canvas, contour_layer)

    return save_webp_under_limit(canvas, output_path)


def paint_sky_gradient(
    width: int,
    height: int,
    top_rgb: tuple[int, int, int],
    bottom_rgb: tuple[int, int, int],
    rng: np.random.Generator,
) -> Image.Image:
    """Bangun kanvas langit editorial bergradasi vertikal lembut dengan tekstur kuas tipis."""
    bristle = create_bristle_texture(width, height, -4.0, rng, scale_along=6, scale_across=95)
    paper = create_fbm_noise(width, height, ((4, 3, 0.6), (12, 8, 0.4)), rng)
    t_y = np.linspace(0.0, 1.0, height, dtype=np.float32)[:, None]

    arr = np.zeros((height, width, 4), dtype=np.float32)
    for idx in range(3):
        base = top_rgb[idx] * (1.0 - t_y) + bottom_rgb[idx] * t_y
        arr[:, :, idx] = np.clip(base + (bristle - 0.5) * 9.0 + (paper - 0.5) * 8.0, 0.0, 255.0)
    arr[:, :, 3] = 255.0
    return Image.fromarray(arr.astype(np.uint8), mode="RGBA")


def draw_celestial_disc(
    canvas: Image.Image,
    cx: float,
    cy: float,
    radius: float,
    core_rgb: tuple[int, int, int],
    halo_rgb: tuple[int, int, int],
    halo_radius: float,
    halo_alpha: float = 0.55,
) -> Image.Image:
    """Gambar piringan matahari fajar/senja lembut beserta pendar cahayanya."""
    width, height = canvas.size
    yy, xx = np.mgrid[0:height, 0:width]
    dist_sq = (xx - cx) ** 2 + (yy - cy) ** 2
    halo = np.exp(-dist_sq / max(1.0, halo_radius ** 2)) * halo_alpha

    halo_arr = np.zeros((height, width, 4), dtype=np.float32)
    halo_arr[:, :, 0] = halo_rgb[0]
    halo_arr[:, :, 1] = halo_rgb[1]
    halo_arr[:, :, 2] = halo_rgb[2]
    halo_arr[:, :, 3] = np.clip(halo * 255.0, 0.0, 255.0)
    canvas = Image.alpha_composite(canvas, Image.fromarray(halo_arr.astype(np.uint8), mode="RGBA"))

    disc_layer = Image.new("RGBA", (width, height), (*core_rgb, 0))
    draw = ImageDraw.Draw(disc_layer, "RGBA")
    draw.ellipse((cx - radius, cy - radius, cx + radius, cy + radius), fill=(*core_rgb, 245))
    disc_layer = disc_layer.filter(ImageFilter.GaussianBlur(radius=1.0))
    return Image.alpha_composite(canvas, disc_layer)


def paint_conifer_silhouettes(
    canvas: Image.Image,
    ridge_y: np.ndarray,
    x_start: int,
    x_end: int,
    tree_rgb: tuple[int, int, int],
    rng: np.random.Generator,
    count: int = 38,
    height_range: tuple[float, float] = (34.0, 82.0),
) -> Image.Image:
    """Lukis siluet cemara/pinus pegunungan Nusantara berlapis bertingkat."""
    width, height = canvas.size
    layer = Image.new("RGBA", (width, height), (*tree_rgb, 0))
    draw = ImageDraw.Draw(layer, "RGBA")

    for _ in range(count):
        tx = int(rng.integers(max(8, x_start), max(x_start + 1, min(width - 8, x_end))))
        base_y = float(ridge_y[tx]) + float(rng.uniform(2.0, 18.0))
        tree_h = float(rng.uniform(height_range[0], height_range[1]))
        half_w = tree_h * float(rng.uniform(0.18, 0.24))
        tone_shift = int(rng.integers(-8, 9))
        col = tuple(int(np.clip(c + tone_shift, 0, 255)) for c in tree_rgb)
        alpha = int(rng.integers(215, 248))

        # 3 tingkat mahkota cemara berujung lancip
        for tier_idx, (top_frac, bot_frac, width_scale) in enumerate(
            ((1.0, 0.56, 0.56), (0.76, 0.30, 0.80), (0.50, -0.08, 1.0))
        ):
            y_top = base_y - tree_h * top_frac
            y_bot = base_y - tree_h * bot_frac
            tier_w = half_w * width_scale
            pts = [(tx, y_top), (tx - tier_w, y_bot), (tx + tier_w, y_bot)]
            draw.polygon(pts, fill=(*col, alpha))

    layer = layer.filter(ImageFilter.GaussianBlur(radius=0.5))
    return Image.alpha_composite(canvas, layer)


def paint_foliage_mounds(
    canvas: Image.Image,
    y_base: np.ndarray,
    x_start: int,
    x_end: int,
    fill_rgb: tuple[int, int, int],
    highlight_rgb: tuple[int, int, int],
    rng: np.random.Generator,
    count: int = 36,
    scale: float = 34.0,
) -> Image.Image:
    """Lukis semak bukit depan bergaya ilustrasi hangat berlapis."""
    width, height = canvas.size
    layer = Image.new("RGBA", (width, height), (*fill_rgb, 0))
    draw = ImageDraw.Draw(layer, "RGBA")

    for _ in range(count):
        mx = int(rng.integers(max(0, x_start), max(x_start + 1, min(width, x_end))))
        my = float(y_base[mx]) + float(rng.uniform(-4.0, 14.0))
        rx = float(rng.uniform(scale * 0.7, scale * 1.45))
        ry = rx * float(rng.uniform(0.55, 0.85))
        col = highlight_rgb if rng.random() > 0.6 else fill_rgb
        draw.ellipse((mx - rx, my - ry, mx + rx, my + ry), fill=(*col, 232))

    layer = layer.filter(ImageFilter.GaussianBlur(radius=0.9))
    return Image.alpha_composite(canvas, layer)


def paint_mountain_lake(
    canvas: Image.Image,
    y_top: float,
    y_bottom: float,
    water_top_rgb: tuple[int, int, int],
    water_bottom_rgb: tuple[int, int, int],
    shimmer_rgb: tuple[int, int, int],
    rng: np.random.Generator,
) -> Image.Image:
    """Lukis danau/sungai tenang pegunungan beserta pantulan riak cahaya horizontal."""
    width, height = canvas.size
    yy = np.arange(height, dtype=np.float32)[:, None]
    t = np.clip((yy - y_top) / max(1.0, y_bottom - y_top), 0.0, 1.0)
    mask = ((yy >= y_top) & (yy <= y_bottom)).astype(np.float32)

    bristles = create_bristle_texture(width, height, 0.0, rng, scale_along=6, scale_across=115)
    water_arr = np.zeros((height, width, 4), dtype=np.float32)
    for idx in range(3):
        grad = water_top_rgb[idx] * (1.0 - t) + water_bottom_rgb[idx] * t
        water_arr[:, :, idx] = np.clip(grad + (bristles - 0.5) * 14.0, 0.0, 255.0)
    water_arr[:, :, 3] = mask * 245.0
    canvas = Image.alpha_composite(canvas, Image.fromarray(water_arr.astype(np.uint8), mode="RGBA"))

    ripple_layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    draw = ImageDraw.Draw(ripple_layer, "RGBA")
    for _ in range(34):
        rx = float(rng.uniform(width * 0.34, width * 0.94))
        ry = float(rng.uniform(y_top + 8.0, y_bottom - 8.0))
        rw = float(rng.uniform(28.0, 120.0))
        draw.line([(rx - rw, ry), (rx + rw, ry)], fill=(*shimmer_rgb, int(rng.integers(85, 165))), width=2)
    ripple_layer = ripple_layer.filter(ImageFilter.GaussianBlur(radius=0.7))
    return Image.alpha_composite(canvas, ripple_layer)


def draw_soaring_birds(
    canvas: Image.Image,
    bird_specs: tuple[tuple[float, float, float], ...],
    color_rgb: tuple[int, int, int],
) -> Image.Image:
    """Gambar siluet burung terbang kecil bergaya sketsa kuas."""
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer, "RGBA")
    for bx, by, span in bird_specs:
        pts = [
            (bx - span, by - span * 0.28),
            (bx - span * 0.42, by - span * 0.52),
            (bx, by),
            (bx + span * 0.42, by - span * 0.52),
            (bx + span, by - span * 0.28),
        ]
        draw.line(pts, fill=(*color_rgb, 195), width=max(2, int(round(span * 0.14))), joint="curve")
    layer = layer.filter(ImageFilter.GaussianBlur(radius=0.4))
    return Image.alpha_composite(canvas, layer)


def draw_posko_tents(
    canvas: Image.Image,
    tent_specs: tuple[tuple[float, float, float, tuple[int, int, int]], ...],
) -> Image.Image:
    """Gambar siluet tenda posko hangat berpendar lentera di lembah senja."""
    layer = Image.new("RGBA", canvas.size, (0, 0, 0, 0))
    draw = ImageDraw.Draw(layer, "RGBA")
    for tx, ty, size_px, shell_rgb in tent_specs:
        half_w = size_px * 0.65
        h_val = size_px * 0.78
        # Pendar hangat di sekitar tenda
        draw.ellipse(
            (tx - half_w * 1.4, ty - h_val * 1.1, tx + half_w * 1.4, ty + half_w * 0.35),
            fill=(248, 188, 96, 48),
        )
        # Bodi tenda
        tent_pts = [(tx, ty - h_val), (tx - half_w, ty), (tx + half_w, ty)]
        draw.polygon(tent_pts, fill=(*shell_rgb, 245))
        # Pintu lentera amber hangat di tengah
        door_pts = [(tx, ty - h_val * 0.55), (tx - half_w * 0.28, ty), (tx + half_w * 0.28, ty)]
        draw.polygon(door_pts, fill=(252, 211, 108, 250))

    layer = layer.filter(ImageFilter.GaussianBlur(radius=0.5))
    return Image.alpha_composite(canvas, layer)


def apply_left_readability_fade(
    canvas: Image.Image,
    fade_rgb: tuple[int, int, int] = (244, 241, 234),
    solid_end: float = 0.20,
    fade_span: float = 0.36,
    max_alpha: float = 232.0,
) -> Image.Image:
    """Tambahkan pudar kertas hangat di sisi kiri agar judul tetap terbaca tajam."""
    width, height = canvas.size
    x_norm = np.linspace(0.0, 1.0, width, dtype=np.float32)
    t = np.clip(((solid_end + fade_span) - x_norm) / max(0.01, fade_span), 0.0, 1.0)
    smooth = t * t * (3.0 - 2.0 * t)
    scrim = np.zeros((height, width, 4), dtype=np.float32)
    scrim[:, :, 0] = fade_rgb[0]
    scrim[:, :, 1] = fade_rgb[1]
    scrim[:, :, 2] = fade_rgb[2]
    scrim[:, :, 3] = smooth[None, :] * max_alpha
    return Image.alpha_composite(canvas, Image.fromarray(scrim.astype(np.uint8), mode="RGBA"))


def generate_hero_scenery_brush(output_path: Path) -> int:
    """2. Lanskap gunung api Nusantara saat fajar hangat untuk Beranda (1600x720)."""
    width, height = 1600, 720
    rng = np.random.default_rng(2084)
    canvas = paint_sky_gradient(width, height, (249, 243, 233), (244, 212, 178), rng)
    canvas = draw_celestial_disc(
        canvas,
        cx=width * 0.62,
        cy=height * 0.44,
        radius=74.0,
        core_rgb=(255, 249, 235),
        halo_rgb=(246, 206, 152),
        halo_radius=170.0,
        halo_alpha=0.58,
    )
    canvas = draw_soaring_birds(
        canvas,
        ((875.0, 185.0, 16.0), (925.0, 210.0, 12.0), (970.0, 172.0, 11.0), (1415.0, 150.0, 14.0)),
        (110, 82, 66),
    )

    x_norm = np.linspace(0.0, 1.0, width, dtype=np.float32)
    volcano_cone = 315.0 * np.exp(-(((x_norm - 0.77) ** 2) / 0.022))
    crater_dip = 15.0 * np.exp(-(((x_norm - 0.772) ** 2) / 0.00028))
    shoulder_west = 112.0 * np.exp(-(((x_norm - 0.53) ** 2) / 0.036))

    far_terracotta = build_ridge_profile(
        width,
        base_y=height * 0.66,
        amplitude=74.0,
        harmonics=((1.0, 0.55, 0.5), (2.5, 0.30, 1.9)),
        rng=rng,
        noise_amp=9.0,
    ) - 72.0 * np.exp(-(((x_norm - 0.92) ** 2) / 0.02))

    volcano_profile = (
        build_ridge_profile(
            width,
            base_y=height * 0.72,
            amplitude=22.0,
            harmonics=((2.2, 0.45, 0.8), (5.0, 0.25, 2.3)),
            rng=rng,
            noise_amp=8.5,
        )
        - volcano_cone
        + crater_dip
        - shoulder_west
    )

    mid_pine_ridge = build_ridge_profile(
        width,
        base_y=height * 0.77,
        amplitude=50.0,
        harmonics=((1.4, 0.55, 1.5), (3.3, 0.28, 0.2)),
        rng=rng,
        noise_amp=9.5,
    ) - 66.0 * np.exp(-(((x_norm - 0.88) ** 2) / 0.028))

    fore_valley_ridge = build_ridge_profile(
        width,
        base_y=height * 0.88,
        amplitude=36.0,
        harmonics=((1.7, 0.50, 2.6), (3.8, 0.26, 0.7)),
        rng=rng,
        noise_amp=7.0,
    )

    # Lapis 1: Pegunungan fajar terakota hangat
    canvas = paint_brush_ridge(
        canvas, far_terracotta, (214, 155, 126), (235, 198, 172), opacity=0.84, bristle_angle=-10.0, rng=rng, edge_darkening=0.14, mist_fade_px=0.0
    )
    canvas = add_mist_band(canvas, height * 0.60, 28.0, (251, 241, 228), 0.48, rng)

    # Lapis 2: Gunung api utama bernuansa batu vulkanik hangat (opak di depan matahari fajar)
    canvas = paint_brush_ridge(
        canvas, volcano_profile, (124, 98, 86), (168, 134, 114), opacity=1.0, bristle_angle=32.0, rng=rng, edge_darkening=0.22, mist_fade_px=0.0
    )
    canvas = add_mist_band(canvas, height * 0.70, 32.0, (247, 238, 225), 0.54, rng)

    # Lapis 3: Perbukitan pinus hijau sage & siluet cemara Nusantara
    canvas = paint_brush_ridge(
        canvas, mid_pine_ridge, (63, 95, 74), (92, 120, 94), opacity=0.94, bristle_angle=-20.0, rng=rng, edge_darkening=0.18, mist_fade_px=0.0
    )
    canvas = paint_conifer_silhouettes(
        canvas, mid_pine_ridge, int(width * 0.44), width - 16, (34, 62, 46), rng, count=42, height_range=(36.0, 86.0)
    )

    # Lapis 4: Semak & lembah depan olive hangat hingga tepi bawah
    canvas = paint_brush_ridge(
        canvas, fore_valley_ridge, (40, 66, 50), (62, 84, 64), opacity=0.96, bristle_angle=12.0, rng=rng, edge_darkening=0.15, mist_fade_px=0.0
    )
    canvas = paint_foliage_mounds(
        canvas, fore_valley_ridge, int(width * 0.48), width, (108, 120, 68), (168, 146, 86), rng, count=26, scale=32.0
    )

    canvas = apply_left_readability_fade(canvas, fade_rgb=(244, 241, 234), solid_end=0.18, fade_span=0.35, max_alpha=232.0)
    return save_webp_under_limit(canvas, output_path, MAX_BANNER_BYTES)


def generate_banner_posko_brush(output_path: Path) -> int:
    """2b. Banner Posko Keluarga: Lanskap senja hangat lembah desa & lentera posko (1600x440)."""
    width, height = 1600, 440
    rng = np.random.default_rng(2185)
    canvas = paint_sky_gradient(width, height, (250, 240, 231), (242, 198, 168), rng)
    canvas = draw_celestial_disc(
        canvas,
        cx=width * 0.72,
        cy=height * 0.44,
        radius=54.0,
        core_rgb=(255, 246, 224),
        halo_rgb=(238, 168, 124),
        halo_radius=135.0,
        halo_alpha=0.56,
    )
    canvas = draw_soaring_birds(
        canvas,
        ((1020.0, 120.0, 13.0), (1062.0, 140.0, 10.0), (1320.0, 96.0, 11.0)),
        (124, 78, 62),
    )

    far_hills = build_ridge_profile(
        width,
        base_y=height * 0.58,
        amplitude=58.0,
        harmonics=((1.2, 0.55, 0.8), (2.9, 0.28, 2.2)),
        rng=rng,
        noise_amp=8.0,
    )
    mid_hills = build_ridge_profile(
        width,
        base_y=height * 0.70,
        amplitude=44.0,
        harmonics=((1.5, 0.50, 1.9), (3.4, 0.25, 0.4)),
        rng=rng,
        noise_amp=7.5,
    )
    valley_floor = build_ridge_profile(
        width,
        base_y=height * 0.84,
        amplitude=22.0,
        harmonics=((1.4, 0.50, 0.2),),
        rng=rng,
        noise_amp=5.0,
    )

    canvas = paint_brush_ridge(canvas, far_hills, (206, 138, 110), (228, 180, 152), 0.88, -12.0, rng, 0.14, 0.0)
    canvas = add_mist_band(canvas, height * 0.65, 24.0, (250, 232, 218), 0.48, rng)
    canvas = paint_brush_ridge(canvas, mid_hills, (132, 86, 70), (168, 118, 98), 0.92, 16.0, rng, 0.18, 0.0)
    canvas = paint_conifer_silhouettes(
        canvas, mid_hills, int(width * 0.56), width - 16, (58, 52, 48), rng, count=26, height_range=(32.0, 68.0)
    )
    canvas = paint_brush_ridge(canvas, valley_floor, (54, 52, 46), (76, 68, 58), 0.95, -8.0, rng, 0.14, 0.0)
    canvas = draw_posko_tents(
        canvas,
        (
            (width * 0.73, float(valley_floor[int(width * 0.73)]) + 26.0, 44.0, (192, 92, 54)),
            (width * 0.80, float(valley_floor[int(width * 0.80)]) + 30.0, 52.0, (180, 83, 9)),
            (width * 0.87, float(valley_floor[int(width * 0.87)]) + 24.0, 40.0, (192, 92, 54)),
        ),
    )

    canvas = apply_left_readability_fade(canvas, fade_rgb=(244, 241, 234), solid_end=0.24, fade_span=0.38, max_alpha=236.0)
    return save_webp_under_limit(canvas, output_path, MAX_BANNER_BYTES)


def generate_banner_sebar_brush(output_path: Path) -> int:
    """2c. Banner Sebar ke Warga: Lanskap pagi cerah tepi danau pegunungan & pinus segar (1600x440)."""
    width, height = 1600, 440
    rng = np.random.default_rng(2286)
    canvas = paint_sky_gradient(width, height, (245, 247, 240), (212, 230, 222), rng)
    canvas = draw_celestial_disc(
        canvas,
        cx=width * 0.84,
        cy=height * 0.28,
        radius=42.0,
        core_rgb=(255, 253, 242),
        halo_rgb=(238, 244, 214),
        halo_radius=120.0,
        halo_alpha=0.50,
    )
    canvas = draw_soaring_birds(
        canvas,
        ((960.0, 108.0, 13.0), (1012.0, 126.0, 11.0), (1120.0, 92.0, 10.0)),
        (68, 92, 84),
    )

    far_peaks = build_ridge_profile(
        width,
        base_y=height * 0.56,
        amplitude=76.0,
        harmonics=((1.1, 0.55, 0.3), (2.7, 0.30, 1.8)),
        rng=rng,
        noise_amp=8.0,
    )
    pine_shore = build_ridge_profile(
        width,
        base_y=height * 0.64,
        amplitude=32.0,
        harmonics=((1.6, 0.45, 2.1),),
        rng=rng,
        noise_amp=6.0,
    )
    foreground_bank = build_ridge_profile(
        width,
        base_y=height * 0.88,
        amplitude=28.0,
        harmonics=((1.8, 0.50, 0.9),),
        rng=rng,
        noise_amp=5.0,
    )

    canvas = paint_brush_ridge(canvas, far_peaks, (124, 148, 140), (168, 188, 180), 0.90, -14.0, rng, 0.16, 0.0)
    canvas = paint_brush_ridge(canvas, pine_shore, (49, 88, 73), (76, 114, 98), 0.94, 12.0, rng, 0.18, 0.0)
    canvas = paint_conifer_silhouettes(
        canvas, pine_shore, int(width * 0.42), width - 14, (28, 60, 48), rng, count=48, height_range=(28.0, 68.0)
    )

    # Danau/sungai tenang di bawah tepi hutan pinus
    canvas = paint_mountain_lake(
        canvas,
        y_top=height * 0.68,
        y_bottom=height * 0.93,
        water_top_rgb=(176, 206, 196),
        water_bottom_rgb=(132, 170, 158),
        shimmer_rgb=(245, 250, 244),
        rng=rng,
    )
    canvas = paint_brush_ridge(canvas, foreground_bank, (34, 62, 48), (52, 82, 62), 0.96, 8.0, rng, 0.15, 0.0)
    canvas = paint_foliage_mounds(
        canvas, foreground_bank, int(width * 0.55), width, (68, 108, 72), (128, 158, 92), rng, count=24, scale=28.0
    )

    canvas = apply_left_readability_fade(canvas, fade_rgb=(244, 241, 234), solid_end=0.24, fade_span=0.38, max_alpha=236.0)
    return save_webp_under_limit(canvas, output_path, MAX_BANNER_BYTES)


def generate_banner_analitik_brush(output_path: Path) -> int:
    """2d. Banner Analitik & Cek Fakta: Pegunungan berkabut tenang dengan garis kontur presisi (1600x440)."""
    width, height = 1600, 440
    rng = np.random.default_rng(2387)
    canvas = paint_sky_gradient(width, height, (246, 244, 238), (229, 226, 214), rng)
    canvas = draw_celestial_disc(
        canvas,
        cx=width * 0.78,
        cy=height * 0.34,
        radius=48.0,
        core_rgb=(250, 248, 242),
        halo_rgb=(218, 224, 212),
        halo_radius=128.0,
        halo_alpha=0.45,
    )

    ridge_a = build_ridge_profile(
        width,
        base_y=height * 0.58,
        amplitude=68.0,
        harmonics=((1.1, 0.55, 1.1), (2.6, 0.28, 2.7)),
        rng=rng,
        noise_amp=7.0,
    )
    ridge_b = build_ridge_profile(
        width,
        base_y=height * 0.72,
        amplitude=48.0,
        harmonics=((1.4, 0.52, 0.4), (3.2, 0.26, 1.5)),
        rng=rng,
        noise_amp=6.5,
    )
    ridge_c = build_ridge_profile(
        width,
        base_y=height * 0.85,
        amplitude=30.0,
        harmonics=((1.7, 0.48, 2.3),),
        rng=rng,
        noise_amp=5.0,
    )

    canvas = paint_brush_ridge(canvas, ridge_a, (168, 166, 156), (198, 196, 186), 0.88, -10.0, rng, 0.14, 0.0)
    canvas = add_mist_band(canvas, height * 0.66, 28.0, (245, 243, 237), 0.58, rng)
    canvas = paint_brush_ridge(canvas, ridge_b, (108, 118, 110), (144, 150, 140), 0.92, 14.0, rng, 0.18, 0.0)
    canvas = add_mist_band(canvas, height * 0.78, 22.0, (244, 241, 234), 0.45, rng)
    canvas = paint_brush_ridge(canvas, ridge_c, (62, 78, 70), (88, 102, 92), 0.95, -14.0, rng, 0.18, 0.0)

    # Garis kontur topografi halus bergaya survei kartografi
    contour_layer = Image.new("RGBA", (width, height), (0, 0, 0, 0))
    for k in range(3):
        c_pts = []
        for x in range(int(width * 0.45), width + 1, 26):
            y = float(ridge_b[min(width - 1, x)]) + 26.0 + k * 24.0 + 14.0 * math.sin(x * 0.008 + k)
            c_pts.append((float(x), y))
        draw_bristle_polyline(contour_layer, c_pts, (226, 224, 214), stroke_width=2.0, alpha=110, rng=rng, bristles=3, jitter=0.8)
    contour_layer = contour_layer.filter(ImageFilter.GaussianBlur(radius=0.4))
    canvas = Image.alpha_composite(canvas, contour_layer)

    canvas = apply_left_readability_fade(canvas, fade_rgb=(244, 241, 234), solid_end=0.24, fade_span=0.38, max_alpha=236.0)
    return save_webp_under_limit(canvas, output_path, MAX_BANNER_BYTES)


def generate_step_01_zone_brush(output_path: Path) -> int:
    """3. Langkah 01: Cek Zona Wilayah (720x360, render 2x supersampled)."""
    w, h = 1440, 720
    rng = np.random.default_rng(3101)
    canvas = create_mineral_paper(w, h, (245, 243, 237), rng, grain_strength=5.5)

    # Siluet gunung api di latar kanan atas sebagai konteks medan
    x_norm = np.linspace(0.0, 1.0, w, dtype=np.float32)
    peak = 225.0 * np.exp(-(((x_norm - 0.80) ** 2) / 0.032))
    far_slope = build_ridge_profile(w, h * 0.62, 34.0, ((1.3, 0.5, 0.4),), rng, noise_amp=8.0) - peak * 0.72
    near_slope = build_ridge_profile(w, h * 0.74, 28.0, ((1.8, 0.4, 1.5),), rng, noise_amp=7.0) - peak
    canvas = paint_brush_ridge(canvas, far_slope, (194, 185, 170), (222, 215, 202), 0.72, -18.0, rng, 0.14, 0.0)
    canvas = paint_brush_ridge(canvas, near_slope, (108, 122, 102), (156, 162, 144), 0.78, 22.0, rng, 0.18, 0.0)
    canvas = add_mist_band(canvas, h * 0.68, 48.0, (245, 243, 237), 0.55, rng)

    # Cincin kontur zona bahaya bergaya sapuan kuas di tengah-kiri
    paint_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(paint_layer, "RGBA")
    cx, cy = w * 0.44, h * 0.65

    # Sapuan wash transparan di dalam zona
    draw.ellipse((cx - 330, cy - 135, cx + 330, cy + 135), fill=(21, 128, 61, 24))
    draw.ellipse((cx - 225, cy - 92, cx + 225, cy + 92), fill=(180, 83, 9, 30))
    draw.ellipse((cx - 120, cy - 48, cx + 120, cy + 48), fill=(200, 30, 30, 38))

    draw_bristle_ellipse(paint_layer, (cx - 330, cy - 135, cx + 330, cy + 135), (21, 128, 61), 8.5, 210, rng, wobble=2.8)
    draw_bristle_ellipse(paint_layer, (cx - 225, cy - 92, cx + 225, cy + 92), (180, 83, 9), 9.0, 220, rng, wobble=2.5)
    draw_bristle_ellipse(paint_layer, (cx - 120, cy - 48, cx + 120, cy + 48), (200, 30, 30), 9.5, 235, rng, wobble=2.2)

    # Bayangan lembut pin di atas peta
    draw.ellipse((cx - 56, cy - 16, cx + 56, cy + 16), fill=(22, 21, 19, 45))

    # Garis arah rute ke titik aman di lereng bukit (digambar sebelum pin agar rapi)
    route_pts = [(cx + 24, cy - 4), (cx + 185, cy - 32), (cx + 340, cy - 110)]
    draw_bristle_polyline(paint_layer, route_pts, (11, 110, 138), 7.5, 210, rng, bristles=5, jitter=1.4)
    draw.ellipse((cx + 324, cy - 126, cx + 356, cy - 94), fill=(21, 128, 61, 245))

    # Pin lokasi melengkung halus bergaya gouache tebal dengan tepi tinta arang
    head_cx, head_cy, head_r = cx, cy - 220.0, 110.0
    pin_pts: list[tuple[float, float]] = [(cx, cy - 10.0)]
    for deg in np.linspace(208.0, -28.0, 40):
        rad = math.radians(float(deg))
        px = head_cx + head_r * math.cos(rad)
        py = head_cy - head_r * math.sin(rad)
        pin_pts.append((px, py))
    draw.polygon(pin_pts, fill=(200, 30, 30, 242))
    draw_bristle_polyline(paint_layer, pin_pts + [pin_pts[0]], (22, 21, 19), 8.5, 242, rng, bristles=5, jitter=1.3)
    draw.ellipse((head_cx - 42, head_cy - 42, head_cx + 42, head_cy + 42), fill=(245, 243, 237, 250))
    draw_bristle_ellipse(paint_layer, (head_cx - 42, head_cy - 42, head_cx + 42, head_cy + 42), (22, 21, 19), 6.0, 230, rng, wobble=1.1)

    paint_layer = paint_layer.filter(ImageFilter.GaussianBlur(radius=0.7))
    canvas = Image.alpha_composite(canvas, paint_layer)

    final_img = canvas.resize((720, 360), resample=Image.Resampling.LANCZOS)
    return save_webp_under_limit(final_img, output_path)


def generate_step_02_offline_brush(output_path: Path) -> int:
    """4. Langkah 02: Simpan Saat Ada Wi-Fi (720x360, render 2x supersampled)."""
    w, h = 1440, 720
    rng = np.random.default_rng(4202)
    canvas = create_mineral_paper(w, h, (245, 243, 237), rng, grain_strength=5.5)

    # Latar pegunungan lembut di dasar agar menyatu seri dengan langkah 01
    slope = build_ridge_profile(w, h * 0.80, 42.0, ((1.2, 0.55, 0.7), (2.8, 0.30, 1.9)), rng, noise_amp=9.0)
    canvas = paint_brush_ridge(canvas, slope, (172, 178, 160), (206, 205, 192), 0.65, -14.0, rng, 0.14, 0.0)

    paint_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(paint_layer, "RGBA")

    # Sumber gelombang Wi-Fi di kiri memancar rapi menuju ponsel tanpa bersilangan
    wifi_cx, wifi_cy = 305.0, 415.0
    draw.ellipse((wifi_cx - 26, wifi_cy - 26, wifi_cx + 26, wifi_cy + 26), fill=(11, 110, 138, 245))
    for radius, col, stroke_w in (
        (110, (11, 110, 138), 16.0),
        (200, (11, 110, 138), 16.0),
        (290, (21, 128, 61), 16.0),
    ):
        draw_bristle_ellipse(
            paint_layer,
            (wifi_cx - radius, wifi_cy - radius, wifi_cx + radius, wifi_cy + radius),
            col,
            stroke_width=stroke_w,
            alpha=225,
            rng=rng,
            start_deg=-66.0,
            end_deg=14.0,
            steps=40,
            wobble=2.3,
        )

    # Titik-titik aliran paket offline di celah menuju ponsel
    for step_x, step_y, tone in (
        (640.0, 355.0, (11, 110, 138)),
        (695.0, 355.0, (21, 128, 61)),
        (750.0, 355.0, (21, 128, 61)),
    ):
        draw.ellipse((step_x - 11, step_y - 11, step_x + 11, step_y + 11), fill=(*tone, 215))

    # Siluet ponsel bergaya tinta arang + gouache di kanan-tengah
    px0, py0, px1, py1 = 815, 115, 1155, 605
    draw.rounded_rectangle((px0 + 14, py0 + 18, px1 + 14, py1 + 18), radius=40, fill=(22, 21, 19, 42))
    draw.rounded_rectangle((px0, py0, px1, py1), radius=38, fill=(28, 27, 24, 248))
    draw.rounded_rectangle((px0 + 22, py0 + 36, px1 - 22, py1 - 38), radius=24, fill=(250, 248, 243, 255))

    # Garis kontur peta mini di dalam layar ponsel
    scx, scy = (px0 + px1) * 0.5, (py0 + py1) * 0.5
    draw_bristle_polyline(
        paint_layer,
        [(px0 + 46, py0 + 145), (scx - 10, py0 + 185), (px1 - 46, py0 + 135)],
        (194, 185, 166),
        stroke_width=5.5,
        alpha=140,
        rng=rng,
        bristles=4,
    )
    draw_bristle_polyline(
        paint_layer,
        [(px0 + 46, py1 - 125), (scx + 25, py1 - 155), (px1 - 46, py1 - 105)],
        (194, 185, 166),
        stroke_width=5.5,
        alpha=140,
        rng=rng,
        bristles=4,
    )

    # Perisai hijau aman di tengah layar ponsel
    shield_pts = [
        (scx, scy - 122),
        (scx + 98, scy - 80),
        (scx + 88, scy + 22),
        (scx, scy + 114),
        (scx - 88, scy + 22),
        (scx - 98, scy - 80),
    ]
    draw.polygon(shield_pts, fill=(21, 128, 61, 245))
    draw_bristle_polyline(paint_layer, shield_pts + [shield_pts[0]], (16, 84, 42), 6.0, 210, rng, bristles=4, jitter=1.2)

    # Tanda centang putih tegas di tengah perisai
    check_pts = [(scx - 42, scy - 4), (scx - 10, scy + 30), (scx + 48, scy - 38)]
    draw_bristle_polyline(paint_layer, check_pts, (255, 255, 255), stroke_width=15.0, alpha=252, rng=rng, bristles=4, jitter=0.9)

    paint_layer = paint_layer.filter(ImageFilter.GaussianBlur(radius=0.7))
    canvas = Image.alpha_composite(canvas, paint_layer)

    final_img = canvas.resize((720, 360), resample=Image.Resampling.LANCZOS)
    return save_webp_under_limit(final_img, output_path)


def generate_step_03_emergency_brush(output_path: Path) -> int:
    """5. Langkah 03: Siap Tanpa Sinyal — OLED malam + kompas & sinyal darurat (720x360)."""
    w, h = 1440, 720
    rng = np.random.default_rng(5303)

    # Kanvas malam OLED obsidian (#0C0D0C) dengan sapuan langit malam halus
    canvas = create_mineral_paper(w, h, (13, 14, 13), rng, grain_strength=2.6)
    x_norm = np.linspace(0.0, 1.0, w, dtype=np.float32)

    # Siluet gunung malam di latar belakang
    mountain_far = build_ridge_profile(w, h * 0.72, 90.0, ((1.0, 0.55, 0.9), (2.5, 0.30, 2.2)), rng, noise_amp=10.0) - 110.0 * np.exp(-(((x_norm - 0.75) ** 2) / 0.035))
    mountain_near = build_ridge_profile(w, h * 0.84, 52.0, ((1.6, 0.48, 0.3), (3.4, 0.25, 1.4)), rng, noise_amp=8.0)
    canvas = paint_brush_ridge(canvas, mountain_far, (36, 40, 35), (20, 22, 19), 0.92, -16.0, rng, 0.10, 0.0)
    canvas = paint_brush_ridge(canvas, mountain_near, (22, 24, 21), (10, 11, 10), 0.96, 12.0, rng, 0.08, 0.0)

    paint_layer = Image.new("RGBA", (w, h), (0, 0, 0, 0))
    draw = ImageDraw.Draw(paint_layer, "RGBA")

    # Pendar cahaya hangat di sekitar dial kompas (kiri-tengah)
    cx, cy = 485.0, 360.0
    yy, xx = np.mgrid[0:h, 0:w]
    glow_dist = ((xx - cx) ** 2 + (yy - cy) ** 2) / (230.0 ** 2)
    halo = np.exp(-glow_dist) * 0.42
    halo_arr = np.zeros((h, w, 4), dtype=np.float32)
    halo_arr[:, :, 0] = 255
    halo_arr[:, :, 1] = 75
    halo_arr[:, :, 2] = 48
    halo_arr[:, :, 3] = np.clip(halo * 255.0, 0.0, 255.0)
    canvas = Image.alpha_composite(canvas, Image.fromarray(halo_arr.astype(np.uint8), mode="RGBA"))

    # Dial kompas OLED bercahaya
    r_outer = 185.0
    draw.ellipse((cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer), fill=(22, 24, 21, 250))
    draw_bristle_ellipse(paint_layer, (cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer), (245, 245, 242), 10.0, 235, rng, wobble=1.8)
    draw_bristle_ellipse(paint_layer, (cx - 148, cy - 148, cx + 148, cy + 148), (110, 114, 106), 4.0, 150, rng, wobble=1.4)

    # Tanda arah mata angin kuning kontras tinggi (#FFD60A)
    for deg in (0, 90, 180, 270):
        rad = math.radians(deg - 90)
        p1 = (cx + 128 * math.cos(rad), cy + 128 * math.sin(rad))
        p2 = (cx + 154 * math.cos(rad), cy + 154 * math.sin(rad))
        draw_bristle_polyline(paint_layer, [p1, p2], (255, 214, 10), 8.0, 245, rng, bristles=3, jitter=0.6)

    # Jarum kompas merah menyala (utara) + putih arang (selatan) menuju kanan atas
    needle_angle = math.radians(-52.0)
    perp_angle = needle_angle + math.pi * 0.5
    tip_n = (cx + 126 * math.cos(needle_angle), cy + 126 * math.sin(needle_angle))
    tip_s = (cx - 112 * math.cos(needle_angle), cy - 112 * math.sin(needle_angle))
    wing_1 = (cx + 28 * math.cos(perp_angle), cy + 28 * math.sin(perp_angle))
    wing_2 = (cx - 28 * math.cos(perp_angle), cy - 28 * math.sin(perp_angle))
    draw.polygon([tip_n, wing_1, wing_2], fill=(255, 59, 48, 255))
    draw.polygon([tip_s, wing_1, wing_2], fill=(225, 225, 218, 230))
    draw.ellipse((cx - 16, cy - 16, cx + 16, cy + 16), fill=(255, 214, 10, 255))

    # Menara / suar sinyal 2G & SOS di kanan dengan busur gelombang hijau & kuning menyala
    bx, by = 985.0, 445.0
    draw_bristle_polyline(paint_layer, [(bx - 38, by + 95), (bx, by - 95), (bx + 38, by + 95)], (245, 245, 242), 9.0, 230, rng, bristles=4)
    draw_bristle_polyline(paint_layer, [(bx - 24, by + 28), (bx + 24, by + 28)], (245, 245, 242), 7.0, 210, rng, bristles=3)
    draw.ellipse((bx - 20, by - 115, bx + 20, by - 75), fill=(34, 197, 94, 250))

    for rad_wave, col in ((85, (34, 197, 94)), (150, (255, 214, 10)), (215, (255, 59, 48))):
        draw_bristle_ellipse(
            paint_layer,
            (bx - rad_wave, (by - 95) - rad_wave, bx + rad_wave, (by - 95) + rad_wave),
            col,
            stroke_width=10.5,
            alpha=225,
            rng=rng,
            start_deg=-155.0,
            end_deg=-25.0,
            steps=36,
            wobble=2.0,
        )

    paint_layer = paint_layer.filter(ImageFilter.GaussianBlur(radius=0.7))
    canvas = Image.alpha_composite(canvas, paint_layer)

    final_img = canvas.resize((720, 360), resample=Image.Resampling.LANCZOS)
    return save_webp_under_limit(final_img, output_path)


def create_watercolor_stamp_canvas(
    size: int,
    wash_rgb: tuple[int, int, int],
    edge_rgb: tuple[int, int, int],
    rng: np.random.Generator,
) -> Image.Image:
    """Buat kanvas stempel cat air hangat di atas kertas #FAF8F3 (2x supersampled)."""
    canvas = create_mineral_paper(size, size, (250, 248, 243), rng, grain_strength=3.6)

    yy, xx = np.mgrid[0:size, 0:size]
    nx = (xx - size * 0.5) / (size * 0.42)
    ny = (yy - size * 0.5) / (size * 0.42)
    dist = np.sqrt(nx * nx + ny * ny)

    organic = create_fbm_noise(size, size, ((4, 4, 0.6), (10, 10, 0.4)), rng)
    bristles = create_bristle_texture(size, size, -28.0, rng, scale_along=6, scale_across=55)
    perturbed_dist = dist + (organic - 0.5) * 0.28 + (bristles - 0.5) * 0.12

    blotch_mask = np.clip((0.94 - perturbed_dist) / 0.16, 0.0, 1.0)
    wet_ring = np.exp(-((perturbed_dist - 0.84) ** 2) / 0.018) * blotch_mask

    wash_arr = np.zeros((size, size, 4), dtype=np.float32)
    for idx in range(3):
        channel = wash_rgb[idx] * (1.0 - wet_ring * 0.45) + edge_rgb[idx] * (wet_ring * 0.45)
        wash_arr[:, :, idx] = np.clip(channel + (bristles - 0.5) * 14.0, 0.0, 255.0)
    wash_arr[:, :, 3] = np.clip(blotch_mask * (0.76 + 0.20 * bristles) * 235.0, 0.0, 255.0)

    return Image.alpha_composite(canvas, Image.fromarray(wash_arr.astype(np.uint8), mode="RGBA"))


def generate_icon_map_brush(output_path: Path) -> int:
    """Ikon emblem 1: Peta multi-bahaya & kontur (160x160)."""
    size = 320
    rng = np.random.default_rng(6101)
    canvas = create_watercolor_stamp_canvas(size, (228, 240, 230), (168, 200, 175), rng)

    paint = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(paint, "RGBA")
    cx, cy = size * 0.5, size * 0.54

    # Lapisan peta berlapis miring bergaya tinta kuas
    for dy, fill_col, stroke_col in (
        (46.0, (194, 219, 200, 235), (45, 82, 60)),
        (16.0, (112, 168, 128, 235), (21, 128, 61)),
        (-16.0, (21, 128, 61, 242), (22, 21, 19)),
    ):
        pts = [
            (cx, cy + dy - 42.0),
            (cx + 88.0, cy + dy),
            (cx, cy + dy + 42.0),
            (cx - 88.0, cy + dy),
        ]
        draw.polygon(pts, fill=fill_col)
        draw_bristle_polyline(paint, pts + [pts[0]], stroke_col, 6.5, 230, rng, bristles=4, jitter=1.1)

    # Pin lokasi kecil di atas lapisan peta atas
    pin_x, pin_y = cx, cy - 26.0
    pin_pts = [(pin_x, pin_y)]
    for deg in np.linspace(208.0, -28.0, 24):
        rad = math.radians(float(deg))
        pin_pts.append((pin_x + 28.0 * math.cos(rad), pin_y - 48.0 - 28.0 * math.sin(rad)))
    draw.polygon(pin_pts, fill=(22, 21, 19, 248))
    draw.ellipse((pin_x - 10, pin_y - 58, pin_x + 10, pin_y - 38), fill=(250, 248, 243, 255))

    paint = paint.filter(ImageFilter.GaussianBlur(radius=0.5))
    canvas = Image.alpha_composite(canvas, paint)
    return save_webp_under_limit(canvas.resize((160, 160), resample=Image.Resampling.LANCZOS), output_path, MAX_ICON_BYTES)


def generate_icon_genting_brush(output_path: Path) -> int:
    """Ikon emblem 2: Mode GENTING darurat merah tegas (160x160)."""
    size = 320
    rng = np.random.default_rng(6202)
    canvas = create_watercolor_stamp_canvas(size, (248, 224, 222), (226, 168, 165), rng)

    paint = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(paint, "RGBA")
    cx, cy, r = size * 0.5, size * 0.5, 102.0

    # Oktagon ISO 3864-1 bergaya sapuan gouache merah & tinta arang
    oct_pts = []
    for idx in range(8):
        angle = math.radians(22.5 + idx * 45.0)
        oct_pts.append((cx + r * math.cos(angle), cy + r * math.sin(angle)))

    draw.polygon(oct_pts, fill=(200, 30, 30, 246))
    draw_bristle_polyline(paint, oct_pts + [oct_pts[0]], (22, 21, 19), 7.5, 245, rng, bristles=5, jitter=1.2)

    # Tanda seru kontras tinggi putih kertas di tengah
    draw_bristle_polyline(paint, [(cx, cy - 48.0), (cx, cy + 12.0)], (250, 248, 243), 18.0, 255, rng, bristles=4, jitter=0.7)
    draw.ellipse((cx - 11.5, cy + 30.0, cx + 11.5, cy + 53.0), fill=(250, 248, 243, 255))

    paint = paint.filter(ImageFilter.GaussianBlur(radius=0.5))
    canvas = Image.alpha_composite(canvas, paint)
    return save_webp_under_limit(canvas.resize((160, 160), resample=Image.Resampling.LANCZOS), output_path, MAX_ICON_BYTES)


def generate_icon_family_brush(output_path: Path) -> int:
    """Ikon emblem 3: Posko & komunitas keluarga petrol hangat (160x160)."""
    size = 320
    rng = np.random.default_rng(6303)
    canvas = create_watercolor_stamp_canvas(size, (223, 238, 242), (160, 198, 210), rng)

    paint = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(paint, "RGBA")
    cx, cy = size * 0.5, size * 0.52

    # Atap posko pelindung bergaya kuas petrol & arang
    roof_pts = [(cx - 102.0, cy - 18.0), (cx, cy - 98.0), (cx + 102.0, cy - 18.0)]
    draw_bristle_polyline(paint, roof_pts, (11, 110, 138), 14.0, 245, rng, bristles=5, jitter=1.2)
    draw_bristle_polyline(paint, [(cx - 86.0, cy + 78.0), (cx + 86.0, cy + 78.0)], (22, 21, 19), 7.5, 220, rng, bristles=4, jitter=1.0)

    # Dua figur keluarga terlindungi di bawah atap posko
    # Figur utama (kiri)
    draw.ellipse((cx - 56, cy - 28, cx - 12, cy + 16), fill=(11, 110, 138, 245))
    draw.chord((cx - 72, cy + 20, cx + 4, cy + 116), start=180, end=360, fill=(11, 110, 138, 245))
    # Figur kedua (kanan)
    draw.ellipse((cx + 16, cy - 14, cx + 54, cy + 24), fill=(22, 21, 19, 238))
    draw.chord((cx + 2, cy + 28, cx + 68, cy + 112), start=180, end=360, fill=(22, 21, 19, 238))

    paint = paint.filter(ImageFilter.GaussianBlur(radius=0.5))
    canvas = Image.alpha_composite(canvas, paint)
    return save_webp_under_limit(canvas.resize((160, 160), resample=Image.Resampling.LANCZOS), output_path, MAX_ICON_BYTES)


def generate_icon_share_brush(output_path: Path) -> int:
    """Ikon emblem 4: Megafon & cek fakta warga oranye hangat (160x160)."""
    size = 320
    rng = np.random.default_rng(6404)
    canvas = create_watercolor_stamp_canvas(size, (248, 234, 214), (222, 184, 132), rng)

    paint = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    draw = ImageDraw.Draw(paint, "RGBA")

    # Corong megafon sapuan kuas oranye hangat & tinta arang
    cone_pts = [(74.0, 146.0), (186.0, 96.0), (186.0, 218.0), (74.0, 174.0)]
    draw.polygon(cone_pts, fill=(180, 83, 9, 240))
    draw_bristle_polyline(paint, cone_pts + [cone_pts[0]], (22, 21, 19), 7.5, 242, rng, bristles=4, jitter=1.1)
    # Gagang megafon
    draw_bristle_polyline(paint, [(96.0, 178.0), (112.0, 228.0), (132.0, 228.0)], (22, 21, 19), 9.5, 240, rng, bristles=3, jitter=0.9)

    # Gelombang siaran warga & lencana cek fakta hijau di kanan
    for rad in (34.0, 62.0):
        draw_bristle_ellipse(
            paint,
            (196.0 - rad, 156.0 - rad, 196.0 + rad, 156.0 + rad),
            (180, 83, 9),
            8.5,
            230,
            rng,
            start_deg=-44.0,
            end_deg=44.0,
            steps=24,
            wobble=1.4,
        )

    # Segel centang verifikasi kecil di kanan bawah
    bx, by = 228.0, 216.0
    draw.ellipse((bx - 28, by - 28, bx + 28, by + 28), fill=(21, 128, 61, 248))
    draw_bristle_polyline(paint, [(bx - 12, by), (bx - 2, by + 10), (bx + 14, by - 10)], (255, 255, 255), 6.5, 255, rng, bristles=3, jitter=0.5)

    paint = paint.filter(ImageFilter.GaussianBlur(radius=0.5))
    canvas = Image.alpha_composite(canvas, paint)
    return save_webp_under_limit(canvas.resize((160, 160), resample=Image.Resampling.LANCZOS), output_path, MAX_ICON_BYTES)


def build_soft_card_wash(
    output_path: Path,
    seed: int,
    tint_rgb: tuple[int, int, int],
    ridge_far_rgb: tuple[int, int, int],
    ridge_near_rgb: tuple[int, int, int],
    contour_rgb: tuple[int, int, int],
) -> int:
    """Bangun latar kartu situasi bernuansa sapuan editorial halus di sisi kanan."""
    width, height = 640, 360
    rng = np.random.default_rng(seed)
    canvas = paint_sky_gradient(width, height, (255, 255, 255), tint_rgb, rng)

    ridge_far = build_ridge_profile(
        width,
        base_y=height * 0.72,
        amplitude=44.0,
        harmonics=((1.1, 0.55, 0.7), (2.5, 0.28, 2.0)),
        rng=rng,
        noise_amp=5.0,
    )
    ridge_near = build_ridge_profile(
        width,
        base_y=height * 0.84,
        amplitude=32.0,
        harmonics=((1.4, 0.50, 1.8),),
        rng=rng,
        noise_amp=4.0,
    )

    canvas = paint_brush_ridge(canvas, ridge_far, ridge_far_rgb, tint_rgb, 0.65, -12.0, rng, 0.10, 0.0)
    canvas = paint_brush_ridge(canvas, ridge_near, ridge_near_rgb, ridge_far_rgb, 0.72, 10.0, rng, 0.12, 0.0)

    contour = Image.new("RGBA", (width, height), (*contour_rgb, 0))
    for k in range(2):
        pts = [
            (float(x), float(ridge_far[min(width - 1, x)]) - 24.0 + k * 20.0 + 10.0 * math.sin(x * 0.014 + k))
            for x in range(int(width * 0.42), width + 1, 20)
        ]
        draw_bristle_polyline(contour, pts, contour_rgb, stroke_width=1.6, alpha=70, rng=rng, bristles=2, jitter=0.6)
    canvas = Image.alpha_composite(canvas, contour.filter(ImageFilter.GaussianBlur(radius=0.4)))

    canvas = apply_left_readability_fade(canvas, fade_rgb=(255, 255, 255), solid_end=0.34, fade_span=0.36, max_alpha=248.0)
    return save_webp_under_limit(canvas, output_path, MAX_CARD_BG_BYTES)


def generate_card_bg_map_brush(output_path: Path) -> int:
    """Latar kartu Cek Risiko Rumah: sage hangat lembut (640x360)."""
    return build_soft_card_wash(output_path, 7101, (229, 240, 231), (190, 212, 194), (150, 182, 158), (118, 150, 126))


def generate_card_bg_genting_brush(output_path: Path) -> int:
    """Latar kartu Kondisi Darurat: terakota lembut (640x360)."""
    return build_soft_card_wash(output_path, 7202, (248, 229, 224), (228, 192, 184), (206, 156, 146), (186, 130, 120))


def generate_card_bg_family_brush(output_path: Path) -> int:
    """Latar kartu Kabari Keluarga: biru-batu hangat (640x360)."""
    return build_soft_card_wash(output_path, 7303, (226, 238, 242), (188, 212, 220), (146, 182, 194), (116, 152, 166))


def generate_card_bg_share_brush(output_path: Path) -> int:
    """Latar kartu Info Warga & Cek Fakta: amber pasir hangat (640x360)."""
    return build_soft_card_wash(output_path, 7404, (247, 235, 214), (226, 204, 170), (204, 172, 130), (176, 144, 102))


def verify_generated_assets() -> None:
    """Verifikasi seluruh 16 aset .webp tidak korup, dimensi tepat, dan lolos batas ukuran."""
    print(f"{'Nama File':<30} | {'Dimensi':<12} | {'Ukuran':>9} | {'Status'}")
    print("-" * 68)
    for filename, expected_size, max_bytes in EXPECTED_SPECS:
        file_path = OUTPUT_DIR / filename
        if not file_path.exists():
            raise FileNotFoundError(f"File tidak ditemukan: {file_path}")

        size_bytes = file_path.stat().st_size
        if size_bytes >= max_bytes:
            raise ValueError(f"{filename} melebihi batas ukuran ({size_bytes} >= {max_bytes} bytes)")

        with Image.open(file_path) as img:
            img.verify()
        with Image.open(file_path) as img:
            actual_size = img.size
            if actual_size != expected_size:
                raise ValueError(
                    f"Dimensi {filename} tidak sesuai: {actual_size} != {expected_size}"
                )

        size_kb = size_bytes / 1024.0
        dim_label = f"{actual_size[0]}x{actual_size[1]}"
        print(f"{filename:<30} | {dim_label:<12} | {size_kb:6.2f} KB | OK")


def main() -> None:
    """Generate enam belas aset kuas lalu verifikasi hasilnya."""
    generators = (
        ("page_backdrop_brush.webp", generate_page_backdrop_brush),
        ("hero_scenery_brush.webp", generate_hero_scenery_brush),
        ("banner_posko_brush.webp", generate_banner_posko_brush),
        ("banner_sebar_brush.webp", generate_banner_sebar_brush),
        ("banner_analitik_brush.webp", generate_banner_analitik_brush),
        ("step_01_zone_brush.webp", generate_step_01_zone_brush),
        ("step_02_offline_brush.webp", generate_step_02_offline_brush),
        ("step_03_emergency_brush.webp", generate_step_03_emergency_brush),
        ("icon_map_brush.webp", generate_icon_map_brush),
        ("icon_genting_brush.webp", generate_icon_genting_brush),
        ("icon_family_brush.webp", generate_icon_family_brush),
        ("icon_share_brush.webp", generate_icon_share_brush),
        ("card_bg_map_brush.webp", generate_card_bg_map_brush),
        ("card_bg_genting_brush.webp", generate_card_bg_genting_brush),
        ("card_bg_family_brush.webp", generate_card_bg_family_brush),
        ("card_bg_share_brush.webp", generate_card_bg_share_brush),
    )
    for filename, builder in generators:
        builder(OUTPUT_DIR / filename)

    verify_generated_assets()


if __name__ == "__main__":
    main()
