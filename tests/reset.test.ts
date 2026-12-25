import { describe, expect, it } from "vitest";
import { createRun, stepRun, tapRun } from "../src/game/sim";

describe("booth reset", () => {
  it("starts a clean run after many finished sessions", () => {
    for (let session = 0; session < 40; session += 1) {
      const run = createRun("booth", 1000 + session);
      for (let i = 0; i < 20; i += 1) {
        stepRun(run, 0.05);
        const target = run.signals.find((signal) => signal.kind !== "decoy");
        if (target) tapRun(run, target.x, target.y, 0.02);
      }
      while (!run.over) stepRun(run, 0.05);
      expect(run.signals).toHaveLength(0);
    }

    const fresh = createRun("booth", 1);
    expect(fresh.score).toBe(0);
    expect(fresh.combo).toBe(0);
    expect(fresh.hits).toBe(0);
    expect(fresh.signals).toHaveLength(0);
    expect(fresh.over).toBe(false);
  });
});
