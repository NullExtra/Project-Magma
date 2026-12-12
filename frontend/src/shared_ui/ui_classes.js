// Kelas gaya bersama area Posko, Sebar Warga & Analitik (selaras palet hangat GENTING).

const BUTTON_BASE =
  "genting-btn-tactile inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50";

export const INK_BUTTON = `${BUTTON_BASE} border-[#161513] bg-[#161513] text-[#FFFFFF] hover:bg-[#2C2A26]`;

export const OUTLINE_BUTTON = `${BUTTON_BASE} border-[#CCC5B7] bg-[#FFFFFF] text-[#161513] hover:border-[#9E9585] hover:bg-[#FAF8F3]`;

export const CHIP_BASE =
  "genting-btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold";

export const CHIP_ACTIVE = `${CHIP_BASE} border-[#161513] bg-[#161513] text-[#FFFFFF]`;

export const CHIP_IDLE = `${CHIP_BASE} border-[#E2DDD2] bg-[#FFFFFF] text-[#59564F] hover:border-[#CCC5B7] hover:bg-[#FAF8F3] hover:text-[#161513]`;

export const INPUT_FIELD =
  "mt-1 w-full rounded-lg border border-[#E2DDD2] bg-[#FAF8F3] px-3 py-2 text-base text-[#161513] focus:border-[#161513] focus:bg-[#FFFFFF] focus:outline-none";

// Pesan status: kartu putih + rel kiri 3px sesuai makna (tanpa latar pastel).
export const NOTICE_TONE = {
  error: "border-l-[#C81E1E] text-[#C81E1E]",
  queued: "border-l-[#B45309] text-[#B45309]",
  ok: "border-l-[#15803D] text-[#15803D]"
};

export const NOTICE_BASE =
  "rounded-lg border border-[#E2DDD2] border-l-[3px] bg-[#FFFFFF] px-3.5 py-2.5 text-sm font-semibold";
