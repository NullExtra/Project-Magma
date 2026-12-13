// Kelas gaya bersama area Posko, Sebar Warga & Analitik (selaras bahasa pil & kartu membulat GENTING).

const BUTTON_BASE =
  "genting-btn-tactile inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-5 py-2.5 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50";

export const INK_BUTTON = `${BUTTON_BASE} border-[#141413] bg-[#141413] text-[#FFFFFF] hover:bg-[#2A2926]`;

export const OUTLINE_BUTTON = `${BUTTON_BASE} border-[#D6CEBE] bg-[#FCF9F2] text-[#141413] hover:border-[#ABA08B] hover:bg-[#F4EFE4]`;

export const CHIP_BASE =
  "genting-btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-full border px-4 py-1.5 text-sm font-semibold";

export const CHIP_ACTIVE = `${CHIP_BASE} border-[#141413] bg-[#141413] text-[#FFFFFF]`;

export const CHIP_IDLE = `${CHIP_BASE} border-[#DDD5C5] bg-[#FCF9F2] text-[#59564F] hover:border-[#C5BA9F] hover:bg-[#F4EFE4] hover:text-[#141413]`;

export const INPUT_FIELD =
  "mt-1 w-full rounded-2xl border border-[#DDD5C5] bg-[#F3EEE3] px-3.5 py-2.5 text-base text-[#141413] focus:border-[#141413] focus:bg-[#FCF9F2] focus:outline-none";

// Pesan status: kartu editorial bertepi penuh sesuai makna (tanpa border-l membengkok).
export const NOTICE_TONE = {
  error: "border-[#E3B4B4] bg-[#FCF2F2] text-[#9E1C1C]",
  queued: "border-[#E6CEAA] bg-[#FAF3E6] text-[#92400E]",
  ok: "border-[#B8DBC4] bg-[#EFF7F2] text-[#14532D]"
};

export const NOTICE_BASE = "rounded-2xl border px-4 py-3 text-sm font-semibold";
