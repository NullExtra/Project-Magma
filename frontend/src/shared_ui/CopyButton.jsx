import { useState } from "react";
import { copy_text } from "./copy_text.js";

export default function CopyButton({ text, label = "Salin", class_name = "" }) {
  const [copy_status, set_copy_status] = useState("idle");

  async function handle_copy() {
    const is_copied = await copy_text(text);
    set_copy_status(is_copied ? "copied" : "failed");
    setTimeout(() => set_copy_status("idle"), 2500);
  }

  return (
    <button type="button" onClick={handle_copy} className={class_name}>
      {copy_status === "copied" ? "Tersalin!" : copy_status === "failed" ? "Gagal menyalin" : label}
    </button>
  );
}
