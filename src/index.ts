import * as audio from "./lib/audio";
import * as board from "./lib/board";
import * as config from "./lib/config";
import * as drag from "./lib/drag";
import * as layout from "./lib/layout";
import { drawBevelBlock, drawPieceCentered, roundRectPath } from "./lib/render";
import { SHAPES } from "./lib/shapes";
import * as storage from "./lib/storage";
import * as ui from "./lib/ui";

function main() {
  /* =========================================================
         4. GAME STATE
         ========================================================= */

  var tray: (board.TrayPiece | null)[] = [null, null, null];
  var score = 0;
  var displayScore = 0;
  var bestScore = storage.getBestScore();
  var isNewBest = false;

  var comboCount = 0;
  var movesSinceClear = 0; // Combo stays alive for up to 3 placements without a clear

  var gameState: "playing" | "nomoves" | "gameover" = "playing"; // 'playing' | 'nomoves' | 'gameover'
  var noMovesTimer = 0;

  // Visual effects
  var particles = [];
  var floatingTexts = [];
  var clearFlashes = []; // { row, col, colorIdx, life, maxLife }
  var shakeTime = 0;
  var shakeIntensity = 0;

  /* =========================================================
         7. BOARD LOGIC & SMART PIECE GENERATOR
         ========================================================= */

  function refillTray() {
    var newShapes = [
      board.pickWeightedShape(),
      board.pickWeightedShape(),
      board.pickWeightedShape(),
    ];

    // Smart Piece Generator: ensure at least one piece can legally fit if any shape fits
    var anyFits = false;
    for (var i = 0; i < 3; i++) {
      if (board.canShapeFitAnywhere(newShapes[i])) {
        anyFits = true;
        break;
      }
    }

    if (!anyFits) {
      var fittingShapes = [];
      for (var s = 0; s < SHAPES.length; s++) {
        if (board.canShapeFitAnywhere(SHAPES[s])) {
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
      tray[j] = board.createTrayPiece(newShapes[j], j);
    }

    updateTrayFitStatus();
  }

  function updateTrayFitStatus() {
    var remaining = 0;
    var anyCanFit = false;
    for (var i = 0; i < 3; i++) {
      const tp = tray[i];
      if (tp) {
        remaining++;
        tp.canFit = board.canShapeFitAnywhere(tp.shape);
        if (tp.canFit) anyCanFit = true;
      }
    }

    if (remaining > 0 && !anyCanFit && gameState === "playing") {
      gameState = "nomoves";
      noMovesTimer = 1.15;
      spawnFloatingText(
        layout.state.boardX + layout.state.boardSize * 0.5,
        layout.state.boardY + layout.state.boardSize * 0.5,
        "NO MOVES LEFT",
        "#ff6b6b",
        26,
      );
      audio.SFX.gameOver();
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

    for (var r = 0; r < config.GRID_SIZE; r++) {
      var rowFull = true;
      for (var c = 0; c < config.GRID_SIZE; c++) {
        if (board.board[r][c] === -1 && !tempSet[r + "," + c]) {
          rowFull = false;
          break;
        }
      }
      if (rowFull) fullRows.push(r);
    }

    for (var c2 = 0; c2 < config.GRID_SIZE; c2++) {
      var colFull = true;
      for (var r2 = 0; r2 < config.GRID_SIZE; r2++) {
        if (board.board[r2][c2] === -1 && !tempSet[r2 + "," + c2]) {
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
      board.board[r][c] = piece.colorIdx;
      board.cellAnims[r][c].scale = 1.24; // Snap bounce
    }

    // Base placement points (+1 per block cell)
    var gained = cells.length;

    // Check completed rows & columns
    var fullRows = [];
    var fullCols = [];

    for (var r2 = 0; r2 < config.GRID_SIZE; r2++) {
      var rowOk = true;
      for (var c2 = 0; c2 < config.GRID_SIZE; c2++) {
        if (board.board[r2][c2] === -1) {
          rowOk = false;
          break;
        }
      }
      if (rowOk) fullRows.push(r2);
    }

    for (var c3 = 0; c3 < config.GRID_SIZE; c3++) {
      var colOk = true;
      for (var r3 = 0; r3 < config.GRID_SIZE; r3++) {
        if (board.board[r3][c3] === -1) {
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
        for (var fc = 0; fc < config.GRID_SIZE; fc++) {
          clearedMap[fr + "," + fc] = board.board[fr][fc];
        }
      }
      for (var ci = 0; ci < fullCols.length; ci++) {
        var fcol = fullCols[ci];
        for (var frow = 0; frow < config.GRID_SIZE; frow++) {
          clearedMap[frow + "," + fcol] = board.board[frow][fcol];
        }
      }

      var keys = Object.keys(clearedMap);
      for (var k = 0; k < keys.length; k++) {
        var parts = keys[k].split(",");
        var cr = parseInt(parts[0], 10);
        var cc = parseInt(parts[1], 10);
        var cIdx = clearedMap[keys[k]];
        board.board[cr][cc] = -1;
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
      for (var er = 0; er < config.GRID_SIZE; er++) {
        for (var ec = 0; ec < config.GRID_SIZE; ec++) {
          if (board.board[er][ec] !== -1) {
            boardEmpty = false;
            break;
          }
        }
        if (!boardEmpty) break;
      }
      if (boardEmpty) {
        gained += 300;
        spawnFloatingText(
          layout.state.boardX + layout.state.boardSize * 0.5,
          layout.state.boardY + layout.state.boardSize * 0.36,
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

      audio.SFX.clear(totalLines, comboCount);
    } else {
      movesSinceClear++;
      if (movesSinceClear >= 3) {
        comboCount = 0;
      }
      audio.SFX.place();
    }

    addScore(gained);
    updateComboUI();
  }

  function addScore(points) {
    score += points;
    if (score > bestScore) {
      bestScore = score;
      isNewBest = true;
      storage.setBestScore(bestScore);
      ui.bestEl.textContent = String(bestScore);
    }
    ui.scoreEl.classList.remove("bump");
    // Force reflow for crisp CSS bump
    void ui.scoreEl.offsetWidth;
    ui.scoreEl.classList.add("bump");
  }

  function updateComboUI() {
    if (comboCount >= 2) {
      ui.comboPillEl.textContent = "COMBO x" + comboCount;
      ui.comboPillEl.classList.add("active");
    } else {
      ui.comboPillEl.classList.remove("active");
    }
  }

  /* =========================================================
         9. PARTICLES & FLOATING TEXTS
         ========================================================= */
  function getCellRect(row, col) {
    var step = layout.state.cellSize + layout.state.cellGap;
    return {
      x: layout.state.boardX + layout.state.boardPad + col * step,
      y: layout.state.boardY + layout.state.boardPad + row * step,
      size: layout.state.cellSize,
    };
  }

  function spawnCellParticles(row, col, colorIdx) {
    var rect = getCellRect(row, col);
    var cx = rect.x + rect.size * 0.5;
    var cy = rect.y + rect.size * 0.5;
    var colObj = config.BLOCK_COLORS[colorIdx] || config.BLOCK_COLORS[0];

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
    // Clamp within ui.canvas bounds
    var safeX = Math.max(70, Math.min(layout.state.width - 70, x));
    var safeY = Math.max(40, Math.min(layout.state.height - 60, y));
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
    var rect = ui.canvas.getBoundingClientRect();
    return {
      x: clientX - rect.left,
      y: clientY - rect.top,
    };
  }

  function findTraySlotHit(px, py) {
    // Generous hitbox across the entire tray area
    if (
      py < layout.state.trayY - 18 ||
      py > layout.state.trayY + layout.state.trayH + 40
    ) {
      return -1;
    }
    var slotW = layout.state.boardSize / 3;
    var relX = px - layout.state.boardX;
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
      var dx = px - layout.state.slotCenters[i].x;
      var dy = py - layout.state.slotCenters[i].y;
      var d = Math.sqrt(dx * dx + dy * dy);
      if (d < bestDist) {
        bestDist = d;
        bestIdx = i;
      }
    }
    return bestIdx;
  }

  function updateDragHover() {
    if (!drag.state.active || !drag.state.piece) return;
    var shape = drag.state.piece.shape;
    var step = layout.state.cellSize + layout.state.cellGap;

    // Top-left corner of the dragged piece's bounding box in board coordinates
    var pieceW = shape.w * step - layout.state.cellGap;
    var pieceH = shape.h * step - layout.state.cellGap;
    var topLeftX = drag.state.curX - pieceW * 0.5;
    var topLeftY = drag.state.curY - drag.state.liftOffset - pieceH * 0.5;

    var rawCol =
      (topLeftX - (layout.state.boardX + layout.state.boardPad)) / step;
    var rawRow =
      (topLeftY - (layout.state.boardY + layout.state.boardPad)) / step;

    var snapCol = Math.round(rawCol);
    var snapRow = Math.round(rawRow);

    var valid = false;
    if (board.canPlaceShapeAt(shape, snapRow, snapCol)) {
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
        if (board.canPlaceShapeAt(shape, nr, nc)) {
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

    drag.state.hoverValid = valid;
    if (valid) {
      drag.state.hoverRow = snapRow;
      drag.state.hoverCol = snapCol;
      var clears = computePotentialClears(shape, snapRow, snapCol);
      drag.state.previewRows = clears.rows;
      drag.state.previewCols = clears.cols;
    } else {
      drag.state.hoverRow = -1;
      drag.state.hoverCol = -1;
      drag.state.previewRows = [];
      drag.state.previewCols = [];
    }
  }

  function startDrag(px, py, isTouch, touchId) {
    if (gameState !== "playing" || drag.state.active) return;
    var slotIdx = findTraySlotHit(px, py);
    if (slotIdx === -1) return;

    var piece = tray[slotIdx];
    tray[slotIdx] = null;

    drag.state.active = true;
    drag.state.slotIndex = slotIdx;
    drag.state.piece = piece;
    drag.state.isTouch = isTouch;
    drag.state.touchId = touchId;
    drag.state.pointerX = px;
    drag.state.pointerY = py;
    drag.state.curX = piece.x;
    drag.state.curY = piece.y;
    drag.state.scale = piece.scale;
    drag.state.liftOffset = 0;
    // Lift piece upward on touch so finger never obscures target cells
    drag.state.targetLift = isTouch
      ? Math.max(76, Math.min(98, layout.state.cellSize * 2.15))
      : 0;
    drag.state.hoverValid = false;
    drag.state.previewRows = [];
    drag.state.previewCols = [];

    audio.SFX.pickup();
    updateDragHover();
  }

  function moveDrag(px: number, py: number) {
    if (!drag.state.active) return;
    drag.state.pointerX = px;
    drag.state.pointerY = py;
    drag.state.curX = px;
    drag.state.curY = py;
    updateDragHover();
  }

  function endDrag() {
    if (!drag.state.active) return;
    updateDragHover();

    var piece = drag.state.piece;
    var slotIdx = drag.state.slotIndex;

    if (drag.state.hoverValid) {
      placePiece(piece, drag.state.hoverRow, drag.state.hoverCol);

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
      piece.x = drag.state.curX;
      piece.y = drag.state.curY - drag.state.liftOffset;
      piece.scale = drag.state.scale;
      piece.targetScale = layout.state.trayScale;
      piece.returning = true;
      tray[slotIdx] = piece;
      audio.SFX.invalid();
    }

    drag.state.active = false;
    drag.state.piece = null;
    drag.state.slotIndex = -1;
    drag.state.touchId = null;
    drag.state.hoverValid = false;
    drag.state.previewRows = [];
    drag.state.previewCols = [];
  }

  // Touch Events (passive: false for iOS 12-14 Safari)
  ui.canvas.addEventListener(
    "touchstart",
    function (e) {
      e.preventDefault();
      audio.unlockAudio();
      if (e.changedTouches.length > 0 && !drag.state.active) {
        var t = e.changedTouches[0];
        var pt = getCanvasPoint(t.clientX, t.clientY);
        startDrag(pt.x, pt.y, true, t.identifier);
      }
    },
    { passive: false },
  );

  ui.canvas.addEventListener(
    "touchmove",
    function (e) {
      e.preventDefault();
      if (!drag.state.active || !drag.state.isTouch) return;
      for (var i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === drag.state.touchId) {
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

  ui.canvas.addEventListener(
    "touchend",
    function (e) {
      e.preventDefault();
      if (!drag.state.active || !drag.state.isTouch) return;
      for (var i = 0; i < e.changedTouches.length; i++) {
        if (e.changedTouches[i].identifier === drag.state.touchId) {
          endDrag();
          break;
        }
      }
    },
    { passive: false },
  );

  ui.canvas.addEventListener(
    "touchcancel",
    function (e) {
      e.preventDefault();
      if (drag.state.active && drag.state.isTouch) {
        endDrag();
      }
    },
    { passive: false },
  );

  // Mouse Events (Desktop)
  ui.canvas.addEventListener("mousedown", function (e) {
    if (e.button !== 0) return;
    audio.unlockAudio();
    var pt = getCanvasPoint(e.clientX, e.clientY);
    startDrag(pt.x, pt.y, false, null);
  });

  window.addEventListener("mousemove", function (e) {
    if (!drag.state.active || drag.state.isTouch) return;
    var pt = getCanvasPoint(e.clientX, e.clientY);
    moveDrag(pt.x, pt.y);
  });

  window.addEventListener("mouseup", function () {
    if (!drag.state.active || drag.state.isTouch) return;
    endDrag();
  });

  /* =========================================================
         11. HUD BUTTONS & MODALS
         ========================================================= */

  ui.btnSound.addEventListener("click", function () {
    const soundEnabled = audio.toggleSoundEnabled();
    ui.updateSoundIcon(soundEnabled);
    if (soundEnabled) {
      audio.unlockAudio();
      audio.SFX.pickup();
    }
  });

  ui.btnRestart.addEventListener("click", function () {
    audio.unlockAudio();
    if (score > 0 && gameState === "playing") {
      ui.restartOverlay.classList.add("visible");
    } else {
      startNewGame();
    }
  });

  ui.btnCancelRestart.addEventListener("click", function () {
    ui.restartOverlay.classList.remove("visible");
  });

  ui.btnConfirmRestart.addEventListener("click", function () {
    ui.restartOverlay.classList.remove("visible");
    startNewGame();
  });

  ui.btnPlayAgain.addEventListener("click", function () {
    ui.gameOverOverlay.classList.remove("visible");
    startNewGame();
  });

  function showGameOver() {
    gameState = "gameover";
    ui.finalScoreEl.textContent = String(score);
    ui.finalBestEl.textContent = String(bestScore);
    if (isNewBest && score > 0) {
      ui.newBestBadge.classList.add("show");
    } else {
      ui.newBestBadge.classList.remove("show");
    }
    ui.gameOverOverlay.classList.add("visible");
  }

  function startNewGame() {
    board.initBoard();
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
    drag.state.active = false;
    drag.state.piece = null;

    ui.scoreEl.textContent = "0";
    ui.bestEl.textContent = String(bestScore);
    updateComboUI();
    refillTray();
  }

  /* =========================================================
         12. UPDATE & RENDER LOOP (60FPS)
         ========================================================= */
  function update(dt: number): void {
    // Smooth score count-up
    if (displayScore < score) {
      var diff = score - displayScore;
      displayScore += Math.max(1, Math.ceil(diff * dt * 14));
      if (displayScore > score) displayScore = score;
      ui.scoreEl.textContent = String(displayScore);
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
    for (var r = 0; r < config.GRID_SIZE; r++) {
      for (var c = 0; c < config.GRID_SIZE; c++) {
        var ca = board.cellAnims[r][c];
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
        var targetX = layout.state.slotCenters[i].x;
        var targetY = layout.state.slotCenters[i].y;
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
    if (drag.state.active) {
      drag.state.scale += (1.0 - drag.state.scale) * Math.min(1, dt * 20);
      drag.state.liftOffset +=
        (drag.state.targetLift - drag.state.liftOffset) * Math.min(1, dt * 22);
      drag.state.curX +=
        (drag.state.pointerX - drag.state.curX) * Math.min(1, dt * 32);
      drag.state.curY +=
        (drag.state.pointerY - drag.state.curY) * Math.min(1, dt * 32);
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
    ui.ctx.save();
    ui.ctx.scale(layout.state.dpr, layout.state.dpr);
    ui.ctx.clearRect(0, 0, layout.state.width, layout.state.height);

    // Apply subtle screen shake
    if (shakeTime > 0) {
      var sx = (Math.random() - 0.5) * 2 * shakeIntensity * (shakeTime / 0.22);
      var sy = (Math.random() - 0.5) * 2 * shakeIntensity * (shakeTime / 0.22);
      ui.ctx.translate(sx, sy);
    }

    // 1. Draw 8x8 Board Container
    var bx = layout.state.boardX;
    var by = layout.state.boardY;
    var bs = layout.state.boardSize;

    roundRectPath(ui.ctx, bx, by, bs, bs, 16);
    ui.ctx.fillStyle = "#0e1526";
    ui.ctx.fill();
    ui.ctx.lineWidth = 2;
    ui.ctx.strokeStyle = "rgba(255, 255, 255, 0.08)";
    ui.ctx.stroke();

    // Build lookup for line-clear preview highlight
    var previewRowMap = {};
    var previewColMap = {};
    if (drag.state.active && drag.state.hoverValid) {
      for (var pr = 0; pr < drag.state.previewRows.length; pr++) {
        previewRowMap[drag.state.previewRows[pr]] = true;
      }
      for (var pc = 0; pc < drag.state.previewCols.length; pc++) {
        previewColMap[drag.state.previewCols[pc]] = true;
      }
    }

    // 2. Draw Empty Slots & Placed Blocks
    for (var r = 0; r < config.GRID_SIZE; r++) {
      for (var c = 0; c < config.GRID_SIZE; c++) {
        var rect = getCellRect(r, c);

        // Empty recessed slot
        roundRectPath(
          ui.ctx,
          rect.x,
          rect.y,
          rect.size,
          rect.size,
          Math.max(3, rect.size * 0.16),
        );
        ui.ctx.fillStyle = "#18233d";
        ui.ctx.fill();

        var inPreviewLine = previewRowMap[r] || previewColMap[c];

        if (board.board[r][c] !== -1) {
          var ca = board.cellAnims[r][c];
          var s = rect.size * ca.scale;
          var offset = (s - rect.size) * 0.5;
          // Signature Block Blast Line-Clear Preview: recolor & glow entire completing row/col!
          var drawColorIdx =
            inPreviewLine && drag.state.piece
              ? drag.state.piece.colorIdx
              : board.board[r][c];
          drawBevelBlock(
            ui.ctx,
            rect.x - offset,
            rect.y - offset,
            s,
            drawColorIdx,
            1,
            false,
          );

          if (inPreviewLine && drag.state.piece) {
            roundRectPath(
              ui.ctx,
              rect.x,
              rect.y,
              rect.size,
              rect.size,
              Math.max(3, rect.size * 0.16),
            );
            ui.ctx.fillStyle = "rgba(255, 255, 255, 0.25)";
            ui.ctx.fill();
          }
        } else if (inPreviewLine && drag.state.piece) {
          // Subtle glow on empty cells of a completing line
          roundRectPath(
            ui.ctx,
            rect.x,
            rect.y,
            rect.size,
            rect.size,
            Math.max(3, rect.size * 0.16),
          );
          ui.ctx.fillStyle =
            config.BLOCK_COLORS[drag.state.piece.colorIdx].glow;
          ui.ctx.fill();
        }
      }
    }

    // 3. Draw Ghost Preview on Grid
    if (drag.state.active && drag.state.hoverValid && drag.state.piece) {
      var gCells = drag.state.piece.shape.cells;
      for (var gi = 0; gi < gCells.length; gi++) {
        var gr = drag.state.hoverRow + gCells[gi][1];
        var gc = drag.state.hoverCol + gCells[gi][0];
        var gRect = getCellRect(gr, gc);
        drawBevelBlock(
          ui.ctx,
          gRect.x,
          gRect.y,
          gRect.size,
          drag.state.piece.colorIdx,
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
        ui.ctx,
        fRect.x + fOff,
        fRect.y + fOff,
        fSize,
        fSize,
        Math.max(2, fSize * 0.2),
      );
      ui.ctx.fillStyle = "#ffffff";
      ui.ctx.globalAlpha = progress * 0.85;
      ui.ctx.fill();
      ui.ctx.globalAlpha = 1;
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
    if (drag.state.active && drag.state.piece) {
      var dy = drag.state.curY - drag.state.liftOffset;
      // Soft drop shadow beneath lifted piece
      ui.ctx.save();
      ui.ctx.shadowColor = "rgba(0, 0, 0, 0.45)";
      ui.ctx.shadowBlur = 16;
      ui.ctx.shadowOffsetY = 10;
      drawPieceCentered(
        drag.state.piece.shape,
        drag.state.piece.colorIdx,
        drag.state.curX,
        dy,
        drag.state.scale,
        0.96,
        false,
      );
      ui.ctx.restore();
    }

    // 7. Draw Particles
    for (var part of particles) {
      var pAlpha = Math.max(0, part.life / part.maxLife);
      ui.ctx.save();
      ui.ctx.globalAlpha = pAlpha;
      ui.ctx.translate(part.x, part.y);
      ui.ctx.rotate(part.rot);
      ui.ctx.fillStyle = part.color;
      var half = part.size * 0.5;
      ui.ctx.fillRect(-half, -half, part.size, part.size);
      ui.ctx.restore();
    }

    // 8. Draw Floating Callouts
    for (var fi = 0; fi < floatingTexts.length; fi++) {
      var ftxt = floatingTexts[fi];
      var tAlpha = Math.min(1, (ftxt.life / ftxt.maxLife) * 1.6);
      ui.ctx.save();
      ui.ctx.globalAlpha = tAlpha;
      ui.ctx.font =
        "800 " +
        ftxt.fontSize +
        'px -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif';
      ui.ctx.textAlign = "center";
      ui.ctx.textBaseline = "middle";
      ui.ctx.lineWidth = 4;
      ui.ctx.strokeStyle = "rgba(11, 16, 30, 0.85)";
      ui.ctx.strokeText(ftxt.text, ftxt.x, ftxt.y);
      ui.ctx.fillStyle = ftxt.color;
      ui.ctx.fillText(ftxt.text, ftxt.x, ftxt.y);
      ui.ctx.restore();
    }

    ui.ctx.restore();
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
  window.addEventListener("resize", () => layout.resizeLayout(tray));
  window.addEventListener("orientationchange", function () {
    setTimeout(() => layout.resizeLayout(tray), 180);
  });

  // Prevent iOS Safari bounce scroll on document body
  document.addEventListener(
    "touchmove",
    function (e) {
      if (e.target === ui.canvas || e.target === document.body) {
        e.preventDefault();
      }
    },
    { passive: false },
  );

  window.onload = function () {
    ui.updateSoundIcon(audio.getSoundEnabled());
    layout.resizeLayout(tray);
    startNewGame();
    window.requestAnimationFrame(loop);
  };
}

main();
