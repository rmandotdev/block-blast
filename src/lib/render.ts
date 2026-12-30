import type { Shape } from "block-blast";
import * as layout from "./layout";
import * as ui from "./ui";
import { BLOCK_COLORS } from "./config";

export function roundRectPath(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
) {
  let radius = r;
  if (radius > w * 0.5) radius = w * 0.5;
  if (radius > h * 0.5) radius = h * 0.5;
  c.beginPath();
  c.moveTo(x + radius, y);
  c.lineTo(x + w - radius, y);
  c.quadraticCurveTo(x + w, y, x + w, y + radius);
  c.lineTo(x + w, y + h - radius);
  c.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  c.lineTo(x + radius, y + h);
  c.quadraticCurveTo(x, y + h, x, y + h - radius);
  c.lineTo(x, y + radius);
  c.quadraticCurveTo(x, y, x + radius, y);
  c.closePath();
}

export function drawBevelBlock(
  c: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  colorIdx: number,
  alpha: number,
  desaturate: boolean,
) {
  const col = BLOCK_COLORS[colorIdx]!;
  const r = Math.max(3, size * 0.17);
  const bevel = Math.max(2, size * 0.11);

  c.save();
  if (alpha !== undefined && alpha < 1) {
    c.globalAlpha = alpha;
  }

  // Base fill
  roundRectPath(c, x, y, size, size, r);
  c.fillStyle = desaturate ? "#54617a" : col.main;
  c.fill();

  // Bottom/Right deep bevel shadow
  c.save();
  roundRectPath(c, x, y, size, size, r);
  c.clip();

  c.fillStyle = desaturate ? "#3b4559" : col.dark;
  c.beginPath();
  c.moveTo(x + size, y);
  c.lineTo(x + size, y + size);
  c.lineTo(x, y + size);
  c.lineTo(x + bevel, y + size - bevel);
  c.lineTo(x + size - bevel, y + size - bevel);
  c.lineTo(x + size - bevel, y + bevel);
  c.closePath();
  c.fill();

  // Top/Left glossy highlight
  c.fillStyle = desaturate ? "#707e99" : col.light;
  c.beginPath();
  c.moveTo(x, y + size);
  c.lineTo(x, y);
  c.lineTo(x + size, y);
  c.lineTo(x + size - bevel, y + bevel);
  c.lineTo(x + bevel, y + bevel);
  c.lineTo(x + bevel, y + size - bevel);
  c.closePath();
  c.fill();

  // Inner jewel face
  const innerX = x + bevel;
  const innerY = y + bevel;
  const innerSize = size - bevel * 2;
  if (innerSize > 2) {
    roundRectPath(
      c,
      innerX,
      innerY,
      innerSize,
      innerSize,
      Math.max(1.5, r * 0.55),
    );
    c.fillStyle = desaturate ? "#54617a" : col.main;
    c.fill();

    // Subtle top sheen
    c.fillStyle = "rgba(255, 255, 255, 0.22)";
    roundRectPath(
      c,
      innerX + 1,
      innerY + 1,
      innerSize - 2,
      innerSize * 0.36,
      Math.max(1, r * 0.4),
    );
    c.fill();
  }

  c.restore();
  c.restore();
}

export function drawPieceCentered(
  shape: Shape,
  colorIdx: number,
  cx: number,
  cy: number,
  scale: number,
  alpha: number,
  desaturate: boolean,
) {
  const cellS = layout.state.cellSize * scale;
  const gapS = layout.state.cellGap * scale;
  const step = cellS + gapS;
  const totalW = shape.w * step - gapS;
  const totalH = shape.h * step - gapS;
  const startX = cx - totalW * 0.5;
  const startY = cy - totalH * 0.5;

  for (const [gx, gy] of shape.cells) {
    drawBevelBlock(
      ui.ctx,
      startX + gx * step,
      startY + gy * step,
      cellS,
      colorIdx,
      alpha,
      desaturate,
    );
  }
}

export function getCellRect(
  row: number,
  col: number,
): { x: number; y: number; size: number } {
  const step = layout.state.cellSize + layout.state.cellGap;
  return {
    x: layout.state.boardX + layout.state.boardPad + col * step,
    y: layout.state.boardY + layout.state.boardPad + row * step,
    size: layout.state.cellSize,
  };
}
