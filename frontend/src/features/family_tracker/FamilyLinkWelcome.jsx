import { useState } from "react";
import { createPortal } from "react-dom";
import { FamilyBeaconIcon, OfflineShieldIcon } from "../../shared_ui/design_system/index.js";
import { INK_BUTTON } from "../../shared_ui/ui_classes.js";
import { clear_family_link_params, save_location_with_pack } from "./family_link.js";

const RESULT_DISPLAY = {
  saved_full: {
    rail: "border-l-[#15803D]",
    text: "Tersimpan! Panduan darurat bisa dibuka walau tanpa sinyal."
  },
  saved_location_only: {
    rail: "border-l-[#B45309]",
    text: "Lokasi rumah tersimpan. Panduan lengkap akan diunduh saat ada sinyal."
  },
  failed: {
    rail: "border-l-[#C81E1E]",
    text: "Gagal menyimpan di HP ini. Coba lagi atau minta bantuan keluarga."
  }
};

// Layar penyambut untuk orang tua: huruf besar, satu tombol besar, tanpa login.
export default function FamilyLinkWelcome({ family_link, on_close }) {
  const [save_status, set_save_status] = useState("idle");

  async function handle_save() {
    set_save_status("saving");
    try {
      const has_pack = await save_location_with_pack({ slot_id: "parents_home", ...family_link });
      set_save_status(has_pack ? "saved_full" : "saved_location_only");
    } catch {
      set_save_status("failed");
    }
  }

  function handle_close() {
    clear_family_link_params();
    on_close();
  }

  const result_display = RESULT_DISPLAY[save_status];

  // Dirender langsung ke body: panel tab memakai animasi transform yang
  // membuat posisi fixed terkurung di dalam panel, bukan menutupi layar.
  return createPortal(
    <div className="fixed inset-0 z-[60] overflow-y-auto bg-[#F7F7F5] text-[#141413]">
      <div className="mx-auto flex min-h-full max-w-lg flex-col justify-center gap-8 px-6 py-10 text-center">
        <div className="space-y-3">
          <span className="mx-auto inline-flex h-16 w-16 items-center justify-center rounded-2xl border border-[#E6E5E0] bg-[#FFFFFF]">
            <FamilyBeaconIcon size={36} />
          </span>
          <p className="text-xl text-[#5C5C57]">Keluarga Anda membagikan panduan darurat untuk:</p>
          <p className="text-4xl font-bold leading-tight tracking-tight">{family_link.label}</p>
        </div>

        {result_display ? (
          <div className="space-y-4">
            <p
              role="status"
              className={`rounded-xl border border-[#E6E5E0] border-l-4 bg-[#FFFFFF] p-5 text-left text-xl font-semibold leading-snug ${result_display.rail}`}
            >
              {result_display.text}
            </p>
            <button type="button" onClick={handle_close} className={`${INK_BUTTON} min-h-[64px] w-full text-xl`}>
              Buka Aplikasi
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={handle_save}
            disabled={save_status === "saving"}
            className="genting-btn-tactile flex min-h-[96px] w-full items-center justify-center gap-4 rounded-2xl bg-[#15803D] px-6 py-6 text-left text-2xl font-bold leading-snug text-[#FFFFFF] hover:bg-[#116932] disabled:opacity-60"
          >
            <OfflineShieldIcon size={40} />
            <span>
              {save_status === "saving"
                ? "Menyimpan…"
                : "Simpan Panduan Darurat Rumah Kita (Bisa Tanpa Sinyal)"}
            </span>
          </button>
        )}

        <p className="text-base text-[#5C5C57]">Tidak perlu daftar atau login.</p>
      </div>
    </div>,
    document.body
  );
}
