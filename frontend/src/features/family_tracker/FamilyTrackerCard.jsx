import { useCallback, useEffect, useRef, useState } from "react";
import { api_get } from "../../shared_api_client.js";
import { describe_official_hazard } from "../../shared_ui/pack_summary.js";
import { is_valid_coordinate } from "../../shared_ui/geo_math.js";
import CopyButton from "../../shared_ui/CopyButton.jsx";
import { FamilyBeaconIcon } from "../../shared_ui/design_system/index.js";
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

const QUICK_CITY_DIRECTORY = [
  { label: "Cangkringan, Sleman", lat: -7.542, lng: 110.446 },
  { label: "Pronojiwo, Lumajang", lat: -8.209, lng: 112.948 },
  { label: "Kota Padang", lat: -0.949, lng: 100.354 },
  { label: "Lembang, Bandung Barat", lat: -6.812, lng: 107.617 }
];

function FamilyLinkShare({ location_record }) {
  const canvas_ref = useRef(null);
  const family_link = build_family_link(location_record);

  useEffect(() => {
    if (canvas_ref.current) draw_qr_on_canvas(canvas_ref.current, family_link, 4);
  }, [family_link]);

  return (
    <div className="mt-3 space-y-2 rounded-2xl border border-dashed border-[#C5BA9F] bg-[#F4EFE4] p-3">
      <p className="break-all font-mono text-[11px] text-[#59564F]">{family_link}</p>
      <CopyButton
        text={family_link}
        label="Salin Tautan"
        class_name="genting-btn-tactile rounded-full border border-[#DFD7C8] bg-[#FCF9F2] px-3 py-1.5 text-xs font-semibold text-[#141413] hover:bg-[#EAE2D3]"
      />
      <canvas
        ref={canvas_ref}
        className="h-auto w-36 rounded-xl border border-[#DFD7C8] bg-[#FFFFFF] p-1"
        aria-label="QR tautan siaga keluarga"
      />
    </div>
  );
}

function FamilySlotItem({ slot, stored_record, on_saved }) {
  const [is_editing, set_is_editing] = useState(false);
  const [is_sharing, set_is_sharing] = useState(false);

  const [draft, set_draft] = useState({
    label: stored_record?.label || slot.default_label,
    lat: stored_record?.lat?.toString() || "",
    lng: stored_record?.lng?.toString() || ""
  });
  const [address_query, set_address_query] = useState("");
  const [address_results, set_address_results] = useState([]);
  const [is_searching_addr, set_is_searching_addr] = useState(false);
  const [slot_message, set_slot_message] = useState(null);
  const [is_busy, set_is_busy] = useState(false);

  const update_draft = (field_name) => (event) =>
    set_draft((prev) => ({ ...prev, [field_name]: event.target.value }));

  async function handle_search_address() {
    const trimmed = address_query.trim();
    if (trimmed.length < 3) {
      set_slot_message("Masukkan minimal 3 huruf nama desa atau kota.");
      return;
    }
    set_is_searching_addr(true);
    set_slot_message(null);
    try {
      const response = await api_get(
        `/api/geo/search?q=${encodeURIComponent(trimmed)}`,
        { allow_mock_fallback: false }
      );
      const list = Array.isArray(response)
        ? response
        : Array.isArray(response?.results)
          ? response.results
          : [];
      if (list.length > 0) {
        set_address_results(
          list.slice(0, 4).map((item) => ({
            label: item.label || item.display_name || trimmed,
            lat: Number(item.lat),
            lng: Number(item.lng ?? item.lon)
          }))
        );
      } else {
        const local_hits = QUICK_CITY_DIRECTORY.filter((item) =>
          item.label.toLowerCase().includes(trimmed.toLowerCase())
        );
        set_address_results(local_hits.length > 0 ? local_hits : QUICK_CITY_DIRECTORY.slice(0, 3));
      }
    } catch {
      const local_hits = QUICK_CITY_DIRECTORY.filter((item) =>
        item.label.toLowerCase().includes(trimmed.toLowerCase())
      );
      set_address_results(local_hits.length > 0 ? local_hits : QUICK_CITY_DIRECTORY.slice(0, 3));
    } finally {
      set_is_searching_addr(false);
    }
  }

  function fill_from_gps() {
    if (!("geolocation" in navigator)) {
      set_slot_message("GPS tidak tersedia di perangkat ini.");
      return;
    }
    set_slot_message("Mencari lokasi GPS...");
    navigator.geolocation.getCurrentPosition(
      (position) => {
        set_draft((prev) => ({
          ...prev,
          lat: position.coords.latitude.toFixed(5),
          lng: position.coords.longitude.toFixed(5)
        }));
        set_slot_message("Lokasi GPS siap disimpan.");
      },
      () => set_slot_message("Izin GPS ditolak atau sinyal lemah."),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  }

  async function save_and_check() {
    const lat = Number(draft.lat);
    const lng = Number(draft.lng);
    if (!draft.lat || !draft.lng || !is_valid_coordinate(lat, lng)) {
      set_slot_message("Pilih alamat, gunakan GPS, atau isi koordinat yang valid.");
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
        text: hazard_lines.join(" · ") || "Zona risiko rendah",
        checked_at_iso: new Date().toISOString()
      };
      set_slot_message(null);
    } catch {
      set_slot_message("Lokasi disimpan (cek status butuh koneksi).");
    }
    try {
      await save_family_location(record);
      set_is_editing(false);
      on_saved();
    } catch {
      set_slot_message("Penyimpanan browser tidak tersedia.");
    }
    set_is_busy(false);
  }

  const display_title = stored_record?.label || slot.default_label;
  const status_text = stored_record
    ? stored_record.last_risk_summary?.text || "Lokasi tersimpan"
    : "Belum diatur";

  return (
    <li className="rounded-2xl border border-[#DFD7C8] bg-[#F6F1E7] p-3.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className={`h-2 w-2 shrink-0 rounded-full ${
                stored_record ? "bg-[#15803D]" : "bg-[#C5BA9F]"
              }`}
            />
            <span className="truncate text-sm font-semibold text-[#141413]">
              {display_title}
            </span>
          </div>
          <p className="mt-1 pl-4 text-xs text-[#59564F]">{status_text}</p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {stored_record ? (
            <button
              type="button"
              onClick={() => set_is_sharing((prev) => !prev)}
              className="genting-btn-tactile inline-flex min-h-[40px] items-center justify-center rounded-full border border-[#DFD7C8] bg-[#FCF9F2] px-3 text-xs font-semibold text-[#141413] hover:bg-[#EAE2D3]"
            >
              {is_sharing ? "Tutup QR" : "QR"}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              set_is_editing((prev) => !prev);
              set_slot_message(null);
            }}
            className={`genting-btn-tactile inline-flex min-h-[40px] items-center justify-center rounded-full border px-3.5 text-xs font-semibold ${
              stored_record
                ? "border-[#DFD7C8] bg-[#FCF9F2] text-[#141413] hover:bg-[#EAE2D3]"
                : "border-[#141413] bg-[#141413] text-[#FFFFFF] hover:bg-[#2A2926]"
            }`}
          >
            {is_editing ? "Tutup" : stored_record ? "Ubah" : "+ Atur Lokasi"}
          </button>
        </div>
      </div>

      {is_editing && (
        <div className="mt-3 space-y-2.5 border-t border-[#DFD7C8] pt-3 text-xs">
          <div>
            <label className="mb-1 block font-medium text-[#59564F]">
              Nama Lokasi
            </label>
            <input
              value={draft.label}
              onChange={update_draft("label")}
              maxLength={60}
              className="min-h-[44px] w-full rounded-2xl border border-[#DFD7C8] bg-[#F3EEE3] px-3 py-2 text-sm font-medium text-[#141413] focus:border-[#141413] focus:bg-[#FCF9F2] focus:outline-none"
              aria-label="Nama titik"
            />
          </div>

          <div>
            <label className="mb-1 block font-medium text-[#59564F]">
              Cari Alamat atau Gunakan GPS
            </label>
            <div className="flex gap-1.5">
              <input
                type="text"
                value={address_query}
                onChange={(event) => set_address_query(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    event.preventDefault();
                    handle_search_address();
                  }
                }}
                placeholder="Ketik nama desa / kota..."
                className="min-h-[44px] min-w-0 flex-1 rounded-2xl border border-[#DFD7C8] bg-[#F3EEE3] px-3 py-2 text-sm text-[#141413] focus:border-[#141413] focus:bg-[#FCF9F2] focus:outline-none"
              />
              <button
                type="button"
                onClick={handle_search_address}
                disabled={is_searching_addr}
                className="genting-btn-tactile inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#DFD7C8] bg-[#FCF9F2] px-3.5 text-sm font-semibold text-[#141413] hover:bg-[#EAE2D3]"
              >
                {is_searching_addr ? "..." : "Cari"}
              </button>
              <button
                type="button"
                onClick={fill_from_gps}
                className="genting-btn-tactile inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#DFD7C8] bg-[#FCF9F2] px-3.5 text-sm font-semibold text-[#141413] hover:bg-[#EAE2D3]"
              >
                GPS
              </button>
            </div>
          </div>

          {address_results.length > 0 && (
            <ul className="divide-y divide-[#DFD7C8] overflow-hidden rounded-2xl border border-[#DFD7C8] bg-[#FCF9F2]">
              {address_results.map((item, idx) => (
                <li key={`${item.lat}_${item.lng}_${idx}`}>
                  <button
                    type="button"
                    onClick={() => {
                      set_draft((prev) => ({
                        ...prev,
                        label: prev.label === slot.default_label ? item.label : prev.label,
                        lat: item.lat.toFixed(5),
                        lng: item.lng.toFixed(5)
                      }));
                      set_address_results([]);
                      set_slot_message(`Titik dipilih: ${item.label}`);
                    }}
                    className="min-h-[44px] w-full px-3 py-2 text-left text-sm text-[#141413] hover:bg-[#F4EFE4]"
                  >
                    {item.label}
                  </button>
                </li>
              ))}
            </ul>
          )}

          <details className="text-[11px] text-[#59564F]">
            <summary className="cursor-pointer select-none font-medium hover:text-[#141413]">
              Isi koordinat manual
            </summary>
            <div className="mt-2 grid grid-cols-2 gap-2">
              <input
                value={draft.lat}
                onChange={update_draft("lat")}
                inputMode="decimal"
                placeholder="Lintang"
                className="genting-tabular min-h-[44px] w-full rounded-2xl border border-[#DFD7C8] bg-[#F3EEE3] px-3 py-2 font-mono text-sm text-[#141413]"
                aria-label="Lintang"
              />
              <input
                value={draft.lng}
                onChange={update_draft("lng")}
                inputMode="decimal"
                placeholder="Bujur"
                className="genting-tabular min-h-[44px] w-full rounded-2xl border border-[#DFD7C8] bg-[#F3EEE3] px-3 py-2 font-mono text-sm text-[#141413]"
                aria-label="Bujur"
              />
            </div>
          </details>

          {slot_message ? (
            <p className="text-xs font-medium text-[#B45309]">{slot_message}</p>
          ) : null}

          <div className="flex items-center gap-2 pt-1">
            <button
              type="button"
              onClick={save_and_check}
              disabled={is_busy}
              className="genting-btn-tactile inline-flex min-h-[44px] items-center justify-center rounded-full bg-[#15803D] px-5 text-sm font-semibold text-[#FFFFFF] hover:bg-[#116932] disabled:opacity-50"
            >
              {is_busy ? "Menyimpan..." : "Simpan Lokasi"}
            </button>
            <button
              type="button"
              onClick={() => {
                set_is_editing(false);
                set_slot_message(null);
              }}
              className="genting-btn-tactile inline-flex min-h-[44px] items-center justify-center rounded-full border border-[#E4E0D6] bg-[#FFFFFF] px-4 text-sm font-semibold text-[#59564F] hover:bg-[#FAF8F4]"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      {is_sharing && stored_record ? (
        <FamilyLinkShare location_record={stored_record} />
      ) : null}
    </li>
  );
}

export default function FamilyTrackerCard() {
  const [location_records, set_location_records] = useState([]);
  const [editor_generation, set_editor_generation] = useState(0);
  const [family_link, set_family_link] = useState(() =>
    parse_family_link(window.location.search)
  );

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
    <section className="genting-surface-card rounded-3xl p-5 sm:p-6">
      <div className="flex items-center gap-2">
        <FamilyBeaconIcon size={18} className="text-[#141413]" />
        <h2 className="text-base font-bold text-[#141413]">Titik Keluarga</h2>
      </div>
      <p className="mt-1 text-xs text-[#59564F]">
        Pantau 3 lokasi penting dan bagikan tautan siaga ke keluarga.
      </p>

      <ul className="mt-4 space-y-2.5">
        {FAMILY_SLOTS.map((slot) => {
          const stored_record = location_records.find(
            (record) => record.slot_id === slot.slot_id
          );
          return (
            <FamilySlotItem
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
    </section>
  );
}
