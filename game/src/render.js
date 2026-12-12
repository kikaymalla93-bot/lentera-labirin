// All drawing for Lentera Labirin: the stone labyrinth board with its
// lantern fog, the top HUD (level, timer, steps, score, hearts), the
// side panel whose map fills in as the explorer walks, and the title,
// pause, level-complete and game-over screens.

import { hash2 } from "./rng.js";
import { isWall } from "./maze.js";
import {
  roundRect, drawExplorer, drawGhost, drawGem, drawGoldenKey,
  drawExitGate, drawTorch, drawHeart, drawStar, drawLantern,
} from "./art.js";

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const BOARD = { x: 24, y: 92, w: 824, h: 684 };
export const PANEL = { x: 868, y: 92, w: 388, h: 684 };

export function tileSize(maze) {
  return Math.min(BOARD.w / maze.cols, BOARD.h / maze.rows);
}

export function boardOrigin(maze) {
  const t = tileSize(maze);
  return {
    x: BOARD.x + (BOARD.w - t * maze.cols) / 2,
    y: BOARD.y + (BOARD.h - t * maze.rows) / 2,
    t,
  };
}

export function cellCenter(maze, cx, cy) {
  const o = boardOrigin(maze);
  return { x: o.x + (cx + 0.5) * o.t, y: o.y + (cy + 0.5) * o.t, t: o.t };
}

export function pixelToCell(maze, px, py) {
  const o = boardOrigin(maze);
  const cx = Math.floor((px - o.x) / o.t);
  const cy = Math.floor((py - o.y) / o.t);
  if (cx < 0 || cy < 0 || cx >= maze.cols || cy >= maze.rows) return null;
  return { x: cx, y: cy };
}

export function formatTime(seconds) {
  const s = Math.max(0, Math.floor(seconds));
  const m = Math.floor(s / 60);
  const r = s % 60;
  return String(m).padStart(2, "0") + ":" + String(r).padStart(2, "0");
}

// Clickable rectangles, shared by the drawing code and the mouse input.
export function titleButtons() {
  return [
    { id: "diff-0", x: 400, y: 516, w: 144, h: 52 },
    { id: "diff-1", x: 568, y: 516, w: 144, h: 52 },
    { id: "diff-2", x: 736, y: 516, w: 144, h: 52 },
    { id: "start", x: 490, y: 582, w: 300, h: 62 },
  ];
}

export function overlayButton() {
  return { id: "continue", x: 500, y: 556, w: 280, h: 60 };
}

export function hudButtons() {
  return [
    { id: "pause", x: 1172, y: 16, w: 44, h: 44 },
    { id: "mute", x: 1224, y: 16, w: 44, h: 44 },
  ];
}

function text(ctx, str, x, y, size, color, align, weight, font) {
  ctx.fillStyle = color;
  ctx.font = (weight || "bold") + " " + size + "px " + (font || "Verdana, Arial, sans-serif");
  ctx.textAlign = align || "left";
  ctx.textBaseline = "middle";
  ctx.fillText(str, x, y);
}

function chip(ctx, x, y, w, label, value, accent) {
  ctx.fillStyle = "rgba(10, 22, 34, 0.88)";
  roundRect(ctx, x, y, w, 52, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(201, 168, 106, 0.55)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + 14, 11, "#9fc4bd", "center");
  text(ctx, value, x + w / 2, y + 36, 21, accent || "#fff3d6", "center");
}

function drawBackdrop(ctx, theme) {
  const grad = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  grad.addColorStop(0, theme.sky);
  grad.addColorStop(1, "#05070f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // Stars and a crescent moon over the garden wall.
  for (let i = 0; i < 90; i++) {
    const sx = hash2(i, 7, 3) * VIEW_W;
    const sy = hash2(i, 11, 5) * 90;
    ctx.globalAlpha = 0.25 + hash2(i, 13, 9) * 0.6;
    ctx.fillStyle = "#e8eeff";
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = "#f7ead0";
  ctx.beginPath(); ctx.arc(1128, 36, 15, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = theme.sky;
  ctx.beginPath(); ctx.arc(1137, 31, 13, 0, Math.PI * 2); ctx.fill();
}

function drawFloorTile(ctx, x, y, t, theme, cx, cy, seed, explored) {
  ctx.fillStyle = (cx + cy) % 2 === 0 ? theme.floorA : theme.floorB;
  ctx.fillRect(x, y, t + 1, t + 1);
  if (explored) {
    ctx.fillStyle = "rgba(255, 217, 140, 0.17)";
    ctx.fillRect(x, y, t + 1, t + 1);
  }
  const h = hash2(cx, cy, seed);
  if (h < 0.09) {
    // A tuft of night grass in the corner.
    ctx.strokeStyle = theme.plant;
    ctx.lineWidth = Math.max(1.2, t * 0.045);
    ctx.lineCap = "round";
    const gx = x + t * (0.2 + h * 3);
    const gy = y + t * 0.85;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.quadraticCurveTo(gx + i * t * 0.08, gy - t * 0.2, gx + i * t * 0.16, gy - t * 0.3);
      ctx.stroke();
    }
  } else if (h > 0.9) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.13)";
    ctx.beginPath();
    ctx.ellipse(x + t * 0.7, y + t * 0.72, t * 0.11, t * 0.07, 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawWallTile(ctx, x, y, t, theme, cx, cy, seed) {
  const inset = Math.max(1, t * 0.03);
  const grad = ctx.createLinearGradient(x, y, x, y + t);
  grad.addColorStop(0, theme.wallTop);
  grad.addColorStop(0.32, theme.wall);
  grad.addColorStop(1, theme.wallDark);
  ctx.fillStyle = grad;
  roundRect(ctx, x + inset, y + inset, t - inset * 2, t - inset * 2, t * 0.14);
  ctx.fill();
  // Stone courses.
  ctx.strokeStyle = "rgba(0, 0, 0, 0.28)";
  ctx.lineWidth = Math.max(1, t * 0.035);
  ctx.beginPath();
  ctx.moveTo(x + t * 0.08, y + t * 0.38); ctx.lineTo(x + t * 0.92, y + t * 0.38);
  ctx.moveTo(x + t * 0.08, y + t * 0.68); ctx.lineTo(x + t * 0.92, y + t * 0.68);
  const joint = (cx + cy) % 2 === 0 ? 0.5 : 0.3;
  ctx.moveTo(x + t * joint, y + t * 0.1); ctx.lineTo(x + t * joint, y + t * 0.38);
  ctx.moveTo(x + t * (1 - joint), y + t * 0.38); ctx.lineTo(x + t * (1 - joint), y + t * 0.68);
  ctx.stroke();
  // Moss creeping over the top edge.
  const h = hash2(cx, cy, seed + 40);
  if (h < 0.5) {
    ctx.fillStyle = theme.plant;
    ctx.globalAlpha = 0.55;
    for (let i = 0; i < 3; i++) {
      const mx = x + t * (0.15 + hash2(cx * 3 + i, cy, seed) * 0.7);
      ctx.beginPath();
      ctx.ellipse(mx, y + t * 0.1, t * 0.11, t * 0.055, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  ctx.strokeStyle = "rgba(255, 255, 255, 0.20)";
  ctx.lineWidth = Math.max(1, t * 0.04);
  ctx.beginPath();
  ctx.moveTo(x + t * 0.12, y + t * 0.1);
  ctx.lineTo(x + t * 0.88, y + t * 0.1);
  ctx.stroke();
}

function drawBoard(ctx, state) {
  const { maze, level } = state;
  const theme = level.theme;
  const o = boardOrigin(maze);
  const t = o.t;
  // Frame.
  ctx.fillStyle = "rgba(6, 12, 22, 0.92)";
  roundRect(ctx, BOARD.x - 6, BOARD.y - 6, BOARD.w + 12, BOARD.h + 12, 18);
  ctx.fill();
  ctx.strokeStyle = theme.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();

  ctx.save();
  roundRect(ctx, o.x, o.y, t * maze.cols, t * maze.rows, 10);
  ctx.clip();
  for (let cy = 0; cy < maze.rows; cy++) {
    for (let cx = 0; cx < maze.cols; cx++) {
      const x = o.x + cx * t;
      const y = o.y + cy * t;
      if (isWall(maze, cx, cy)) {
        drawWallTile(ctx, x, y, t, theme, cx, cy, state.seed);
      } else {
        drawFloorTile(ctx, x, y, t, theme, cx, cy, state.seed,
          state.explored[cy * maze.cols + cx] === 1);
      }
    }
  }
  // Start marker.
  const startC = cellCenter(maze, state.start.x, state.start.y);
  ctx.strokeStyle = "rgba(140, 255, 200, 0.8)";
  ctx.lineWidth = 2;
  ctx.setLineDash([5, 4]);
  ctx.beginPath();
  ctx.arc(startC.x, startC.y, t * 0.38, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  text(ctx, "MULAI", startC.x, startC.y + t * 0.62, Math.max(10, t * 0.3), "#a8ffd8", "center");

  // Mouse-walk path dots.
  if (state.clickPath && state.clickPath.length > 1) {
    ctx.fillStyle = "rgba(255, 217, 122, 0.85)";
    for (const cell of state.clickPath) {
      const c = cellCenter(maze, cell.x, cell.y);
      ctx.beginPath();
      ctx.arc(c.x, c.y, Math.max(2.5, t * 0.09), 0, Math.PI * 2);
      ctx.fill();
    }
  }
  if (state.hover && !isWall(maze, state.hover.x, state.hover.y)) {
    ctx.strokeStyle = "rgba(255, 240, 190, 0.9)";
    ctx.lineWidth = 2;
    roundRect(ctx, o.x + state.hover.x * t + 2, o.y + state.hover.y * t + 2, t - 4, t - 4, 6);
    ctx.stroke();
  }

  for (const gem of state.gems) {
    if (gem.taken) continue;
    const c = cellCenter(maze, gem.x, gem.y);
    drawGem(ctx, c.x, c.y, t * 0.92, state.animTime, gem.hue);
  }
  if (!state.key.taken) {
    const c = cellCenter(maze, state.key.x, state.key.y);
    drawGoldenKey(ctx, c.x, c.y, t * 1.15, state.animTime);
    ctx.font = "bold 12px Verdana, Arial, sans-serif";
    const kw = ctx.measureText("KUNCI EMAS").width + 18;
    ctx.fillStyle = "rgba(64, 42, 14, 0.92)";
    roundRect(ctx, c.x - kw / 2, c.y - t * 0.98, kw, 21, 10);
    ctx.fill();
    ctx.strokeStyle = "#ffd97a";
    ctx.lineWidth = 1.2;
    ctx.stroke();
    text(ctx, "KUNCI EMAS", c.x, c.y - t * 0.98 + 11, 12, "#ffd97a", "center");
  }

  const gateC = cellCenter(maze, state.exit.x, state.exit.y);
  drawExitGate(ctx, gateC.x, gateC.y, t * 1.28, state.animTime, state.gateOpen);

  // Wall torches beside corridors.
  for (let cy = 1; cy < maze.rows - 1; cy++) {
    for (let cx = 1; cx < maze.cols - 1; cx++) {
      if (!isWall(maze, cx, cy)) continue;
      if (hash2(cx, cy, state.seed + 90) > 0.055) continue;
      if (isWall(maze, cx, cy + 1)) continue;
      const c = cellCenter(maze, cx, cy);
      drawTorch(ctx, c.x, c.y + t * 0.1, t * 0.62, state.animTime + cx);
    }
  }

  for (const ghost of state.ghosts) {
    drawGhost(ctx, o.x + (ghost.x + 0.5) * t, o.y + (ghost.y + 0.5) * t,
      t * 1.18, state.animTime, ghost.phase);
  }

  const px = o.x + (state.player.x + 0.5) * t;
  const py = o.y + (state.player.y + 0.5) * t;
  drawExplorer(ctx, px, py, t * 1.28, state.player.facing,
    state.player.walkPhase, state.animTime, state.invuln > 0);

  // Lantern fog: clear near the explorer, dusky at the edges, but the
  // whole labyrinth stays readable.
  const fog = ctx.createRadialGradient(px, py, t * 2.2, px, py, t * 11);
  fog.addColorStop(0, "rgba(" + theme.fog + ", 0)");
  fog.addColorStop(0.55, "rgba(" + theme.fog + ", 0.08)");
  fog.addColorStop(1, "rgba(" + theme.fog + ", 0.28)");
  ctx.fillStyle = fog;
  ctx.fillRect(o.x, o.y, t * maze.cols, t * maze.rows);

  // Particles and floating score text.
  for (const p of state.particles) {
    ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(o.x + (p.x + 0.5) * t, o.y + (p.y + 0.5) * t, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of state.floaters) {
    ctx.globalAlpha = Math.max(0, 1 - f.age / 1.4);
    text(ctx, f.text, o.x + (f.x + 0.5) * t, o.y + (f.y + 0.5) * t - f.age * 34,
      19, f.color, "center");
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Exit banner, drawn last so it is never hidden by fog.
  const label = state.gateOpen ? "EXIT - GERBANG TERBUKA!" : "EXIT - GERBANG KELUAR";
  ctx.font = "bold 15px Verdana, Arial, sans-serif";
  const w = ctx.measureText(label).width + 26;
  const bx = Math.min(Math.max(gateC.x - w / 2, BOARD.x + 4), BOARD.x + BOARD.w - w - 4);
  const by = Math.max(gateC.y - t * 1.55, BOARD.y + 6);
  ctx.fillStyle = state.gateOpen ? "rgba(46, 110, 52, 0.94)" : "rgba(64, 42, 14, 0.94)";
  roundRect(ctx, bx, by, w, 28, 14);
  ctx.fill();
  ctx.strokeStyle = "#ffd97a";
  ctx.lineWidth = 1.6;
  ctx.stroke();
  text(ctx, label, bx + w / 2, by + 15, 15, "#fff3d6", "center");
  ctx.fillStyle = "#ffd97a";
  ctx.beginPath();
  ctx.moveTo(gateC.x - 7, by + 28);
  ctx.lineTo(gateC.x + 7, by + 28);
  ctx.lineTo(gateC.x, by + 38);
  ctx.closePath();
  ctx.fill();
}

function drawMinimap(ctx, state) {
  const { maze, level } = state;
  const theme = level.theme;
  const mx = PANEL.x + 22;
  const my = PANEL.y + 58;
  const mw = PANEL.w - 44;
  const mh = 252;
  const cw = mw / maze.cols;
  const ch = mh / maze.rows;
  const cell = Math.min(cw, ch);
  const ox = mx + (mw - cell * maze.cols) / 2;
  const oy = my + (mh - cell * maze.rows) / 2;
  ctx.fillStyle = "#070d18";
  roundRect(ctx, mx - 6, my - 6, mw + 12, mh + 12, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(201, 168, 106, 0.6)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  for (let cy = 0; cy < maze.rows; cy++) {
    for (let cx = 0; cx < maze.cols; cx++) {
      const seen = state.explored[cy * maze.cols + cx] === 1;
      const x = ox + cx * cell;
      const y = oy + cy * cell;
      if (!seen) {
        ctx.fillStyle = "#101827";
        ctx.fillRect(x, y, cell - 0.5, cell - 0.5);
        continue;
      }
      ctx.fillStyle = isWall(maze, cx, cy) ? theme.wallTop : "#e9dcbb";
      ctx.fillRect(x, y, cell - 0.5, cell - 0.5);
    }
  }
  const dot = (cx, cy, color, r) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(ox + (cx + 0.5) * cell, oy + (cy + 0.5) * cell, r, 0, Math.PI * 2);
    ctx.fill();
  };
  for (const gem of state.gems) {
    if (!gem.taken && state.explored[gem.y * maze.cols + gem.x]) {
      dot(gem.x, gem.y, "#35c4e8", Math.max(2, cell * 0.22));
    }
  }
  if (!state.key.taken && state.explored[state.key.y * maze.cols + state.key.x]) {
    dot(state.key.x, state.key.y, "#ffcf4d", Math.max(3, cell * 0.34));
  }
  for (const ghost of state.ghosts) {
    const gx = Math.round(ghost.x);
    const gy = Math.round(ghost.y);
    if (state.explored[gy * maze.cols + gx]) dot(gx, gy, "#9a8cff", Math.max(2.5, cell * 0.3));
  }
  // The gate is always marked: it is the goal worth finding.
  ctx.fillStyle = state.gateOpen ? "#57e389" : "#ff9d4d";
  const ex = ox + state.exit.x * cell;
  const ey = oy + state.exit.y * cell;
  ctx.fillRect(ex - 1, ey - 1, cell + 2, cell + 2);
  ctx.strokeStyle = "#fff3d6";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(ex - 2.5, ey - 2.5, cell + 5, cell + 5);
  // Explorer dot with a pulsing ring.
  const pulse = 1 + Math.sin(state.animTime * 5) * 0.25;
  ctx.strokeStyle = "#ffd97a";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(ox + (state.player.x + 0.5) * cell, oy + (state.player.y + 0.5) * cell,
    Math.max(5, cell * 0.55) * pulse, 0, Math.PI * 2);
  ctx.stroke();
  dot(state.player.x, state.player.y, "#fff3d6", Math.max(3, cell * 0.32));
}

function drawPanel(ctx, state) {
  const theme = state.level.theme;
  ctx.fillStyle = theme.panel;
  roundRect(ctx, PANEL.x, PANEL.y, PANEL.w, PANEL.h, 18);
  ctx.fill();
  ctx.strokeStyle = theme.trim;
  ctx.lineWidth = 2.5;
  ctx.stroke();
  text(ctx, "PETA LENTERA", PANEL.x + 22, PANEL.y + 24, 21, "#ffd97a", "left", "bold", "Georgia, serif");
  text(ctx, "MAP - fills as you explore", PANEL.x + PANEL.w - 22, PANEL.y + 24, 12.5, "#9fc4bd", "right");
  drawMinimap(ctx, state);

  let y = PANEL.y + 344;
  // Objective box.
  ctx.fillStyle = "rgba(0, 0, 0, 0.32)";
  roundRect(ctx, PANEL.x + 18, y, PANEL.w - 36, 64, 12);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 217, 122, 0.5)";
  ctx.lineWidth = 1.4;
  ctx.stroke();
  if (state.gateOpen) {
    text(ctx, "Gerbang terbuka! Lari ke EXIT hijau.", PANEL.x + PANEL.w / 2, y + 22, 16, "#8dffb0", "center");
    text(ctx, "The gate is open - run for the EXIT!", PANEL.x + PANEL.w / 2, y + 44, 13, "#cfe8d8", "center");
  } else if (state.key.taken) {
    text(ctx, "Kunci di tangan - buka gerbangnya!", PANEL.x + PANEL.w / 2, y + 22, 16, "#ffd97a", "center");
    text(ctx, "Key in hand - unlock the exit gate!", PANEL.x + PANEL.w / 2, y + 44, 13, "#e8dcc0", "center");
  } else {
    text(ctx, "Cari KUNCI EMAS, lalu ke GERBANG KELUAR", PANEL.x + PANEL.w / 2, y + 22, 15.5, "#ffd97a", "center");
    text(ctx, "Find the GOLDEN KEY, then reach the EXIT", PANEL.x + PANEL.w / 2, y + 44, 13, "#e8dcc0", "center");
  }
  y += 80;
  // Treasure row: gems and key.
  drawGem(ctx, PANEL.x + 44, y + 16, 34, state.animTime, 0);
  text(ctx, "Permata  " + state.gemsGot + " / " + state.gems.length,
    PANEL.x + 70, y + 16, 17, "#eaf6ff", "left");
  drawGoldenKey(ctx, PANEL.x + 238, y + 16, 36, state.animTime);
  text(ctx, state.key.taken ? "Kunci: DAPAT" : "Kunci: cari!",
    PANEL.x + 264, y + 16, 17, state.key.taken ? "#8dffb0" : "#ffd97a", "left");
  y += 44;
  // Gem progress bar.
  ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
  roundRect(ctx, PANEL.x + 22, y, PANEL.w - 44, 14, 7);
  ctx.fill();
  const frac = state.gems.length ? state.gemsGot / state.gems.length : 0;
  if (frac > 0) {
    const grad = ctx.createLinearGradient(PANEL.x + 22, 0, PANEL.x + PANEL.w - 22, 0);
    grad.addColorStop(0, "#2fb9e8");
    grad.addColorStop(1, "#8dffb0");
    ctx.fillStyle = grad;
    roundRect(ctx, PANEL.x + 22, y, (PANEL.w - 44) * frac, 14, 7);
    ctx.fill();
  }
  y += 34;
  text(ctx, "Target waktu:  " + formatTime(state.targetSeconds),
    PANEL.x + 22, y, 14.5, "#cfe8d8", "left");
  text(ctx, state.difficulty.label + " / " + state.difficulty.english,
    PANEL.x + PANEL.w - 22, y, 14.5, "#ffd97a", "right");
  y += 30;
  // Legend.
  const legend = [
    ["#fff3d6", "Kamu"],
    ["#ffcf4d", "Kunci"],
    ["#ff9d4d", "EXIT"],
    ["#9a8cff", "Roh"],
  ];
  legend.forEach((item, i) => {
    const lx = PANEL.x + 34 + i * 88;
    ctx.fillStyle = item[0];
    ctx.beginPath();
    ctx.arc(lx, y, 6, 0, Math.PI * 2);
    ctx.fill();
    text(ctx, item[1], lx + 11, y, 12, "#d8e6e2", "left");
  });
  y += 34;
  ctx.strokeStyle = "rgba(255, 255, 255, 0.16)";
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(PANEL.x + 22, y - 12);
  ctx.lineTo(PANEL.x + PANEL.w - 22, y - 12);
  ctx.stroke();
  const controls = [
    "WASD / Panah - jalan   |   Shift - lari",
    "Klik sel - jalan otomatis ke sana",
    "P jeda  -  M suara  -  R ulang level",
  ];
  controls.forEach((line, i) => {
    text(ctx, line, PANEL.x + PANEL.w / 2, y + 6 + i * 24, 13.5, "#a9c8c2", "center");
  });
}

function drawHud(ctx, state) {
  const theme = state.level.theme;
  drawLantern(ctx, 42, 38, 44, state.animTime);
  text(ctx, "LENTERA LABIRIN", 74, 30, 23, "#ffd97a", "left", "bold", "Georgia, serif");
  text(ctx, "Kunci Emas - The Golden Key", 74, 56, 12.5, "#9fc4bd", "left");
  chip(ctx, 330, 12, 196, "LEVEL " + (state.levelIndex + 1),
    state.level.name, theme.accent);
  chip(ctx, 538, 12, 118, "WAKTU / TIME", formatTime(state.time),
    state.time > state.targetSeconds ? "#ff9d8a" : "#fff3d6");
  chip(ctx, 668, 12, 118, "LANGKAH / STEPS", String(state.steps));
  chip(ctx, 798, 12, 128, "SKOR / SCORE", String(state.score), "#8dffb0");
  // Hearts.
  for (let i = 0; i < state.maxHearts; i++) {
    drawHeart(ctx, 962 + i * 34, 38, 30, i < state.hearts);
  }
  for (const btn of hudButtons()) {
    ctx.fillStyle = "rgba(10, 22, 34, 0.88)";
    roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 10);
    ctx.fill();
    ctx.strokeStyle = "rgba(201, 168, 106, 0.55)";
    ctx.lineWidth = 1.5;
    ctx.stroke();
    if (btn.id === "pause") {
      ctx.fillStyle = "#fff3d6";
      if (state.screen === "pause") {
        ctx.beginPath();
        ctx.moveTo(btn.x + 16, btn.y + 12);
        ctx.lineTo(btn.x + 32, btn.y + 22);
        ctx.lineTo(btn.x + 16, btn.y + 32);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.fillRect(btn.x + 14, btn.y + 12, 6, 20);
        ctx.fillRect(btn.x + 25, btn.y + 12, 6, 20);
      }
    } else {
      text(ctx, state.muted ? "MUTE" : "SUARA", btn.x + btn.w / 2, btn.y + 23,
        10.5, state.muted ? "#ff9d8a" : "#8dffb0", "center");
    }
  }
}

function drawMessage(ctx, state) {
  if (!state.message || state.animTime > state.message.until) return;
  ctx.font = "bold 20px Verdana, Arial, sans-serif";
  const w = ctx.measureText(state.message.text).width + 44;
  const x = BOARD.x + (BOARD.w - w) / 2;
  const y = BOARD.y + BOARD.h - 58;
  ctx.fillStyle = "rgba(8, 18, 28, 0.92)";
  roundRect(ctx, x, y, w, 42, 21);
  ctx.fill();
  ctx.strokeStyle = "#ffd97a";
  ctx.lineWidth = 1.8;
  ctx.stroke();
  text(ctx, state.message.text, x + w / 2, y + 22, 20, "#fff3d6", "center");
}

function bigButton(ctx, btn, label, sub, hot) {
  const grad = ctx.createLinearGradient(btn.x, btn.y, btn.x, btn.y + btn.h);
  if (hot) {
    grad.addColorStop(0, "#ffcf4d");
    grad.addColorStop(1, "#e8940f");
  } else {
    grad.addColorStop(0, "rgba(24, 52, 56, 0.95)");
    grad.addColorStop(1, "rgba(14, 36, 40, 0.95)");
  }
  ctx.fillStyle = grad;
  roundRect(ctx, btn.x, btn.y, btn.w, btn.h, 16);
  ctx.fill();
  ctx.strokeStyle = hot ? "#fff3c4" : "rgba(201, 168, 106, 0.7)";
  ctx.lineWidth = hot ? 2.5 : 1.6;
  ctx.stroke();
  text(ctx, label, btn.x + btn.w / 2, btn.y + btn.h / 2 - (sub ? 9 : 0),
    21, hot ? "#4a2c05" : "#eaf6f2", "center");
  if (sub) {
    text(ctx, sub, btn.x + btn.w / 2, btn.y + btn.h / 2 + 15,
      12, hot ? "#7a4b10" : "#9fc4bd", "center");
  }
}

function drawTitle(ctx, state) {
  ctx.fillStyle = "rgba(4, 8, 18, 0.55)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const px = 300;
  const py = 62;
  const pw = 680;
  const ph = 676;
  ctx.fillStyle = "rgba(8, 26, 30, 0.94)";
  roundRect(ctx, px, py, pw, ph, 26);
  ctx.fill();
  ctx.strokeStyle = "#c9a86a";
  ctx.lineWidth = 3;
  ctx.stroke();
  ctx.strokeStyle = "rgba(255, 217, 122, 0.35)";
  ctx.lineWidth = 1.4;
  roundRect(ctx, px + 10, py + 10, pw - 20, ph - 20, 20);
  ctx.stroke();
  drawLantern(ctx, px + 42, py + 72, 56, state.animTime);
  drawLantern(ctx, px + pw - 42, py + 72, 56, state.animTime + 2);
  text(ctx, "LENTERA LABIRIN", VIEW_W / 2, py + 72, 54, "#ffd97a", "center", "bold", "Georgia, serif");
  text(ctx, "K U N C I   E M A S", VIEW_W / 2, py + 118, 24, "#8dffb0", "center", "bold", "Georgia, serif");
  text(ctx, "The Golden Key - a lantern-lit maze adventure",
    VIEW_W / 2, py + 146, 15, "#cfe8d8", "center", "normal", "Georgia, serif");
  // Hero row: explorer, key, gate, ghost.
  drawExplorer(ctx, VIEW_W / 2 - 210, py + 238, 82, 1, 1.2, state.animTime, false);
  drawGoldenKey(ctx, VIEW_W / 2 - 70, py + 238, 74, state.animTime);
  drawExitGate(ctx, VIEW_W / 2 + 70, py + 238, 78, state.animTime, true);
  drawGhost(ctx, VIEW_W / 2 + 210, py + 238, 78, state.animTime, 1.7);
  const lines = [
    "Jelajahi labirin batu kuno dengan lentera. Petamu terisi",
    "seiring jalan - ambil KUNCI EMAS, kumpulkan permata,",
    "hindari roh bayangan, lalu lari ke GERBANG KELUAR!",
  ];
  lines.forEach((line, i) => {
    text(ctx, line, VIEW_W / 2, py + 318 + i * 27, 17.5, "#eaf6f2", "center", "normal");
  });
  text(ctx, "Explore the maze, fill your map, grab the golden key, escape!",
    VIEW_W / 2, py + 402, 13.5, "#9fc4bd", "center", "normal");
  // Three labyrinths.
  const names = ["1  Taman Fajar", "2  Kuil Batu", "3  Labirin Bulan"];
  names.forEach((name, i) => {
    const bx = px + 56 + i * 196;
    ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
    roundRect(ctx, bx, py + 418, 180, 32, 16);
    ctx.fill();
    text(ctx, name, bx + 90, py + 435, 14.5, "#ffd97a", "center");
  });
  const buttons = titleButtons();
  const diffLabels = [["MUDAH", "Easy"], ["NORMAL", "Normal"], ["SULIT", "Hard"]];
  buttons.slice(0, 3).forEach((btn, i) => {
    bigButton(ctx, btn, diffLabels[i][0], diffLabels[i][1], state.difficultyIndex === i);
  });
  bigButton(ctx, buttons[3], "MULAI MAIN", "START - press Enter", true);
  text(ctx, "WASD / Panah jalan  -  Shift lari  -  Klik sel untuk jalan otomatis  -  P jeda  -  M suara",
    VIEW_W / 2, py + ph - 26, 13, "#a9c8c2", "center", "normal");
}

function drawEndPanel(ctx, state) {
  ctx.fillStyle = "rgba(4, 8, 18, 0.58)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  const px = 370;
  const py = 108;
  const pw = 540;
  const ph = 540;
  ctx.fillStyle = "rgba(8, 26, 30, 0.95)";
  roundRect(ctx, px, py, pw, ph, 26);
  ctx.fill();
  ctx.strokeStyle = "#c9a86a";
  ctx.lineWidth = 3;
  ctx.stroke();
  const won = state.screen === "complete";
  if (won) {
    drawExitGate(ctx, VIEW_W / 2 - 150, py + 104, 92, state.animTime, true);
    drawExplorer(ctx, VIEW_W / 2 + 20, py + 110, 88, 1, 2.2, state.animTime, false);
    drawGoldenKey(ctx, VIEW_W / 2 + 150, py + 104, 72, state.animTime);
    text(ctx, "LEVEL SELESAI!", VIEW_W / 2, py + 196, 42, "#ffd97a", "center", "bold", "Georgia, serif");
    text(ctx, state.level.name + " - " + state.level.english + " cleared!",
      VIEW_W / 2, py + 232, 16, "#cfe8d8", "center", "normal");
    for (let i = 0; i < 3; i++) {
      drawStar(ctx, VIEW_W / 2 + (i - 1) * 74, py + 276, i === 1 ? 34 : 27, i < state.stars);
    }
  } else {
    drawGhost(ctx, VIEW_W / 2 - 90, py + 110, 96, state.animTime, 0.6);
    drawGhost(ctx, VIEW_W / 2 + 90, py + 110, 96, state.animTime, 2.9);
    text(ctx, "LENTERAMU PADAM...", VIEW_W / 2, py + 210, 38, "#ff9d8a", "center", "bold", "Georgia, serif");
    text(ctx, "The shadow ghosts caught you. Coba lagi, penjelajah!",
      VIEW_W / 2, py + 246, 16, "#cfe8d8", "center", "normal");
  }
  const stats = [
    ["Waktu / Time", formatTime(state.time)],
    ["Langkah / Steps", String(state.steps)],
    ["Permata / Gems", state.gemsGot + " / " + state.gems.length],
    ["Skor / Score", String(state.score)],
  ];
  stats.forEach((row, i) => {
    const col = i % 2;
    const rowI = Math.floor(i / 2);
    const bx = px + 52 + col * 228;
    const by = py + 312 + rowI * 72;
    ctx.fillStyle = "rgba(255, 255, 255, 0.07)";
    roundRect(ctx, bx, by, 208, 62, 12);
    ctx.fill();
    text(ctx, row[0], bx + 104, by + 17, 12.5, "#9fc4bd", "center");
    text(ctx, row[1], bx + 104, by + 42, 24, "#fff3d6", "center");
  });
  const btn = overlayButton();
  btn.y = py + ph - 92;
  bigButton(ctx, btn, won ? "LEVEL BERIKUTNYA" : "COBA LAGI",
    won ? "Next level - press Enter" : "Try again - press Enter", true);
}

function drawPause(ctx, state) {
  ctx.fillStyle = "rgba(4, 8, 18, 0.6)";
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  drawLantern(ctx, VIEW_W / 2, 300, 90, state.animTime);
  text(ctx, "JEDA", VIEW_W / 2, 410, 54, "#ffd97a", "center", "bold", "Georgia, serif");
  text(ctx, "Paused - tekan P atau Enter untuk lanjut",
    VIEW_W / 2, 458, 17, "#cfe8d8", "center", "normal");
}

export function drawScene(ctx, state) {
  drawBackdrop(ctx, state.level.theme);
  drawBoard(ctx, state);
  drawPanel(ctx, state);
  drawHud(ctx, state);
  if (state.screen === "title") drawTitle(ctx, state);
  else if (state.screen === "complete" || state.screen === "gameover") drawEndPanel(ctx, state);
  else if (state.screen === "pause") drawPause(ctx, state);
  else drawMessage(ctx, state);
}
