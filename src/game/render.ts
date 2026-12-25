import { createRng } from "./rng";
import { isOvertime, lifeLeft } from "./rules";
import type { RunState, Signal } from "./types";

interface Star {
  x: number;
  y: number;
  r: number;
  a: number;
}

const stars: Star[] = (() => {
  const rng = createRng(90210);
  return Array.from({ length: 90 }, () => ({
    x: rng(),
    y: rng(),
    r: 0.4 + rng() * 1.4,
    a: 0.25 + rng() * 0.6,
  }));
})();

export function drawFrame(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  state: RunState | null,
  time: number,
  reducedMotion: boolean,
): void {
  ctx.clearRect(0, 0, width, height);
  drawSky(ctx, width, height, time, reducedMotion);
  drawSpires(ctx, width, height);
  drawArena(ctx, width, height);

  if (!state) return;

  const shakeX = !reducedMotion && state.shake > 0 ? Math.sin(time * 60) * state.shake * 10 : 0;
  const shakeY = !reducedMotion && state.shake > 0 ? Math.cos(time * 50) * state.shake * 8 : 0;
  ctx.save();
  ctx.translate(shakeX, shakeY);

  if (isOvertime(state)) drawOvertimeWash(ctx, width, height, time, reducedMotion);

  for (const signal of state.signals) {
    drawSignal(ctx, width, height, signal, state.elapsed, time, reducedMotion);
  }
  for (const particle of state.particles) {
    const alpha = particle.life / particle.maxLife;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x * width, particle.y * height, particle.size * Math.min(width, height), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const item of state.floats) {
    const age = state.elapsed - item.born;
    const y = item.y * height - age * 36;
    ctx.globalAlpha = Math.max(0, 1 - age / 0.7);
    ctx.font = `600 ${Math.max(14, width * 0.028)}px "IBM Plex Sans", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = item.tone === "bad" ? "#ff8d82" : item.tone === "gold" ? "#f0c27a" : "#d7fff8";
    ctx.fillText(item.text, item.x * width, y);
  }
  ctx.globalAlpha = 1;

  if (state.flash > 0) {
    ctx.fillStyle = `rgba(255, 90, 80, ${state.flash * 0.35})`;
    ctx.fillRect(0, 0, width, height);
  }

  ctx.restore();
}

function drawSky(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  reducedMotion: boolean,
): void {
  const sky = ctx.createLinearGradient(0, 0, 0, height);
  sky.addColorStop(0, "#07131c");
  sky.addColorStop(0.55, "#0c2230");
  sky.addColorStop(1, "#132a28");
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, height);

  for (const star of stars) {
    const twinkle = reducedMotion ? star.a : star.a * (0.7 + 0.3 * Math.sin(time * 1.4 + star.x * 12));
    ctx.globalAlpha = twinkle;
    ctx.fillStyle = "#e7f4ff";
    ctx.beginPath();
    ctx.arc(star.x * width, star.y * height * 0.72, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawSpires(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  ctx.fillStyle = "#081820";
  ctx.beginPath();
  ctx.moveTo(0, height);
  ctx.lineTo(0, height * 0.78);
  ctx.lineTo(width * 0.12, height * 0.7);
  ctx.lineTo(width * 0.2, height * 0.8);
  ctx.lineTo(width * 0.34, height * 0.66);
  ctx.lineTo(width * 0.48, height * 0.82);
  ctx.lineTo(width * 0.63, height * 0.68);
  ctx.lineTo(width * 0.78, height * 0.8);
  ctx.lineTo(width * 0.9, height * 0.72);
  ctx.lineTo(width, height * 0.8);
  ctx.lineTo(width, height);
  ctx.closePath();
  ctx.fill();
}

function drawArena(ctx: CanvasRenderingContext2D, width: number, height: number): void {
  const cx = width * 0.5;
  const cy = height * 0.56;
  const rx = Math.min(width, height) * 0.42;
  const ry = rx * 0.72;
  ctx.save();
  ctx.strokeStyle = "rgba(240, 194, 122, 0.28)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = "rgba(111, 227, 212, 0.12)";
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawOvertimeWash(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  reducedMotion: boolean,
): void {
  const pulse = reducedMotion ? 0.08 : 0.06 + 0.04 * Math.sin(time * 4);
  ctx.fillStyle = `rgba(240, 194, 122, ${pulse})`;
  ctx.fillRect(0, 0, width, height);
}

function drawSignal(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  signal: Signal,
  elapsed: number,
  time: number,
  reducedMotion: boolean,
): void {
  const x = signal.x * width;
  const y = signal.y * height;
  const radius = signal.radius * Math.min(width, height);
  const remain = lifeLeft(signal, elapsed) / signal.life;
  const pulse = reducedMotion ? 1 : 1 + Math.sin(time * 6 + signal.id) * 0.04;

  if (signal.kind === "drift") {
    ctx.strokeStyle = "rgba(111, 227, 212, 0.28)";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - signal.vx * width * 0.35, y - signal.vy * height * 0.35);
    ctx.lineTo(x, y);
    ctx.stroke();
  }

  ctx.beginPath();
  ctx.arc(x, y, radius * 1.35 * pulse, 0, Math.PI * 2);
  ctx.strokeStyle =
    signal.kind === "decoy"
      ? "rgba(154, 171, 186, 0.35)"
      : signal.kind === "priority"
        ? "rgba(240, 194, 122, 0.45)"
        : "rgba(111, 227, 212, 0.4)";
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(x, y, radius * pulse, 0, Math.PI * 2);
  if (signal.kind === "decoy") {
    ctx.strokeStyle = "#9aabba";
    ctx.lineWidth = 3;
    ctx.setLineDash([5, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
  } else {
    const fill = ctx.createRadialGradient(x, y, radius * 0.1, x, y, radius);
    if (signal.kind === "priority") {
      fill.addColorStop(0, "#fff4d8");
      fill.addColorStop(0.45, "#f0c27a");
      fill.addColorStop(1, "#b8792d");
    } else {
      fill.addColorStop(0, "#e9fffb");
      fill.addColorStop(0.5, "#6fe3d4");
      fill.addColorStop(1, "#1f7f78");
    }
    ctx.fillStyle = fill;
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(x, y, radius * 1.55, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remain);
  ctx.strokeStyle = signal.kind === "decoy" ? "rgba(154, 171, 186, 0.7)" : "#f4efe6";
  ctx.lineWidth = 2.5;
  ctx.stroke();

  const label =
    signal.kind === "priority" ? "GOLD" : signal.kind === "decoy" ? "SKIP" : signal.kind === "drift" ? "MOVE" : "";
  if (label) {
    ctx.font = `600 ${Math.max(11, radius * 0.55)}px "IBM Plex Sans", sans-serif`;
    ctx.textAlign = "center";
    ctx.fillStyle = signal.kind === "decoy" ? "#c5d0da" : "#1a1208";
    ctx.fillText(label, x, y + radius * 0.18);
  }
}
