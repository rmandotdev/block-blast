import { SFX } from "./audio";
import { tray, type TrayPieceView } from "./board";
import * as layout from "./layout";
import { session } from "./session";

interface DragState {
  active: boolean;
  slotIndex: number;
  piece: TrayPieceView | null;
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
  if (session.gameBoard.canPlaceShapeAt(shape, snapRow, snapCol)) {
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
      if (session.gameBoard.canPlaceShapeAt(shape, nr, nc)) {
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
    const clears = session.gameBoard.computePotentialClears(
      shape,
      snapRow,
      snapCol,
    );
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

export function findTraySlotHit(px: number, py: number): number {
  // Generous hitbox across the entire tray area
  if (
    py < layout.state.trayY - 18 ||
    py > layout.state.trayY + layout.state.trayH + 40
  ) {
    return -1;
  }
  const slotW = layout.state.boardSize / 3;
  const relX = px - layout.state.boardX;
  let idx = Math.floor(relX / slotW);
  if (idx < 0) idx = 0;
  if (idx > 2) idx = 2;
  const t = tray[idx];
  if (t && !t.returning) {
    return idx;
  }
  // Fallback: check nearest available slot within generous distance
  let bestIdx = -1;
  let bestDist = 85;
  for (let i = 0; i < 3; i++) {
    const t = tray[i];
    if (!t || t.returning) continue;
    const dx = px - layout.state.slotCenters[i]!.x;
    const dy = py - layout.state.slotCenters[i]!.y;
    const d = Math.sqrt(dx * dx + dy * dy);
    if (d < bestDist) {
      bestDist = d;
      bestIdx = i;
    }
  }
  return bestIdx;
}

export function startDrag(
  px: number,
  py: number,
  isTouch: boolean,
  touchId: number | null,
) {
  if (session.gameState !== "playing" || state.active) return;
  var slotIdx = findTraySlotHit(px, py);
  if (slotIdx === -1) return;

  var piece = tray[slotIdx]!;
  tray[slotIdx] = null;

  state.active = true;
  state.slotIndex = slotIdx;
  state.piece = piece;
  state.isTouch = isTouch;
  state.touchId = touchId;
  state.pointerX = px;
  state.pointerY = py;
  state.curX = piece.x;
  state.curY = piece.y;
  state.scale = piece.scale;
  state.liftOffset = 0;
  // Lift piece upward on touch so finger never obscures target cells
  state.targetLift = isTouch
    ? Math.max(76, Math.min(98, layout.state.cellSize * 2.15))
    : 0;
  state.hoverValid = false;
  state.previewRows = [];
  state.previewCols = [];

  SFX.pickup();
  updateDragHover();
}
