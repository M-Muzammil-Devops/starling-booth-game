export type Mode = "booth" | "daily" | "warmup";

export type SignalKind = "live" | "priority" | "drift" | "decoy";

export type Screen = "menu" | "countdown" | "playing" | "results" | "attract";

export interface Signal {
  id: number;
  kind: SignalKind;
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  born: number;
  life: number;
  base: number;
}

export interface FloatText {
  id: number;
  x: number;
  y: number;
  text: string;
  born: number;
  tone: "good" | "bad" | "gold";
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface RunState {
  mode: Mode;
  seed: number;
  duration: number;
  elapsed: number;
  score: number;
  combo: number;
  bestCombo: number;
  hits: number;
  misses: number;
  decoyHits: number;
  signals: Signal[];
  nextId: number;
  spawnWait: number;
  nextWaveAt: number;
  rng: () => number;
  over: boolean;
  overtimeAnnounced: boolean;
  floats: FloatText[];
  particles: Particle[];
  flash: number;
  shake: number;
}

export interface TapResult {
  kind: "hit" | "priority" | "late" | "decoy" | "empty";
  points: number;
  x: number;
  y: number;
}

export interface ScoreRow {
  initials: string;
  score: number;
  accuracy: number;
  bestCombo: number;
  mode: Mode;
  at: string;
}
