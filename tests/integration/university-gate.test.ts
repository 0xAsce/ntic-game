// @vitest-environment happy-dom
import { Group } from "three";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import PhysicsManager from "../../src/PhysicsManager";
import UniversityGate from "../../src/entities/UniversityGate";

describe("UniversityGate", () => {
  beforeAll(async () => {
    await PhysicsManager.init();
  });

  afterAll(() => {
    PhysicsManager.dispose();
  });

  it("starts the game once when the player crosses forward through the opening", () => {
    const player = new Group();
    const onPassed = vi.fn<(elapsed: number) => void>();
    const gate = new UniversityGate({ object: player }, onPassed);

    try {
      gate.update(0.1, 1);
      player.position.set(2, 0, -9);
      gate.update(0.1, 2);
      expect(onPassed).not.toHaveBeenCalled();

      player.position.set(0, 0, -7);
      gate.update(0.1, 3);
      player.position.z = -9;
      gate.update(0.1, 4);
      expect(gate.hasBeenPassed).toBe(true);
      expect(onPassed).toHaveBeenCalledExactlyOnceWith(4);

      gate.update(0.1, 5);
      expect(onPassed).toHaveBeenCalledExactlyOnceWith(4);
    } finally {
      gate.dispose();
    }
  });
});
