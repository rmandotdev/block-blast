export const GRID_SIZE = 8;

// Vibrant glossy jewel-like Block Blast color palette
export const BLOCK_COLORS = [
  {
    name: "coral",
    main: "#ff5252",
    light: "#ff8a80",
    dark: "#c62828",
    glow: "rgba(255, 82, 82, 0.55)",
  },
  {
    name: "orange",
    main: "#ff9800",
    light: "#ffcc80",
    dark: "#e65100",
    glow: "rgba(255, 152, 0, 0.55)",
  },
  {
    name: "yellow",
    main: "#ffd600",
    light: "#ffff8d",
    dark: "#f9a825",
    glow: "rgba(255, 214, 0, 0.55)",
  },
  {
    name: "emerald",
    main: "#00e676",
    light: "#69f0ae",
    dark: "#00a152",
    glow: "rgba(0, 230, 118, 0.55)",
  },
  {
    name: "cyan",
    main: "#00e5ff",
    light: "#84ffff",
    dark: "#0097a7",
    glow: "rgba(0, 229, 255, 0.55)",
  },
  {
    name: "blue",
    main: "#2979ff",
    light: "#82b1ff",
    dark: "#1565c0",
    glow: "rgba(41, 121, 255, 0.55)",
  },
  {
    name: "violet",
    main: "#d500f9",
    light: "#ea80fc",
    dark: "#8e24aa",
    glow: "rgba(213, 0, 249, 0.55)",
  },
];

// Authentic Block Blast polyomino shapes with relative weights
export const SHAPES = [
  // 1x1
  { weight: 5, cells: [[0, 0]] },
  // 1x2, 2x1
  {
    weight: 9,
    cells: [
      [0, 0],
      [1, 0],
    ],
  },
  {
    weight: 9,
    cells: [
      [0, 0],
      [0, 1],
    ],
  },
  // 1x3, 3x1
  {
    weight: 10,
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
    ],
  },
  {
    weight: 10,
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
    ],
  },
  // 1x4, 4x1
  {
    weight: 8,
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
    ],
  },
  {
    weight: 8,
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
    ],
  },
  // 1x5, 5x1
  {
    weight: 5,
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [3, 0],
      [4, 0],
    ],
  },
  {
    weight: 5,
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
      [0, 3],
      [0, 4],
    ],
  },
  // 2x2
  {
    weight: 12,
    cells: [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
    ],
  },
  // 3x3
  {
    weight: 4,
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
      [2, 1],
      [0, 2],
      [1, 2],
      [2, 2],
    ],
  },
  // 2x3, 3x2
  {
    weight: 6,
    cells: [
      [0, 0],
      [1, 0],
      [0, 1],
      [1, 1],
      [0, 2],
      [1, 2],
    ],
  },
  {
    weight: 6,
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  },
  // Small L-corners (2x2 minus 1 corner, 4 rotations)
  {
    weight: 8,
    cells: [
      [0, 0],
      [0, 1],
      [1, 1],
    ],
  },
  {
    weight: 8,
    cells: [
      [1, 0],
      [0, 1],
      [1, 1],
    ],
  },
  {
    weight: 8,
    cells: [
      [0, 0],
      [1, 0],
      [0, 1],
    ],
  },
  {
    weight: 8,
    cells: [
      [0, 0],
      [1, 0],
      [1, 1],
    ],
  },
  // Large 3x3 L-corners (4 rotations)
  {
    weight: 4,
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
      [2, 2],
    ],
  },
  {
    weight: 4,
    cells: [
      [2, 0],
      [2, 1],
      [0, 2],
      [1, 2],
      [2, 2],
    ],
  },
  {
    weight: 4,
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
      [0, 2],
    ],
  },
  {
    weight: 4,
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
      [2, 2],
    ],
  },
  // 3x2 / 2x3 L-shapes (all rotations)
  {
    weight: 6,
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 2],
    ],
  },
  {
    weight: 6,
    cells: [
      [1, 0],
      [1, 1],
      [1, 2],
      [0, 2],
    ],
  },
  {
    weight: 6,
    cells: [
      [0, 0],
      [1, 0],
      [0, 1],
      [0, 2],
    ],
  },
  {
    weight: 6,
    cells: [
      [0, 0],
      [1, 0],
      [1, 1],
      [1, 2],
    ],
  },
  {
    weight: 6,
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [0, 1],
    ],
  },
  {
    weight: 6,
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [2, 1],
    ],
  },
  {
    weight: 6,
    cells: [
      [0, 1],
      [1, 1],
      [2, 1],
      [0, 0],
    ],
  },
  {
    weight: 6,
    cells: [
      [0, 1],
      [1, 1],
      [2, 1],
      [2, 0],
    ],
  },
  // T-shapes (4 rotations)
  {
    weight: 6,
    cells: [
      [0, 0],
      [1, 0],
      [2, 0],
      [1, 1],
    ],
  },
  {
    weight: 6,
    cells: [
      [1, 0],
      [0, 1],
      [1, 1],
      [2, 1],
    ],
  },
  {
    weight: 6,
    cells: [
      [0, 0],
      [0, 1],
      [0, 2],
      [1, 1],
    ],
  },
  {
    weight: 6,
    cells: [
      [1, 0],
      [1, 1],
      [1, 2],
      [0, 1],
    ],
  },
  // S and Z shapes (4 rotations)
  {
    weight: 5,
    cells: [
      [1, 0],
      [2, 0],
      [0, 1],
      [1, 1],
    ],
  },
  {
    weight: 5,
    cells: [
      [0, 0],
      [1, 0],
      [1, 1],
      [2, 1],
    ],
  },
  {
    weight: 5,
    cells: [
      [0, 0],
      [0, 1],
      [1, 1],
      [1, 2],
    ],
  },
  {
    weight: 5,
    cells: [
      [1, 0],
      [0, 1],
      [1, 1],
      [0, 2],
    ],
  },
];
