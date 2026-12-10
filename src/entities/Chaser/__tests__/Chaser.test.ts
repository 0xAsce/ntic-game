// @vitest-environment happy-dom
import { EventDispatcher, Group, PerspectiveCamera, Vector3 } from "three";
import { afterEach, describe, expect, it } from "vitest";
import { EntityManager } from "../../../EntityManager";
import InteractionManager from "../../../interaction/InteractionManager";
import type { InteractorSource } from "../../../interaction/InteractionManager";
import UIManager from "../../../UIManager";
import type { PlayerEventMap } from "../../Player/Player";
import type { ToolId } from "../../Player/tools";
import Chaser, { BAHRI_CHASER, CHASERS } from "../Chaser";
import type { ChaserTarget } from "../Chaser";

class FakeTarget implements ChaserTarget, InteractorSource {
  readonly object = new Group();
  readonly events = new EventDispatcher<PlayerEventMap>();
  readonly hits: Array<{ attacker: string; amount: number }> = [];
  selectedTool: ToolId = "axe";
  readonly isUsingTool = false;

  takeDamage(attacker: string, amount: number): void {
    this.hits.push({ attacker, amount });
  }

  faceTowards(): void {}
}

describe("Chaser", () => {
  let chaser: Chaser | null = null;
  let entities: EntityManager | null = null;

  afterEach(() => {
    entities?.dispose();
    entities = null;
    chaser?.dispose();
    chaser = null;
    InteractionManager.dispose();
    UIManager.dispose();
  });

  it("pursues the target, damages it at close range, and respects its cooldown", () => {
    const target = new FakeTarget();
    const config = { ...CHASERS[0], initialAttackDelay: 0 };
    chaser = new Chaser(
      target,
      config,
      new Vector3(0, 0, 2),
      new PerspectiveCamera(),
    );

    chaser.update(0.1, 0.1);
    expect(chaser.object.position.z).toBeLessThan(2);
    expect(target.hits).toEqual([{ attacker: "obeid", amount: 8 }]);
    const rig = chaser.object.children[0];
    const body = rig?.children[0];
    expect(body?.rotation.x).toBeLessThan(0);

    chaser.update(1.4, 1.5);
    expect(target.hits).toHaveLength(1);
    chaser.update(0.11, 1.61);
    expect(target.hits).toHaveLength(2);
  });

  it("catches and attacks a target running away", () => {
    const target = new FakeTarget();
    chaser = new Chaser(
      target,
      { ...CHASERS[0], initialAttackDelay: 0.25 },
      new Vector3(0, 0, 4),
      new PerspectiveCamera(),
    );

    for (let frame = 0; frame < 40 && target.hits.length === 0; frame++) {
      target.object.position.z -= 0.8;
      chaser.update(0.1, frame * 0.1);
    }

    expect(target.hits).toEqual([{ attacker: "obeid", amount: 8 }]);
  });

  it("uses the name Bahri when attacking the player", () => {
    const target = new FakeTarget();
    chaser = new Chaser(
      target,
      { ...BAHRI_CHASER, initialAttackDelay: 0 },
      new Vector3(0, 0, 1.3),
      new PerspectiveCamera(),
    );

    chaser.update(0.1, 0.1);

    expect(chaser.name).toBe("Bahri");
    expect(target.hits).toEqual([{ attacker: "Bahri", amount: 14 }]);
  });

  it("fires visible eye lasers at ranged targets", () => {
    const target = new FakeTarget();
    chaser = new Chaser(
      target,
      {
        ...BAHRI_CHASER,
        laserAttack: {
          range: 20,
          damage: 22,
          initialDelay: 0.1,
          cooldown: 3,
          windup: 0.1,
          duration: 0.2,
        },
      },
      new Vector3(0, 0, 8),
      new PerspectiveCamera(),
    );

    chaser.update(0.1, 0.1);
    expect(target.hits).toHaveLength(0);

    chaser.update(0.1, 0.2);

    expect(target.hits).toEqual([{ attacker: "Bahri", amount: 22 }]);
    expect(chaser.object.getObjectByName("bahri-laser-left")?.visible).toBe(true);
    expect(chaser.object.getObjectByName("bahri-laser-right")?.visible).toBe(true);

    chaser.update(0.2, 0.4);
    expect(chaser.object.getObjectByName("bahri-laser-left")?.visible).toBe(false);
  });

  it("lets the player damage and defeat a chaser with the axe", () => {
    UIManager.init(document.createElement("div"));
    const target = new FakeTarget();
    InteractionManager.init(target);
    entities = new EntityManager(new Group());
    const fighter = entities.add(
      new Chaser(
        target,
        CHASERS[0],
        new Vector3(0, 0, 1.5),
        new PerspectiveCamera(),
      ),
    );

    InteractionManager.update();
    expect(InteractionManager.focusedLabel).toBe("Fight");
    target.events.dispatchEvent({ type: "toolHit", tool: "axe" });
    expect(fighter.health).toBe(66);

    target.events.dispatchEvent({ type: "toolHit", tool: "axe" });
    expect(fighter.health).toBe(32);
    target.events.dispatchEvent({ type: "toolHit", tool: "axe" });
    expect(fighter.health).toBe(0);
    expect(fighter.isDestroyed).toBe(false);

    entities.update(0.1, 0.1);
    expect(entities.getAll(Chaser)).toHaveLength(1);
    expect(fighter.object.children[0]?.rotation.z).not.toBe(0);

    entities.update(1, 1);
    expect(fighter.isDestroyed).toBe(true);
    expect(entities.getAll(Chaser)).toHaveLength(0);
  });

  it("resolves the target at impact time before the regular focus update", () => {
    UIManager.init(document.createElement("div"));
    const target = new FakeTarget();
    InteractionManager.init(target);
    entities = new EntityManager(new Group());
    const fighter = entities.add(
      new Chaser(
        target,
        CHASERS[0],
        new Vector3(0, 0, 1.5),
        new PerspectiveCamera(),
      ),
    );

    target.events.dispatchEvent({ type: "toolHit", tool: "axe" });

    expect(fighter.health).toBe(66);
  });

  it("allows tool hits from the extended fight range", () => {
    UIManager.init(document.createElement("div"));
    const target = new FakeTarget();
    InteractionManager.init(target);
    entities = new EntityManager(new Group());
    const fighter = entities.add(
      new Chaser(
        target,
        CHASERS[0],
        new Vector3(0, 0, 3),
        new PerspectiveCamera(),
      ),
    );

    InteractionManager.update();
    expect(InteractionManager.focusedLabel).toBe("Fight");
    target.events.dispatchEvent({ type: "toolHit", tool: "axe" });

    expect(fighter.health).toBe(66);
  });

  it("uses the unlocked sword's stronger damage", () => {
    UIManager.init(document.createElement("div"));
    const target = new FakeTarget();
    target.selectedTool = "sword";
    InteractionManager.init(target);
    entities = new EntityManager(new Group());
    const fighter = entities.add(
      new Chaser(
        target,
        CHASERS[0],
        new Vector3(0, 0, 1.5),
        new PerspectiveCamera(),
      ),
    );

    InteractionManager.update();
    target.events.dispatchEvent({ type: "toolHit", tool: "sword" });

    expect(fighter.health).toBe(55);
  });

  it("plays a hit reaction while the chaser is still alive", () => {
    UIManager.init(document.createElement("div"));
    const target = new FakeTarget();
    InteractionManager.init(target);
    entities = new EntityManager(new Group());
    const fighter = entities.add(
      new Chaser(
        target,
        CHASERS[0],
        new Vector3(0, 0, 1.5),
        new PerspectiveCamera(),
      ),
    );

    InteractionManager.update();
    target.events.dispatchEvent({ type: "toolHit", tool: "axe" });
    entities.update(0.05, 0.05);

    const rig = fighter.object.children[0];
    const body = rig?.children[0];
    expect(body?.position.z).toBeLessThan(0);
    expect(fighter.health).toBe(66);
  });
});
