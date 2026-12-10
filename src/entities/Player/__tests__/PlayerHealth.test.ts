import { describe, expect, it } from "vitest";
import PlayerHealth from "../PlayerHealth";

describe("PlayerHealth", () => {
  it("applies damage and reports the amount actually dealt", () => {
    const health = new PlayerHealth(40);

    expect(health.damage(12)).toBe(12);
    expect(health.current).toBe(28);
  });

  it("clamps health to zero and ignores further damage", () => {
    const health = new PlayerHealth(10);

    expect(health.damage(12)).toBe(10);
    expect(health.damage(4)).toBe(0);
    expect(health.current).toBe(0);
  });

  it("boosts current and maximum health", () => {
    const health = new PlayerHealth(40);
    health.damage(20);

    health.boost(25);

    expect(health.maximum).toBe(65);
    expect(health.current).toBe(45);
  });

  it("rejects invalid maximum health and damage", () => {
    expect(() => new PlayerHealth(0)).toThrow(RangeError);
    expect(() => new PlayerHealth(Number.POSITIVE_INFINITY)).toThrow(RangeError);

    const health = new PlayerHealth();
    expect(() => health.damage(0)).toThrow(RangeError);
    expect(() => health.damage(Number.NaN)).toThrow(RangeError);
    expect(() => health.boost(0)).toThrow(RangeError);
    expect(() => health.boost(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });
});
