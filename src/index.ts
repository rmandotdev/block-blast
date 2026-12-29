function main() {
  /* =========================================================
         1. SAFE STORAGE & AUDIO ENGINE (iOS 12+ SAFARI SAFE)
         ========================================================= */
  var STORAGE_BEST_KEY = "blockblast_best_v1";
  var STORAGE_SOUND_KEY = "blockblast_sound_v1";

  function safeGetStorage(key, fallback) {
    try {
      var val = window.localStorage.getItem(key);
      return val !== null ? val : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSetStorage(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
    } catch (e) {
      // Ignore in Safari Private Browsing
    }
  }

  var soundEnabled = safeGetStorage(STORAGE_SOUND_KEY, "1") !== "0";
  var audioCtx = null;

  function unlockAudio() {
    if (!soundEnabled) return;
    try {
      var AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return;
      if (!audioCtx) {
        audioCtx = new AudioContextClass();
      }
      if (audioCtx.state === "suspended") {
        audioCtx.resume();
      }
    } catch (e) {
      // Audio not supported
    }
  }

  function playTone(freq, type, duration, volume, delay, slideToFreq) {
    if (!soundEnabled || !audioCtx) return;
    try {
      var now = audioCtx.currentTime + (delay || 0);
      var osc = audioCtx.createOscillator();
      var gain = audioCtx.createGain();
      osc.type = type || "sine";
      osc.frequency.setValueAtTime(freq, now);
      if (slideToFreq) {
        osc.frequency.exponentialRampToValueAtTime(slideToFreq, now + duration);
      }
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(volume || 0.12, now + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    } catch (e) {
      // Ignore audio scheduling errors
    }
  }

  var SFX = {
    pickup: function () {
      playTone(320, "sine", 0.07, 0.1, 0, 520);
    },
    place: function () {
      playTone(180, "triangle", 0.08, 0.16, 0, 120);
      playTone(420, "sine", 0.05, 0.07, 0.01, 300);
    },
    invalid: function () {
      playTone(140, "sawtooth", 0.11, 0.08, 0, 95);
    },
    clear: function (lines, combo) {
      // Rising pentatonic chime
      var baseNotes = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
      var count = Math.min(2 + lines, 5);
      var shift = Math.min(combo, 3);
      for (var i = 0; i < count; i++) {
        var idx = Math.min(i + shift, baseNotes.length - 1);
        playTone(baseNotes[idx], "sine", 0.24, 0.13, i * 0.055);
        playTone(baseNotes[idx] * 2, "triangle", 0.16, 0.04, i * 0.055);
      }
    },
    gameOver: function () {
      var notes = [392.0, 349.23, 329.63, 261.63];
      for (var i = 0; i < notes.length; i++) {
        playTone(notes[i], "triangle", 0.26, 0.12, i * 0.13);
      }
    },
  };

  /* =========================================================
         2. CONSTANTS, PALETTE & POLYOMINO CATALOG
         ========================================================= */
  var GRID_SIZE = 8;

  // Vibrant glossy jewel-like Block Blast color palette
  var BLOCK_COLORS = [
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
  var SHAPES = [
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

  // Precompute bounding dimensions for each shape
  var TOTAL_SHAPE_WEIGHT = 0;
  for (var sIdx = 0; sIdx < SHAPES.length; sIdx++) {
    var sh = SHAPES[sIdx];
    var maxX = 0,
      maxY = 0;
    for (var cIdx = 0; cIdx < sh.cells.length; cIdx++) {
      if (sh.cells[cIdx][0] > maxX) maxX = sh.cells[cIdx][0];
      if (sh.cells[cIdx][1] > maxY) maxY = sh.cells[cIdx][1];
    }
    sh.w = maxX + 1;
    sh.h = maxY + 1;
    TOTAL_SHAPE_WEIGHT += sh.weight;
  }

  /* =========================================================
         3. CANVAS & LAYOUT STATE
         ========================================================= */
  var canvas = document.getElementById("game-canvas");
  var ctx = canvas.getContext("2d", { alpha: true });
  var canvasWrap = document.getElementById("canvas-wrap");

  var scoreEl = document.getElementById("score-display");
  var bestEl = document.getElementById("best-display");
  var comboPillEl = document.getElementById("combo-pill");
  var btnSound = document.getElementById("btn-sound");
  var iconSoundOn = document.getElementById("icon-sound-on");
  var iconSoundOff = document.getElementById("icon-sound-off");
  var btnRestart = document.getElementById("btn-restart");

  var gameOverOverlay = document.getElementById("gameover-overlay");
  var finalScoreEl = document.getElementById("final-score");
  var finalBestEl = document.getElementById("final-best");
  var newBestBadge = document.getElementById("new-best-badge");
  var btnPlayAgain = document.getElementById("btn-play-again");

  var restartOverlay = document.getElementById("restart-overlay");
  var btnCancelRestart = document.getElementById("btn-cancel-restart");
  var btnConfirmRestart = document.getElementById("btn-confirm-restart");

  var layout = {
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

  /* =========================================================
         4. GAME STATE
         ========================================================= */
  var board = []; // 8x8 array of colorIndex (-1 if empty)
  var cellAnims = []; // 8x8 array of { scale: 1 } for placement bounce
  var tray = [null, null, null];
  var score = 0;
  var displayScore = 0;
  var bestScore = parseInt(safeGetStorage(STORAGE_BEST_KEY, "0"), 10) || 0;
  var isNewBest = false;

  var comboCount = 0;
  var movesSinceClear = 0; // Combo stays alive for up to 3 placements without a clear

  var gameState = "playing"; // 'playing' | 'nomoves' | 'gameover'
  var noMovesTimer = 0;

  // Drag state
  var drag = {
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

  // Visual effects
  var particles = [];
  var floatingTexts = [];
  var clearFlashes = []; // { row, col, colorIdx, life, maxLife }
  var shakeTime = 0;
  var shakeIntensity = 0;

  /* =========================================================
         5. CUSTOM CANVAS HELPERS (NO ctx.roundRect FOR iOS 12)
         ========================================================= */
  function roundRectPath(c, x, y, w, h, r) {
    var radius = r;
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

  function drawBevelBlock(c, x, y, size, colorIdx, alpha, desaturate) {
    var col = BLOCK_COLORS[colorIdx];
    var r = Math.max(3, size * 0.17);
    var bevel = Math.max(2, size * 0.11);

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
    var innerX = x + bevel;
    var innerY = y + bevel;
    var innerSize = size - bevel * 2;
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

  /* =========================================================
         6. RESPONSIVE LAYOUT CALCULATION
         ========================================================= */
  function resizeLayout() {
    var wrapW = canvasWrap.clientWidth || window.innerWidth;
    var wrapH = canvasWrap.clientHeight || window.innerHeight - 64;

    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    layout.width = wrapW;
    layout.height = wrapH;
    layout.dpr = dpr;

    canvas.width = Math.floor(wrapW * dpr);
    canvas.height = Math.floor(wrapH * dpr);
    canvas.style.width = wrapW + "px";
    canvas.style.height = wrapH + "px";

    // Fit 8x8 board + 3-piece tray comfortably with zero scrolling
    var maxBoardW = Math.min(wrapW - 24, 440);
    // Reserve ~27% of height (min 105px, max 165px) for tray
    var trayTargetH = Math.max(105, Math.min(165, wrapH * 0.27));
    var maxBoardH = wrapH - trayTargetH - 28;
    var boardSize = Math.floor(Math.min(maxBoardW, maxBoardH));
    boardSize = Math.max(220, boardSize);

    var boardPad = Math.max(6, Math.floor(boardSize * 0.025));
    var innerSize = boardSize - boardPad * 2;
    var cellGap = Math.max(2, Math.floor(innerSize * 0.012));
    var cellSize = (innerSize - cellGap * (GRID_SIZE - 1)) / GRID_SIZE;

    // Vertically center the board + tray assembly
    var gapBetween = Math.max(12, Math.min(26, wrapH * 0.03));
    var totalContentH = boardSize + gapBetween + trayTargetH;
    var startY = Math.max(8, Math.floor((wrapH - totalContentH) * 0.45));

    layout.boardSize = boardSize;
    layout.boardPad = boardPad;
    layout.cellSize = cellSize;
    layout.cellGap = cellGap;
    layout.boardX = Math.floor((wrapW - boardSize) * 0.5);
    layout.boardY = startY;
    layout.trayY = startY + boardSize + gapBetween;
    layout.trayH = trayTargetH;

    // Tray scale so even a 5-wide piece fits cleanly inside 1/3 of board width
    var slotW = boardSize / 3;
    var maxPieceScaleW = (slotW * 0.84) / (5 * (cellSize + cellGap));
    var maxPieceScaleH = (trayTargetH * 0.78) / (3.6 * (cellSize + cellGap));
    layout.trayScale = Math.max(
      0.42,
      Math.min(0.56, Math.min(maxPieceScaleW, maxPieceScaleH)),
    );

    var slotCenterY = layout.trayY + trayTargetH * 0.48;
    layout.slotCenters = [
      { x: layout.boardX + slotW * 0.5, y: slotCenterY },
      { x: layout.boardX + slotW * 1.5, y: slotCenterY },
      { x: layout.boardX + slotW * 2.5, y: slotCenterY },
    ];

    // Update tray piece home positions
    for (var i = 0; i < 3; i++) {
      if (tray[i] && !tray[i].returning) {
        tray[i].x = layout.slotCenters[i].x;
        tray[i].y = layout.slotCenters[i].y;
      }
    }
  }

  /* =========================================================
         7. BOARD LOGIC & SMART PIECE GENERATOR
         ========================================================= */
  function initBoard() {
    board = [];
    cellAnims = [];
    for (var r = 0; r < GRID_SIZE; r++) {
      var row = [];
      var animRow = [];
      for (var c = 0; c < GRID_SIZE; c++) {
        row.push(-1);
        animRow.push({ scale: 1 });
      }
      board.push(row);
      cellAnims.push(animRow);
    }
  }

  function canPlaceShapeAt(shape, row, col) {
    var cells = shape.cells;
    for (var i = 0; i < cells.length; i++) {
      var nr = row + cells[i][1];
      var nc = col + cells[i][0];
      if (nr < 0 || nr >= GRID_SIZE || nc < 0 || nc >= GRID_SIZE) {
        return false;
      }
      if (board[nr][nc] !== -1) {
        return false;
      }
    }
    return true;
  }

  function canShapeFitAnywhere(shape) {
    var maxR = GRID_SIZE - shape.h;
    var maxC = GRID_SIZE - shape.w;
    for (var r = 0; r <= maxR; r++) {
      for (var c = 0; c <= maxC; c++) {
        if (canPlaceShapeAt(shape, r, c)) {
          return true;
        }
      }
    }
    return false;
  }

  function pickWeightedShape() {
    var roll = Math.random() * TOTAL_SHAPE_WEIGHT;
    var acc = 0;
    for (var i = 0; i < SHAPES.length; i++) {
      acc += SHAPES[i].weight;
      if (roll <= acc) return SHAPES[i];
    }
    return SHAPES[0];
  }

  function createTrayPiece(shape, slotIndex) {
    var colorIdx = Math.floor(Math.random() * BLOCK_COLORS.length);
    return {
      shape: shape,
      colorIdx: colorIdx,
      x: layout.slotCenters[slotIndex].x,
      y: layout.slotCenters[slotIndex].y,
      scale: 0.05,
      targetScale: layout.trayScale,
      returning: false,
      canFit: true,
    };
  }

  function refillTray() {
    var newShapes = [
      pickWeightedShape(),
      pickWeightedShape(),
      pickWeightedShape(),
    ];

    // Smart Piece Generator: ensure at least one piece can legally fit if any shape fits
    var anyFits = false;
    for (var i = 0; i < 3; i++) {
      if (canShapeFitAnywhere(newShapes[i])) {
        anyFits = true;
        break;
      }
    }

    if (!anyFits) {
      var fittingShapes = [];
      for (var s = 0; s < SHAPES.length; s++) {
        if (canShapeFitAnywhere(SHAPES[s])) {
          fittingShapes.push(SHAPES[s]);
        }
      }
      if (fittingShapes.length > 0) {
        var replaceSlot = Math.floor(Math.random() * 3);
        var chosen =
          fittingShapes[Math.floor(Math.random() * fittingShapes.length)];
        newShapes[replaceSlot] = chosen;
      }
    }

    for (var j = 0; j < 3; j++) {
      tray[j] = createTrayPiece(newShapes[j], j);
    }

    updateTrayFitStatus();
  }

  function updateTrayFitStatus() {
    var remaining = 0;
    var anyCanFit = false;
    for (var i = 0; i < 3; i++) {
      if (tray[i]) {
        remaining++;
        tray[i].canFit = canShapeFitAnywhere(tray[i].shape);
        if (tray[i].canFit) anyCanFit = true;
      }
    }

    if (remaining > 0 && !anyCanFit && gameState === "playing") {
      gameState = "nomoves";
      noMovesTimer = 1.15;
      spawnFloatingText(
        layout.boardX + layout.boardSize * 0.5,
        layout.boardY + layout.boardSize * 0.5,
        "NO MOVES LEFT",
        "#ff6b6b",
        26,
      );
      SFX.gameOver();
    }
  }

  /* =========================================================
         8. PLACEMENT, LINE CLEARS, COMBOS & SCORING
         ========================================================= */
  function computePotentialClears(shape, row, col) {
    // Temporarily mark cells to check completed rows/cols
    var tempSet = {};
    for (var i = 0; i < shape.cells.length; i++) {
      var rr = row + shape.cells[i][1];
      var cc = col + shape.cells[i][0];
      tempSet[rr + "," + cc] = true;
    }

    var fullRows = [];
    var fullCols = [];

    for (var r = 0; r < GRID_SIZE; r++) {
      var rowFull = true;
      for (var c = 0; c < GRID_SIZE; c++) {
        if (board[r][c] === -1 && !tempSet[r + "," + c]) {
          rowFull = false;
          break;
        }
      }
      if (rowFull) fullRows.push(r);
    }

    for (var c2 = 0; c2 < GRID_SIZE; c2++) {
      var colFull = true;
      for (var r2 = 0; r2 < GRID_SIZE; r2++) {
        if (board[r2][c2] === -1 && !tempSet[r2 + "," + c2]) {
          colFull = false;
          break;
        }
      }
      if (colFull) fullCols.push(c2);
    }

    return { rows: fullRows, cols: fullCols };
  }

  function placePiece(piece, row, col) {
    var cells = piece.shape.cells;
    for (var i = 0; i < cells.length; i++) {
      var r = row + cells[i][1];
      var c = col + cells[i][0];
      board[r][c] = piece.colorIdx;
      cellAnims[r][c].scale = 1.24; // Snap bounce
    }

    // Base placement points (+1 per block cell)
    var gained = cells.length;

    // Check completed rows & columns
    var fullRows = [];
    var fullCols = [];

    for (var r2 = 0; r2 < GRID_SIZE; r2++) {
      var rowOk = true;
      for (var c2 = 0; c2 < GRID_SIZE; c2++) {
        if (board[r2][c2] === -1) {
          rowOk = false;
          break;
        }
      }
      if (rowOk) fullRows.push(r2);
    }

    for (var c3 = 0; c3 < GRID_SIZE; c3++) {
      var colOk = true;
      for (var r3 = 0; r3 < GRID_SIZE; r3++) {
        if (board[r3][c3] === -1) {
          colOk = false;
          break;
        }
      }
      if (colOk) fullCols.push(c3);
    }

    var totalLines = fullRows.length + fullCols.length;
    var centerPx = getCellRect(
      row + piece.shape.h * 0.5 - 0.5,
      col + piece.shape.w * 0.5 - 0.5,
    );

    if (totalLines > 0) {
      comboCount++;
      movesSinceClear = 0;

      // Clear cells & spawn shatter particles
      var clearedMap = {};
      for (var ri = 0; ri < fullRows.length; ri++) {
        var fr = fullRows[ri];
        for (var fc = 0; fc < GRID_SIZE; fc++) {
          clearedMap[fr + "," + fc] = board[fr][fc];
        }
      }
      for (var ci = 0; ci < fullCols.length; ci++) {
        var fcol = fullCols[ci];
        for (var frow = 0; frow < GRID_SIZE; frow++) {
          clearedMap[frow + "," + fcol] = board[frow][fcol];
        }
      }

      var keys = Object.keys(clearedMap);
      for (var k = 0; k < keys.length; k++) {
        var parts = keys[k].split(",");
        var cr = parseInt(parts[0], 10);
        var cc = parseInt(parts[1], 10);
        var cIdx = clearedMap[keys[k]];
        board[cr][cc] = -1;
        clearFlashes.push({
          row: cr,
          col: cc,
          colorIdx: cIdx,
          life: 0.28,
          maxLife: 0.28,
        });
        spawnCellParticles(cr, cc, cIdx);
      }

      // Multi-line + Combo scoring
      var lineBase = totalLines * 10;
      var multiMult =
        totalLines === 1
          ? 1
          : totalLines === 2
            ? 1.5
            : totalLines === 3
              ? 2.2
              : 3.0;
      var comboMult = 1 + (comboCount - 1) * 0.5;
      var linePoints = Math.round(lineBase * multiMult * comboMult);
      gained += linePoints;

      // Check All-Clear board bonus
      var boardEmpty = true;
      for (var er = 0; er < GRID_SIZE; er++) {
        for (var ec = 0; ec < GRID_SIZE; ec++) {
          if (board[er][ec] !== -1) {
            boardEmpty = false;
            break;
          }
        }
        if (!boardEmpty) break;
      }
      if (boardEmpty) {
        gained += 300;
        spawnFloatingText(
          layout.boardX + layout.boardSize * 0.5,
          layout.boardY + layout.boardSize * 0.36,
          "ALL CLEAR! +300",
          "#ffd166",
          26,
        );
      }

      // Floating callouts
      var callout = "";
      var calloutColor = "#ffffff";
      if (totalLines >= 4) {
        callout = "UNBELIEVABLE!";
        calloutColor = "#ea80fc";
      } else if (totalLines === 3) {
        callout = "AMAZING!";
        calloutColor = "#00e5ff";
      } else if (totalLines === 2) {
        callout = "GREAT!";
        calloutColor = "#69f0ae";
      } else if (comboCount >= 2) {
        callout = "COMBO x" + comboCount + "!";
        calloutColor = "#ffd166";
      } else {
        callout = "GOOD!";
        calloutColor = "#ffffff";
      }

      spawnFloatingText(centerPx.x, centerPx.y - 16, callout, calloutColor, 22);
      if (totalLines >= 2 && comboCount >= 2) {
        spawnFloatingText(
          centerPx.x,
          centerPx.y + 12,
          "COMBO x" + comboCount + "!",
          "#ffd166",
          18,
        );
      }
      spawnFloatingText(
        centerPx.x,
        centerPx.y - 42,
        "+" + gained,
        "#ffffff",
        17,
      );

      // Micro screen shake
      if (totalLines >= 2 || comboCount >= 2) {
        shakeTime = 0.22;
        shakeIntensity = Math.min(8, 2.5 + totalLines * 1.4 + comboCount * 0.6);
      }

      SFX.clear(totalLines, comboCount);
    } else {
      movesSinceClear++;
      if (movesSinceClear >= 3) {
        comboCount = 0;
      }
      SFX.place();
    }

    addScore(gained);
    updateComboUI();
  }

  function addScore(points) {
    score += points;
    if (score > bestScore) {
      bestScore = score;
      isNewBest = true;
      safeSetStorage(STORAGE_BEST_KEY, bestScore);
      bestEl.textContent = bestScore;
    }
    scoreEl.classList.remove("bump");
    // Force reflow for crisp CSS bump
    void scoreEl.offsetWidth;
    scoreEl.classList.add("bump");
  }

  function updateComboUI() {
    if (comboCount >= 2) {
      comboPillEl.textContent = "COMBO x" + comboCount;
      comboPillEl.classList.add("active");
    } else {
      comboPillEl.classList.remove("active");
    }
  }

  /* =========================================================
         9. PARTICLES & FLOATING TEXTS
         ========================================================= */
  function getCellRect(row, col) {
    var step = layout.cellSize + layout.cellGap;
    return {
      x: layout.boardX + layout.boardPad + col * step,
      y: layout.boardY + layout.boardPad + row * step,
      size: layout.cellSize,
    };
  }

  function spawnCellParticles(row, col, colorIdx) {
    var rect = getCellRect(row, col);
    var cx = rect.x + rect.size * 0.5;
    var cy = rect.y + rect.size * 0.5;
    var colObj = BLOCK_COLORS[colorIdx] || BLOCK_COLORS[0];

    // 4 lightweight particles per cleared cell (keeps 60fps on iPhone 6s)
    for (var i = 0; i < 4; i++) {
      var angle = Math.PI * 0.5 * i + (Math.random() * 0.6 - 0.3);
      var speed = 70 + Math.random() * 140;
      particles.push({
        x: cx + (Math.random() - 0.5) * rect.size * 0.4,
        y: cy + (Math.random() - 0.5) * rect.size * 0.4,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: rect.size * (0.22 + Math.random() * 0.16),
        color: i % 2 === 0 ? colObj.main : colObj.light,
        life: 0.45 + Math.random() * 0.2,
        maxLife: 0.65,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 10,
      });
    }
  }

  function spawnFloatingText(x, y, text, color, fontSize) {
    // Clamp within canvas bounds
    var safeX = Math.max(70, Math.min(layout.width - 70, x));
    var safeY = Math.max(40, Math.min(layout.height - 60, y));
    floatingTexts.push({
      x: safeX,
      y: safeY,
      text: text,
      color: color || "#ffffff",
      fontSize: fontSize || 20,
      life: 0.95,
      maxLife: 0.95,
    });
  }

  /* =========================================================
         10. INPUT HANDLING (TOUCH + MOUSE, iOS 12 SAFE)
         ========================================================= */
  function getCanvasPoint(clientX, clientY) {
    var rect = canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  function findTraySlotHit(px, py) {
    // Generous hitbox across the entire tray area
    if (py < layout.trayY - 18 || py > layout.trayY + layout.trayH + 40) {
      return -1;
    }
    var slotW = layout.boardSize / 3;
    var relX = px - layout.boardX;
    var idx = Math.floor(relX / slotW);
    if (idx < 0) idx = 0;
    if (idx > 2) idx = 2;

    if (tray[idx] && !tray[idx].returning) {
      return idx;
    }
    // Fallback: check nearest available slot within generous distance
    var bestIdx = -1;
    var bestDist = 85;
    for (var i = 0; i < 3; i++) {
      if (!tray[i] || tray[i].returning) continue;
      var dx = px - layout.slotCenters[i].x;
      var dy = py - layout.slotCenters[i].y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function updateDragHover() {
    if (!drag.active || !drag.piece) return;
    var shape = drag.piece.shape;
    var step = layout.cellSize + layout.cellGap;

    // Top-left corner of the dragged piece's bounding box in board coordinates
    var pieceW = shape.w * step - layout.cellGap;
    var pieceH = shape.h * step - layout.cellGap;
    var topLeftX = drag.curX - pieceW * 0.5;
    var topLeftY = drag.curY - drag.liftOffset - pieceH * 0.5;

    var rawCol = (topLeftX - (layout.boardX + layout.boardPad)) / step;
    var rawRow = (topLeftY - (layout.boardY + layout.boardPad)) / step;

    var snapCol = Math.round(rawCol);
    var snapRow = Math.round(rawRow);

    var valid = false;
    if (canPlaceShapeAt(shape, snapRow, snapCol)) {
      valid = true;
    } else {
      // Forgiving 0.45-cell magnetic snap check on immediate neighbors
      var bestDist = 0.55;
      var offsets = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (var i = 0; i < offsets.length; i++) {
        var nr = snapRow + offsets[i][0];
        var nc = snapCol + offsets[i][1];
        if (canPlaceShapeAt(shape, nr, nc)) {
          var dist = Math.sqrt(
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

    drag.hoverValid = valid;
    if (valid) {
      drag.hoverRow = snapRow;
      drag.hoverCol = snapCol;
      var clears = computePotentialClears(shape, snapRow, snapCol);
      drag.previewRows = clears.rows;
      drag.previewCols = clears.cols;
    } else {
      drag.hoverRow = -1;
      drag.hoverCol = -1;
      drag.previewRows = [];
      drag.previewCols = [];
    }
  }

  function startDrag(px, py, isTouch, touchId) {
    if (gameState !== "playing" || drag.active) return;
    var slotIdx = findTraySlotHit(px, py);
    if (slotIdx === -1) return;

    var piece = tray[slotIdx];
    tray[slotIdx] = null;

    drag.active = true;
    drag.slotIndex = slotIdx;
    drag.piece = piece;
    drag.isTouch = isTouch;
    drag.touchId = touchId;
    drag.pointerX = px;
    drag.pointerY = py;
    drag.curX = piece.x;
    drag.curY = piece.y;
    drag.scale = piece.scale;
    drag.liftOffset = 0;
    // Lift piece upward on touch so finger never obscures target cells
    drag.targetLift = isTouch
      ? Math.max(76, Math.min(98, layout.cellSize * 2.15))
      : 0;
    drag.hoverValid = false;
    drag.previewRows = [];
    drag.previewCols = [];

    SFX.pickup();
    updateDragHover();
  }

  function moveDrag(px, py) {
    if (!drag.active) return;
    drag.pointerX = px;
    drag.pointerY = py;
    drag.curX = px;
    drag.curY = py;
    updateDragHover();
  }

  function endDrag() {
    if (!drag.active) return;
    updateDragHover();

    var piece = drag.piece;
    var slotIdx = drag.slotIndex;

    if (drag.hoverValid) {
      placePiece(piece, drag.hoverRow, drag.hoverCol);

      // Check if all 3 tray slots are now empty
      var allEmpty = true;
      for (var i = 0; i < 3; i++) {
        if (tray[i] !== null) {
          allEmpty = false;
          break;
        }
      }
      if (allEmpty) {
        refillTray();
      } else {
        updateTrayFitStatus();
      }
    } else {
      // Spring back to tray slot
      piece.x = drag.curX;
      piece.y = drag.curY - drag.liftOffset;
      piece.scale = drag.scale;
      piece.targetScale = layout.trayScale;
      piece.returning = true;
      tray[slotIdx] = piece;
      SFX.invalid();
    }

    drag.active = false;
    drag.piece = null;
    drag.slotIndex = -1;
    drag.touchId = null;
    drag.hoverValid = false;
    drag.previewRows = [];
    drag.previewCols = [];
  }

  // Touch Events (passive: false for iOS 12-14 Safari)
  canvas.addEventListener(
    "touchstart",
    function (e) {
      e.preventDefault();
      unlockAudio();
      if (e.changedTouches.length > 0 && !drag.active) {
        var t = e.changedTouches[0];
        var pt = getCanvasPoint(t.clientX, t.clientY);
        startDrag(pt.x, pt.y, true, t.identifier);
      }
    },
    { passive: false },
  );

  canvas.addEventListener(
    "touchmove",
    function (e) {
      e.preventDefault();
      if (!drag.active || !drag.isTouch) return;
      for (var i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === drag.touchId) {
          var pt = getCanvasPoint(
            e.changedTouches[i].clientX,
            e.changedTouches[i].clientY,
          );
          moveDrag(pt.x, pt.y);
          break;
        }
      }
    },
    { passive: false },
  );

  canvas.addEventListener(
    "touchend",
    function (e) {
      e.preventDefault();
      if (!drag.active || !drag.isTouch) return;
      for (var i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === drag.touchId) {
          endDrag();
          break;
        }
      }
    },
    { passive: false },
  );

  canvas.addEventListener(
    "touchcancel",
    function (e) {
      e.preventDefault();
      if (drag.active && drag.isTouch) {
        endDrag();
      }
    },
    { passive: false },
  );

  // Mouse Events (Desktop)
  canvas.addEventListener("mousedown", function (e) {
    if (e.button !== 0) return;
    unlockAudio();
    var pt = getCanvasPoint(e.clientX, e.clientY);
    startDrag(pt.x, pt.y, false, null);
  });

  window.addEventListener("mousemove", function (e) {
    if (!drag.active || drag.isTouch) return;
    var pt = getCanvasPoint(e.clientX, e.clientY);
    moveDrag(pt.x, pt.y);
  });

  window.addEventListener("mouseup", function () {
    if (!drag.active || drag.isTouch) return;
    endDrag();
  });

  /* =========================================================
         11. HUD BUTTONS & MODALS
         ========================================================= */
  function updateSoundIcon() {
    iconSoundOn.style.display = soundEnabled ? "block" : "none";
    iconSoundOff.style.display = soundEnabled ? "none" : "block";
  }

  btnSound.addEventListener("click", function () {
    soundEnabled = !soundEnabled;
    safeSetStorage(STORAGE_SOUND_KEY, soundEnabled ? "1" : "0");
    updateSoundIcon();
    if (soundEnabled) {
      unlockAudio();
      SFX.pickup();
    }
  });

  btnRestart.addEventListener("click", function () {
    unlockAudio();
    if (score > 0 && gameState === "playing") {
      restartOverlay.classList.add("visible");
    } else {
      startNewGame();
    }
  });

  btnCancelRestart.addEventListener("click", function () {
    restartOverlay.classList.remove("visible");
  });

  btnConfirmRestart.addEventListener("click", function () {
    restartOverlay.classList.remove("visible");
    startNewGame();
  });

  btnPlayAgain.addEventListener("click", function () {
    gameOverOverlay.classList.remove("visible");
    startNewGame();
  });

  function showGameOver() {
    gameState = "gameover";
    finalScoreEl.textContent = score;
    finalBestEl.textContent = bestScore;
    if (isNewBest && score > 0) {
      newBestBadge.classList.add("show");
    } else {
      newBestBadge.classList.remove("show");
    }
    gameOverOverlay.classList.add("visible");
  }

  function startNewGame() {
    initBoard();
    score = 0;
    displayScore = 0;
    isNewBest = false;
    comboCount = 0;
    movesSinceClear = 0;
    gameState = "playing";
    noMovesTimer = 0;
    particles = [];
    floatingTexts = [];
    clearFlashes = [];
    shakeTime = 0;
    drag.active = false;
    drag.piece = null;

    scoreEl.textContent = "0";
    bestEl.textContent = bestScore;
    updateComboUI();
    refillTray();
  }

  /* =========================================================
         12. UPDATE & RENDER LOOP (60FPS)
         ========================================================= */
  function update(dt) {
    // Smooth score count-up
    if (displayScore < score) {
      var diff = score - displayScore;
      displayScore += Math.max(1, Math.ceil(diff * dt * 14));
      if (displayScore > score) displayScore = score;
      scoreEl.textContent = displayScore;
    }

    // Screen shake decay
    if (shakeTime > 0) {
      shakeTime -= dt;
      if (shakeTime < 0) shakeTime = 0;
    }

    // No moves beat before Game Over overlay
    if (gameState === "nomoves") {
      noMovesTimer -= dt;
      if (noMovesTimer <= 0) {
        showGameOver();
      }
    }

    // Cell placement bounce recovery
    for (var r = 0; r < GRID_SIZE; r++) {
      for (var c = 0; c < GRID_SIZE; c++) {
        var ca = cellAnims[r][c];
        if (ca.scale > 1.001) {
          ca.scale += (1 - ca.scale) * Math.min(1, dt * 16);
          if (Math.abs(ca.scale - 1) < 0.005) ca.scale = 1;
        }
      }
    }

    // Tray piece spawn pop-in & spring-back animation
    for (var i = 0; i < 3; i++) {
      var p = tray[i];
      if (!p) continue;
      p.scale += (p.targetScale - p.scale) * Math.min(1, dt * 14);
      if (p.returning) {
        var targetX = layout.slotCenters[i].x;
        var targetY = layout.slotCenters[i].y;
        p.x += (targetX - p.x) * Math.min(1, dt * 18);
        p.y += (targetY - p.y) * Math.min(1, dt * 18);
        if (Math.abs(p.x - targetX) < 1 && Math.abs(p.y - targetY) < 1) {
          p.x = targetX;
          p.y = targetY;
          p.returning = false;
        }
      }
    }

    // Dragged piece smooth scale & touch lift
    if (drag.active) {
      drag.scale += (1.0 - drag.scale) * Math.min(1, dt * 20);
      drag.liftOffset +=
        (drag.targetLift - drag.liftOffset) * Math.min(1, dt * 22);
      drag.curX += (drag.pointerX - drag.curX) * Math.min(1, dt * 32);
      drag.curY += (drag.pointerY - drag.curY) * Math.min(1, dt * 32);
      updateDragHover();
    }

    // Clear flashes
    for (var f = clearFlashes.length - 1; f >= 0; f--) {
      clearFlashes[f].life -= dt;
      if (clearFlashes[f].life <= 0) {
        clearFlashes.splice(f, 1);
      }
    }

    // Particles
    for (var pt = particles.length - 1; pt >= 0; pt--) {
      var part = particles[pt];
      part.life -= dt;
      if (part.life <= 0) {
        particles.splice(pt, 1);
      } else {
        part.x += part.vx * dt;
        part.y += part.vy * dt;
        part.vy += 380 * dt; // Gravity
        part.rot += part.vrot * dt;
      }
    }

    // Floating texts
    for (var ft = floatingTexts.length - 1; ft >= 0; ft--) {
      var ftxt = floatingTexts[ft];
      ftxt.life -= dt;
      if (ftxt.life <= 0) {
        floatingTexts.splice(ft, 1);
      } else {
        ftxt.y -= 36 * dt;
      }
    }
  }

  function render() {
    ctx.save();
    ctx.scale(layout.dpr, layout.dpr);
    ctx.clearRect(0, 0, layout.width, layout.height);

    // Apply subtle screen shake
    if (shakeTime > 0) {
      var sx = (Math.random() - 0.5) * 2 * shakeIntensity * (shakeTime / 0.22);
      var sy = (Math.random() - 0.5) * 2 * shakeIntensity * (shakeTime / 0.22);
      ctx.translate(sx, sy);
    }

    // 1. Draw 8x8 Board Container
    var bx = layout.boardX;
    var by = layout.boardY;
    var bs = layout.boardSize;

    roundRectPath(ctx, bx, by, bs, bs, 16);
    ctx.fillStyle = "#0e1526";
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ctx.stroke();

    // Build lookup for line-clear preview highlight
    var previewRowMap = {};
    var previewColMap = {};
    if (drag.active && drag.hoverValid) {
      for (var pr = 0; pr < drag.previewRows.length; pr++) {
        previewRowMap[drag.previewRows[pr]] = true;
      }
      for (var pc = 0; pc < drag.previewCols.length; pc++) {
        previewColMap[drag.previewCols[pc]] = true;
      }
    }

    // 2. Draw Empty Slots & Placed Blocks
    for (var r = 0; r < GRID_SIZE; r++) {
      for (var c = 0; c < GRID_SIZE; c++) {
        var rect = getCellRect(r, c);

        // Empty recessed slot
        roundRectPath(
          ctx,
          rect.x,
          rect.y,
          rect.size,
          rect.size,
          Math.max(3, rect.size * 0.16),
        );
        ctx.fillStyle = "#18233d";
        ctx.fill();

        var inPreviewLine = previewRowMap[r] || previewColMap[c];

        if (board[r][c] !== -1) {
          var ca = cellAnims[r][c];
          var s = rect.size * ca.scale;
          var offset = (s - rect.size) * 0.5;
          // Signature Block Blast Line-Clear Preview: recolor & glow entire completing row/col!
          var drawColorIdx =
            inPreviewLine && drag.piece ? drag.piece.colorIdx : board[r][c];
          drawBevelBlock(
            ctx,
            rect.x - offset,
            rect.y - offset,
            s,
            drawColorIdx,
            1,
            false,
          );

          if (inPreviewLine && drag.piece) {
            roundRectPath(
              ctx,
              rect.x,
              rect.y,
              rect.size,
              rect.size,
              Math.max(3, rect.size * 0.16),
            );
            ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
            ctx.fill();
          }
        } else if (inPreviewLine && drag.piece) {
          // Subtle glow on empty cells of a completing line
          roundRectPath(
            ctx,
            rect.x,
            rect.y,
            rect.size,
            rect.size,
            Math.max(3, rect.size * 0.16),
          );
          ctx.fillStyle = BLOCK_COLORS[drag.piece.colorIdx].glow;
          ctx.fill();
        }
      }
    }

    // 3. Draw Ghost Preview on Grid
    if (drag.active && drag.hoverValid && drag.piece) {
      var gCells = drag.piece.shape.cells;
      for (var gi = 0; gi < gCells.length; gi++) {
        var gr = drag.hoverRow + gCells[gi][1];
        var gc = drag.hoverCol + gCells[gi][0];
        var gRect = getCellRect(gr, gc);
        drawBevelBlock(
          ctx,
          gRect.x,
          gRect.y,
          gRect.size,
          drag.piece.colorIdx,
          0.42,
          false,
        );
      }
    }

    // 4. Draw Line-Clear Flash & Shrink Tiles
    for (var fl = 0; fl < clearFlashes.length; fl++) {
      var cf = clearFlashes[fl];
      var progress = cf.life / cf.maxLife;
      var fRect = getCellRect(cf.row, cf.col);
      var fSize = fRect.size * progress;
      var fOff = (fRect.size - fSize) * 0.5;
      roundRectPath(
        ctx,
        fRect.x + fOff,
        fRect.y + fOff,
        fSize,
        fSize,
        Math.max(2, fSize * 0.2),
      );
      ctx.fillStyle = "#ffffff";
      ctx.globalAlpha = progress * 0.85;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    // 5. Draw 3-Piece Tray
    for (var ti = 0; ti < 3; ti++) {
      var tp = tray[ti];
      if (!tp) continue;
      var isUnplaceable = !tp.canFit && !tp.returning;
      drawPieceCentered(
        tp.shape,
        tp.colorIdx,
        tp.x,
        tp.y,
        tp.scale,
        isUnplaceable ? 0.45 : 1,
        isUnplaceable,
      );
    }

    // 6. Draw Dragged Piece (on top of everything)
    if (drag.active && drag.piece) {
      var dy = drag.curY - drag.liftOffset;
      // Soft drop shadow beneath lifted piece
      ctx.save();
      ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
      ctx.shadowBlur = 16;
      ctx.shadowOffsetY = 10;
      drawPieceCentered(
        drag.piece.shape,
        drag.piece.colorIdx,
        drag.curX,
        dy,
        drag.scale,
        0.96,
        false,
      );
      ctx.restore();
    }

    // 7. Draw Particles
    for (var pi = 0; pi < particles.length; pi++) {
      var part = particles[pi];
      var pAlpha = Math.max(0, part.life / part.maxLife);
      ctx.save();
      ctx.globalAlpha = pAlpha;
      ctx.translate(part.x, part.y);
      ctx.rotate(part.rot);
      ctx.fillStyle = part.color;
      var half = part.size * 0.5;
      ctx.fillRect(-half, -half, part.size, part.size);
      ctx.restore();
    }

    // 8. Draw Floating Callouts
    for (var fi = 0; fi < floatingTexts.length; fi++) {
      var ftxt = floatingTexts[fi];
      var tAlpha = Math.min(1, (ftxt.life / ftxt.maxLife) * 1.6);
      ctx.save();
      ctx.globalAlpha = tAlpha;
      ctx.font =
        "800 " +
        ftxt.fontSize +
        'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.lineWidth = 4;
      ctx.strokeStyle = "rgba(11, 16, 30, 0.85)";
      ctx.strokeText(ftxt.text, ftxt.x, ftxt.y);
      ctx.fillStyle = ftxt.color;
      ctx.fillText(ftxt.text, ftxt.x, ftxt.y);
      ctx.restore();
    }

    ctx.restore();
  }

  function drawPieceCentered(
    shape,
    colorIdx,
    cx,
    cy,
    scale,
    alpha,
    desaturate,
  ) {
    var cellS = layout.cellSize * scale;
    var gapS = layout.cellGap * scale;
    var step = cellS + gapS;
    var totalW = shape.w * step - gapS;
    var totalH = shape.h * step - gapS;
    var startX = cx - totalW * 0.5;
    var startY = cy - totalH * 0.5;

    for (var i = 0; i < shape.cells.length; i++) {
      var gx = shape.cells[i][0];
      var gy = shape.cells[i][1];
      drawBevelBlock(
        ctx,
        startX + gx * step,
        startY + gy * step,
        cellS,
        colorIdx,
        alpha,
        desaturate,
      );
    }
  }

  var lastTime = 0;
  function loop(timestamp: number) {
    if (!lastTime) lastTime = timestamp;
    var dt = (timestamp - lastTime) / 1000;
    lastTime = timestamp;
    if (dt > 0.05) dt = 0.05; // Clamp delta for tab switching

    update(dt);
    render();
    window.requestAnimationFrame(loop);
  }

  /* =========================================================
         13. BOOTSTRAP & RESIZE LISTENERS
         ========================================================= */
  window.addEventListener("resize", resizeLayout);
  window.addEventListener("orientationchange", function () {
    setTimeout(resizeLayout, 180);
  });

  // Prevent iOS Safari bounce scroll on document body
  document.addEventListener(
    "touchmove",
    function (e) {
      if (e.target === canvas || e.target === document.body) {
        e.preventDefault();
      }
    },
    { passive: false },
  );

  window.onload = function () {
    updateSoundIcon();
    resizeLayout();
    startNewGame();
    window.requestAnimationFrame(loop);
  };
}

main();
