export const canvas = document.getElementById(
  "game-canvas",
) as HTMLCanvasElement;
export const ctx = canvas.getContext("2d", { alpha: true })!;
export const canvasWrap = document.getElementById("canvas-wrap") as HTMLElement;

export const scoreEl = document.getElementById("score-display") as HTMLElement;
export const bestEl = document.getElementById("best-display") as HTMLElement;
const comboPillEl = document.getElementById("combo-pill") as HTMLElement;
export const btnSound = document.getElementById("btn-sound") as HTMLElement;
const iconSoundOn = document.getElementById("icon-sound-on") as HTMLElement;
const iconSoundOff = document.getElementById("icon-sound-off") as HTMLElement;
export const btnRestart = document.getElementById("btn-restart") as HTMLElement;

export const gameOverOverlay = document.getElementById(
  "gameover-overlay",
) as HTMLElement;
export const finalScoreEl = document.getElementById(
  "final-score",
) as HTMLElement;
export const finalBestEl = document.getElementById("final-best") as HTMLElement;
export const newBestBadge = document.getElementById(
  "new-best-badge",
) as HTMLElement;
export const btnPlayAgain = document.getElementById(
  "btn-play-again",
) as HTMLElement;

export const restartOverlay = document.getElementById(
  "restart-overlay",
) as HTMLElement;
export const btnCancelRestart = document.getElementById(
  "btn-cancel-restart",
) as HTMLElement;
export const btnConfirmRestart = document.getElementById(
  "btn-confirm-restart",
) as HTMLElement;

export function updateSoundIcon(soundEnabled: boolean) {
  iconSoundOn.style.display = soundEnabled ? "block" : "none";
  iconSoundOff.style.display = soundEnabled ? "none" : "block";
}

export function updateComboUI(comboCount: number) {
  if (comboCount >= 2) {
    comboPillEl.textContent = "COMBO x" + comboCount;
    comboPillEl.classList.add("active");
  } else {
    comboPillEl.classList.remove("active");
  }
}

export function getCanvasPoint(clientX: number, clientY: number) {
  const rect = canvas.getBoundingClientRect();
  return { x: clientX - rect.left, y: clientY - rect.top };
}
