import type { TrayPiece } from "./board";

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
