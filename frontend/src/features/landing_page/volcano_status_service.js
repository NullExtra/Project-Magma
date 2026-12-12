import { api_get } from "../../shared_api_client.js";

function extract_level_count(item) {
  if (!item || typeof item !== "object") {
    return { level: null, count: 0 };
  }
  const raw_level = Number(item.level ?? item.ga_status ?? 0);
  const raw_status_text = String(item.status || "").toLowerCase();
  let resolved_level = raw_level;

  if (!resolved_level) {
    if (raw_status_text.includes("awas") || raw_status_text.includes("iv")) {
      resolved_level = 4;
    } else if (raw_status_text.includes("siaga") || raw_status_text.includes("iii")) {
      resolved_level = 3;
    } else if (raw_status_text.includes("waspada") || raw_status_text.includes("ii")) {
      resolved_level = 2;
    } else if (raw_status_text.includes("normal") || raw_status_text.includes("i")) {
      resolved_level = 1;
    }
  }

  const count =
    typeof item.jumlah === "number"
      ? item.jumlah
      : Array.isArray(item.daftar_gunungapi)
        ? item.daftar_gunungapi.length
        : 0;

  return { level: resolved_level, count: Math.max(0, count) };
}

export function parse_volcano_status_counts(raw_payload) {
  const buckets = Array.isArray(raw_payload)
    ? raw_payload
    : Array.isArray(raw_payload?.latest)
      ? raw_payload.latest
      : Array.isArray(raw_payload?.volcano_status_summary)
        ? raw_payload.volcano_status_summary
        : Array.isArray(raw_payload?.data)
          ? raw_payload.data
          : [];

  if (buckets.length === 0) {
    return null;
  }

  const counts = { awas: 0, siaga: 0, waspada: 0, normal: 0, total: 0 };
  for (const item of buckets) {
    const { level, count } = extract_level_count(item);
    if (level === 4) {
      counts.awas += count;
    } else if (level === 3) {
      counts.siaga += count;
    } else if (level === 2) {
      counts.waspada += count;
    } else if (level === 1) {
      counts.normal += count;
    }
  }
  counts.total = counts.awas + counts.siaga + counts.waspada + counts.normal;
  return counts;
}

export async function fetch_national_volcano_summary(signal) {
  if (typeof navigator !== "undefined" && navigator.onLine === false) {
    return {
      is_live_reachable: false,
      counts: null,
      source_note:
        "Mode offline aktif. Buka Peta & Lokasi untuk memakai panduan yang sudah disimpan."
    };
  }

  try {
    const payload = await api_get("/api/magma/volcano/list/status", {
      allow_mock_fallback: false,
      signal
    });
    const counts = parse_volcano_status_counts(payload);
    if (!counts) {
      return {
        is_live_reachable: false,
        counts: null,
        source_note: "Ringkasan nasional sedang tidak tersedia saat ini."
      };
    }
    return {
      is_live_reachable: true,
      counts,
      source_note: "Ringkasan status gunung api resmi PVMBG Indonesia."
    };
  } catch {
    return {
      is_live_reachable: false,
      counts: null,
      source_note:
        "Status nasional langsung tidak terjangkau. Fitur offline dan peta lokal tetap siap dipakai."
    };
  }
}
