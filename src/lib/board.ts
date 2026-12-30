import { pickWeightedShape } from "block-blast";
import * as config from "./config";
import * as layout from "./layout";
import type { Shape } from "./shapes";
import { SHAPES } from "./shapes";
import { session } from "./score";

export const board: number[][] = session.gameBoard.board; // 8x8 array of colorIndex (-1 if empty)

export interface TrayPiece {
  shape: Shape;
  colorIdx: number;
  x: number;
  y: number;
  scale: number;
  targetScale: number;
  returning: boolean;
  canFit: boolean;
}

export type Tray = (TrayPiece | null)[];

export const tray: Tray = [null, null, null];

export let cellAnims: { scale: number }[][] = []; // 8x8 array of { scale: 1 } for placement bounce

export function initBoard() {
  cellAnims = [];
  for (let r = 0; r < config.GRID_SIZE; r++) {
    const animRow = [];
    for (let c = 0; c < config.GRID_SIZE; c++) {
      animRow.push({ scale: 1 });
    }
    cellAnims.push(animRow);
  }
}

function createTrayPiece(shape: Shape, slotIndex: number): TrayPiece {
  const colorIdx = Math.floor(Math.random() * config.BLOCK_COLORS.length);
  return {
    shape,
    colorIdx,
    x: layout.state.slotCenters[slotIndex]!.x,
    y: layout.state.slotCenters[slotIndex]!.y,
    scale: 0.05,
    targetScale: layout.state.trayScale,
    returning: false,
    canFit: true,
  };
}

export function computePotentialClears(
  shape: Shape,
  row: number,
  col: number,
): { rows: number[]; cols: number[] } {
  // Temporarily mark cells to check completed rows/cols
  const tempSet = new Set<string>();
  for (const cell of shape.cells) {
    const r = row + cell[1];
    const c = col + cell[0];
    tempSet.add(r + "," + c);
  }

  const fullRows = [];
  const fullCols = [];

  for (let r = 0; r < config.GRID_SIZE; r++) {
    let rowFull = true;
    for (let c = 0; c < config.GRID_SIZE; c++) {
      if (board[r]![c] === -1 && !tempSet.has(r + "," + c)) {
        rowFull = false;
        break;
      }
    }
    if (rowFull) fullRows.push(r);
  }

  for (let c = 0; c < config.GRID_SIZE; c++) {
    let colFull = true;
    for (let r = 0; r < config.GRID_SIZE; r++) {
      if (board[r]![c] === -1 && !tempSet.has(r + "," + c)) {
        colFull = false;
        break;
      }
    }
    if (colFull) fullCols.push(c);
  }

  return { rows: fullRows, cols: fullCols };
}

export function refillTray() {
  const newShapes = [
    pickWeightedShape(),
    pickWeightedShape(),
    pickWeightedShape(),
  ];

  // Smart Piece Generator: ensure at least one piece can legally fit if any shape fits
  let anyFits = false;
  for (const newShape of newShapes) {
    if (session.gameBoard.canShapeFitAnywhere(newShape)) {
      anyFits = true;
      break;
    }
  }

  if (!anyFits) {
    const fittingShapes = [];
    for (const shape of SHAPES) {
      if (session.gameBoard.canShapeFitAnywhere(shape)) {
        fittingShapes.push(shape);
      }
    }
    if (fittingShapes.length > 0) {
      const replaceSlot = Math.floor(Math.random() * 3);
      const chosen =
        fittingShapes[Math.floor(Math.random() * fittingShapes.length)]!;
      newShapes[replaceSlot] = chosen;
    }
  }

  for (let j = 0; j < 3; j++) {
    tray[j] = createTrayPiece(newShapes[j]!, j);
  }
}
