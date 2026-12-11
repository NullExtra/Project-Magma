// Salin teks ke clipboard. Clipboard API hanya ada di konteks aman (https/localhost),
// jadi saat dibuka lewat http di jaringan lokal dipakai cara lama execCommand.
export async function copy_text(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    const text_area = document.createElement("textarea");
    text_area.value = text;
    text_area.setAttribute("readonly", "");
    text_area.style.position = "fixed";
    text_area.style.opacity = "0";
    document.body.appendChild(text_area);
    text_area.select();
    const is_copied = document.execCommand("copy");
    document.body.removeChild(text_area);
    return is_copied;
  }
}

export function create_client_temp_id() {
  if (globalThis.crypto?.randomUUID) return `offline_${crypto.randomUUID()}`;
  return `offline_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}
