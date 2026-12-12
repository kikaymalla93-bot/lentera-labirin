// Procedural labyrinth generation (recursive backtracker with braided
// loops so a wrong turn costs time but never traps the explorer),
// plus breadth-first pathfinding used by mouse walking and the ghosts.

import { makeRng, shuffle } from "./rng.js";

export const DIRS = [
  { x: 1, y: 0 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 0, y: -1 },
];

export function generateMaze(cols, rows, seed) {
  const rng = makeRng(seed);
  const walls = new Uint8Array(cols * rows).fill(1);
  const at = (x, y) => y * cols + x;
  const stack = [{ x: 1, y: 1 }];
  walls[at(1, 1)] = 0;
  while (stack.length > 0) {
    const cur = stack[stack.length - 1];
    const options = [];
    for (const d of DIRS) {
      const nx = cur.x + d.x * 2;
      const ny = cur.y + d.y * 2;
      if (nx > 0 && ny > 0 && nx < cols - 1 && ny < rows - 1 && walls[at(nx, ny)] === 1) {
        options.push({ x: nx, y: ny, wx: cur.x + d.x, wy: cur.y + d.y });
      }
    }
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const pick = options[Math.floor(rng() * options.length)];
    walls[at(pick.wx, pick.wy)] = 0;
    walls[at(pick.x, pick.y)] = 0;
    stack.push({ x: pick.x, y: pick.y });
  }
  // Braid: knock through a few extra walls to make loops and shortcuts.
  const braidTries = Math.floor(cols * rows * 0.045);
  for (let i = 0; i < braidTries; i++) {
    const x = 1 + Math.floor(rng() * (cols - 2));
    const y = 1 + Math.floor(rng() * (rows - 2));
    if (walls[at(x, y)] === 0) continue;
    const horizontal = walls[at(x - 1, y)] === 0 && walls[at(x + 1, y)] === 0;
    const vertical = walls[at(x, y - 1)] === 0 && walls[at(x, y + 1)] === 0;
    if (horizontal !== vertical) walls[at(x, y)] = 0;
  }
  return { cols, rows, walls, rng };
}

export function isWall(maze, x, y) {
  if (x < 0 || y < 0 || x >= maze.cols || y >= maze.rows) return true;
  return maze.walls[y * maze.cols + x] === 1;
}

export function distancesFrom(maze, sx, sy) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [{ x: sx, y: sy }];
  dist[sy * maze.cols + sx] = 0;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    const d = dist[cur.y * maze.cols + cur.x];
    for (const dir of DIRS) {
      const nx = cur.x + dir.x;
      const ny = cur.y + dir.y;
      if (isWall(maze, nx, ny)) continue;
      if (dist[ny * maze.cols + nx] !== -1) continue;
      dist[ny * maze.cols + nx] = d + 1;
      queue.push({ x: nx, y: ny });
    }
  }
  return dist;
}

export function findPath(maze, sx, sy, tx, ty) {
  if (isWall(maze, tx, ty)) return null;
  const prev = new Int32Array(maze.cols * maze.rows).fill(-2);
  const queue = [{ x: sx, y: sy }];
  prev[sy * maze.cols + sx] = -1;
  for (let head = 0; head < queue.length; head++) {
    const cur = queue[head];
    if (cur.x === tx && cur.y === ty) break;
    for (const dir of DIRS) {
      const nx = cur.x + dir.x;
      const ny = cur.y + dir.y;
      if (isWall(maze, nx, ny)) continue;
      if (prev[ny * maze.cols + nx] !== -2) continue;
      prev[ny * maze.cols + nx] = cur.y * maze.cols + cur.x;
      queue.push({ x: nx, y: ny });
    }
  }
  const target = ty * maze.cols + tx;
  if (prev[target] === -2) return null;
  const path = [];
  let node = target;
  while (node !== -1) {
    path.push({ x: node % maze.cols, y: Math.floor(node / maze.cols) });
    node = prev[node];
  }
  path.reverse();
  return path;
}

export function placeTreasures(maze, start, exit, gemCount, ghostCount) {
  const dist = distancesFrom(maze, start.x, start.y);
  const far = [];
  const mid = [];
  for (let y = 1; y < maze.rows - 1; y++) {
    for (let x = 1; x < maze.cols - 1; x++) {
      if (isWall(maze, x, y)) continue;
      const d = dist[y * maze.cols + x];
      if (d < 6) continue;
      if (x === exit.x && y === exit.y) continue;
      far.push({ x, y, d });
      if (d > 10) mid.push({ x, y, d });
    }
  }
  far.sort((a, b) => b.d - a.d);
  // The golden key hides in one of the farthest reachable corners,
  // never next to the exit gate.
  const keyPool = far.slice(0, Math.max(6, Math.floor(far.length * 0.12)))
    .filter((c) => Math.abs(c.x - exit.x) + Math.abs(c.y - exit.y) > 5);
  const key = keyPool[Math.floor(maze.rng() * keyPool.length)] || far[0];
  const taken = new Set([key.x + "," + key.y, exit.x + "," + exit.y]);
  const gemPool = shuffle(mid.slice(), maze.rng);
  const gems = [];
  for (const cell of gemPool) {
    if (gems.length >= gemCount) break;
    const id = cell.x + "," + cell.y;
    if (taken.has(id)) continue;
    if (gems.some((g) => Math.abs(g.x - cell.x) + Math.abs(g.y - cell.y) < 3)) continue;
    taken.add(id);
    gems.push({ x: cell.x, y: cell.y, taken: false, hue: gems.length % 3 });
  }
  const ghostPool = shuffle(far.slice(0, Math.floor(far.length * 0.5)), maze.rng);
  const ghosts = [];
  for (const cell of ghostPool) {
    if (ghosts.length >= ghostCount) break;
    if (ghosts.some((g) => Math.abs(g.x - cell.x) + Math.abs(g.y - cell.y) < 6)) continue;
    ghosts.push({ x: cell.x, y: cell.y });
  }
  return { key: { x: key.x, y: key.y }, gems, ghostSpawns: ghosts };
}
