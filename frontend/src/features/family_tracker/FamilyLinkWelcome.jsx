import { useState } from "react";
import { clear_family_link_params, save_location_with_pack } from "./family_link.js";

// Layar penyambut untuk orang tua: satu tombol besar, tanpa login.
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

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-6 overflow-y-auto bg-white p-6 text-center text-slate-900">
      <p className="text-lg font-semibold">Anak Anda membagikan panduan darurat untuk:</p>
      <p className="text-3xl font-extrabold">{family_link.label}</p>

      {save_status === "idle" || save_status === "saving" ? (
        <button
          type="button"
          onClick={handle_save}
          disabled={save_status === "saving"}
          className="w-full max-w-md rounded-2xl bg-red-700 px-6 py-8 text-2xl font-extrabold leading-snug text-white disabled:opacity-60"
        >
          {save_status === "saving"
            ? "Menyimpan…"
            : "Simpan Panduan Darurat Rumah Kita (Bisa Tanpa Sinyal)"}
        </button>
      ) : (
        <div className="w-full max-w-md space-y-4">
          <p
            className={`rounded-xl p-4 text-xl font-bold ${
              save_status === "saved_full" ? "bg-emerald-100 text-emerald-900" : "bg-amber-100 text-amber-900"
            }`}
          >
            {save_status === "saved_full" && "Tersimpan! Panduan darurat bisa dibuka walau tanpa sinyal."}
            {save_status === "saved_location_only" &&
              "Lokasi rumah tersimpan. Panduan lengkap akan diunduh saat ada sinyal."}
            {save_status === "failed" && "Gagal menyimpan di HP ini. Coba lagi atau minta bantuan keluarga."}
          </p>
          <button
            type="button"
            onClick={handle_close}
            className="w-full rounded-2xl bg-slate-900 px-6 py-5 text-xl font-bold text-white"
          >
            Buka Aplikasi
          </button>
        </div>
      )}
    </div>
  );
}
