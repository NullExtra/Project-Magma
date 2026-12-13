// Kelas gaya bersama area Posko, Sebar Warga & Analitik (selaras bahasa pil & kartu membulat GENTING).

const BUTTON_BASE =
  "genting-btn-tactile inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50";

export const INK_BUTTON = `${BUTTON_BASE} border-[#141413] bg-[#141413] text-[#FFFFFF] hover:bg-[#2A2926]`;

export const OUTLINE_BUTTON = `${BUTTON_BASE} border-[#D6D1C6] bg-[#FFFFFF] text-[#141413] hover:border-[#9E9585] hover:bg-[#FAF8F4]`;

export const CHIP_BASE =
  "genting-btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold";

export const CHIP_ACTIVE = `${CHIP_BASE} border-[#141413] bg-[#141413] text-[#FFFFFF]`;

export const CHIP_IDLE = `${CHIP_BASE} border-[#E4E0D6] bg-[#FFFFFF] text-[#59564F] hover:border-[#CBC4B5] hover:bg-[#FAF8F4] hover:text-[#141413]`;

export const INPUT_FIELD =
  "mt-1 w-full rounded-2xl border border-[#E4E0D6] bg-[#FAF8F4] px-3.5 py-2.5 text-base text-[#141413] focus:border-[#141413] focus:bg-[#FFFFFF] focus:outline-none";

// Pesan status: kartu putih membulat + rel kiri 3px sesuai makna (tanpa latar pastel).
export const NOTICE_TONE = {
  error: "border-l-[#C81E1E] text-[#C81E1E]",
  queued: "border-l-[#B45309] text-[#B45309]",
  ok: "border-l-[#15803D] text-[#15803D]"
};

export const NOTICE_BASE =
  "rounded-2xl border border-[#E4E0D6] border-l-[3px] bg-[#FFFFFF] px-4 py-3 text-sm font-semibold";
