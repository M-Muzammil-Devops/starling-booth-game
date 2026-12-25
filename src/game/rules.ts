import type { Mode, RunState, Signal, SignalKind, TapResult } from "./types";

export const MODE_DURATION: Record<Mode, number> = {
  booth: 75,
  daily: 75,
  warmup: 45,
};

export const OVERTIME_SECONDS = 15;
export const PLAY_TOP = 0.18;
export const PLAY_BOTTOM = 0.82;
export const PLAY_LEFT = 0.08;
export const PLAY_RIGHT = 0.92;

export function comboMultiplier(combo: number): number {
  if (combo >= 10) return 4;
  if (combo >= 5) return 2;
  return 1;
}

export function isTarget(kind: SignalKind): boolean {
  return kind !== "decoy";
}

export function isOvertime(state: RunState): boolean {
  return state.duration - state.elapsed <= OVERTIME_SECONDS && !state.over;
}

export function lifeLeft(signal: Signal, elapsed: number): number {
  return Math.max(0, signal.life - (elapsed - signal.born));
}

export function accuracyOf(state: Pick<RunState, "hits" | "misses" | "decoyHits">): number {
  const attempts = state.hits + state.misses + state.decoyHits;
  if (attempts === 0) return 0;
  return state.hits / attempts;
}

export function rankFor(score: number): string {
  if (score >= 7500) return "Skybreak";
  if (score >= 4500) return "Ace";
  if (score >= 2200) return "Contender";
  return "Rookie";
}

export function scoreForHit(
  base: number,
  comboAfterHit: number,
  remainingLife: number,
  fullLife: number,
  overtime: boolean,
  late: boolean,
): number {
  const speed = 1 + 0.9 * clamp01(remainingLife / Math.max(fullLife, 0.001));
  const lateFactor = late ? 0.5 : 1;
  const scored = Math.round(base * speed * comboMultiplier(comboAfterHit) * lateFactor);
  return overtime ? scored * 2 : scored;
}

export function priorityIsUp(signals: Signal[]): boolean {
  return signals.some((signal) => signal.kind === "priority");
}

export function findHit(signals: Signal[], x: number, y: number, pad: number): Signal | null {
  let best: Signal | null = null;
  let bestDist = Infinity;
  for (const signal of signals) {
    const dx = signal.x - x;
    const dy = signal.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist <= signal.radius + pad && dist < bestDist) {
      best = signal;
      bestDist = dist;
    }
  }
  return best;
}

export function applyTap(state: RunState, x: number, y: number, pad: number): TapResult {
  if (state.over) {
    return { kind: "empty", points: 0, x, y };
  }

  const hit = findHit(state.signals, x, y, pad);
  if (!hit) {
    return { kind: "empty", points: 0, x, y };
  }

  state.signals = state.signals.filter((signal) => signal.id !== hit.id);

  if (hit.kind === "decoy") {
    state.decoyHits += 1;
    state.combo = 0;
    const penalty = Math.min(8, state.score);
    state.score -= penalty;
    state.flash = 0.18;
    pushFloat(state, hit.x, hit.y, "DECOY", "bad");
    burst(state, hit.x, hit.y, "#ff7a6e");
    return { kind: "decoy", points: -penalty, x: hit.x, y: hit.y };
  }

  const late = hit.kind !== "priority" && priorityIsUp(state.signals);
  if (late) {
    state.hits += 1;
    state.combo = 0;
  } else {
    state.hits += 1;
    state.combo += 1;
    state.bestCombo = Math.max(state.bestCombo, state.combo);
  }

  const points = scoreForHit(
    hit.base,
    late ? 1 : state.combo,
    lifeLeft(hit, state.elapsed),
    hit.life,
    isOvertime(state),
    late,
  );
  state.score += points;
  state.shake = late ? 0.08 : hit.kind === "priority" ? 0.16 : 0.1;
  pushFloat(
    state,
    hit.x,
    hit.y,
    late ? `LATE +${points}` : `+${points}`,
    hit.kind === "priority" ? "gold" : "good",
  );
  burst(state, hit.x, hit.y, hit.kind === "priority" ? "#f0c27a" : "#6fe3d4");
  return {
    kind: late ? "late" : hit.kind === "priority" ? "priority" : "hit",
    points,
    x: hit.x,
    y: hit.y,
  };
}

export function expireSignals(state: RunState): void {
  const kept: Signal[] = [];
  for (const signal of state.signals) {
    if (lifeLeft(signal, state.elapsed) > 0) {
      kept.push(signal);
      continue;
    }
    if (isTarget(signal.kind)) {
      state.misses += 1;
      state.combo = 0;
      pushFloat(state, signal.x, signal.y, "MISS", "bad");
    }
  }
  state.signals = kept;
}

export function moveSignals(state: RunState, dt: number): void {
  for (const signal of state.signals) {
    if (signal.kind !== "drift") continue;
    signal.x += signal.vx * dt;
    signal.y += signal.vy * dt;
    if (signal.x < PLAY_LEFT + signal.radius || signal.x > PLAY_RIGHT - signal.radius) {
      signal.vx *= -1;
      signal.x = clamp(signal.x, PLAY_LEFT + signal.radius, PLAY_RIGHT - signal.radius);
    }
    if (signal.y < PLAY_TOP + signal.radius || signal.y > PLAY_BOTTOM - signal.radius) {
      signal.vy *= -1;
      signal.y = clamp(signal.y, PLAY_TOP + signal.radius, PLAY_BOTTOM - signal.radius);
    }
  }
}

export function tickEffects(state: RunState, dt: number): void {
  state.flash = Math.max(0, state.flash - dt);
  state.shake = Math.max(0, state.shake - dt);
  state.floats = state.floats.filter((item) => state.elapsed - item.born < 0.7);
  const next: typeof state.particles = [];
  for (const particle of state.particles) {
    particle.life -= dt;
    if (particle.life <= 0) continue;
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vy += 0.15 * dt;
    next.push(particle);
  }
  state.particles = next;
}

function pushFloat(
  state: RunState,
  x: number,
  y: number,
  text: string,
  tone: "good" | "bad" | "gold",
): void {
  state.floats.push({
    id: state.nextId,
    x,
    y,
    text,
    born: state.elapsed,
    tone,
  });
  state.nextId += 1;
}

function burst(state: RunState, x: number, y: number, color: string): void {
  for (let i = 0; i < 10; i += 1) {
    const angle = (Math.PI * 2 * i) / 10;
    const speed = 0.18 + (i % 3) * 0.05;
    state.particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 0.35,
      maxLife: 0.35,
      color,
      size: 0.008,
    });
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clamp01(value: number): number {
  return clamp(value, 0, 1);
}
