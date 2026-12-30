import * as storage from "./storage";
import * as ui from "./ui";

let score = 0;
let bestScore = storage.getBestScore();

let isNewBest = false;

export function resetScore(): void {
  score = 0;
  isNewBest = false;
}

export function getScoreState() {
  return { score, bestScore, isNewBest };
}

export function addScore(points: number) {
  score += points;
  if (score > bestScore) {
    bestScore = score;
    isNewBest = true;
    storage.setBestScore(bestScore);
    ui.bestEl.textContent = String(bestScore);
  }
  ui.scoreEl.classList.remove("bump");
  // Force reflow for crisp CSS bump
  void ui.scoreEl.offsetWidth;
  ui.scoreEl.classList.add("bump");
}
