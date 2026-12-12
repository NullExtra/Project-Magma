// Kelas gaya bersama area Posko, Sebar Warga & Titik Keluarga (docs/DESIGN_SYSTEM.md).
// TactileButton belum punya varian solid hitam arang, jadi aksi utama netral memakai kelas ini.

const BUTTON_BASE =
  "genting-btn-tactile inline-flex min-h-[44px] items-center justify-center gap-2 rounded-lg border px-4 py-2 text-sm font-semibold disabled:cursor-not-allowed disabled:opacity-50";

export const INK_BUTTON = `${BUTTON_BASE} border-[#141413] bg-[#141413] text-[#FFFFFF] hover:bg-[#2B2B29]`;

export const OUTLINE_BUTTON = `${BUTTON_BASE} border-[#CFCDC6] bg-[#FFFFFF] text-[#141413] hover:bg-[#F7F7F5]`;

export const CHIP_BASE =
  "genting-btn-tactile inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold";

export const CHIP_ACTIVE = `${CHIP_BASE} border-[#141413] bg-[#141413] text-[#FFFFFF]`;

export const CHIP_IDLE = `${CHIP_BASE} border-[#E6E5E0] bg-[#FFFFFF] text-[#5C5C57] hover:bg-[#F7F7F5] hover:text-[#141413]`;

export const INPUT_FIELD =
  "mt-1 w-full rounded-lg border border-[#E6E5E0] bg-[#F7F7F5] px-3 py-2 text-base text-[#141413] focus:border-[#141413] focus:bg-[#FFFFFF] focus:outline-none";

// Pesan status: kartu putih + rel kiri 3px sesuai makna (tanpa latar pastel).
export const NOTICE_TONE = {
  error: "border-l-[#C81E1E] text-[#C81E1E]",
  queued: "border-l-[#B45309] text-[#B45309]",
  ok: "border-l-[#15803D] text-[#15803D]"
};

export const NOTICE_BASE =
  "rounded-lg border border-[#E6E5E0] border-l-[3px] bg-[#FFFFFF] px-3 py-2 text-sm font-semibold";
