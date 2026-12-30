import type { TrayPiece } from "./board";
import * as config from "./config";
import * as ui from "./ui";

export const state = {
  width: 360,
  height: 540,
  dpr: 1,
  boardX: 16,
  boardY: 16,
  boardSize: 320,
  boardPad: 8,
  cellSize: 38,
  cellGap: 3,
  trayY: 360,
  trayH: 130,
  trayScale: 0.52,
  slotCenters: [
    { x: 60, y: 420 },
    { x: 180, y: 420 },
    { x: 300, y: 420 },
  ],
};

export function resizeLayout(tray: (TrayPiece | null)[]): void {
  const wrapW = ui.canvasWrap.clientWidth || window.innerWidth;
  const wrapH = ui.canvasWrap.clientHeight || window.innerHeight - 64;

  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  state.width = wrapW;
  state.height = wrapH;
  state.dpr = dpr;

  ui.canvas.width = Math.floor(wrapW * dpr);
  ui.canvas.height = Math.floor(wrapH * dpr);
  ui.canvas.style.width = wrapW + "px";
  ui.canvas.style.height = wrapH + "px";

  // Fit 8x8 board + 3-piece tray comfortably with zero scrolling
  const maxBoardW = Math.min(wrapW - 24, 440);
  // Reserve ~27% of height (min 105px, max 165px) for tray
  const trayTargetH = Math.max(105, Math.min(165, wrapH * 0.27));
  const maxBoardH = wrapH - trayTargetH - 28;
  const boardSize = Math.max(220, Math.floor(Math.min(maxBoardW, maxBoardH)));

  const boardPad = Math.max(6, Math.floor(boardSize * 0.025));
  const innerSize = boardSize - boardPad * 2;
  const cellGap = Math.max(2, Math.floor(innerSize * 0.012));
  const cellSize =
    (innerSize - cellGap * (config.GRID_SIZE - 1)) / config.GRID_SIZE;

  // Vertically center the board + tray assembly
  const gapBetween = Math.max(12, Math.min(26, wrapH * 0.03));
  const totalContentH = boardSize + gapBetween + trayTargetH;
  const startY = Math.max(8, Math.floor((wrapH - totalContentH) * 0.45));

  state.boardSize = boardSize;
  state.boardPad = boardPad;
  state.cellSize = cellSize;
  state.cellGap = cellGap;
  state.boardX = Math.floor((wrapW - boardSize) * 0.5);
  state.boardY = startY;
  state.trayY = startY + boardSize + gapBetween;
  state.trayH = trayTargetH;

  // Tray scale so even a 5-wide piece fits cleanly inside 1/3 of board width
  const slotW = boardSize / 3;
  const maxPieceScaleW = (slotW * 0.84) / (5 * (cellSize + cellGap));
  const maxPieceScaleH = (trayTargetH * 0.78) / (3.6 * (cellSize + cellGap));
  state.trayScale = Math.max(
    0.42,
    Math.min(0.56, Math.min(maxPieceScaleW, maxPieceScaleH)),
  );

  const slotCenterY = state.trayY + trayTargetH * 0.48;
  state.slotCenters = [
    { x: state.boardX + slotW * 0.5, y: slotCenterY },
    { x: state.boardX + slotW * 1.5, y: slotCenterY },
    { x: state.boardX + slotW * 2.5, y: slotCenterY },
  ];

  // Update tray piece home positions
  for (let i = 0; i < 3; i++) {
    const tp = tray[i];
    if (tp && !tp.returning) {
      tp.x = state.slotCenters[i]!.x;
      tp.y = state.slotCenters[i]!.y;
    }
  }
}
