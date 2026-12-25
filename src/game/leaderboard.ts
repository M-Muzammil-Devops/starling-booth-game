import type { Mode, ScoreRow } from "./types";

export const BOARD_LIMIT = 10;

export function cleanInitials(raw: string): string {
  const letters = raw.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3);
  return letters.padEnd(3, "A").slice(0, 3);
}

export function sortScores(rows: ScoreRow[]): ScoreRow[] {
  return [...rows].sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
    return a.at.localeCompare(b.at);
  });
}

export function insertScore(rows: ScoreRow[], row: ScoreRow, limit = BOARD_LIMIT): ScoreRow[] {
  return sortScores([...rows, row]).slice(0, limit);
}

export function qualifies(rows: ScoreRow[], score: number, limit = BOARD_LIMIT): boolean {
  if (score <= 0) return false;
  if (rows.length < limit) return true;
  const lowest = sortScores(rows)[limit - 1];
  return lowest ? score > lowest.score : true;
}

export function boardKey(mode: Mode, daily: string): string {
  if (mode === "daily") return `starling.board.daily.${daily}`;
  return "starling.board.booth";
}

export function parseBoard(raw: string | null): ScoreRow[] {
  if (!raw) return [];
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(isScoreRow).slice(0, BOARD_LIMIT);
  } catch {
    return [];
  }
}

function isScoreRow(value: unknown): value is ScoreRow {
  if (!value || typeof value !== "object") return false;
  const row = value as ScoreRow;
  return (
    typeof row.initials === "string" &&
    typeof row.score === "number" &&
    typeof row.accuracy === "number" &&
    typeof row.bestCombo === "number" &&
    (row.mode === "booth" || row.mode === "daily" || row.mode === "warmup") &&
    typeof row.at === "string"
  );
}
