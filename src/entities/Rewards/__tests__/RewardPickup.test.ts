// @vitest-environment happy-dom
import { EventDispatcher, Group, Vector3 } from "three";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { EntityManager } from "../../../EntityManager";
import InputManager from "../../../InputManager";
import InteractionManager from "../../../interaction/InteractionManager";
import type { InteractorSource } from "../../../interaction/InteractionManager";
import type { PlayerEventMap } from "../../Player/Player";
import type { RewardWeaponId, ToolId } from "../../Player/tools";
import RewardPickup from "../RewardPickup";
import type { RewardPickupTarget } from "../RewardPickup";

class FakeTarget implements InteractorSource, RewardPickupTarget {
  readonly object = new Group();
  readonly events = new EventDispatcher<PlayerEventMap>();
  readonly selectedTool: ToolId = "axe";
  readonly isUsingTool = false;
  healthBoost = 0;
  readonly weapons: RewardWeaponId[] = [];

  takeDamage(): void {}

  boostHealth(amount: number): void {
    this.healthBoost += amount;
  }

  unlockWeapon(id: RewardWeaponId): boolean {
    this.weapons.push(id);
    return true;
  }

  faceTowards(): void {}
}

describe("RewardPickup", () => {
  let entities: EntityManager;
  let target: FakeTarget;

  beforeEach(() => {
    InputManager.init();
    target = new FakeTarget();
    InteractionManager.init(target);
    entities = new EntityManager(new Group());
  });

  afterEach(() => {
    entities.dispose();
    InteractionManager.dispose();
    InputManager.dispose();
  });

  it("applies a health boost when collected", () => {
    const pickup = entities.add(
      new RewardPickup(target, { kind: "health" }, new Vector3(0, 0, 1.5)),
    );

    collectFocusedPickup(entities);

    expect(target.healthBoost).toBe(25);
    expect(pickup.isDestroyed).toBe(true);
  });

  it("unlocks a weapon when collected", () => {
    const pickup = entities.add(
      new RewardPickup(
        target,
        { kind: "weapon", weapon: "spear" },
        new Vector3(0, 0, 1.5),
      ),
    );

    collectFocusedPickup(entities);

    expect(target.weapons).toEqual(["spear"]);
    expect(pickup.isDestroyed).toBe(true);
  });
});

function collectFocusedPickup(entities: EntityManager): void {
  InteractionManager.update();
  window.dispatchEvent(new KeyboardEvent("keydown", { code: "KeyE" }));
  InteractionManager.update();
  window.dispatchEvent(new KeyboardEvent("keyup", { code: "KeyE" }));
  entities.update(0.01, 0.01);
}
