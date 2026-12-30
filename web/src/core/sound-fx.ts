/**
 * Subtle Web Audio API micro-SFX synthesizer (inspired by MochiKanji).
 * Zero external audio assets, completely offline, gracefully no-ops when disabled or unavailable.
 */

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!audioCtx) {
    audioCtx = new Ctor();
  }
  if (audioCtx.state === "suspended") {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playTone(
  freq: number,
  durationSec: number,
  type: OscillatorType = "sine",
  gainPeak = 0.06,
  delaySec = 0
): void {
  const ctx = getContext();
  if (!ctx) return;

  const start = ctx.currentTime + delaySec;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(gainPeak, start + 0.015);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + durationSec);

  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + durationSec + 0.02);
}

export function playFlipSfx(enabled: boolean): void {
  if (!enabled) return;
  playTone(420, 0.07, "triangle", 0.04, 0);
}

export function playCorrectSfx(enabled: boolean): void {
  if (!enabled) return;
  playTone(587.33, 0.11, "sine", 0.055, 0); // D5
  playTone(880, 0.16, "sine", 0.055, 0.07); // A5
}

export function playWrongSfx(enabled: boolean): void {
  if (!enabled) return;
  playTone(260, 0.12, "triangle", 0.055, 0);
  playTone(205, 0.16, "triangle", 0.05, 0.08);
}

export function playCompleteSfx(enabled: boolean): void {
  if (!enabled) return;
  playTone(523.25, 0.12, "sine", 0.05, 0); // C5
  playTone(659.25, 0.12, "sine", 0.05, 0.09); // E5
  playTone(783.99, 0.22, "sine", 0.055, 0.18); // G5
}
