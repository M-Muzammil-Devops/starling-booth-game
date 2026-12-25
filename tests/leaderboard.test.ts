import { describe, expect, it } from "vitest";
import { cleanInitials, insertScore, parseBoard, qualifies } from "../src/game/leaderboard";
import type { ScoreRow } from "../src/game/types";

function row(initials: string, score: number, accuracy = 0.8): ScoreRow {
  return {
    initials,
    score,
    accuracy,
    bestCombo: 4,
    mode: "booth",
    at: "2026-12-25T00:00:00.000Z",
  };
}

describe("leaderboard", () => {
  it("keeps the top ten scores", () => {
    let rows: ScoreRow[] = [];
    for (let i = 1; i <= 12; i += 1) rows = insertScore(rows, row("AAA", i * 100));
    expect(rows).toHaveLength(10);
    expect(rows[0]?.score).toBe(1200);
    expect(rows[9]?.score).toBe(300);
  });

  it("lets a new score in only when it beats the board", () => {
    const rows = Array.from({ length: 10 }, (_, index) => row("BBB", 1000 - index));
    expect(qualifies(rows, 500)).toBe(false);
    expect(qualifies(rows, 1001)).toBe(true);
    expect(qualifies([], 10)).toBe(true);
    expect(qualifies([], 0)).toBe(false);
  });

  it("normalizes initials and ignores bad stored data", () => {
    expect(cleanInitials("m!")).toBe("MAA");
    expect(parseBoard("not-json")).toEqual([]);
    expect(parseBoard(JSON.stringify([row("C9X", 10), { nope: true }]))).toHaveLength(1);
  });
});
