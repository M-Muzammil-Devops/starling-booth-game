import { describe, expect, it } from "vitest";
import {
  accuracyOf,
  applyTap,
  comboMultiplier,
  rankFor,
  scoreForHit,
} from "../src/game/rules";
import { createRun, stepRun, tapRun } from "../src/game/sim";
import { previewPlacements } from "../src/game/spawn";
import { createRng, dailyKey, hashSeed } from "../src/game/rng";

describe("scoring", () => {
  it("raises the combo multiplier at the booth thresholds", () => {
    expect(comboMultiplier(1)).toBe(1);
    expect(comboMultiplier(5)).toBe(2);
    expect(comboMultiplier(10)).toBe(4);
  });

  it("pays more for a fast lock and doubles in overtime", () => {
    const slow = scoreForHit(100, 1, 0.1, 1.5, false, false);
    const fast = scoreForHit(100, 1, 1.4, 1.5, false, false);
    const overtime = scoreForHit(100, 1, 1.4, 1.5, true, false);
    expect(fast).toBeGreaterThan(slow);
    expect(overtime).toBe(fast * 2);
  });

  it("names ranks from the final score", () => {
    expect(rankFor(100)).toBe("Rookie");
    expect(rankFor(2200)).toBe("Contender");
    expect(rankFor(4500)).toBe("Ace");
    expect(rankFor(7500)).toBe("Skybreak");
  });
});

describe("seeded runs", () => {
  it("repeats the same daily seed", () => {
    const seed = hashSeed("starling-daily-2026-12-25");
    const a = createRng(seed);
    const b = createRng(seed);
    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
    expect(dailyKey(new Date("2026-12-25T12:00:00"))).toBe("2026-12-25");
  });

  it("keeps spawned signals apart", () => {
    const points = previewPlacements(42, 6);
    for (let i = 0; i < points.length; i += 1) {
      for (let j = i + 1; j < points.length; j += 1) {
        const left = points[i];
        const right = points[j];
        if (!left || !right) continue;
        expect(Math.hypot(left.x - right.x, left.y - right.y)).toBeGreaterThan(0.12);
      }
    }
  });

  it("ends a run at the mode duration and clears the field", () => {
    const run = createRun("warmup", 7);
    for (let i = 0; i < 50 * 50; i += 1) stepRun(run, 0.02);
    expect(run.over).toBe(true);
    expect(run.elapsed).toBe(45);
    expect(run.signals).toHaveLength(0);
  });

  it("scores a direct hit on a live signal", () => {
    const run = createRun("booth", 99);
    stepRun(run, 0.4);
    const target = run.signals.find((signal) => signal.kind !== "decoy");
    expect(target).toBeTruthy();
    if (!target) return;
    const result = tapRun(run, target.x, target.y, 0.01);
    expect(result.kind === "hit" || result.kind === "priority").toBe(true);
    expect(run.score).toBeGreaterThan(0);
    expect(run.hits).toBe(1);
    expect(run.combo).toBe(1);
  });

  it("breaks combo when a decoy is tapped", () => {
    const run = createRun("booth", 3);
    run.elapsed = 20;
    run.combo = 6;
    run.score = 500;
    run.signals = [
      {
        id: 1,
        kind: "decoy",
        x: 0.4,
        y: 0.4,
        vx: 0,
        vy: 0,
        radius: 0.05,
        born: 20,
        life: 2,
        base: 0,
      },
    ];
    const result = applyTap(run, 0.4, 0.4, 0.01);
    expect(result.kind).toBe("decoy");
    expect(run.combo).toBe(0);
    expect(run.score).toBe(492);
    expect(accuracyOf(run)).toBe(0);
  });
});
