import * as storage from "./storage";

let soundEnabled = storage.getSoundEnabled();
let audioCtx: AudioContext;

export function toggleSoundEnabled(): boolean {
  storage.setSoundEnabled((soundEnabled = !soundEnabled));
  return soundEnabled;
}

export function getSoundEnabled(): boolean {
  return soundEnabled;
}

export function unlockAudio() {
  if (!soundEnabled) return;
  try {
    if (!audioCtx) {
      audioCtx = new window.AudioContext();
    }
    if (audioCtx.state === "suspended") {
      audioCtx.resume();
    }
  } catch {}
}

function playTone(
  freq: number,
  type: OscillatorType,
  duration: number,
  volume: number,
  delay: number,
  slideToFreq?: number,
) {
  if (!soundEnabled || !audioCtx) return;
  try {
    const now = audioCtx.currentTime + (delay || 0);
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, now);
    if (slideToFreq) {
      osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume || 0.12, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {}
}

export const SFX = {
  pickup() {
    playTone(320, "sine", 0.07, 0.1, 0, 520);
  },
  place() {
    playTone(180, "triangle", 0.08, 0.16, 0, 120);
    playTone(420, "sine", 0.05, 0.07, 0.01, 300);
  },
  invalid() {
    playTone(140, "sawtooth", 0.11, 0.08, 0, 95);
  },
  clear(lines: number, combo: number) {
    // Rising pentatonic chime
    const baseNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
    const count = Math.min(2 + lines, 5);
    const shift = Math.min(combo, 3);
    for (let i = 0; i < count; i++) {
      const idx = Math.min(i + shift, baseNotes.length - 1);
      playTone(baseNotes[idx]!, "sine", 0.24, 0.13, i * 0.055);
      playTone(baseNotes[idx]! * 2, "triangle", 0.16, 0.04, i * 0.055);
    }
  },
  gameOver() {
    const notes = [392.0, 349.23, 329.63, 261.63];
    for (let i = 0; i < notes.length; i++) {
      playTone(notes[i]!, "triangle", 0.26, 0.12, i * 0.13);
    }
  },
};
