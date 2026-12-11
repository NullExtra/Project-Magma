import { useEffect, useRef, useState } from "react";

const WHISTLE_FREQUENCY_HZ = 3150;
const DOT_SECONDS = 0.2;
// Pola Morse SOS: ... --- ... (durasi nyala dalam satuan titik).
const SOS_PATTERN = [1, 1, 1, 3, 3, 3, 1, 1, 1];
const LETTER_GAP_UNITS = 3;
const WORD_GAP_UNITS = 7;

// Menjadwalkan satu putaran SOS pada jam audio; mengembalikan durasi putaran (detik).
function schedule_sos_cycle(gain_param, start_time) {
  let cursor = start_time;
  SOS_PATTERN.forEach((on_units, symbol_index) => {
    gain_param.setValueAtTime(0.9, cursor);
    cursor += on_units * DOT_SECONDS;
    gain_param.setValueAtTime(0, cursor);
    const is_letter_end = symbol_index % 3 === 2;
    const is_last = symbol_index === SOS_PATTERN.length - 1;
    const gap_units = is_last ? WORD_GAP_UNITS : is_letter_end ? LETTER_GAP_UNITS : 1;
    cursor += gap_units * DOT_SECONDS;
  });
  return cursor - start_time;
}

// Peluit SOS memakai Web Audio API bawaan browser, 100% tanpa internet.
export function use_sos_whistle() {
  const [is_whistling, set_is_whistling] = useState(false);
  const audio_ref = useRef(null);

  function stop_whistle() {
    const audio = audio_ref.current;
    if (audio) {
      clearTimeout(audio.timer_id);
      audio.context.close();
      audio_ref.current = null;
    }
    set_is_whistling(false);
  }

  function start_whistle() {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass || audio_ref.current) return;
    const context = new AudioContextClass();
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = "square";
    oscillator.frequency.value = WHISTLE_FREQUENCY_HZ;
    gain.gain.value = 0;
    oscillator.connect(gain).connect(context.destination);
    oscillator.start();

    const audio = { context, timer_id: null };
    let next_start = context.currentTime + 0.05;
    // Jadwalkan putaran berikutnya sedikit sebelum putaran sekarang habis (~6,8 detik sekali).
    const schedule_next = () => {
      const cycle_seconds = schedule_sos_cycle(gain.gain, next_start);
      next_start += cycle_seconds;
      const wait_ms = (next_start - context.currentTime - 0.5) * 1000;
      audio.timer_id = setTimeout(schedule_next, Math.max(wait_ms, 3000));
    };
    schedule_next();
    audio_ref.current = audio;
    set_is_whistling(true);
  }

  useEffect(() => stop_whistle, []);

  return { is_whistling, start_whistle, stop_whistle };
}
