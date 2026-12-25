import { boardKey, insertScore, parseBoard } from "./leaderboard";
import { dailyKey } from "./rng";
import type { Mode, ScoreRow } from "./types";

const CHANNEL = "starling-scores";

export interface Settings {
  muted: boolean;
  reducedMotion: boolean;
}

const SETTINGS_KEY = "starling.settings";

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return defaultSettings();
    const parsed = JSON.parse(raw) as Partial<Settings>;
    return {
      muted: Boolean(parsed.muted),
      reducedMotion: Boolean(parsed.reducedMotion),
    };
  } catch {
    return defaultSettings();
  }
}

export function saveSettings(settings: Settings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}

export function loadBoard(mode: Mode, date = new Date()): ScoreRow[] {
  return parseBoard(localStorage.getItem(boardKey(mode, dailyKey(date))));
}

export function saveScore(mode: Mode, row: ScoreRow, date = new Date()): ScoreRow[] {
  const key = boardKey(mode, dailyKey(date));
  const next = insertScore(loadBoard(mode, date), row);
  localStorage.setItem(key, JSON.stringify(next));
  notifyBoards();
  return next;
}

export function clearBoards(): void {
  const keys: string[] = [];
  for (let i = 0; i < localStorage.length; i += 1) {
    const key = localStorage.key(i);
    if (key?.startsWith("starling.board.")) keys.push(key);
  }
  for (const key of keys) localStorage.removeItem(key);
  notifyBoards();
}

export function subscribeBoards(onChange: () => void): () => void {
  const channel = "BroadcastChannel" in window ? new BroadcastChannel(CHANNEL) : null;
  const onStorage = (event: StorageEvent) => {
    if (!event.key || event.key.startsWith("starling.board.")) onChange();
  };
  const onMessage = () => onChange();
  window.addEventListener("storage", onStorage);
  channel?.addEventListener("message", onMessage);
  return () => {
    window.removeEventListener("storage", onStorage);
    channel?.removeEventListener("message", onMessage);
    channel?.close();
  };
}

function notifyBoards(): void {
  if ("BroadcastChannel" in window) {
    const channel = new BroadcastChannel(CHANNEL);
    channel.postMessage("updated");
    channel.close();
  }
}

function defaultSettings(): Settings {
  const reduced =
    typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  return { muted: false, reducedMotion: reduced };
}
