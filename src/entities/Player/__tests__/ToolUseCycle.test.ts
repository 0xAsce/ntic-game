import { describe, expect, it } from "vitest";
import ToolUseCycle from "../ToolUseCycle";
import { TOOL_HIT_TIME } from "../tools";

const DURATION = 0.8;
const HIT_TIME = 0.5;

function cycle(): ToolUseCycle {
  return new ToolUseCycle(DURATION, HIT_TIME);
}

describe("ToolUseCycle", () => {
  it("validates its configuration", () => {
    expect(() => new ToolUseCycle(0, HIT_TIME)).toThrow(RangeError);
    expect(() => new ToolUseCycle(DURATION, DURATION)).toThrow(RangeError);
  });

  it("does not hit before the hit moment", () => {
    const swing = cycle();
    expect(swing.advance(0.1).hit).toBe(false);
    expect(swing.advance(0.39).hit).toBe(false);
    expect(swing.time).toBeCloseTo(0.49);
  });

  it("hits exactly once per swing", () => {
    const swing = cycle();
    swing.advance(0.1);
    expect(swing.advance(HIT_TIME - 0.1).hit).toBe(true);
    expect(swing.advance(0.01).hit).toBe(false);
    // Move to just before the wrap, then cross it without reaching the next hit
    swing.advance(DURATION - 0.51 - 0.01);
    expect(swing.advance(0.05).hit).toBe(false);
    // The next swing reaches its hit moment
    expect(swing.advance(HIT_TIME - swing.time).hit).toBe(true);
  });

  it("counts a hit when a single step jumps across the hit moment and the wrap", () => {
    const swing = cycle();
    swing.advance(HIT_TIME - 0.05);
    expect(swing.advance(0.5).hit).toBe(true);
    expect(swing.time).toBeLessThan(0.15);
  });

  it("does not hit when a step crosses only the wrap after the hit", () => {
    const swing = cycle();
    swing.advance(HIT_TIME);
    swing.advance(0.1);
    // From phase 0.6, a step that wraps lands before the hit moment: no new hit
    expect(swing.advance(0.3).hit).toBe(false);
    expect(swing.time).toBeLessThan(0.15);
  });

  it("hits when a step is exactly one whole period long", () => {
    const swing = cycle();
    swing.advance(HIT_TIME);
    swing.advance(0.01);
    // Phase 0.51 plus a full period lands at the same phase, crossing the next hit
    expect(swing.advance(DURATION).hit).toBe(true);
    expect(swing.time).toBeCloseTo(0.51);
  });

  it("restarts from zero after reset", () => {
    const swing = cycle();
    swing.advance(HIT_TIME);
    swing.reset();
    expect(swing.time).toBe(0);
    expect(swing.advance(HIT_TIME - 0.01).hit).toBe(false);
    expect(swing.advance(0.01).hit).toBe(true);
  });

  it("finishes one swing and lands its hit after the tool is released", () => {
    const swing = cycle();
    expect(swing.advance(0.2, true)).toEqual({ hit: false, finished: false });
    expect(swing.advance(0.3, false)).toEqual({ hit: true, finished: false });
    expect(swing.advance(0.29, false)).toEqual({ hit: false, finished: false });
    expect(swing.advance(0.01, false)).toEqual({ hit: false, finished: true });
    expect(swing.time).toBe(0);
  });

  it("lands the hit promptly after a quick tap", () => {
    const swing = new ToolUseCycle(DURATION, TOOL_HIT_TIME);

    expect(swing.advance(0.05, true)).toEqual({ hit: false, finished: false });
    expect(swing.advance(0.1, false)).toEqual({ hit: true, finished: false });
  });
});
