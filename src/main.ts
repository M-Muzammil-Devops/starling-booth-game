import "@fontsource/fraunces/700.css";
import "@fontsource/ibm-plex-sans/400.css";
import "@fontsource/ibm-plex-sans/500.css";
import "@fontsource/ibm-plex-sans/600.css";
import "./styles.css";

import { GameAudio } from "./game/audio";
import { qualifies, cleanInitials } from "./game/leaderboard";
import { dailyKey, hashSeed, randomSeed } from "./game/rng";
import { drawFrame } from "./game/render";
import { accuracyOf, comboMultiplier, rankFor } from "./game/rules";
import { createRun, stepRun, tapRun, timeLeft } from "./game/sim";
import { clearBoards, loadBoard, loadSettings, saveScore, saveSettings } from "./game/storage";
import type { Mode, RunState, Screen } from "./game/types";

const params = new URLSearchParams(location.search);
const boothMode = params.get("booth") === "1";
const staffMode = params.get("staff") === "1";

const canvas = must("#arena") as HTMLCanvasElement;
const context = canvas.getContext("2d");
if (!context) throw new Error("Canvas is not available");
const ctx: CanvasRenderingContext2D = context;

const hud = must("#hud");
const hint = must("#hint");
const overtime = must("#overtime");
const menu = must("#menu");
const countdown = must("#countdown");
const countdownValue = must("#countdown-value");
const results = must("#results");
const attract = must("#attract");
const playButton = must("#play");
const soundButton = must("#sound");
const motionButton = must("#motion");
const againButton = must("#again");
const menuButton = must("#to-menu");
const saveButton = must("#save-score");
const initialsBox = must("#initials-box");
const menuBest = must("#menu-best");
const attractBest = must("#attract-best");
const staffTools = must("#staff-tools");
const clearButton = must("#clear-scores");

const audio = new GameAudio();
const settings = loadSettings();
audio.muted = settings.muted;

let mode: Mode = "booth";
let screen: Screen = "menu";
let run: RunState | null = null;
let countdownLeft = 0;
let lastFrame = performance.now();
let idleFor = 0;
let resultsIdle = 0;
let savedThisRun = false;
let initials = ["A", "A", "A"];
let width = 0;
let height = 0;

if (staffMode) staffTools.hidden = false;
syncSettingButtons();
refreshMenuBest();

playButton.addEventListener("click", () => startCountdown());
againButton.addEventListener("click", () => startCountdown());
menuButton.addEventListener("click", () => showMenu());
saveButton.addEventListener("click", () => commitScore());
soundButton.addEventListener("click", () => {
  settings.muted = !settings.muted;
  audio.muted = settings.muted;
  saveSettings(settings);
  syncSettingButtons();
});
motionButton.addEventListener("click", () => {
  settings.reducedMotion = !settings.reducedMotion;
  saveSettings(settings);
  syncSettingButtons();
});
clearButton.addEventListener("click", () => {
  clearBoards();
  refreshMenuBest();
});

for (const button of document.querySelectorAll<HTMLButtonElement>(".mode")) {
  button.addEventListener("click", () => {
    mode = button.dataset.mode as Mode;
    for (const other of document.querySelectorAll<HTMLButtonElement>(".mode")) {
      other.setAttribute("aria-pressed", String(other === button));
    }
    refreshMenuBest();
  });
}

for (const button of document.querySelectorAll<HTMLButtonElement>(".letter")) {
  button.addEventListener("click", () => {
    const slot = Number(button.dataset.slot);
    const code = initials[slot]?.charCodeAt(0) ?? 65;
    const next = code >= 90 ? 65 : code + 1;
    initials[slot] = String.fromCharCode(next);
    button.textContent = initials[slot] ?? "A";
  });
}

canvas.addEventListener("pointerdown", (event) => {
  audio.unlock();
  idleFor = 0;
  if (screen === "attract") {
    showMenu();
    return;
  }
  if (screen === "countdown") {
    beginRun();
    return;
  }
  if (screen !== "playing" || !run) return;
  const point = toLocal(event.clientX, event.clientY);
  const pad = pointerPad();
  const beforeMisses = run.misses;
  const result = tapRun(run, point.x, point.y, pad);
  if (result.kind === "hit") audio.hit(run.combo);
  if (result.kind === "priority") audio.priority();
  if (result.kind === "late") audio.late();
  if (result.kind === "decoy") audio.decoy();
  if (run.misses > beforeMisses) audio.miss();
  paintHud();
});

window.addEventListener("keydown", (event) => {
  if (event.key === "Escape") showMenu();
  if ((event.key === "Enter" || event.key === " ") && (screen === "menu" || screen === "attract" || screen === "results")) {
    event.preventDefault();
    if (screen === "results" && !initialsBox.hidden && !savedThisRun) return;
    startCountdown();
  }
});

window.addEventListener("resize", resize);
document.addEventListener("visibilitychange", () => {
  lastFrame = performance.now();
});

if (params.get("debug") === "1") {
  Object.defineProperty(window, "__starling", {
    value: {
      get screen() {
        return screen;
      },
      get run() {
        return run;
      },
    },
  });
}

resize();
requestAnimationFrame(frame);

function frame(now: number): void {
  const dt = Math.min(0.05, (now - lastFrame) / 1000);
  lastFrame = now;
  idleFor += dt;

  if (screen === "countdown") {
    countdownLeft -= dt;
    countdownValue.textContent = String(Math.max(1, Math.ceil(countdownLeft)));
    if (countdownLeft <= 0) beginRun();
  }

  if (screen === "playing" && run) {
    const beforeMisses = run.misses;
    const tick = stepRun(run, dt);
    if (tick.overtimeStarted) audio.overtime();
    if (run.misses > beforeMisses) audio.miss();
    paintHud();
    setVisible();
    if (run.over) finishRun();
  }

  if (screen === "menu" && boothMode && idleFor > 18) showAttract();
  if (screen === "results" && boothMode) {
    resultsIdle += dt;
    if (resultsIdle > 18) showMenu();
  }

  drawFrame(ctx, width, height, screen === "playing" ? run : null, now / 1000, settings.reducedMotion);
  requestAnimationFrame(frame);
}

function startCountdown(): void {
  audio.unlock();
  screen = "countdown";
  countdownLeft = 3;
  idleFor = 0;
  resultsIdle = 0;
  run = null;
  setVisible();
  countdownValue.textContent = "3";
}

function beginRun(): void {
  const seed = mode === "daily" ? hashSeed(`starling-daily-${dailyKey()}`) : randomSeed();
  run = createRun(mode, seed);
  screen = "playing";
  savedThisRun = false;
  setVisible();
  paintHud();
}

function finishRun(): void {
  if (!run) return;
  screen = "results";
  resultsIdle = 0;
  audio.finish();
  const accuracy = accuracyOf(run);
  must("#results-rank").textContent = rankFor(run.score);
  must("#results-score").textContent = String(run.score);
  must("#results-accuracy").textContent = `${Math.round(accuracy * 100)}%`;
  must("#results-combo").textContent = String(run.bestCombo);
  must("#results-hits").textContent = String(run.hits);
  must("#results-misses").textContent = String(run.misses + run.decoyHits);

  const boardMode = mode === "warmup" ? null : mode;
  const board = boardMode ? loadBoard(boardMode) : [];
  const canSave = Boolean(boardMode && qualifies(board, run.score));
  initialsBox.hidden = !canSave;
  initials = ["A", "A", "A"];
  for (const button of document.querySelectorAll<HTMLButtonElement>(".letter")) {
    button.textContent = "A";
  }

  const note = must("#results-note");
  if (mode === "warmup") note.textContent = "Warmup scores stay off the booth board.";
  else if (mode === "daily") note.textContent = `Daily seed ${dailyKey()}. Same signals for everyone today.`;
  else note.textContent = canSave ? "Save a top-10 score for the booth board." : "Play again to chase the booth board.";

  setVisible();
}

function commitScore(): void {
  if (!run || savedThisRun || mode === "warmup") return;
  const row = {
    initials: cleanInitials(initials.join("")),
    score: run.score,
    accuracy: accuracyOf(run),
    bestCombo: run.bestCombo,
    mode,
    at: new Date().toISOString(),
  };
  saveScore(mode, row);
  savedThisRun = true;
  initialsBox.hidden = true;
  must("#results-note").textContent = `${row.initials} saved to the local board.`;
  refreshMenuBest();
}

function showMenu(): void {
  screen = "menu";
  run = null;
  idleFor = 0;
  resultsIdle = 0;
  refreshMenuBest();
  setVisible();
}

function showAttract(): void {
  screen = "attract";
  const best = loadBoard("booth")[0];
  attractBest.textContent = best
    ? `Booth best: ${best.initials} · ${best.score}`
    : "Be the first name on the booth board.";
  setVisible();
}

function setVisible(): void {
  menu.hidden = screen !== "menu";
  countdown.hidden = screen !== "countdown";
  results.hidden = screen !== "results";
  attract.hidden = screen !== "attract";
  hud.hidden = screen !== "playing";
  hint.hidden = screen !== "playing";
  overtime.hidden = !(screen === "playing" && run && run.duration - run.elapsed <= 15 && !run.over);
}

function paintHud(): void {
  if (!run) return;
  must("#hud-time").textContent = String(Math.ceil(timeLeft(run)));
  must("#hud-score").textContent = String(run.score);
  must("#hud-combo").textContent = `x${comboMultiplier(run.combo)}`;
  must("#hud-hits").textContent = String(run.hits);
}

function refreshMenuBest(): void {
  if (mode === "warmup") {
    menuBest.textContent = "Warmup is a short practice run. It does not write to the board.";
    return;
  }
  const best = loadBoard(mode)[0];
  if (!best) {
    menuBest.textContent = mode === "daily" ? "No daily scores yet today." : "No booth scores yet.";
    return;
  }
  menuBest.textContent = `Best ${mode === "daily" ? "today" : "booth"}: ${best.initials} · ${best.score}`;
}

function syncSettingButtons(): void {
  soundButton.textContent = settings.muted ? "Sound off" : "Sound on";
  motionButton.textContent = settings.reducedMotion ? "Motion off" : "Motion on";
}

function resize(): void {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = Math.floor(width * dpr);
  canvas.height = Math.floor(height * dpr);
  canvas.style.width = `${width}px`;
  canvas.style.height = `${height}px`;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
}

function toLocal(clientX: number, clientY: number): { x: number; y: number } {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) / rect.width,
    y: (clientY - rect.top) / rect.height,
  };
}

function pointerPad(): number {
  const coarse = matchMedia("(pointer: coarse)").matches;
  const minSide = Math.min(width, height);
  return (coarse ? 22 : 12) / minSide;
}

function must(selector: string): HTMLElement {
  const node = document.querySelector(selector);
  if (!(node instanceof HTMLElement)) throw new Error(`Missing ${selector}`);
  return node;
}
