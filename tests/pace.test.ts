import { describe, expect, it } from "vitest";
import { createRun, stepRun, tapRun } from "../src/game/sim";

function play(delay: number) {
  const run = createRun("booth", 42);
  let wait = 0;
  while (!run.over) {
    stepRun(run, 0.02);
    wait += 0.02;
    if (wait < delay) continue;
    const priority = run.signals.find((signal) => signal.kind === "priority");
    const live = run.signals.find((signal) => signal.kind !== "decoy");
    const pick = priority || live;
    if (pick) {
      tapRun(run, pick.x, pick.y, 0.02);
      wait = 0;
    }
  }
  return run;
}

describe("booth pace", () => {
  it("keeps a fast clean run inside a readable score range", () => {
    const fast = play(0.12);
    const steady = play(0.45);
    const slow = play(1.2);
    expect(fast.hits).toBeLessThan(100);
    expect(fast.hits).toBeGreaterThan(30);
    expect(fast.score).toBeGreaterThan(steady.score);
    expect(fast.score).toBeLessThan(20000);
    expect(slow.misses).toBeGreaterThan(0);
    expect(slow.score).toBeLessThan(steady.score);
  });
});
