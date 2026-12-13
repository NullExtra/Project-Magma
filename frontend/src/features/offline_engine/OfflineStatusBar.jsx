import { useState } from "react";
import { use_wifi_auto_sync } from "./use_wifi_auto_sync.js";
import { use_forum_outbox } from "./use_forum_outbox.js";
import { MAX_PACK_SIZE_BYTES } from "./offline_db.js";
import {
  OfflineShieldIcon,
  WifiSyncIcon
} from "../../shared_ui/design_system/index.js";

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

  let pill_label = "Belum Disimpan";
  let icon_color = "text-[#59564F]";
  let use_wifi_icon = false;

  if (is_syncing) {
    pill_label = "Memperbarui...";
    icon_color = "text-[#141413]";
    use_wifi_icon = true;
  } else if (latest_pack) {
    if (!is_online) {
      pill_label = "Mode Offline";
      icon_color = "text-[#B45309]";
    } else if (is_stale) {
      pill_label = "Perlu Pembaruan";
      icon_color = "text-[#B45309]";
      use_wifi_icon = true;
    } else {
      pill_label = "Siap Offline";
      icon_color = "text-[#15803D]";
    }
  } else if (!is_online) {
    pill_label = "Tanpa Sinyal";
    icon_color = "text-[#B45309]";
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
          ? "Kabar contoh langsung terkirim."
          : "Masuk antrean kirim saat sinyal kembali."
      );
    } catch (error) {
      set_test_outbox_feedback(`Gagal mengantre: ${error.message}`);
    }
  };

  return (
    <div className="relative inline-block min-w-0">
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => set_is_drawer_open((prev) => !prev)}
          aria-expanded={is_drawer_open}
          title={freshness_status_text}
          className="genting-btn-tactile inline-flex h-8 max-w-full items-center gap-1.5 rounded-full border border-[#DFD7C8] bg-[#F4EFE4] px-2.5 text-xs font-semibold text-[#141413] hover:bg-[#EAE2D3]"
        >
          {use_wifi_icon ? (
            <WifiSyncIcon size={14} className={`shrink-0 ${icon_color}`} />
          ) : (
            <OfflineShieldIcon size={14} className={`shrink-0 ${icon_color}`} />
          )}
          <span className="truncate">{pill_label}</span>
        </button>

        {pending_count > 0 && (
          <button
            type="button"
            onClick={() => set_is_drawer_open(true)}
            className="genting-tabular shrink-0 rounded-full border border-[#B45309] bg-[#FCF9F2] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#B45309]"
          >
            {pending_count} tertunda
          </button>
        )}
      </div>

      {is_drawer_open && (
        <div className="genting-popover-morph fixed inset-x-3 top-[68px] z-[60] rounded-2xl border border-[#DFD7C8] bg-[#FCF9F2] p-4 text-xs text-[#141413] shadow-lg sm:absolute sm:inset-x-auto sm:left-0 sm:top-full sm:mt-2 sm:w-80">
          <div className="flex items-center justify-between border-b border-[#DFD7C8] pb-2.5">
            <span className="inline-flex items-center gap-1.5 font-bold text-[#141413]">
              <OfflineShieldIcon size={15} className={icon_color} />
              <span>Panduan Offline</span>
            </span>
            <button
              type="button"
              onClick={() => set_is_drawer_open(false)}
              className="rounded-full border border-[#DFD7C8] bg-[#F4EFE4] px-2.5 py-0.5 text-[11px] font-semibold text-[#59564F] hover:bg-[#EAE2D3]"
            >
              Tutup
            </button>
          </div>

          <div className="mt-3 space-y-2.5">
            <p className="text-xs leading-relaxed text-[#59564F]">
              {freshness_status_text}
            </p>

            {latest_pack ? (
              <div className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-2.5">
                <div className="font-semibold text-[#141413]">{latest_pack.label}</div>
                <div className="genting-tabular mt-0.5 font-mono text-[11px] text-[#59564F]">
                  {size_kb} KB · {latest_pack.evacuation_points?.length || 0} titik aman
                </div>
              </div>
            ) : (
              <p className="rounded-2xl border border-[#DFD7C8] bg-[#F4EFE4] p-2.5 text-[#59564F]">
                Belum ada panduan tersimpan. Tekan <strong>Amankan Offline</strong> di
                atas peta.
              </p>
            )}

            <label className="flex cursor-pointer items-center justify-between rounded-2xl border border-[#DFD7C8] bg-[#FCF9F2] px-3 py-2">
              <span className="font-medium text-[#141413]">
                Perbarui otomatis via Wi-Fi
              </span>
              <input
                type="checkbox"
                checked={is_auto_sync_enabled}
                onChange={(event) => toggle_auto_sync(event.target.checked)}
                className="h-4 w-4 accent-[#141413]"
              />
            </label>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                disabled={!is_online || is_syncing || !latest_pack}
                onClick={() => run_wifi_sync_check({ force_manual: true })}
                className="genting-btn-tactile flex-1 rounded-full bg-[#141413] px-3 py-2 font-semibold text-[#FFFFFF] hover:bg-[#2E2E2B] disabled:cursor-not-allowed disabled:opacity-45"
              >
                {is_syncing ? "Memperbarui..." : "Perbarui Sekarang"}
              </button>
              {pending_count > 0 && (
                <button
                  type="button"
                  disabled={!is_online || is_syncing_outbox}
                  onClick={sync_outbox_now}
                  className="genting-btn-tactile rounded-full border border-[#DFD7C8] bg-[#FCF9F2] px-3 py-2 font-semibold text-[#141413] hover:bg-[#F4EFE4]"
                >
                  {is_syncing_outbox ? "Mengirim..." : `Kirim (${pending_count})`}
                </button>
              )}
            </div>

            {last_sync_message ? (
              <p className="text-[11px] text-[#59564F]">{last_sync_message}</p>
            ) : null}

            <details className="border-t border-[#DFD7C8] pt-2 text-[11px] text-[#59564F]">
              <summary className="cursor-pointer select-none font-medium text-[#141413]">
                Info Teknis
              </summary>
              <div className="mt-2 space-y-1">
                <div>
                  Jaringan:{" "}
                  <strong className="text-[#141413]">
                    {is_online ? network_profile.connection_type : "Offline"}
                  </strong>
                </div>
                <div>
                  Hemat Data:{" "}
                  <strong>{network_profile.save_data ? "Aktif" : "Tidak"}</strong>
                </div>
                {latest_pack && (
                  <div className="genting-tabular font-mono">
                    Hash: {latest_pack.pack_hash} · Maks {max_mb} MB
                  </div>
                )}
                <div className="flex items-center justify-between pt-1">
                  <span>Antrean kabar: {outbox_items.length}</span>
                  <button
                    type="button"
                    onClick={handle_queue_sample_outbox}
                    className="font-semibold text-[#141413] underline"
                  >
                    + Uji Antre Kabar
                  </button>
                </div>
                {test_outbox_feedback ? (
                  <p className="text-[#141413]">{test_outbox_feedback}</p>
                ) : null}
              </div>
            </details>
          </div>
        </div>
      )}
    </div>
  );
}
