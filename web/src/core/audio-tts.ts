/**
 * AudioTTS — Thin wrapper over browser Web Speech API (ja-JP).
 * Cleans Minna brackets/punctuation before speaking.
 */
export function speakJapanese(text: string, rate: number = 0.92): void {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const cleaned = text
    .replace(/［[^］]*］/g, "")
    .replace(/（[^）]*）/g, "")
    .replace(/[～~—\[\]()]/g, "")
    .trim();
  if (!cleaned) return;
  const utter = new SpeechSynthesisUtterance(cleaned);
  utter.lang = "ja-JP";
  utter.rate = rate;
  window.speechSynthesis.speak(utter);
}

export function isTtsSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}
