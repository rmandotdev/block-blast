type GameState = "playing" | "nomoves" | "gameover";

let gameState: GameState = "playing";

export function getGameState(): GameState {
  return gameState;
}

export function setGameState(state: GameState): void {
  gameState = state;
}
