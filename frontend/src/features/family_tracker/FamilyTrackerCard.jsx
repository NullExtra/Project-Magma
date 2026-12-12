import { useCallback, useEffect, useRef, useState } from "react";
import { api_get } from "../../shared_api_client.js";
import { describe_official_hazard } from "../../shared_ui/pack_summary.js";
import { is_valid_coordinate } from "../../shared_ui/geo_math.js";
import CopyButton from "../../shared_ui/CopyButton.jsx";
import FamilyLinkWelcome from "./FamilyLinkWelcome.jsx";
import { draw_qr_on_canvas } from "./qr_encoder.js";
import {
  FAMILY_SLOTS,
  build_family_link,
  clean_label,
  list_family_locations,
  parse_family_link,
  save_family_location
} from "./family_link.js";

const INPUT_CLASS = "w-full rounded border border-slate-400 px-2 py-1.5 text-sm";
const SMALL_BUTTON = "rounded border border-slate-900 px-2.5 py-1.5 text-xs font-bold disabled:opacity-40";

function FamilyLinkShare({ location_record }) {
  const canvas_ref = useRef(null);
  const family_link = build_family_link(location_record);

  useEffect(() => {
    if (canvas_ref.current) draw_qr_on_canvas(canvas_ref.current, family_link, 4);
  }, [family_link]);

  return (
    <div className="mt-2 space-y-2 rounded border border-dashed border-slate-400 p-2">
      <p className="break-all font-mono text-xs">{family_link}</p>
      <CopyButton text={family_link} label="Salin Tautan" class_name={SMALL_BUTTON} />
      <canvas ref={canvas_ref} className="h-auto w-40" aria-label="QR tautan siaga keluarga" />
    </div>
  );
}

function FamilySlotEditor({ slot, stored_record, on_saved }) {
  const [draft, set_draft] = useState({
    label: stored_record?.label || slot.default_label,
    lat: stored_record?.lat?.toString() || "",
    lng: stored_record?.lng?.toString() || ""
  });
  const [slot_message, set_slot_message] = useState(null);
  const [is_busy, set_is_busy] = useState(false);
  const [is_sharing, set_is_sharing] = useState(false);

  const update_draft = (field_name) => (event) =>
    set_draft((prev) => ({ ...prev, [field_name]: event.target.value }));

  function fill_from_gps() {
    if (!("geolocation" in navigator)) {
      set_slot_message("GPS tidak tersedia di perangkat ini.");
      return;
    }
    set_slot_message("Mencari posisi GPS…");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        set_draft((prev) => ({
          ...prev,
          lat: position.coords.latitude.toFixed(5),
          lng: position.coords.longitude.toFixed(5)
        }));
        set_slot_message(null);
      },
      () => set_slot_message("Izin GPS ditolak atau sinyal GPS lemah."),
      { enableHighAccuracy: true, timeout: 20000 }
    );
  }

  async function save_and_check() {
    const lat = Number(draft.lat);
    const lng = Number(draft.lng);
    if (!draft.lat || !draft.lng || !is_valid_coordinate(lat, lng)) {
      set_slot_message("Koordinat tidak valid. Contoh: -7.54200 dan 110.44600");
      return;
    }
    set_is_busy(true);
    const record = {
      slot_id: slot.slot_id,
      lat,
      lng,
      label: clean_label(draft.label, slot.default_label),
      last_risk_summary: stored_record?.last_risk_summary || null
    };
    try {
      const risk = await api_get(`/api/location-risk?lat=${lat}&lng=${lng}`, {
        allow_mock_fallback: false
      });
      const hazard_lines = describe_official_hazard(risk.official_hazard);
      record.last_risk_summary = {
        text: hazard_lines.join(" · ") || "Tidak tercatat di zona bahaya resmi PVMBG",
        checked_at_iso: new Date().toISOString()
      };
      set_slot_message(null);
    } catch {
      set_slot_message("Lokasi disimpan, tapi status bahaya belum bisa dicek (tidak ada sinyal/server).");
    }
    try {
      await save_family_location(record);
      on_saved();
    } catch {
      set_slot_message("Penyimpanan lokal tidak tersedia di browser ini.");
    }
    set_is_busy(false);
  }

  return (
    <li className="rounded border border-slate-300 p-3">
      <input value={draft.label} onChange={update_draft("label")} maxLength={60} className={`${INPUT_CLASS} font-bold`} aria-label="Nama titik" />
      <div className="mt-2 grid grid-cols-2 gap-2">
        <input value={draft.lat} onChange={update_draft("lat")} inputMode="decimal" placeholder="Lintang (lat)" className={INPUT_CLASS} aria-label="Lintang" />
        <input value={draft.lng} onChange={update_draft("lng")} inputMode="decimal" placeholder="Bujur (lng)" className={INPUT_CLASS} aria-label="Bujur" />
      </div>

      {stored_record?.last_risk_summary && (
        <p className="mt-2 rounded bg-slate-100 p-2 text-xs">
          <span className="font-bold">Status resmi PVMBG: </span>
          {stored_record.last_risk_summary.text}
          <span className="block text-slate-500">
            Dicek {new Date(stored_record.last_risk_summary.checked_at_iso).toLocaleString("id-ID")}
          </span>
        </p>
      )}
      {slot_message && <p className="mt-2 text-xs font-semibold text-amber-800">{slot_message}</p>}

      <div className="mt-2 flex flex-wrap gap-2">
        <button type="button" onClick={fill_from_gps} className={SMALL_BUTTON}>Pakai GPS Saya</button>
        <button type="button" onClick={save_and_check} disabled={is_busy} className={SMALL_BUTTON}>
          {is_busy ? "Menyimpan…" : "Simpan & Cek Bahaya"}
        </button>
        <button type="button" onClick={() => set_is_sharing((prev) => !prev)} disabled={!stored_record} className={SMALL_BUTTON}>
          {is_sharing ? "Tutup Tautan" : "Tautan Siaga / QR"}
        </button>
      </div>
      {is_sharing && stored_record && <FamilyLinkShare location_record={stored_record} />}
    </li>
  );
}

export default function FamilyTrackerCard() {
  const [location_records, set_location_records] = useState([]);
  // Editor di-mount ulang setiap data dimuat dari luar editor (awal & dari tautan orang tua).
  const [editor_generation, set_editor_generation] = useState(0);
  const [family_link, set_family_link] = useState(() => parse_family_link(window.location.search));

  const reload_locations = useCallback(async () => {
    set_location_records(await list_family_locations());
  }, []);

  const reload_and_remount = useCallback(async () => {
    await reload_locations();
    set_editor_generation((prev) => prev + 1);
  }, [reload_locations]);

  useEffect(() => {
    reload_and_remount();
  }, [reload_and_remount]);

  return (
    <div className="rounded-lg border border-slate-300 bg-white p-4">
      <h2 className="text-base font-bold text-slate-900">Pantau 3 Titik Keluarga</h2>
      <p className="text-xs text-slate-600">Tersimpan di HP ini saja. Bagikan tautan agar orang tua bisa menyimpan panduan rumahnya.</p>
      <ul className="mt-3 space-y-3">
        {FAMILY_SLOTS.map((slot) => {
          const stored_record = location_records.find((record) => record.slot_id === slot.slot_id);
          return (
            <FamilySlotEditor
              key={`${slot.slot_id}_${editor_generation}`}
              slot={slot}
              stored_record={stored_record}
              on_saved={reload_locations}
            />
          );
        })}
      </ul>

      {family_link && (
        <FamilyLinkWelcome
          family_link={family_link}
          on_close={() => {
            set_family_link(null);
            reload_and_remount();
          }}
        />
      )}
    </div>
  );
}
