import * as config from "./config";
import * as layout from "./layout";
import type { Shape } from "./shapes";
import { SHAPES, TOTAL_SHAPE_WEIGHT } from "./shapes";

export let board: number[][] = []; // 8x8 array of colorIndex (-1 if empty)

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
  board = [];
  cellAnims = [];
  for (let r = 0; r < config.GRID_SIZE; r++) {
    const row = [];
    const animRow = [];
    for (let c = 0; c < config.GRID_SIZE; c++) {
      row.push(-1);
      animRow.push({ scale: 1 });
    }
    board.push(row);
    cellAnims.push(animRow);
  }
}

export function canPlaceShapeAt(
  shape: Shape,
  row: number,
  col: number,
): boolean {
  const cells = shape.cells;
  for (const cell of cells) {
    const nr = row + cell[1];
    const nc = col + cell[0];
    if (nr < 0 || nr >= config.GRID_SIZE || nc < 0 || nc >= config.GRID_SIZE) {
      return false;
    }
    if (board[nr]![nc] !== -1) {
      return false;
    }
  }
  return true;
}

export function canShapeFitAnywhere(shape: Shape) {
  const maxR = config.GRID_SIZE - shape.h;
  const maxC = config.GRID_SIZE - shape.w;
  for (let r = 0; r <= maxR; r++) {
    for (let c = 0; c <= maxC; c++) {
      if (canPlaceShapeAt(shape, r, c)) {
        return true;
      }
    }
  }
  return false;
}

export function pickWeightedShape(): Shape {
  const roll = Math.random() * TOTAL_SHAPE_WEIGHT;
  let acc = 0;
  for (const shape of SHAPES) {
    acc += shape.weight;
    if (roll <= acc) return shape;
  }
  return SHAPES[0]!;
}

export function createTrayPiece(shape: Shape, slotIndex: number): TrayPiece {
  const colorIdx = Math.floor(Math.random() * config.BLOCK_COLORS.length);
  return {
    shape,
    colorIdx: colorIdx,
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
    if (canShapeFitAnywhere(newShape)) {
      anyFits = true;
      break;
    }
  }

  if (!anyFits) {
    const fittingShapes = [];
    for (const shape of SHAPES) {
      if (canShapeFitAnywhere(shape)) {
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
