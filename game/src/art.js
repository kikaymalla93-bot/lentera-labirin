// Original canvas art for Lentera Labirin: the lantern explorer, the
// shadow ghosts, gems, the golden key, the exit gate and torches.
// Everything is drawn with paths and gradients; no image files.

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawExplorer(ctx, cx, cy, size, facing, walkPhase, time, hurt) {
  const s = size;
  const bob = Math.abs(Math.sin(walkPhase)) * s * 0.06;
  const flip = facing < 0 ? -1 : 1;
  ctx.save();
  ctx.translate(cx, cy - bob);
  if (hurt && Math.floor(time * 10) % 2 === 0) ctx.globalAlpha = 0.45;
  // Lantern glow behind the explorer.
  const glow = ctx.createRadialGradient(s * 0.34 * flip, s * 0.05, 2, s * 0.34 * flip, s * 0.05, s * 1.5);
  glow.addColorStop(0, "rgba(255, 205, 105, 0.55)");
  glow.addColorStop(0.45, "rgba(255, 175, 70, 0.20)");
  glow.addColorStop(1, "rgba(255, 160, 60, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-s * 1.6, -s * 1.6, s * 3.2, s * 3.2);
  // Shadow.
  ctx.fillStyle = "rgba(0, 0, 0, 0.35)";
  ctx.beginPath();
  ctx.ellipse(0, s * 0.46 + bob, s * 0.34, s * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  // Boots stepping.
  const step = Math.sin(walkPhase) * s * 0.13;
  ctx.fillStyle = "#4a3220";
  roundRect(ctx, -s * 0.2 + step, s * 0.34, s * 0.17, s * 0.13, s * 0.05); ctx.fill();
  roundRect(ctx, s * 0.04 - step, s * 0.34, s * 0.17, s * 0.13, s * 0.05); ctx.fill();
  // Cloak.
  const cloak = ctx.createLinearGradient(0, -s * 0.2, 0, s * 0.45);
  cloak.addColorStop(0, "#2e8b7a");
  cloak.addColorStop(1, "#17584c");
  ctx.fillStyle = cloak;
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.28);
  ctx.quadraticCurveTo(s * 0.4, -s * 0.05, s * 0.34, s * 0.42);
  ctx.quadraticCurveTo(0, s * 0.52, -s * 0.34, s * 0.42);
  ctx.quadraticCurveTo(-s * 0.4, -s * 0.05, 0, -s * 0.28);
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 217, 122, 0.85)";
  ctx.lineWidth = Math.max(1.4, s * 0.045);
  ctx.beginPath();
  ctx.moveTo(0, -s * 0.22);
  ctx.lineTo(0, s * 0.4);
  ctx.stroke();
  // Belt and satchel.
  ctx.fillStyle = "#7a4b22";
  ctx.fillRect(-s * 0.27, s * 0.13, s * 0.54, s * 0.1);
  ctx.fillStyle = "#ffd97a";
  ctx.fillRect(-s * 0.06, s * 0.14, s * 0.12, s * 0.08);
  // Face and hood.
  ctx.fillStyle = "#f2c79b";
  ctx.beginPath();
  ctx.arc(0, -s * 0.36, s * 0.24, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = "#1d6a5a";
  ctx.beginPath();
  ctx.arc(0, -s * 0.4, s * 0.31, Math.PI * 0.95, Math.PI * 2.05);
  ctx.quadraticCurveTo(s * 0.1, -s * 0.78, 0, -s * 0.86);
  ctx.quadraticCurveTo(-s * 0.28, -s * 0.62, -s * 0.31, -s * 0.4);
  ctx.fill();
  ctx.strokeStyle = "#ffd97a";
  ctx.lineWidth = Math.max(1.2, s * 0.04);
  ctx.beginPath();
  ctx.arc(0, -s * 0.38, s * 0.27, Math.PI * 1.05, Math.PI * 1.95);
  ctx.stroke();
  // Eyes look toward the walk direction.
  ctx.fillStyle = "#26221e";
  const look = flip * s * 0.05;
  ctx.beginPath(); ctx.arc(-s * 0.09 + look, -s * 0.36, s * 0.035, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.09 + look, -s * 0.36, s * 0.035, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#a86a44";
  ctx.lineWidth = Math.max(1, s * 0.03);
  ctx.beginPath();
  ctx.arc(look, -s * 0.27, s * 0.07, Math.PI * 0.15, Math.PI * 0.85);
  ctx.stroke();
  // Arm holding the lantern out front.
  const swing = Math.sin(walkPhase * 0.7 + time * 2) * s * 0.05;
  const lx = s * 0.44 * flip;
  const ly = s * 0.02 + swing;
  ctx.strokeStyle = "#1d6a5a";
  ctx.lineWidth = s * 0.13;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.moveTo(s * 0.16 * flip, -s * 0.05);
  ctx.lineTo(lx, ly - s * 0.12);
  ctx.stroke();
  drawLantern(ctx, lx, ly, s * 0.34, time);
  ctx.restore();
}

export function drawLantern(ctx, cx, cy, size, time) {
  const flicker = 0.9 + Math.sin(time * 11) * 0.06 + Math.sin(time * 23) * 0.04;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = "#8a6a34";
  ctx.lineWidth = Math.max(1.2, size * 0.09);
  ctx.beginPath();
  ctx.arc(0, -size * 0.42, size * 0.22, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = "#3d2c16";
  roundRect(ctx, -size * 0.34, -size * 0.36, size * 0.68, size * 0.78, size * 0.12);
  ctx.fill();
  const flame = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 0.34 * flicker);
  flame.addColorStop(0, "#fff6d8");
  flame.addColorStop(0.45, "#ffd166");
  flame.addColorStop(1, "rgba(255, 140, 40, 0.15)");
  ctx.fillStyle = flame;
  roundRect(ctx, -size * 0.24, -size * 0.26, size * 0.48, size * 0.58, size * 0.1);
  ctx.fill();
  ctx.strokeStyle = "#c9a86a";
  ctx.lineWidth = Math.max(1, size * 0.07);
  ctx.beginPath();
  ctx.moveTo(-size * 0.24, 0); ctx.lineTo(size * 0.24, 0);
  ctx.moveTo(0, -size * 0.26); ctx.lineTo(0, size * 0.32);
  ctx.stroke();
  ctx.restore();
}

export function drawGhost(ctx, cx, cy, size, time, seedPhase) {
  const s = size;
  const hover = Math.sin(time * 2.6 + seedPhase) * s * 0.07;
  ctx.save();
  ctx.translate(cx, cy + hover);
  const aura = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 0.95);
  aura.addColorStop(0, "rgba(150, 140, 255, 0.35)");
  aura.addColorStop(1, "rgba(120, 110, 255, 0)");
  ctx.fillStyle = aura;
  ctx.fillRect(-s, -s, s * 2, s * 2);
  const body = ctx.createLinearGradient(0, -s * 0.55, 0, s * 0.55);
  body.addColorStop(0, "rgba(226, 228, 255, 0.96)");
  body.addColorStop(1, "rgba(130, 128, 220, 0.75)");
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.moveTo(-s * 0.36, s * 0.42);
  ctx.lineTo(-s * 0.36, -s * 0.08);
  ctx.arc(0, -s * 0.08, s * 0.36, Math.PI, 0);
  ctx.lineTo(s * 0.36, s * 0.42);
  for (let i = 0; i < 4; i++) {
    const x0 = s * 0.36 - (i + 0.5) * s * 0.18;
    const wave = Math.sin(time * 6 + seedPhase + i * 1.6) * s * 0.05;
    ctx.quadraticCurveTo(x0, s * 0.58 + wave, x0 - s * 0.09, s * 0.42);
  }
  ctx.closePath();
  ctx.fill();
  // Hollow eyes and mouth: this one is not friendly.
  ctx.fillStyle = "#1c1a3d";
  ctx.beginPath(); ctx.ellipse(-s * 0.14, -s * 0.16, s * 0.065, s * 0.11, 0.25, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(s * 0.14, -s * 0.16, s * 0.065, s * 0.11, -0.25, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(0, s * 0.08, s * 0.08, s * 0.12, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "rgba(255, 120, 150, 0.5)";
  ctx.beginPath(); ctx.arc(-s * 0.24, s * 0.02, s * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(s * 0.24, s * 0.02, s * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

const GEM_COLORS = [
  ["#b8f4ff", "#2fb9e8", "#14749c"],
  ["#ffd3ec", "#f06bb8", "#a52e78"],
  ["#d8ffd0", "#5fd45f", "#2c7d33"],
];

export function drawGem(ctx, cx, cy, size, time, hue) {
  const colors = GEM_COLORS[hue % GEM_COLORS.length];
  const bob = Math.sin(time * 3 + cx * 0.05) * size * 0.08;
  ctx.save();
  ctx.translate(cx, cy + bob);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 0.85);
  glow.addColorStop(0, "rgba(255, 255, 255, 0.35)");
  glow.addColorStop(1, "rgba(255, 255, 255, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-size, -size, size * 2, size * 2);
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.42);
  ctx.lineTo(size * 0.3, -size * 0.1);
  ctx.lineTo(0, size * 0.46);
  ctx.lineTo(-size * 0.3, -size * 0.1);
  ctx.closePath();
  ctx.fillStyle = colors[1];
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.42);
  ctx.lineTo(size * 0.3, -size * 0.1);
  ctx.lineTo(-size * 0.3, -size * 0.1);
  ctx.closePath();
  ctx.fillStyle = colors[0];
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.1);
  ctx.lineTo(size * 0.3, -size * 0.1);
  ctx.lineTo(0, size * 0.46);
  ctx.closePath();
  ctx.fillStyle = colors[2];
  ctx.fill();
  ctx.strokeStyle = "rgba(255, 255, 255, 0.8)";
  ctx.lineWidth = 1.2;
  const tw = 0.5 + 0.5 * Math.sin(time * 5 + cx);
  ctx.globalAlpha = 0.4 + tw * 0.6;
  ctx.beginPath();
  ctx.moveTo(size * 0.22, -size * 0.34); ctx.lineTo(size * 0.22, -size * 0.14);
  ctx.moveTo(size * 0.12, -size * 0.24); ctx.lineTo(size * 0.32, -size * 0.24);
  ctx.stroke();
  ctx.restore();
}

export function drawGoldenKey(ctx, cx, cy, size, time) {
  const bob = Math.sin(time * 2.4) * size * 0.09;
  ctx.save();
  ctx.translate(cx, cy + bob);
  ctx.rotate(-0.5 + Math.sin(time * 1.8) * 0.08);
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, size * 1.05);
  glow.addColorStop(0, "rgba(255, 215, 110, 0.55)");
  glow.addColorStop(1, "rgba(255, 190, 70, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-size * 1.1, -size * 1.1, size * 2.2, size * 2.2);
  ctx.strokeStyle = "#ffcf4d";
  ctx.lineWidth = size * 0.16;
  ctx.lineCap = "round";
  ctx.beginPath();
  ctx.arc(-size * 0.34, 0, size * 0.26, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "#f5a623";
  ctx.lineWidth = size * 0.07;
  ctx.beginPath();
  ctx.arc(-size * 0.34, 0, size * 0.26, Math.PI * 0.7, Math.PI * 1.5);
  ctx.stroke();
  ctx.strokeStyle = "#ffcf4d";
  ctx.lineWidth = size * 0.15;
  ctx.beginPath();
  ctx.moveTo(-size * 0.1, 0);
  ctx.lineTo(size * 0.52, 0);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(size * 0.34, 0); ctx.lineTo(size * 0.34, size * 0.26);
  ctx.moveTo(size * 0.52, 0); ctx.lineTo(size * 0.52, size * 0.34);
  ctx.stroke();
  ctx.restore();
}

export function drawExitGate(ctx, cx, cy, size, time, open) {
  const s = size;
  ctx.save();
  ctx.translate(cx, cy);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 1.35);
  glow.addColorStop(0, open ? "rgba(255, 225, 140, 0.75)" : "rgba(255, 200, 100, 0.38)");
  glow.addColorStop(1, "rgba(255, 190, 80, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-s * 1.4, -s * 1.4, s * 2.8, s * 2.8);
  // Stone pillars.
  for (const side of [-1, 1]) {
    const px = side * s * 0.42;
    const grad = ctx.createLinearGradient(px - s * 0.12, 0, px + s * 0.12, 0);
    grad.addColorStop(0, "#8a7a5c");
    grad.addColorStop(0.5, "#cbb98d");
    grad.addColorStop(1, "#77684c");
    ctx.fillStyle = grad;
    roundRect(ctx, px - s * 0.13, -s * 0.52, s * 0.26, s * 1.04, s * 0.05);
    ctx.fill();
    ctx.fillStyle = "#e8d9ae";
    roundRect(ctx, px - s * 0.17, -s * 0.62, s * 0.34, s * 0.16, s * 0.04);
    ctx.fill();
    drawTorch(ctx, px, -s * 0.78, s * 0.34, time + side);
  }
  // Arch.
  ctx.strokeStyle = "#cbb98d";
  ctx.lineWidth = s * 0.17;
  ctx.beginPath();
  ctx.arc(0, -s * 0.18, s * 0.42, Math.PI, 0);
  ctx.stroke();
  ctx.strokeStyle = "#ffd97a";
  ctx.lineWidth = s * 0.05;
  ctx.beginPath();
  ctx.arc(0, -s * 0.18, s * 0.5, Math.PI, 0);
  ctx.stroke();
  // Doorway: bright when open, barred and chained when locked.
  const door = ctx.createLinearGradient(0, -s * 0.55, 0, s * 0.52);
  if (open) {
    door.addColorStop(0, "#fff3c4");
    door.addColorStop(1, "#ffb84d");
  } else {
    door.addColorStop(0, "#3a2c1c");
    door.addColorStop(1, "#241a10");
  }
  ctx.fillStyle = door;
  ctx.beginPath();
  ctx.moveTo(-s * 0.33, s * 0.52);
  ctx.lineTo(-s * 0.33, -s * 0.18);
  ctx.arc(0, -s * 0.18, s * 0.33, Math.PI, 0);
  ctx.lineTo(s * 0.33, s * 0.52);
  ctx.closePath();
  ctx.fill();
  if (open) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    for (let i = 0; i < 5; i++) {
      const px = Math.sin(time * 2 + i * 2.4) * s * 0.2;
      const py = s * 0.4 - ((time * 0.35 + i * 0.21) % 1) * s * 0.85;
      ctx.beginPath();
      ctx.arc(px, py, s * 0.035, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    ctx.strokeStyle = "#9aa3ad";
    ctx.lineWidth = s * 0.055;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(i * s * 0.13, -s * 0.42 + Math.abs(i) * s * 0.06);
      ctx.lineTo(i * s * 0.13, s * 0.52);
      ctx.stroke();
    }
    ctx.strokeStyle = "#6e767f";
    ctx.beginPath();
    ctx.moveTo(-s * 0.33, s * 0.05); ctx.lineTo(s * 0.33, s * 0.05);
    ctx.stroke();
    // Padlock.
    ctx.fillStyle = "#ffcf4d";
    roundRect(ctx, -s * 0.13, s * 0.02, s * 0.26, s * 0.24, s * 0.05);
    ctx.fill();
    ctx.strokeStyle = "#c9a86a";
    ctx.lineWidth = s * 0.06;
    ctx.beginPath();
    ctx.arc(0, s * 0.02, s * 0.09, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "#5c4310";
    ctx.beginPath(); ctx.arc(0, s * 0.12, s * 0.04, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(-s * 0.018, s * 0.12, s * 0.036, s * 0.08);
  }
  ctx.restore();
}

export function drawTorch(ctx, cx, cy, size, time) {
  const flicker = Math.sin(time * 13 + cx) * 0.12 + Math.sin(time * 29 + cy) * 0.06;
  ctx.save();
  ctx.translate(cx, cy);
  const glow = ctx.createRadialGradient(0, -size * 0.2, 1, 0, -size * 0.2, size * 1.5);
  glow.addColorStop(0, "rgba(255, 190, 90, 0.5)");
  glow.addColorStop(1, "rgba(255, 150, 60, 0)");
  ctx.fillStyle = glow;
  ctx.fillRect(-size * 1.5, -size * 1.7, size * 3, size * 3);
  ctx.fillStyle = "#5c431f";
  ctx.beginPath();
  ctx.moveTo(-size * 0.09, size * 0.55);
  ctx.lineTo(size * 0.09, size * 0.55);
  ctx.lineTo(size * 0.16, size * 0.05);
  ctx.lineTo(-size * 0.16, size * 0.05);
  ctx.closePath();
  ctx.fill();
  const flame = ctx.createLinearGradient(0, size * 0.1, 0, -size * (0.75 + flicker));
  flame.addColorStop(0, "#ff8c3a");
  flame.addColorStop(0.55, "#ffc44d");
  flame.addColorStop(1, "#fff3c4");
  ctx.fillStyle = flame;
  ctx.beginPath();
  ctx.moveTo(0, -size * (0.78 + flicker));
  ctx.quadraticCurveTo(size * 0.3, -size * 0.3, size * 0.17, size * 0.08);
  ctx.quadraticCurveTo(0, size * 0.2, -size * 0.17, size * 0.08);
  ctx.quadraticCurveTo(-size * 0.3, -size * 0.3, 0, -size * (0.78 + flicker));
  ctx.fill();
  ctx.restore();
}

export function drawHeart(ctx, cx, cy, size, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(size / 20, size / 20);
  ctx.beginPath();
  ctx.moveTo(0, 7);
  ctx.bezierCurveTo(-11, -2, -7, -10, -3.2, -10);
  ctx.bezierCurveTo(-1, -10, 0, -8, 0, -6.4);
  ctx.bezierCurveTo(0, -8, 1, -10, 3.2, -10);
  ctx.bezierCurveTo(7, -10, 11, -2, 0, 7);
  ctx.closePath();
  ctx.fillStyle = filled ? "#f04d6d" : "rgba(255, 255, 255, 0.16)";
  ctx.fill();
  if (filled) {
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.ellipse(-3.4, -5.4, 2.1, 1.3, -0.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawStar(ctx, cx, cy, size, filled) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? size : size * 0.45;
    const a = -Math.PI / 2 + i * Math.PI / 5;
    const x = Math.cos(a) * r;
    const y = Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = filled ? "#ffcf4d" : "rgba(255, 255, 255, 0.18)";
  ctx.fill();
  if (filled) {
    ctx.strokeStyle = "#c98f1b";
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  ctx.restore();
}
