import { createRng } from "./rng";
import {
  PLAY_BOTTOM,
  PLAY_LEFT,
  PLAY_RIGHT,
  PLAY_TOP,
} from "./rules";
import type { RunState, Signal, SignalKind } from "./types";

const MIN_GAP = 0.17;

export function progressOf(state: RunState): number {
  return Math.min(1, state.elapsed / Math.max(state.duration, 0.001));
}

export function waveGap(progress: number): number {
  if (progress < 0.25) return 1.7;
  if (progress < 0.55) return 1.35;
  return 1.05;
}

export function composeWave(progress: number, rng: () => number): SignalKind[] {
  if (progress < 0.2) return ["live"];
  if (progress < 0.4) return rng() < 0.55 ? ["live", "decoy"] : ["drift"];
  if (progress < 0.68) {
    const roll = rng();
    if (roll < 0.42) return ["priority", "live"];
    if (roll < 0.72) return ["drift", "decoy"];
    return ["live", "decoy"];
  }
  const roll = rng();
  if (roll < 0.4) return ["priority", "decoy"];
  if (roll < 0.75) return ["priority", "drift"];
  return ["drift", "decoy", "live"];
}

export function radiusFor(progress: number, overtime: boolean): number {
  const base = 0.068 - progress * 0.014;
  return overtime ? base * 0.9 : base;
}

export function lifeFor(kind: SignalKind, progress: number): number {
  const base = 1.55 - progress * 0.5;
  if (kind === "priority") return base * 0.78;
  if (kind === "decoy") return base * 1.2;
  if (kind === "drift") return base * 1.05;
  return base;
}

export function baseFor(kind: SignalKind): number {
  if (kind === "priority") return 18;
  if (kind === "drift") return 13;
  if (kind === "live") return 10;
  return 0;
}

export function placeSignal(
  kind: SignalKind,
  state: RunState,
  occupied: Array<{ x: number; y: number }>,
): Signal {
  const progress = progressOf(state);
  const overtime = state.duration - state.elapsed <= 15;
  const radius = radiusFor(progress, overtime);
  const point = findOpenPoint(state.rng, occupied, radius);
  const drifting = kind === "drift";
  const angle = state.rng() * Math.PI * 2;
  const speed = drifting ? 0.09 + state.rng() * 0.06 : 0;
  return {
    id: state.nextId++,
    kind,
    x: point.x,
    y: point.y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    radius,
    born: state.elapsed,
    life: lifeFor(kind, progress),
    base: baseFor(kind),
  };
}

export function spawnWave(state: RunState): void {
  const progress = progressOf(state);
  const kinds = composeWave(progress, state.rng);
  const occupied = state.signals.map((signal) => ({ x: signal.x, y: signal.y }));
  for (const kind of kinds) {
    const signal = placeSignal(kind, state, occupied);
    state.signals.push(signal);
    occupied.push({ x: signal.x, y: signal.y });
  }
}

export function hasOpenTargets(state: RunState): boolean {
  return state.signals.some((signal) => signal.kind !== "decoy");
}

function findOpenPoint(
  rng: () => number,
  occupied: Array<{ x: number; y: number }>,
  radius: number,
): { x: number; y: number } {
  for (let attempt = 0; attempt < 48; attempt += 1) {
    const x = PLAY_LEFT + radius + rng() * (PLAY_RIGHT - PLAY_LEFT - radius * 2);
    const y = PLAY_TOP + radius + rng() * (PLAY_BOTTOM - PLAY_TOP - radius * 2);
    if (occupied.every((point) => Math.hypot(point.x - x, point.y - y) >= MIN_GAP)) {
      return { x, y };
    }
  }

  for (let row = 0; row < 5; row += 1) {
    for (let col = 0; col < 5; col += 1) {
      const x = PLAY_LEFT + 0.1 + col * 0.16;
      const y = PLAY_TOP + 0.08 + row * 0.13;
      if (occupied.every((point) => Math.hypot(point.x - x, point.y - y) >= MIN_GAP * 0.8)) {
        return { x, y };
      }
    }
  }

  return { x: 0.5, y: 0.52 };
}

/** Exposed for tests that want a standalone placement sequence. */
export function previewPlacements(seed: number, count: number): Array<{ x: number; y: number }> {
  const rng = createRng(seed);
  const occupied: Array<{ x: number; y: number }> = [];
  for (let i = 0; i < count; i += 1) {
    const fake = {
      rng,
      elapsed: 0,
      duration: 75,
      nextId: 1,
      signals: [],
    } as unknown as RunState;
    const signal = placeSignal("live", fake, occupied);
    occupied.push({ x: signal.x, y: signal.y });
  }
  return occupied;
}
