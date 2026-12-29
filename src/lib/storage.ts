const STORAGE_BEST_KEY = "blockblast_best_v1";
const STORAGE_SOUND_KEY = "blockblast_sound_v1";

function getStorage(key: string, fallback: string): string {
  try {
    return window.localStorage.getItem(key) ?? fallback;
  } catch {
    return fallback;
  }
}

function setStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {}
}

export function getSoundEnabled(): boolean {
  return getStorage(STORAGE_SOUND_KEY, "1") !== "0";
}

export function setSoundEnabled(soundEnabled: boolean): void {
  setStorage(STORAGE_SOUND_KEY, soundEnabled ? "1" : "0");
}

export function getBestScore(): number {
  return parseInt(getStorage(STORAGE_BEST_KEY, "0"), 10) || 0;
}

export function setBestScore(bestScore: number): void {
  setStorage(STORAGE_BEST_KEY, String(bestScore));
}
