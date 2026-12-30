import type { Shape } from "block-blast";
import * as config from "./config";
import * as layout from "./layout";
import { session } from "./session";

export interface TrayPieceView {
  shape: Shape;
  colorIdx: number;
  x: number;
  y: number;
  scale: number;
  targetScale: number;
  returning: boolean;
  canFit: boolean;
}

export type TrayView = [
  TrayPieceView | null,
  TrayPieceView | null,
  TrayPieceView | null,
];

export const tray: TrayView = [null, null, null];

export let cellAnims: { scale: number }[][] = [];

export function initCellAnims() {
  cellAnims = Array.from({ length: config.GRID_SIZE }, () =>
    Array.from({ length: config.GRID_SIZE }, () => ({ scale: 1 })),
  );
}

export interface TrayFitSummary {
  remaining: number;
  anyCanFit: boolean;
}

export function syncTrayFromEngine(resetAnim = false): TrayFitSummary {
  const engineTray = session.gameBoard.tray;
  let remaining = 0;
  let anyCanFit = false;

  for (let i = 0; i < 3; i++) {
    const piece = engineTray[i];
    if (!piece) {
      tray[i] = null;
      continue;
    }

    remaining += 1;
    const canFit = session.gameBoard.canShapeFitAnywhere(piece.shape);
    if (canFit) anyCanFit = true;

    const slot = layout.state.slotCenters[i]!;
    const existing = tray[i];
    const reuse =
      !resetAnim &&
      existing?.shape === piece.shape &&
      existing?.colorIdx === piece.colorIdx;

    tray[i] = {
      shape: piece.shape,
      colorIdx: piece.colorIdx,
      x: reuse ? existing.x : slot.x,
      y: reuse ? existing.y : slot.y,
      scale: reuse ? existing.scale : 0.05,
      targetScale: layout.state.trayScale,
      returning: reuse ? existing.returning : false,
      canFit,
    };
  }

  return { remaining, anyCanFit };
}
