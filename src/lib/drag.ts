import type { TrayPiece } from "./board";
import { canPlaceShapeAt, computePotentialClears } from "./board";
import * as layout from "./layout";

interface DragState {
  active: boolean;
  slotIndex: number;
  piece: TrayPiece | null;
  isTouch: boolean;
  touchId: number | null;
  pointerX: number;
  pointerY: number;
  curX: number;
  curY: number;
  scale: number;
  liftOffset: number;
  targetLift: number;
  hoverValid: boolean;
  hoverRow: number;
  hoverCol: number;
  previewRows: number[];
  previewCols: number[];
}

// Drag state
export const state: DragState = {
  active: false,
  slotIndex: -1,
  piece: null,
  isTouch: false,
  touchId: null,
  pointerX: 0,
  pointerY: 0,
  curX: 0,
  curY: 0,
  scale: 0.52,
  liftOffset: 0,
  targetLift: 0,
  hoverValid: false,
  hoverRow: -1,
  hoverCol: -1,
  previewRows: [],
  previewCols: [],
};

export function updateDragHover() {
  if (!state.active || !state.piece) return;
  const shape = state.piece.shape;
  const step = layout.state.cellSize + layout.state.cellGap;

  // Top-left corner of the dragged piece's bounding box in board coordinates
  const pieceW = shape.w * step - layout.state.cellGap;
  const pieceH = shape.h * step - layout.state.cellGap;
  const topLeftX = state.curX - pieceW * 0.5;
  const topLeftY = state.curY - state.liftOffset - pieceH * 0.5;

  const rawCol =
    (topLeftX - (layout.state.boardX + layout.state.boardPad)) / step;
  const rawRow =
    (topLeftY - (layout.state.boardY + layout.state.boardPad)) / step;

  let snapCol = Math.round(rawCol);
  let snapRow = Math.round(rawRow);

  let valid = false;
  if (canPlaceShapeAt(shape, snapRow, snapCol)) {
    valid = true;
  } else {
    // Forgiving 0.45-cell magnetic snap check on immediate neighbors
    let bestDist = 0.55;
    const offsets = [
      [-1, 0],
      [1, 0],
      [0, -1],
      [0, 1],
    ] as const;
    for (const offset of offsets) {
      const nr = snapRow + offset[0];
      const nc = snapCol + offset[1];
      if (canPlaceShapeAt(shape, nr, nc)) {
        const dist = Math.sqrt(
          (nr - rawRow) * (nr - rawRow) + (nc - rawCol) * (nc - rawCol),
        );
        if (dist < bestDist) {
          bestDist = dist;
          snapRow = nr;
          snapCol = nc;
          valid = true;
        }
      }
    }
  }

  state.hoverValid = valid;
  if (valid) {
    state.hoverRow = snapRow;
    state.hoverCol = snapCol;
    const clears = computePotentialClears(shape, snapRow, snapCol);
    state.previewRows = clears.rows;
    state.previewCols = clears.cols;
  } else {
    state.hoverRow = -1;
    state.hoverCol = -1;
    state.previewRows = [];
    state.previewCols = [];
  }
}

export function moveDrag(px: number, py: number) {
  if (!state.active) return;
  state.pointerX = px;
  state.pointerY = py;
  state.curX = px;
  state.curY = py;
  updateDragHover();
}
