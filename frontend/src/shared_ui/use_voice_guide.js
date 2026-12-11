import { useEffect, useState } from "react";

// Panduan suara memakai Web Speech API bawaan browser (berjalan tanpa internet
// selama perangkat punya suara bahasa Indonesia/lokal).
export function use_voice_guide() {
  const is_supported = typeof window !== "undefined" && "speechSynthesis" in window;
  const [is_speaking, set_is_speaking] = useState(false);
  const [has_failed, set_has_failed] = useState(false);

  useEffect(() => {
    return () => {
      if (is_supported) window.speechSynthesis.cancel();
    };
  }, [is_supported]);

  function start_speaking(text_lines) {
    if (!is_supported) return;
    const synth = window.speechSynthesis;
    synth.cancel();
    const indonesian_voice = synth.getVoices().find((voice) => voice.lang?.startsWith("id"));
    const lines = text_lines.filter(Boolean);
    set_has_failed(false);
    lines.forEach((line, line_index) => {
      const utterance = new SpeechSynthesisUtterance(line);
      utterance.lang = "id-ID";
      utterance.rate = 0.9;
      if (indonesian_voice) utterance.voice = indonesian_voice;
      // "interrupted"/"canceled" muncul saat tombol henti ditekan, bukan kegagalan.
      utterance.onerror = (event) => {
        if (["interrupted", "canceled"].includes(event.error)) return;
        set_is_speaking(false);
        set_has_failed(true);
      };
      if (line_index === lines.length - 1) utterance.onend = () => set_is_speaking(false);
      synth.speak(utterance);
    });
    set_is_speaking(lines.length > 0);
  }

  function stop_speaking() {
    if (is_supported) window.speechSynthesis.cancel();
    set_is_speaking(false);
  }

  return { is_supported, is_speaking, has_failed, start_speaking, stop_speaking };
}
