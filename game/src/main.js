// Lentera Labirin: Kunci Emas - game state, input and the main loop.
// A lantern explorer crosses three procedural stone labyrinths, fills
// in the map as she walks, takes the golden key, dodges shadow ghosts
// and escapes through the glowing exit gate against the clock.

import { generateMaze, isWall, findPath, placeTreasures, distancesFrom } from "./maze.js";
import { levelFor, DIFFICULTIES } from "./levels.js";
import { LanternAudio } from "./audio.js";
import {
  drawScene, pixelToCell, titleButtons, overlayButton, hudButtons,
} from "./render.js";

const canvas = document.getElementById("game");
const ctx = canvas.getContext("2d");
const audio = new LanternAudio();
const params = new URLSearchParams(window.location.search);
const shotMode = params.get("shot");
const baseSeed = Number(params.get("seed") || 20261212) || 20261212;

const state = {
  screen: "title",
  levelIndex: 0,
  level: levelFor(0),
  difficultyIndex: 1,
  difficulty: DIFFICULTIES[1],
  seed: baseSeed,
  maze: null,
  start: { x: 1, y: 1 },
  exit: { x: 1, y: 1 },
  key: { x: 1, y: 1, taken: false },
  gems: [],
  ghosts: [],
  player: { x: 1, y: 1, facing: 1, walkPhase: 0, moving: false },
  explored: new Uint8Array(0),
  steps: 0,
  score: 0,
  scoreAtLevelStart: 0,
  gemsGot: 0,
  hearts: 3,
  maxHearts: 3,
  time: 0,
  targetSeconds: 90,
  gateOpen: false,
  invuln: 0,
  stars: 0,
  animTime: 0,
  message: null,
  particles: [],
  floaters: [],
  hover: null,
  clickPath: null,
  muted: false,
  lastCell: { x: 1, y: 1 },
  lockMessageAt: -10,
};

const keys = new Set();

function say(text, seconds) {
  state.message = { text, until: state.animTime + (seconds || 3) };
}

function burst(x, y, color, count) {
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 0.6 + Math.random() * 1.8;
    state.particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 0.6,
      age: 0,
      life: 0.55 + Math.random() * 0.6,
      size: 2 + Math.random() * 3.5,
      color,
    });
  }
}

function floater(x, y, text, color) {
  state.floaters.push({ x, y, text, color, age: 0 });
}

function revealAt(cx, cy, radius) {
  const { maze } = state;
  const r = Math.ceil(radius);
  for (let y = cy - r; y <= cy + r; y++) {
    for (let x = cx - r; x <= cx + r; x++) {
      if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) continue;
      if (Math.hypot(x - cx, y - cy) <= radius) {
        state.explored[y * maze.cols + x] = 1;
      }
    }
  }
}

function setupLevel(levelIndex, keepScore) {
  const level = levelFor(levelIndex);
  const difficulty = DIFFICULTIES[state.difficultyIndex];
  state.levelIndex = levelIndex;
  state.level = level;
  state.difficulty = difficulty;
  state.seed = baseSeed + levelIndex * 1013;
  state.maze = generateMaze(level.cols, level.rows, state.seed);
  state.start = { x: 1, y: 1 };
  state.exit = { x: level.cols - 2, y: level.rows - 2 };
  const ghostCount = Math.max(1, level.ghosts + difficulty.ghostDelta);
  const placed = placeTreasures(state.maze, state.start, state.exit, level.gems, ghostCount);
  state.key = { x: placed.key.x, y: placed.key.y, taken: false };
  state.gems = placed.gems;
  state.ghosts = placed.ghostSpawns.map((spawn, i) => ({
    x: spawn.x,
    y: spawn.y,
    phase: i * 1.93 + 0.7,
    path: null,
    pathIndex: 0,
    repathIn: Math.random() * 0.8,
    speed: 1.55 + levelIndex * 0.22 + (state.difficultyIndex - 1) * 0.3,
  }));
  state.player = { x: 1, y: 1, facing: 1, walkPhase: 0, moving: false };
  state.lastCell = { x: 1, y: 1 };
  state.explored = new Uint8Array(level.cols * level.rows);
  revealAt(1, 1, 3.2);
  state.steps = 0;
  state.gemsGot = 0;
  state.time = 0;
  state.targetSeconds = Math.round(level.targetSeconds * difficulty.timeScale);
  state.maxHearts = 3 + difficulty.heartBonus;
  state.hearts = state.maxHearts;
  state.gateOpen = false;
  state.invuln = 0;
  state.clickPath = null;
  state.particles = [];
  state.floaters = [];
  state.message = null;
  if (!keepScore) state.score = 0;
  state.scoreAtLevelStart = state.score;
}

function startGame() {
  audio.wake();
  audio.click();
  setupLevel(0, false);
  state.screen = "play";
  say("Cari Kunci Emas, lalu ke Gerbang Keluar!", 3.5);
}

function nextLevel() {
  audio.wake();
  audio.click();
  setupLevel(state.levelIndex + 1, true);
  state.screen = "play";
  say("Level " + (state.levelIndex + 1) + ": " + state.level.name, 3.5);
}

function restartLevel() {
  state.score = state.scoreAtLevelStart;
  setupLevel(state.levelIndex, true);
  state.screen = "play";
  say("Level diulang - lentera menyala lagi.", 2.5);
}

function completeLevel() {
  const timeBonus = Math.max(0, Math.round((state.targetSeconds - state.time) * 5));
  const gemBonus = state.gemsGot * 25;
  state.score += 500 + timeBonus + gemBonus;
  let stars = 1;
  if (state.time <= state.targetSeconds) stars++;
  if (state.gemsGot >= Math.ceil(state.gems.length * 0.6) && state.hearts >= 2) stars++;
  state.stars = stars;
  state.screen = "complete";
  audio.win();
  burst(state.exit.x, state.exit.y, "#ffd97a", 42);
  burst(state.exit.x, state.exit.y, "#8dffb0", 26);
}

function hurtByGhost() {
  state.hearts--;
  state.score = Math.max(state.scoreAtLevelStart, state.score - 150);
  audio.hurt();
  burst(state.player.x, state.player.y, "#9a8cff", 30);
  if (state.hearts <= 0) {
    state.screen = "gameover";
    audio.lose();
    return;
  }
  state.player.x = state.start.x;
  state.player.y = state.start.y;
  state.lastCell = { x: state.start.x, y: state.start.y };
  state.clickPath = null;
  state.invuln = 2.5;
  revealAt(state.start.x, state.start.y, 3.2);
  say("Kena roh bayangan! Kembali ke titik mulai.", 3);
}

function canStand(x, y) {
  const r = 0.3;
  const corners = [
    [x - r, y - r], [x + r, y - r], [x - r, y + r], [x + r, y + r],
  ];
  for (const [cx, cy] of corners) {
    if (isWall(state.maze, Math.floor(cx + 0.5), Math.floor(cy + 0.5))) return false;
  }
  return true;
}

function movePlayer(dx, dy, dt, running) {
  const speed = running ? 6.4 : 4.3;
  const len = Math.hypot(dx, dy);
  if (len === 0) {
    state.player.moving = false;
    return;
  }
  dx /= len;
  dy /= len;
  if (Math.abs(dx) > 0.1) state.player.facing = dx > 0 ? 1 : -1;
  const nx = state.player.x + dx * speed * dt;
  const ny = state.player.y + dy * speed * dt;
  let moved = false;
  if (canStand(nx, state.player.y)) {
    state.player.x = nx;
    moved = true;
  }
  if (canStand(state.player.x, ny)) {
    state.player.y = ny;
    moved = true;
  }
  state.player.moving = moved;
  if (moved) {
    state.player.walkPhase += dt * (running ? 15 : 10.5);
    audio.step(running);
    if (Math.random() < dt * 7) {
      state.particles.push({
        x: state.player.x + (Math.random() - 0.5) * 0.3,
        y: state.player.y + 0.35,
        vx: 0, vy: -0.35, age: 0, life: 0.7, size: 2.2,
        color: "rgba(255, 205, 105, 0.8)",
      });
    }
  } else if (state.animTime - state.lockMessageAt > 0.4) {
    state.lockMessageAt = state.animTime;
    audio.bump();
  }
  const cellX = Math.round(state.player.x);
  const cellY = Math.round(state.player.y);
  if (cellX !== state.lastCell.x || cellY !== state.lastCell.y) {
    state.steps += Math.abs(cellX - state.lastCell.x) + Math.abs(cellY - state.lastCell.y);
    state.lastCell = { x: cellX, y: cellY };
    revealAt(cellX, cellY, 3.2);
  }
}

function updateGhosts(dt) {
  const playerCell = { x: Math.round(state.player.x), y: Math.round(state.player.y) };
  for (const ghost of state.ghosts) {
    ghost.repathIn -= dt;
    const ghostCell = { x: Math.round(ghost.x), y: Math.round(ghost.y) };
    const nearPlayer = Math.abs(ghostCell.x - playerCell.x) +
      Math.abs(ghostCell.y - playerCell.y) <= 7;
    if (!ghost.path || ghost.pathIndex >= ghost.path.length ||
        (nearPlayer && ghost.repathIn <= 0)) {
      let target = playerCell;
      if (!nearPlayer) {
        const dist = distancesFrom(state.maze, ghostCell.x, ghostCell.y);
        const options = [];
        for (let y = 1; y < state.maze.rows - 1; y++) {
          for (let x = 1; x < state.maze.cols - 1; x++) {
            const d = dist[y * state.maze.cols + x];
            if (d >= 6 && d <= 14) options.push({ x, y });
          }
        }
        if (options.length) target = options[Math.floor(Math.random() * options.length)];
      }
      ghost.path = findPath(state.maze, ghostCell.x, ghostCell.y, target.x, target.y);
      ghost.pathIndex = ghost.path ? 1 : 0;
      ghost.repathIn = 1.1;
    }
    if (ghost.path && ghost.pathIndex < ghost.path.length) {
      const next = ghost.path[ghost.pathIndex];
      const dx = next.x - ghost.x;
      const dy = next.y - ghost.y;
      const dist = Math.hypot(dx, dy);
      const step = ghost.speed * dt;
      if (dist <= step) {
        ghost.x = next.x;
        ghost.y = next.y;
        ghost.pathIndex++;
      } else {
        ghost.x += (dx / dist) * step;
        ghost.y += (dy / dist) * step;
      }
    }
    if (state.invuln <= 0 &&
        Math.hypot(ghost.x - state.player.x, ghost.y - state.player.y) < 0.55) {
      hurtByGhost();
      return;
    }
  }
}

function checkPickups() {
  const px = state.player.x;
  const py = state.player.y;
  for (const gem of state.gems) {
    if (gem.taken) continue;
    if (Math.hypot(gem.x - px, gem.y - py) < 0.55) {
      gem.taken = true;
      state.gemsGot++;
      state.score += 100;
      audio.gem();
      burst(gem.x, gem.y, "#7fe3ff", 16);
      floater(gem.x, gem.y, "+100", "#aee9ff");
    }
  }
  if (!state.key.taken && Math.hypot(state.key.x - px, state.key.y - py) < 0.6) {
    state.key.taken = true;
    state.gateOpen = true;
    state.score += 250;
    audio.key();
    setTimeout(() => audio.gate(), 350);
    burst(state.key.x, state.key.y, "#ffd97a", 34);
    floater(state.key.x, state.key.y, "KUNCI EMAS! +250", "#ffd97a");
    say("Kunci Emas dapat! Gerbang Keluar terbuka - lari ke EXIT!", 4);
  }
  const cellX = Math.round(px);
  const cellY = Math.round(py);
  if (cellX === state.exit.x && cellY === state.exit.y) {
    if (state.gateOpen) {
      completeLevel();
    } else if (state.animTime - state.lockMessageAt > 2.5) {
      state.lockMessageAt = state.animTime;
      audio.bump();
      say("Gerbang terkunci! Ambil Kunci Emas dulu.", 3);
    }
  }
}

function update(dt) {
  state.animTime += dt;
  for (const p of state.particles) {
    p.age += dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 1.6 * dt;
  }
  state.particles = state.particles.filter((p) => p.age < p.life);
  for (const f of state.floaters) f.age += dt;
  state.floaters = state.floaters.filter((f) => f.age < 1.4);
  if (state.screen !== "play") return;
  state.time += dt;
  if (state.invuln > 0) state.invuln -= dt;

  let dx = 0;
  let dy = 0;
  if (keys.has("arrowleft") || keys.has("a")) dx -= 1;
  if (keys.has("arrowright") || keys.has("d")) dx += 1;
  if (keys.has("arrowup") || keys.has("w")) dy -= 1;
  if (keys.has("arrowdown") || keys.has("s")) dy += 1;
  const running = keys.has("shift");
  if (dx !== 0 || dy !== 0) {
    state.clickPath = null;
    movePlayer(dx, dy, dt, running);
  } else if (state.clickPath && state.clickPath.length > 0) {
    const next = state.clickPath[0];
    const ddx = next.x - state.player.x;
    const ddy = next.y - state.player.y;
    if (Math.hypot(ddx, ddy) < 0.08) {
      state.clickPath.shift();
      if (state.clickPath.length === 0) state.clickPath = null;
    } else {
      movePlayer(ddx, ddy, dt, running);
    }
  } else {
    state.player.moving = false;
  }
  if (state.screen === "play") {
    updateGhosts(dt);
    if (state.screen === "play") checkPickups();
  }
}

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * (canvas.width / rect.width),
    y: (event.clientY - rect.top) * (canvas.height / rect.height),
  };
}

function inside(point, btn) {
  return point.x >= btn.x && point.x <= btn.x + btn.w &&
    point.y >= btn.y && point.y <= btn.y + btn.h;
}

canvas.addEventListener("mousemove", (event) => {
  const point = canvasPoint(event);
  state.hover = state.screen === "play" ? pixelToCell(state.maze, point.x, point.y) : null;
});

canvas.addEventListener("click", (event) => {
  audio.wake();
  const point = canvasPoint(event);
  for (const btn of hudButtons()) {
    if (!inside(point, btn)) continue;
    if (btn.id === "mute") {
      state.muted = !state.muted;
      audio.muted = state.muted;
    } else if (state.screen === "play") {
      state.screen = "pause";
    } else if (state.screen === "pause") {
      state.screen = "play";
    }
    return;
  }
  if (state.screen === "title") {
    for (const btn of titleButtons()) {
      if (!inside(point, btn)) continue;
      if (btn.id === "start") startGame();
      else {
        state.difficultyIndex = Number(btn.id.slice(5));
        audio.click();
        setupLevel(0, false);
      }
      return;
    }
    return;
  }
  if (state.screen === "complete" || state.screen === "gameover") {
    if (inside(point, overlayButton())) {
      if (state.screen === "complete") nextLevel();
      else restartLevel();
    }
    return;
  }
  if (state.screen !== "play") return;
  const cell = pixelToCell(state.maze, point.x, point.y);
  if (!cell || isWall(state.maze, cell.x, cell.y)) return;
  const from = { x: Math.round(state.player.x), y: Math.round(state.player.y) };
  const path = findPath(state.maze, from.x, from.y, cell.x, cell.y);
  if (path && path.length > 1) {
    state.clickPath = path.slice(1);
    audio.click();
  }
});

window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (["arrowleft", "arrowright", "arrowup", "arrowdown", " "].includes(key)) {
    event.preventDefault();
  }
  audio.wake();
  if (key === "enter") {
    if (state.screen === "title") startGame();
    else if (state.screen === "complete") nextLevel();
    else if (state.screen === "gameover") restartLevel();
    else if (state.screen === "pause") state.screen = "play";
    return;
  }
  if (key === "p" || key === "escape") {
    if (state.screen === "play") state.screen = "pause";
    else if (state.screen === "pause") state.screen = "play";
    return;
  }
  if (key === "m") {
    state.muted = !state.muted;
    audio.muted = state.muted;
    return;
  }
  if (key === "r" && (state.screen === "play" || state.screen === "pause")) {
    restartLevel();
    return;
  }
  if (state.screen === "title" && ["1", "2", "3"].includes(key)) {
    state.difficultyIndex = Number(key) - 1;
    setupLevel(0, false);
    return;
  }
  keys.add(key === "shift" ? "shift" : key);
});

window.addEventListener("keyup", (event) => {
  keys.delete(event.key.toLowerCase());
});

// Screenshot staging: ?shot=start|play|level2|end&seed=1 puts the game
// in a rich, deterministic moment (map partly filled, treasures and
// ghosts in view, HUD counting) and freezes the animation clock.
function stageShot(kind) {
  state.animTime = 2.35;
  const walkAlong = (path, fraction, radius) => {
    const upto = Math.max(1, Math.floor(path.length * fraction));
    for (let i = 0; i < upto; i++) revealAt(path[i].x, path[i].y, radius || 2.7);
    const spot = path[upto - 1];
    state.player.x = spot.x;
    state.player.y = spot.y;
    state.player.facing = 1;
    state.player.walkPhase = 2.1;
    state.lastCell = { x: spot.x, y: spot.y };
    return spot;
  };
  const collectGems = (count) => {
    let done = 0;
    for (const gem of state.gems) {
      if (done >= count) break;
      if (state.explored[gem.y * state.maze.cols + gem.x]) {
        gem.taken = true;
        done++;
      }
    }
    for (const gem of state.gems) {
      if (done >= count) break;
      if (!gem.taken) {
        gem.taken = true;
        done++;
      }
    }
    state.gemsGot = done;
  };
  if (kind === "start") {
    setupLevel(0, false);
    const path = findPath(state.maze, 1, 1, state.key.x, state.key.y);
    walkAlong(path, 0.34);
    collectGems(2);
    state.score = 200;
    state.steps = 31;
    state.time = 24;
    state.screen = "title";
  } else if (kind === "play") {
    setupLevel(0, false);
    const path = findPath(state.maze, 1, 1, state.key.x, state.key.y);
    const spot = walkAlong(path, 0.58);
    collectGems(4);
    state.score = 650;
    state.steps = 87;
    state.time = 83;
    state.screen = "play";
    if (state.ghosts[0]) {
      const ahead = path[Math.min(path.length - 1, Math.floor(path.length * 0.58) + 5)];
      state.ghosts[0].x = ahead.x;
      state.ghosts[0].y = ahead.y;
    }
    revealAt(state.key.x, state.key.y, 2.2);
    revealAt(state.exit.x, state.exit.y, 2.2);
    burst(spot.x, spot.y - 0.4, "#ffd97a", 10);
    say("Roh bayangan berpatroli - hati-hati, penjelajah!", 99);
  } else if (kind === "level2") {
    setupLevel(1, false);
    state.key.taken = true;
    state.gateOpen = true;
    const toKey = findPath(state.maze, 1, 1, state.key.x, state.key.y);
    for (const cell of toKey) revealAt(cell.x, cell.y, 3.1);
    const path = findPath(state.maze, state.key.x, state.key.y, state.exit.x, state.exit.y);
    walkAlong(path, 0.55, 3.1);
    revealAt(state.exit.x, state.exit.y, 2.6);
    collectGems(9);
    state.score = 1850;
    state.steps = 168;
    state.time = 124;
    state.screen = "play";
    say("Kunci Emas dapat! Gerbang terbuka - lari ke EXIT!", 99);
  } else if (kind === "end") {
    setupLevel(0, false);
    state.key.taken = true;
    state.gateOpen = true;
    const path = findPath(state.maze, 1, 1, state.exit.x, state.exit.y);
    walkAlong(path, 1, 3.0);
    collectGems(8);
    state.score = 2400;
    state.steps = 142;
    state.time = 76;
    state.stars = 3;
    state.screen = "complete";
    burst(state.exit.x, state.exit.y, "#ffd97a", 24);
  }
  for (const p of state.particles) p.age = p.life * 0.35;
}

setupLevel(0, false);
if (shotMode) stageShot(shotMode);

let lastTimestamp = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - lastTimestamp) / 1000);
  lastTimestamp = now;
  if (!shotMode) update(dt);
  drawScene(ctx, state);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
