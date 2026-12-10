import { Group } from "three";
import { describe, expect, it } from "vitest";
import { PlayerModelMotion } from "../PlayerModel";

describe("PlayerModelMotion", () => {
  it("swings opposite legs and arms while walking", () => {
    const model = new Group();
    model.position.y = 1;
    const leftLeg = new Group();
    const rightLeg = new Group();
    const leftArm = new Group();
    const rightArm = new Group();
    const head = new Group();
    const motion = new PlayerModelMotion(
      model,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      head,
    );

    motion.update("walk", Math.PI / 18, 0);

    expect(leftLeg.rotation.x).toBeCloseTo(0.48);
    expect(rightLeg.rotation.x).toBeCloseTo(-0.48);
    expect(leftArm.rotation.x).toBeCloseTo(-rightArm.rotation.x);
    expect(model.position.y).toBeGreaterThan(1);
  });

  it("swings the tool arm and returns to a relaxed idle pose", () => {
    const model = new Group();
    model.position.y = 1;
    const leftLeg = new Group();
    const rightLeg = new Group();
    const leftArm = new Group();
    const rightArm = new Group();
    const head = new Group();
    const motion = new PlayerModelMotion(
      model,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      head,
    );

    motion.update("toolUse", 0, 0.25);
    expect(leftArm.rotation.x).toBeCloseTo(-1.02);

    motion.update("idle", 0, 0);
    expect(leftArm.rotation.x).toBe(0);
    expect(rightArm.rotation.x).toBeCloseTo(0);
    expect(model.position.y).toBe(1);
  });

  it("keeps the walking stride while swinging the tool", () => {
    const model = new Group();
    const leftLeg = new Group();
    const rightLeg = new Group();
    const leftArm = new Group();
    const rightArm = new Group();
    const head = new Group();
    const motion = new PlayerModelMotion(
      model,
      leftLeg,
      rightLeg,
      leftArm,
      rightArm,
      head,
    );

    motion.update("walk", Math.PI / 18, 0.25, true);

    expect(leftLeg.rotation.x).toBeGreaterThan(0);
    expect(leftArm.rotation.x).toBeLessThan(-1);
  });
});
