import { createRng } from "./rng";
import {
  MODE_DURATION,
  applyTap,
  expireSignals,
  isOvertime,
  moveSignals,
  tickEffects,
} from "./rules";
import { hasOpenTargets, spawnWave, waveGap, progressOf } from "./spawn";
import type { Mode, RunState, TapResult } from "./types";

export function createRun(mode: Mode, seed: number): RunState {
  return {
    mode,
    seed,
    duration: MODE_DURATION[mode],
    elapsed: 0,
    score: 0,
    combo: 0,
    bestCombo: 0,
    hits: 0,
    misses: 0,
    decoyHits: 0,
    signals: [],
    nextId: 1,
    spawnWait: 0.35,
    nextWaveAt: 0.35,
    rng: createRng(seed),
    over: false,
    overtimeAnnounced: false,
    floats: [],
    particles: [],
    flash: 0,
    shake: 0,
  };
}

export function stepRun(state: RunState, dt: number): { overtimeStarted: boolean } {
  if (state.over) {
    tickEffects(state, dt);
    return { overtimeStarted: false };
  }

  const beforeOvertime = isOvertime(state);
  state.elapsed += dt;
  moveSignals(state, dt);
  expireSignals(state);
  tickEffects(state, dt);

  if (!hasOpenTargets(state)) {
    state.signals = state.signals.filter((signal) => signal.kind !== "decoy");
    state.spawnWait = Math.max(0, state.nextWaveAt - state.elapsed);
    if (state.elapsed >= state.nextWaveAt && state.elapsed < state.duration - 0.25) {
      spawnWave(state);
      state.nextWaveAt = state.elapsed + waveGap(progressOf(state));
    }
  }

  let overtimeStarted = false;
  if (!beforeOvertime && isOvertime(state) && !state.overtimeAnnounced) {
    state.overtimeAnnounced = true;
    overtimeStarted = true;
  }

  if (state.elapsed >= state.duration) {
    state.elapsed = state.duration;
    state.over = true;
    state.signals = [];
  }

  return { overtimeStarted };
}

export function tapRun(state: RunState, x: number, y: number, pad: number): TapResult {
  return applyTap(state, x, y, pad);
}

export function timeLeft(state: RunState): number {
  return Math.max(0, state.duration - state.elapsed);
}
