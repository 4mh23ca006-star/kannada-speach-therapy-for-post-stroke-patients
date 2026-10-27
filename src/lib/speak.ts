// Browser TTS helper. Tries Kannada voice first, falls back to default.
export function speakKannada(text: string, opts?: { rate?: number; lang?: string }) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = opts?.lang ?? "kn-IN";
    utter.rate = opts?.rate ?? 0.85;
    utter.pitch = 1;

    const voices = window.speechSynthesis.getVoices();
    const knVoice =
      voices.find((v) => v.lang?.toLowerCase().startsWith("kn")) ||
      voices.find((v) => v.lang?.toLowerCase().startsWith("hi")) ||
      voices.find((v) => v.lang?.toLowerCase().startsWith("en-in"));
    if (knVoice) utter.voice = knVoice;

    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
  }
}

// Speak in English (or any provided lang). Uses an English voice when available.
export function speakEnglish(text: string, opts?: { rate?: number }) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  try {
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-US";
    utter.rate = opts?.rate ?? 0.95;
    utter.pitch = 1;
    const voices = window.speechSynthesis.getVoices();
    const en =
      voices.find((v) => v.lang?.toLowerCase().startsWith("en-us")) ||
      voices.find((v) => v.lang?.toLowerCase().startsWith("en"));
    if (en) utter.voice = en;
    window.speechSynthesis.speak(utter);
  } catch {
    // ignore
  }
}

// Speak based on chosen UI language ("kn" → Kannada, otherwise English)
export function speakLocalized(textKn: string, textEn: string, language: "kn" | "en") {
  if (language === "kn") speakKannada(textKn);
  else speakEnglish(textEn);
}

// Preload voices on first user interaction (browsers lazy-load them)
export function warmupVoices() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.getVoices();
}
