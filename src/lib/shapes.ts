type Cell = readonly [x: number, y: number];

export type Shape = { weight: number; cells: Cell[]; w: number; h: number };

function createShape(weight: number, cells: Cell[]): Shape {
  let maxX = 0;
  let maxY = 0;
  for (const [x, y] of cells) {
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }
  return { weight, cells, w: maxX + 1, h: maxY + 1 };
}

// Authentic Block Blast polyomino shapes with relative weights
export const SHAPES: readonly Shape[] = [
  // 1x1
  createShape(5, [[0, 0]]),
  // 1x2, 2x1
  createShape(9, [
    [0, 0],
    [1, 0],
  ]),
  createShape(9, [
    [0, 0],
    [0, 1],
  ]),
  // 1x3, 3x1
  createShape(10, [
    [0, 0],
    [1, 0],
    [2, 0],
  ]),
  createShape(10, [
    [0, 0],
    [0, 1],
    [0, 2],
  ]),
  // 1x4, 4x1
  createShape(8, [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
  ]),
  createShape(8, [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
  ]),
  // 1x5, 5x1
  createShape(5, [
    [0, 0],
    [1, 0],
    [2, 0],
    [3, 0],
    [4, 0],
  ]),
  createShape(5, [
    [0, 0],
    [0, 1],
    [0, 2],
    [0, 3],
    [0, 4],
  ]),
  // 2x2
  createShape(12, [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ]),
  // 3x3
  createShape(4, [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [2, 1],
    [0, 2],
    [1, 2],
    [2, 2],
  ]),
  // 2x3, 3x2
  createShape(6, [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
    [0, 2],
    [1, 2],
  ]),
  createShape(6, [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ]),
  // Small L-corners (2x2 minus 1 corner, 4 rotations)
  createShape(8, [
    [0, 0],
    [0, 1],
    [1, 1],
  ]),
  createShape(8, [
    [1, 0],
    [0, 1],
    [1, 1],
  ]),
  createShape(8, [
    [0, 0],
    [1, 0],
    [0, 1],
  ]),
  createShape(8, [
    [0, 0],
    [1, 0],
    [1, 1],
  ]),
  // Large 3x3 L-corners (4 rotations)
  createShape(4, [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 2],
    [2, 2],
  ]),
  createShape(4, [
    [2, 0],
    [2, 1],
    [0, 2],
    [1, 2],
    [2, 2],
  ]),
  createShape(4, [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
    [0, 2],
  ]),
  createShape(4, [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
    [2, 2],
  ]),
  // 3x2 / 2x3 L-shapes (all rotations)
  createShape(6, [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 2],
  ]),
  createShape(6, [
    [1, 0],
    [1, 1],
    [1, 2],
    [0, 2],
  ]),
  createShape(6, [
    [0, 0],
    [1, 0],
    [0, 1],
    [0, 2],
  ]),
  createShape(6, [
    [0, 0],
    [1, 0],
    [1, 1],
    [1, 2],
  ]),
  createShape(6, [
    [0, 0],
    [1, 0],
    [2, 0],
    [0, 1],
  ]),
  createShape(6, [
    [0, 0],
    [1, 0],
    [2, 0],
    [2, 1],
  ]),
  createShape(6, [
    [0, 1],
    [1, 1],
    [2, 1],
    [0, 0],
  ]),
  createShape(6, [
    [0, 1],
    [1, 1],
    [2, 1],
    [2, 0],
  ]),
  // T-shapes (4 rotations)
  createShape(6, [
    [0, 0],
    [1, 0],
    [2, 0],
    [1, 1],
  ]),
  createShape(6, [
    [1, 0],
    [0, 1],
    [1, 1],
    [2, 1],
  ]),
  createShape(6, [
    [0, 0],
    [0, 1],
    [0, 2],
    [1, 1],
  ]),
  createShape(6, [
    [1, 0],
    [1, 1],
    [1, 2],
    [0, 1],
  ]),
  // S and Z shapes (4 rotations)
  createShape(5, [
    [1, 0],
    [2, 0],
    [0, 1],
    [1, 1],
  ]),
  createShape(5, [
    [0, 0],
    [1, 0],
    [1, 1],
    [2, 1],
  ]),
  createShape(5, [
    [0, 0],
    [0, 1],
    [1, 1],
    [1, 2],
  ]),
  createShape(5, [
    [1, 0],
    [0, 1],
    [1, 1],
    [0, 2],
  ]),
];

// Precompute bounding dimensions for each shape
function computeTotalShapeWeight(): number {
  let totalShapeWeight = 0;
  for (const shape of SHAPES) {
    let maxX = 0,
      maxY = 0;
    for (const cell of shape.cells) {
      if (cell[0] > maxX) maxX = cell[0];
      if (cell[1] > maxY) maxY = cell[1];
    }
    shape.w = maxX + 1;
    shape.h = maxY + 1;
    totalShapeWeight += shape.weight;
  }
  return totalShapeWeight;
}

export const TOTAL_SHAPE_WEIGHT = computeTotalShapeWeight();
