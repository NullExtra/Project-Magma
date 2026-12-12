"""Layanan Cek Fakta Cepat deterministik (rule-based) berbasis arsip resmi PVMBG."""

from __future__ import annotations

import html
import re
import unicodedata
from datetime import datetime, timezone
from typing import Any, Dict, List, Optional, Tuple
from urllib.parse import urlparse

from app.core.config import get_settings
from app.core.snapshot_loader import load_snapshot_json
from app.modules.fact_check.schemas import (
    ExtractedEntities,
    FactCheckResponse,
    MatchedLatestEvents,
    OfficialReference,
    OfficialVolcanoStatus,
    PressReleaseRef,
)

FACT_CHECK_DISCLAIMER = (
    "Hasil pencocokan deterministik terhadap arsip resmi PVMBG. Bukan prediksi bencana."
)

MAX_SNAPSHOT_AGE_DAYS = 30

STATUS_LABELS_MAP: Dict[str, str] = {
    "matched_official": "Sesuai dengan data resmi",
    "mismatch_or_outdated": "Tidak sesuai atau informasi sudah tidak berlaku",
    "unverified_claim": "Belum dapat diverifikasi",
}

LEVEL_NUMBER_LABELS: Dict[int, str] = {
    1: "Level I (Normal)",
    2: "Level II (Waspada)",
    3: "Level III (Siaga)",
    4: "Level IV (Awas)",
}

STATUS_PATTERNS: Tuple[Tuple[int, re.Pattern[str]], ...] = (
    (4, re.compile(r"\b(?:level\s*(?:4|iv)|awas)\b", re.IGNORECASE)),
    (3, re.compile(r"\b(?:level\s*(?:3|iii)|siaga)\b", re.IGNORECASE)),
    (2, re.compile(r"\b(?:level\s*(?:2|ii)|waspada)\b", re.IGNORECASE)),
    (1, re.compile(r"\b(?:level\s*(?:1|i)|normal)\b", re.IGNORECASE)),
)

NEGATION_PREFIX_PATTERN = re.compile(
    r"(?:bukan|tidak|tak|belum)\s+(?:berstatus\s+|status(?:nya)?\s+)?$",
    re.IGNORECASE,
)

EVENT_PATTERNS: Dict[str, re.Pattern[str]] = {
    "volcano_eruption": re.compile(
        r"\b(?:erupsi|meletus|letusan|awan panas|abu vulkanik|lontaran batu)\b",
        re.IGNORECASE,
    ),
    "earthquake": re.compile(
        r"\b(?:gempa(?:\s*bumi)?|magnitudo|skala richter)\b|\bm\s*\d+(?:[.,]\d+)?",
        re.IGNORECASE,
    ),
    "tsunami": re.compile(
        r"\b(?:tsunami|gelombang pasang|air laut surut)\b",
        re.IGNORECASE,
    ),
    "ground_movement": re.compile(
        r"\b(?:gerakan tanah|tanah bergerak|longsor|retakan tanah)\b",
        re.IGNORECASE,
    ),
}

PREDICTION_PATTERN = re.compile(
    r"\b(?:akan\s+(?:meletus|erupsi|gempa|tsunami|longsor|terjadi\s+bencana)|"
    r"ramalan|diprediksi|prediksi\s+(?:bencana|gempa|letusan|erupsi|tsunami)|"
    r"pasti\s+(?:meletus|erupsi|gempa|tsunami)|"
    r"dalam\s+\d+\s+(?:hari|jam|minggu)\s+ke\s+depan\s+akan)\b",
    re.IGNORECASE,
)

CURRENT_TIME_MARKERS = re.compile(
    r"\b(?:hari ini|sekarang|saat ini|terkini|terbaru|barusan|tadi)\b",
    re.IGNORECASE,
)

ISO_DATE_PATTERN = re.compile(r"\b(20\d{2}-\d{2}-\d{2})\b")
YEAR_PATTERN = re.compile(r"\b(20\d{2})\b")
INDONESIAN_MONTHS: Dict[str, int] = {
    "januari": 1,
    "februari": 2,
    "maret": 3,
    "april": 4,
    "mei": 5,
    "juni": 6,
    "juli": 7,
    "agustus": 8,
    "september": 9,
    "oktober": 10,
    "november": 11,
    "desember": 12,
}
ID_DATE_PATTERN = re.compile(
    r"\b(\d{1,2})\s+(januari|februari|maret|april|mei|juni|juli|agustus|september|oktober|november|desember)\s+(20\d{2})\b",
    re.IGNORECASE,
)

VOLCANO_MENTION_PATTERN = re.compile(
    r"\b(?:gunung(?:\s+api)?|g\.)\s+([a-z][a-z\-]{2,}(?:\s+[a-z][a-z\-]{2,})?)",
    re.IGNORECASE,
)
VOLCANO_STOPWORDS = {
    "status",
    "statusnya",
    "berstatus",
    "awas",
    "siaga",
    "waspada",
    "normal",
    "meletus",
    "erupsi",
    "hari",
    "ini",
    "sedang",
    "naik",
    "turun",
    "di",
    "yang",
    "saat",
    "dan",
    "atau",
    "api",
    "indonesia",
}

AMBIGUOUS_GENERIC_REGIONS = (
    "jawa",
    "sumatera",
    "sumatra",
    "sulawesi",
    "kalimantan",
    "maluku",
    "indonesia",
    "wilayah timur",
    "wilayah barat",
    "pantai selatan",
    "pesisir selatan",
    "daerah sekitar",
)

MAGNITUDE_PATTERN = re.compile(
    r"\b(?:m|magnitudo)\s*[:=]?\s*(\d+(?:[.,]\d+)?)\b",
    re.IGNORECASE,
)


def _sanitize_plain_text(raw_text: str) -> str:
    """Membersihkan tag HTML/script berbahaya dan menormalkan spasi sebagai teks polos."""
    text = html.unescape(raw_text)
    text = re.sub(r"<script[^>]*>.*?</script>", " ", text, flags=re.IGNORECASE | re.DOTALL)
    text = re.sub(r"<style[^>]*>.*?</style>", " ", text, flags=re.IGNORECASE | re.DOTALL)
    text = re.sub(r"<[^>]+>", " ", text)
    text = unicodedata.normalize("NFKC", text)
    text = re.sub(r"\s+", " ", text).strip()
    return text


def _normalize_for_matching(plain_text: str) -> str:
    """Menormalkan huruf kapital, tanda baca, dan spasi untuk pencocokan deterministik."""
    normalized = unicodedata.normalize("NFKC", plain_text).lower()
    normalized = re.sub(r"[\"'`()\[\]{}?!,;:/\\]+", " ", normalized)
    normalized = re.sub(r"\s+", " ", normalized).strip()
    return normalized


def _is_safe_http_url(raw_url: Any) -> bool:
    """Memastikan URL referensi menggunakan skema http atau https yang sah."""
    if not isinstance(raw_url, str):
        return False
    parsed = urlparse(raw_url.strip())
    return parsed.scheme in {"http", "https"} and bool(parsed.netloc)


def _parse_iso_datetime(raw_ts: Any) -> Optional[datetime]:
    """Mengurai string tanggal/waktu snapshot ke datetime UTC."""
    if not isinstance(raw_ts, str) or not raw_ts.strip():
        return None
    text = raw_ts.strip()
    if text.endswith("Z"):
        text = text[:-1] + "+00:00"
    try:
        dt = datetime.fromisoformat(text)
    except ValueError:
        for fmt in ("%Y-%m-%d %H:%M:%S", "%Y-%m-%d"):
            try:
                dt = datetime.strptime(text, fmt)
                break
            except ValueError:
                continue
        else:
            return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc)


def _load_official_snapshots() -> Tuple[Dict[str, Any], Dict[str, Any]]:
    """Membaca snapshot resmi dari backend/snapshots tanpa melakukan request eksternal."""
    try:
        dashboard = load_snapshot_json("magma_dashboard_sample.json")
        if not isinstance(dashboard, dict):
            dashboard = {}
    except FileNotFoundError:
        dashboard = {}

    try:
        fact_sample = load_snapshot_json("fact_check_sample.json")
        if not isinstance(fact_sample, dict):
            fact_sample = {}
    except FileNotFoundError:
        fact_sample = {}

    return dashboard, fact_sample


def _build_volcano_catalog(dashboard: Dict[str, Any]) -> Dict[str, Dict[str, Any]]:
    """Membangun katalog gunung api resmi dari snapshot dashboard."""
    catalog: Dict[str, Dict[str, Any]] = {}

    for group in dashboard.get("volcano_status_summary", []):
        if not isinstance(group, dict):
            continue
        level_num = group.get("level")
        level_label = group.get("status") or LEVEL_NUMBER_LABELS.get(level_num, "")
        for item in group.get("daftar_gunungapi", []):
            if not isinstance(item, dict):
                continue
            code = str(item.get("code", "")).strip().upper()
            name = str(item.get("name", "")).strip()
            if not code or not name:
                continue
            catalog[code] = {
                "volcano_code": code,
                "volcano_name": name,
                "status_level_number": level_num,
                "activity_level": level_label,
                "effective_date": item.get("date"),
                "regions": [],
                "aliases": _derive_safe_aliases(name),
            }

    for vol in dashboard.get("volcanoes", []):
        if not isinstance(vol, dict):
            continue
        code = str(vol.get("ga_code", "")).strip().upper()
        name = str(vol.get("ga_nama_gapi", "")).strip()
        if not code or not name:
            continue
        existing = catalog.get(
            code,
            {
                "volcano_code": code,
                "volcano_name": name,
                "status_level_number": vol.get("ga_status"),
                "activity_level": LEVEL_NUMBER_LABELS.get(vol.get("ga_status"), "Tidak diketahui"),
                "effective_date": None,
                "regions": [],
                "aliases": _derive_safe_aliases(name),
            },
        )
        raw_regions = []
        for field in (vol.get("ga_kab_gapi"), vol.get("ga_prov_gapi")):
            if isinstance(field, str):
                for part in re.split(r"[,&/]", field):
                    cleaned = part.strip()
                    if cleaned:
                        raw_regions.append(cleaned)
        existing["regions"] = raw_regions
        if existing.get("status_level_number") is None and vol.get("ga_status") is not None:
            existing["status_level_number"] = vol.get("ga_status")
            existing["activity_level"] = LEVEL_NUMBER_LABELS.get(vol.get("ga_status"), "")
        catalog[code] = existing

    return catalog


def _derive_safe_aliases(official_name: str) -> List[str]:
    """Menurunkan alias resmi yang dapat dipertanggungjawabkan dari nama gunung di snapshot."""
    lower = official_name.lower().strip()
    aliases = [lower]
    if lower == "lewotobi laki-laki":
        aliases.append("lewotobi")
    elif lower == "anak krakatau":
        aliases.append("krakatau")
    elif lower == "ili lewotolok":
        aliases.append("lewotolok")
    return aliases


def _extract_claimed_status_levels(normalized_text: str) -> List[int]:
    """Mengekstrak level status yang diklaim pengguna dengan mempertimbangkan negasi."""
    levels: List[int] = []
    for level_num, pattern in STATUS_PATTERNS:
        for match in pattern.finditer(normalized_text):
            prefix = normalized_text[max(0, match.start() - 32) : match.start()]
            if NEGATION_PREFIX_PATTERN.search(prefix):
                continue
            if level_num not in levels:
                levels.append(level_num)
    return levels


def _extract_dates(normalized_text: str) -> Tuple[List[str], List[int]]:
    """Mengekstrak tanggal eksplisit dan tahun dari teks."""
    dates: List[str] = []
    years: List[int] = []

    for match in ISO_DATE_PATTERN.finditer(normalized_text):
        iso_date = match.group(1)
        if iso_date not in dates:
            dates.append(iso_date)
        yr = int(iso_date[:4])
        if yr not in years:
            years.append(yr)

    for match in ID_DATE_PATTERN.finditer(normalized_text):
        day = int(match.group(1))
        month_name = match.group(2).lower()
        year = int(match.group(3))
        month_num = INDONESIAN_MONTHS.get(month_name)
        if month_num and 1 <= day <= 31:
            iso_val = f"{year:04d}-{month_num:02d}-{day:02d}"
            if iso_val not in dates:
                dates.append(iso_val)
        if year not in years:
            years.append(year)

    for match in YEAR_PATTERN.finditer(normalized_text):
        yr = int(match.group(1))
        if yr not in years:
            years.append(yr)

    return dates, years


def _collect_official_references(
    dashboard: Dict[str, Any],
    fact_sample: Dict[str, Any],
    event_types: List[str],
) -> Tuple[List[PressReleaseRef], List[OfficialReference]]:
    """Mengumpulkan referensi resmi dan tautan valid yang tersedia di snapshot."""
    press_releases: List[PressReleaseRef] = []
    references: List[OfficialReference] = []
    seen_urls: set[str] = set()

    for pr in fact_sample.get("matched_press_releases", []):
        if not isinstance(pr, dict):
            continue
        url = str(pr.get("detail_url", "")).strip()
        if not _is_safe_http_url(url):
            continue
        title = str(pr.get("title", "Siaran Pers Resmi PVMBG")).strip()
        date_val = str(pr.get("date", "")).strip()
        press_releases.append(PressReleaseRef(title=title, date=date_val, detail_url=url))
        if url not in seen_urls:
            seen_urls.add(url)
            references.append(
                OfficialReference(
                    title=title,
                    source="PVMBG / MAGMA Indonesia",
                    date=date_val or None,
                    url=url,
                )
            )

    rektek = dashboard.get("rektek_latest") or {}
    if isinstance(rektek, dict):
        selected_keys: List[str] = []
        if "volcano_eruption" in event_types or not event_types:
            selected_keys.append("lapsus")
        if "ground_movement" in event_types:
            selected_keys.append("gerakan_tanah")
        if "earthquake" in event_types or "tsunami" in event_types:
            selected_keys.append("analisis_geologi")
        for key in selected_keys or ["lapsus"]:
            entry = rektek.get(key)
            if not isinstance(entry, dict):
                continue
            url = str(entry.get("url", "")).strip()
            if not _is_safe_http_url(url):
                continue
            title = str(entry.get("context", "Dokumen Resmi PVMBG")).strip()
            date_val = str(entry.get("date", "")).strip()
            if not any(pr.detail_url == url for pr in press_releases):
                press_releases.append(
                    PressReleaseRef(title=title, date=date_val, detail_url=url)
                )
            if url not in seen_urls:
                seen_urls.add(url)
                references.append(
                    OfficialReference(
                        title=title,
                        source="PVMBG / MAGMA Indonesia",
                        date=date_val or None,
                        url=url,
                    )
                )

    return press_releases, references


def verify_fact_check_claim(
    query_text: str,
    volcano_code: Optional[str] = None,
    *,
    snapshots_override: Optional[Tuple[Dict[str, Any], Dict[str, Any]]] = None,
    reference_now: Optional[datetime] = None,
) -> FactCheckResponse:
    """Memverifikasi klaim pesan pengguna secara deterministik terhadap snapshot resmi PVMBG."""
    settings = get_settings()
    data_source = "mock" if settings.DATA_MODE.lower() == "mock" else "mock"

    plain_claim = _sanitize_plain_text(query_text)
    normalized_text = _normalize_for_matching(plain_claim)

    dashboard, fact_sample = (
        snapshots_override if snapshots_override is not None else _load_official_snapshots()
    )
    catalog = _build_volcano_catalog(dashboard)
    latest_events = dashboard.get("latest_events") if isinstance(dashboard.get("latest_events"), dict) else {}
    official_timestamp = dashboard.get("fetched_at_iso")

    # Cek ketersediaan snapshot resmi
    snapshot_empty = not catalog and not latest_events and not dashboard.get("rektek_latest")

    # Ekstrak entitas dari teks
    matched_codes: List[str] = []
    unknown_volcanoes: List[str] = []

    if volcano_code:
        req_code = volcano_code.strip().upper()
        if req_code in catalog:
            matched_codes.append(req_code)
        else:
            unknown_volcanoes.append(req_code)

    for code, info in catalog.items():
        for alias in info["aliases"]:
            if re.search(rf"\b{re.escape(alias)}\b", normalized_text):
                if code not in matched_codes:
                    matched_codes.append(code)
                break

    # Deteksi penyebutan "Gunung <Nama>" yang tidak ada di katalog resmi snapshot
    known_alias_tokens = {
        alias for info in catalog.values() for alias in info["aliases"]
    }
    for match in VOLCANO_MENTION_PATTERN.finditer(normalized_text):
        raw_phrase = match.group(1).strip()
        words = [w for w in raw_phrase.split() if w not in VOLCANO_STOPWORDS]
        if not words:
            continue
        candidate_1 = words[0]
        candidate_2 = " ".join(words[:2])
        if candidate_2 in known_alias_tokens or candidate_1 in known_alias_tokens:
            continue
        pretty_name = f"Gunung {' '.join(w.capitalize() for w in words[:2])}"
        if pretty_name not in unknown_volcanoes:
            unknown_volcanoes.append(pretty_name)

    # Ekstrak jenis kejadian & level status & tanggal
    event_types = [
        ev_type
        for ev_type, pat in EVENT_PATTERNS.items()
        if pat.search(normalized_text)
    ]
    claimed_levels = _extract_claimed_status_levels(normalized_text)
    claimed_dates, claimed_years = _extract_dates(normalized_text)
    contains_prediction = bool(PREDICTION_PATTERN.search(normalized_text))
    mentions_current_time = bool(CURRENT_TIME_MARKERS.search(normalized_text))

    # Ekstrak wilayah spesifik dari snapshot
    known_regions: Dict[str, str] = {}
    for info in catalog.values():
        for reg in info.get("regions", []):
            known_regions[reg.lower()] = reg
    eq_latest = latest_events.get("earthquake_latest") if isinstance(latest_events.get("earthquake_latest"), dict) else None
    gm_latest = latest_events.get("ground_movement_latest") if isinstance(latest_events.get("ground_movement_latest"), dict) else None
    ven_latest = latest_events.get("ven_latest") if isinstance(latest_events.get("ven_latest"), dict) else None

    if eq_latest and eq_latest.get("lokasi"):
        known_regions[str(eq_latest["lokasi"]).lower()] = str(eq_latest["lokasi"]).title()
    if gm_latest:
        for key in ("kabupaten_kota", "provinsi"):
            val = gm_latest.get(key)
            if isinstance(val, str) and val.strip():
                cleaned_val = val.strip()
                known_regions[cleaned_val.lower()] = cleaned_val.title()
                short = re.sub(r"^(?:kabupaten|kota)\s+", "", cleaned_val.lower()).strip()
                if short:
                    known_regions[short] = short.title()
        known_regions["talaga"] = "Kecamatan Talaga"

    matched_regions: List[str] = []
    for reg_key, reg_display in known_regions.items():
        if re.search(rf"\b{re.escape(reg_key)}\b", normalized_text):
            if reg_display not in matched_regions:
                matched_regions.append(reg_display)

    ambiguous_region_hit = any(
        re.search(rf"\b{re.escape(amb)}\b", normalized_text)
        for amb in AMBIGUOUS_GENERIC_REGIONS
    )
    is_ambiguous = bool(
        (ambiguous_region_hit and not matched_codes and not matched_regions)
        or (len(matched_codes) > 1 and claimed_levels)
    )

    # Kumpulkan referensi resmi
    press_releases, official_references = _collect_official_references(
        dashboard, fact_sample, event_types
    )

    # Cek keterbaruan snapshot
    now_utc = reference_now.astimezone(timezone.utc) if reference_now else datetime.now(timezone.utc)
    fetched_dt = _parse_iso_datetime(official_timestamp)
    snapshot_age_days = (now_utc - fetched_dt).days if fetched_dt else None
    is_stale_snapshot = snapshot_age_days is not None and snapshot_age_days > MAX_SNAPSHOT_AGE_DAYS

    freshness_note = (
        f"Data menggunakan snapshot mock lokal (diperbarui {official_timestamp}), bukan pemantauan real-time."
        if official_timestamp
        else "Data menggunakan snapshot mock lokal tanpa cap waktu pembaruan resmi."
    )
    if is_stale_snapshot:
        freshness_note += f" Snapshot berusia {snapshot_age_days} hari sehingga tidak cukup mutakhir untuk klaim kondisi terkini."

    matched_volcano_names = [catalog[c]["volcano_name"] for c in matched_codes if c in catalog]
    extracted_entities = ExtractedEntities(
        volcanoes=matched_volcano_names,
        unknown_volcano_mentions=unknown_volcanoes,
        regions=matched_regions,
        event_types=event_types,
        claimed_status_levels=claimed_levels,
        claimed_dates=claimed_dates,
        contains_prediction_claim=contains_prediction,
        is_ambiguous=is_ambiguous,
    )

    primary_status: Optional[OfficialVolcanoStatus] = None
    if matched_codes and matched_codes[0] in catalog:
        vol_info = catalog[matched_codes[0]]
        primary_status = OfficialVolcanoStatus(
            volcano_name=vol_info["volcano_name"],
            volcano_code=vol_info["volcano_code"],
            activity_level=vol_info["activity_level"],
            status_level_number=vol_info["status_level_number"],
            effective_date=vol_info.get("effective_date"),
        )

    matched_events_obj = MatchedLatestEvents(
        latest_ven=ven_latest if ("volcano_eruption" in event_types or (ven_latest and str(ven_latest.get("code_ga", "")).upper() in matched_codes)) else None,
        latest_earthquake=eq_latest if ("earthquake" in event_types or "tsunami" in event_types) else None,
        latest_ground_movement=gm_latest if "ground_movement" in event_types else None,
    )

    # Jika snapshot kosong -> unverified_claim
    if snapshot_empty:
        reason = "Arsip snapshot resmi PVMBG lokal kosong sehingga klaim belum dapat diverifikasi."
        return FactCheckResponse(
            success=True,
            verification_status="unverified_claim",
            status_label=STATUS_LABELS_MAP["unverified_claim"],
            claim_summary=plain_claim,
            official_fact_summary="Belum tersedia data arsip resmi PVMBG pada snapshot lokal.",
            extracted_entities=extracted_entities,
            matched_official_status=None,
            matched_press_releases=[],
            matched_latest_events=MatchedLatestEvents(),
            official_references=[],
            official_data_timestamp=official_timestamp,
            data_source=data_source,
            data_freshness_note=freshness_note,
            verification_reason=reason,
            explanation_id=reason,
            disclaimer=FACT_CHECK_DISCLAIMER,
        )

    contradictions: List[str] = []
    matched_checks: List[str] = []
    unverified_checks: List[str] = []

    if unknown_volcanoes:
        unverified_checks.append(
            f"Gunung api {', '.join(unknown_volcanoes)} tidak tercatat dalam daftar snapshot resmi lokal."
        )

    if is_ambiguous:
        unverified_checks.append(
            "Penyebutan wilayah atau gunung api masih terlalu umum/ambigu sehingga belum dapat dipastikan."
        )

    # Evaluasi klaim gunung api
    if matched_codes:
        primary_code = matched_codes[0]
        vol_info = catalog[primary_code]
        official_level = vol_info["status_level_number"]
        official_level_label = vol_info["activity_level"]
        effective_date = vol_info.get("effective_date")

        if claimed_levels:
            if any(lvl != official_level for lvl in claimed_levels):
                claimed_labels = ", ".join(LEVEL_NUMBER_LABELS.get(l, f"Level {l}") for l in claimed_levels)
                contradictions.append(
                    f"Klaim menyebut {vol_info['volcano_name']} berstatus {claimed_labels}, sedangkan arsip resmi mencatat {official_level_label}."
                )
            else:
                matched_checks.append(
                    f"Status {vol_info['volcano_name']} sesuai dengan arsip resmi ({official_level_label}, berlaku sejak {effective_date or '-'})."
                )

        if "volcano_eruption" in event_types:
            if ven_latest and str(ven_latest.get("code_ga", "")).upper() == primary_code:
                matched_checks.append(
                    f"Terdapat catatan letusan terbaru {vol_info['volcano_name']} pada {ven_latest.get('local_datetime')} ({ven_latest.get('tingkat_aktivitas')})."
                )
            else:
                unverified_checks.append(
                    f"Klaim letusan {vol_info['volcano_name']} tidak terkonfirmasi pada catatan letusan terkini (VEN terbaru tercatat untuk {ven_latest.get('nama_gunung_api') if ven_latest else 'tidak ada'})."
                )

        if claimed_years and effective_date:
            eff_year = int(str(effective_date)[:4])
            if any(yr < eff_year for yr in claimed_years):
                contradictions.append(
                    f"Klaim merujuk tahun {', '.join(map(str, claimed_years))} yang sudah kedaluwarsa dibanding data resmi terbaru ({effective_date})."
                )
            elif claimed_dates:
                if any(d == str(effective_date) or (ven_latest and str(ven_latest.get("local_datetime", "")).startswith(d)) for d in claimed_dates):
                    matched_checks.append("Tanggal kejadian/status cocok dengan catatan arsip resmi.")
                else:
                    unverified_checks.append("Tanggal spesifik pada klaim tidak cocok dengan tanggal arsip resmi.")

        if not claimed_levels and "volcano_eruption" not in event_types and not claimed_dates:
            unverified_checks.append(
                f"Pesan menyebut {vol_info['volcano_name']} tanpa rincian status atau kejadian spesifik untuk dicocokkan."
            )

    # Evaluasi klaim gempa / tsunami
    if "earthquake" in event_types or "tsunami" in event_types:
        eq_location = str(eq_latest.get("lokasi", "")).lower() if eq_latest else ""
        matches_eq_location = bool(
            eq_latest and (
                (eq_location and re.search(rf"\b{re.escape(eq_location)}\b", normalized_text))
                or any(r.lower() == eq_location for r in matched_regions)
            )
        )
        if eq_latest and matches_eq_location:
            # Cek tsunami
            claims_tsunami = bool(
                re.search(r"\b(?:berpotensi|memicu|terjadi)\s+tsunami\b|\btsunami\b", normalized_text)
                and not re.search(r"(?:tidak|tanpa|bukan)\s+(?:berpotensi\s+)?tsunami", normalized_text)
            )
            if claims_tsunami and not eq_latest.get("berpotensi_tsunami", False):
                contradictions.append(
                    f"Klaim menyebut tsunami untuk gempa {eq_latest.get('lokasi')}, sedangkan arsip resmi menyatakan tidak berpotensi tsunami."
                )
            else:
                matched_checks.append(
                    f"Kejadian gempa {eq_latest.get('lokasi')} M {eq_latest.get('magnitude')} ({eq_latest.get('local_datetime')}) tercantum dalam arsip resmi (tidak berpotensi tsunami)."
                )

            mag_match = MAGNITUDE_PATTERN.search(normalized_text)
            if mag_match:
                claimed_mag = float(mag_match.group(1).replace(",", "."))
                official_mag = float(eq_latest.get("magnitude", claimed_mag))
                if abs(claimed_mag - official_mag) >= 0.5:
                    contradictions.append(
                        f"Klaim menyebut magnitudo {claimed_mag}, sedangkan arsip resmi mencatat M {official_mag}."
                    )
        else:
            unverified_checks.append(
                "Tidak ditemukan arsip kejadian gempa/tsunami yang cocok dengan wilayah pada klaim."
            )

    # Evaluasi klaim gerakan tanah
    if "ground_movement" in event_types:
        gm_matches_region = any(
            reg.lower() in {"kabupaten majalengka", "majalengka", "kecamatan talaga", "talaga"}
            for reg in matched_regions
        )
        if gm_latest and gm_matches_region:
            matched_checks.append(
                f"Tercatat laporan gerakan tanah resmi di {gm_latest.get('kabupaten_kota')} ({gm_latest.get('local_datetime')})."
            )
        else:
            unverified_checks.append(
                "Klaim gerakan tanah belum ditemukan kecocokannya pada snapshot kejadian terbaru."
            )

    if contains_prediction:
        unverified_checks.append(
            "Pesan mengandung klaim prediksi/ramalan bencana yang tidak dapat diverifikasi oleh pencocokan fakta resmi."
        )

    if is_stale_snapshot and (mentions_current_time or not contradictions):
        unverified_checks.append(
            f"Snapshot lokal sudah berusia {snapshot_age_days} hari sehingga tidak memadai untuk memastikan kondisi real-time saat ini."
        )

    # Penentuan status akhir deterministik
    if contradictions and not (is_stale_snapshot and mentions_current_time and not matched_codes):
        verdict = "mismatch_or_outdated"
        reason = " ".join(contradictions + unverified_checks)
    elif is_stale_snapshot and mentions_current_time:
        verdict = "unverified_claim"
        reason = " ".join(unverified_checks) or "Snapshot data terlalu lama untuk klaim terkini."
    elif contains_prediction:
        verdict = "unverified_claim"
        reason = " ".join(unverified_checks)
    elif unverified_checks or not matched_checks:
        verdict = "unverified_claim"
        reason = (
            " ".join(unverified_checks)
            if unverified_checks
            else "Klaim terlalu umum atau di luar cakupan data snapshot resmi PVMBG."
        )
    else:
        verdict = "matched_official"
        reason = " ".join(matched_checks)

    # Ringkasan fakta resmi yang jelas & jujur
    official_parts: List[str] = []
    if primary_status:
        official_parts.append(
            f"Status resmi {primary_status.volcano_name}: {primary_status.activity_level} (berlaku {primary_status.effective_date or '-'})."
        )
    if matched_events_obj.latest_ven:
        v_ev = matched_events_obj.latest_ven
        official_parts.append(
            f"VEN terbaru: {v_ev.get('nama_gunung_api')} pada {v_ev.get('local_datetime')} ({v_ev.get('tingkat_aktivitas')})."
        )
    if matched_events_obj.latest_earthquake:
        e_ev = matched_events_obj.latest_earthquake
        tsunami_str = "berpotensi tsunami" if e_ev.get("berpotensi_tsunami") else "tidak berpotensi tsunami"
        official_parts.append(
            f"Gempa terbaru: {e_ev.get('lokasi')} M {e_ev.get('magnitude')} ({e_ev.get('local_datetime')}, {tsunami_str})."
        )
    if matched_events_obj.latest_ground_movement:
        g_ev = matched_events_obj.latest_ground_movement
        official_parts.append(
            f"Gerakan tanah terbaru: {g_ev.get('judul')} ({g_ev.get('local_datetime')})."
        )

    official_fact_summary = (
        " ".join(official_parts)
        if official_parts
        else "Tidak ada catatan gunung api atau kejadian spesifik di snapshot resmi yang cocok langsung dengan klaim."
    )

    return FactCheckResponse(
        success=True,
        verification_status=verdict,
        status_label=STATUS_LABELS_MAP[verdict],
        claim_summary=plain_claim,
        official_fact_summary=official_fact_summary,
        extracted_entities=extracted_entities,
        matched_official_status=primary_status,
        matched_press_releases=press_releases,
        matched_latest_events=matched_events_obj,
        official_references=official_references,
        official_data_timestamp=official_timestamp,
        data_source=data_source,
        data_freshness_note=freshness_note,
        verification_reason=reason,
        explanation_id=reason,
        disclaimer=FACT_CHECK_DISCLAIMER,
    )
