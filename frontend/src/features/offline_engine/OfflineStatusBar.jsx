import { useState } from "react";
import { use_wifi_auto_sync } from "./use_wifi_auto_sync.js";
import { use_forum_outbox } from "./use_forum_outbox.js";
import { MAX_PACK_SIZE_BYTES } from "./offline_db.js";

export default function OfflineStatusBar() {
  const [is_drawer_open, set_is_drawer_open] = useState(false);

  const {
    latest_pack,
    network_profile,
    is_online,
    is_auto_sync_enabled,
    is_syncing,
    is_stale,
    freshness_status_text,
    last_sync_message,
    toggle_auto_sync,
    run_wifi_sync_check
  } = use_wifi_auto_sync();

  const {
    pending_count,
    outbox_items,
    is_syncing_outbox,
    sync_outbox_now,
    submit_forum_post
  } = use_forum_outbox();

  const [test_outbox_feedback, set_test_outbox_feedback] = useState("");

  let badge_style =
    "border-slate-400 bg-slate-100 text-slate-900 hover:bg-slate-200";
  if (latest_pack) {
    if (!is_online) {
      badge_style =
        "border-amber-700 bg-amber-100 text-amber-950 hover:bg-amber-200";
    } else if (is_stale) {
      badge_style =
        "border-orange-700 bg-orange-100 text-orange-950 hover:bg-orange-200";
    } else {
      badge_style =
        "border-emerald-700 bg-emerald-50 text-emerald-950 hover:bg-emerald-100";
    }
  }

  const size_kb = latest_pack?.size_bytes
    ? (latest_pack.size_bytes / 1024).toFixed(1)
    : "0.0";
  const max_mb = (MAX_PACK_SIZE_BYTES / (1024 * 1024)).toFixed(0);

  const handle_queue_sample_outbox = async () => {
    try {
      const result = await submit_forum_post("inc_demo_merapi", {
        category: "safe",
        reporter_name: "Warga Siaga",
        person_name: "Keluarga Inti",
        location_note: latest_pack?.label || "Lereng Merapi",
        vulnerable_tags: [],
        message: "Kami sudah bersiaga mengikuti rute titik aman terdekat.",
        contact_hint: "Posko RT setempat"
      });
      set_test_outbox_feedback(
        result.status === "synced"
          ? "Laporan contoh langsung terkirim ke backend."
          : "Tersimpan di Offline Outbox (IndexedDB) — akan terkirim otomatis saat sinyal/Wi-Fi kembali."
      );
    } catch (error) {
      set_test_outbox_feedback(`Gagal antre: ${error.message}`);
    }
  };

  return (
    <div className="relative inline-block">
      <div className="flex flex-wrap items-center gap-1.5">
        <button
          type="button"
          onClick={() => set_is_drawer_open((prev) => !prev)}
          className={`inline-flex items-center gap-1.5 rounded border px-2.5 py-1 text-left text-xs font-semibold transition-colors ${badge_style}`}
          aria-expanded={is_drawer_open}
          title="Klik untuk pengaturan Auto-Update Wi-Fi & status Paket Offline (08/GEO MESH)"
        >
          <span
            className={`inline-block h-2 w-2 rounded-full ${
              !is_online
                ? "bg-amber-600"
                : latest_pack
                  ? "bg-emerald-600"
                  : "bg-slate-500"
            }`}
          />
          <span>{freshness_status_text}</span>
        </button>

        {pending_count > 0 && (
          <button
            type="button"
            onClick={() => set_is_drawer_open(true)}
            className="rounded border border-amber-700 bg-amber-50 px-2 py-1 text-xs font-bold text-amber-950"
          >
            Outbox: {pending_count} tertunda
          </button>
        )}
      </div>

      {is_drawer_open && (
        <div className="absolute left-0 top-full z-[1100] mt-2 w-80 max-w-[92vw] rounded-lg border border-slate-300 bg-white p-3 text-xs text-slate-900 shadow-lg">
          <div className="flex items-center justify-between border-b border-slate-200 pb-2">
            <span className="font-bold text-slate-900">
              Status Engine Offline (08/GEO MESH)
            </span>
            <button
              type="button"
              onClick={() => set_is_drawer_open(false)}
              className="rounded border border-slate-300 px-1.5 py-0.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-100"
            >
              Tutup
            </button>
          </div>

          <div className="mt-2 space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-600">Status Jaringan:</span>
              <strong className={is_online ? "text-emerald-800" : "text-amber-800"}>
                {is_online
                  ? `Online (${network_profile.connection_type})`
                  : "Offline / Airplane Mode"}
              </strong>
            </div>

            <div className="flex justify-between">
              <span className="text-slate-600">Mode Hemat Data:</span>
              <strong>{network_profile.save_data ? "Aktif (Tunda Auto-Sync)" : "Tidak"}</strong>
            </div>

            {latest_pack ? (
              <div className="rounded border border-slate-200 bg-slate-50 p-2">
                <div className="font-bold text-slate-900">{latest_pack.label}</div>
                <div className="mt-0.5 text-[11px] text-slate-700">
                  Ukuran: <strong>{size_kb} KB</strong> / batas {max_mb} MB (tanpa tile WMS)
                </div>
                <div className="text-[11px] text-slate-600">
                  Hash: <code>{latest_pack.pack_hash}</code> | TTL:{" "}
                  {Math.round((latest_pack.ttl_seconds || 7200) / 3600)} jam
                </div>
                <div className="text-[11px] text-slate-600">
                  Titik Evakuasi Tersimpan:{" "}
                  <strong>{latest_pack.evacuation_points?.length || 0} titik</strong>
                </div>
              </div>
            ) : (
              <p className="rounded border border-slate-200 bg-slate-50 p-2 text-slate-700">
                Belum ada paket offline tersimpan. Gunakan tombol{" "}
                <strong>Amankan Wilayah Ini (Offline)</strong> di panel peta.
              </p>
            )}

            <label className="mt-2 flex cursor-pointer items-center justify-between rounded border border-slate-200 px-2 py-1.5">
              <span className="font-semibold text-slate-800">
                Auto-Update Saat Ada Wi-Fi
              </span>
              <input
                type="checkbox"
                checked={is_auto_sync_enabled}
                onChange={(event) => toggle_auto_sync(event.target.checked)}
                className="h-4 w-4 accent-slate-900"
              />
            </label>

            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                disabled={!is_online || is_syncing || !latest_pack}
                onClick={() => run_wifi_sync_check({ force_manual: true })}
                className="flex-1 rounded bg-slate-900 px-2.5 py-1.5 font-semibold text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:text-slate-600"
              >
                {is_syncing ? "Menyinkronkan..." : "Perbarui Paket Sekarang"}
              </button>
              <button
                type="button"
                disabled={!is_online || is_syncing_outbox || pending_count === 0}
                onClick={sync_outbox_now}
                className="rounded border border-slate-400 bg-white px-2.5 py-1.5 font-semibold text-slate-900 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {is_syncing_outbox ? "Kirim..." : `Sync Outbox (${pending_count})`}
              </button>
            </div>

            {last_sync_message && (
              <p className="text-[11px] text-slate-700">{last_sync_message}</p>
            )}

            <div className="border-t border-slate-200 pt-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-slate-800">
                  Antrean Outbox Forum ({outbox_items.length})
                </span>
                <button
                  type="button"
                  onClick={handle_queue_sample_outbox}
                  className="text-[11px] font-semibold text-blue-800 underline hover:text-blue-950"
                >
                  + Uji Antre Kabar
                </button>
              </div>
              {test_outbox_feedback && (
                <p className="mt-1 text-[11px] text-slate-700">{test_outbox_feedback}</p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
