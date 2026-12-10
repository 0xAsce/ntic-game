// @vitest-environment happy-dom
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import InputManager from "../../src/InputManager";
import PhysicsManager from "../../src/PhysicsManager";
import Player from "../../src/entities/Player/Player";

vi.mock("../../src/entities/Player/PlayerModel", async () => {
  const { Group } = await import("three");
  return {
    createPlayerModel: () => {
      const object = new Group();
      const hand = new Group();
      object.add(hand);
      return { object, hand, animated: false, motion: null };
    },
  };
});

vi.mock("../../src/LoaderManager", async () => {
  const { Group } = await import("three");
  return { default: { instantiate: () => new Group() } };
});

vi.mock("../../src/AudioManager", () => ({
  default: {
    play: () => 1,
    setRate: () => {},
    stop: () => {},
  },
}));

describe("Player combat movement", () => {
  let player: Player | null = null;

  beforeAll(async () => {
    await PhysicsManager.init();
  });

  afterEach(() => {
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyW" }));
    window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyJ" }));
    player?.onRemoved();
    player?.dispose();
    player = null;
    InputManager.dispose();
  });

  afterAll(() => {
    PhysicsManager.dispose();
  });

  it("keeps moving and lands the attack hit during the same swing", () => {
    InputManager.init();
    player = new Player();
    expect(player.unlockWeapon("sword")).toBe(true);
    expect(player.selectedTool).toBe("sword");
    expect(player.toolLoadout).toContain("4 Sword");
    expect(player.unlockWeapon("sword")).toBe(false);
    let hitEvents = 0;
    player.events.addEventListener("toolHit", () => {
      hitEvents++;
    });

    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyW" }));
    window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyJ" }));

    player.update(0.1, 0.1);
    PhysicsManager.step(0.1);
    expect(player.isMoving).toBe(true);
    expect(player.state).toBe("toolUse");
    expect(player.object.position.z).toBeLessThan(0);

    player.update(0.05, 0.15);
    PhysicsManager.step(0.05);
    expect(player.toolHits).toBe(1);
    expect(hitEvents).toBe(1);
    expect(player.object.position.z).toBeLessThan(-0.4);
  });
});
