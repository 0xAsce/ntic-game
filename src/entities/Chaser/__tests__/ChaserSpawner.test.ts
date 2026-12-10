// @vitest-environment happy-dom
import { Group } from "three";
import { PerspectiveCamera } from "three";
import { afterEach, describe, expect, it } from "vitest";
import { EntityManager } from "../../../EntityManager";
import InteractionManager from "../../../interaction/InteractionManager";
import UIManager from "../../../UIManager";
import Chaser from "../Chaser";
import ChaserSpawner from "../ChaserSpawner";
import type { ChaserTarget } from "../Chaser";

class FakeTarget implements ChaserTarget {
  readonly object = new Group();
  takeDamage(): void {}
}

describe("ChaserSpawner", () => {
  let entities: EntityManager | null = null;

  afterEach(() => {
    entities?.dispose();
    entities = null;
    InteractionManager.dispose();
    UIManager.dispose();
  });

  it("adds the four chasers one at a time throughout game time", () => {
    UIManager.init(document.createElement("div"));
    entities = new EntityManager(new Group());
    const target = new FakeTarget();
    target.object.position.set(6, 0, -4);
    const spawner = entities.add(
      new ChaserSpawner(entities, target, new PerspectiveCamera()),
    );

    entities.update(0.1, 7.9);
    expect(entities.getAll(Chaser)).toHaveLength(0);

    entities.update(0, 8);
    expect(spawner.spawnedCount).toBe(1);
    const first = entities.getAll(Chaser)[0];
    expect(entities.getAll(Chaser)).toHaveLength(1);
    if (!first) throw new Error("First chaser was not spawned");
    const firstDistance = Math.hypot(
      first.object.position.x - target.object.position.x,
      first.object.position.z - target.object.position.z,
    );
    expect(firstDistance).toBeGreaterThanOrEqual(10);
    expect(firstDistance).toBeLessThanOrEqual(16);

    entities.update(14.9, 22.9);
    expect(entities.getAll(Chaser)).toHaveLength(1);
    target.object.position.set(15, 0, -11);
    entities.update(0, 23);
    expect(entities.getAll(Chaser)).toHaveLength(2);
    const second = entities.getAll(Chaser)[1];
    if (!second) throw new Error("Second chaser was not spawned");
    const secondDistance = Math.hypot(
      second.object.position.x - target.object.position.x,
      second.object.position.z - target.object.position.z,
    );
    expect(secondDistance).toBeGreaterThanOrEqual(10);
    expect(secondDistance).toBeLessThanOrEqual(16);

    entities.update(15, 38);
    entities.update(15, 53);
    expect(spawner.spawnedCount).toBe(4);
    expect(entities.getAll(Chaser)).toHaveLength(4);

    entities.update(30, 83);
    expect(entities.getAll(Chaser)).toHaveLength(4);
  });

  it("removes its spawned chasers when the spawner is removed", () => {
    UIManager.init(document.createElement("div"));
    entities = new EntityManager(new Group());
    const spawner = entities.add(
      new ChaserSpawner(entities, new FakeTarget(), new PerspectiveCamera()),
    );
    entities.update(8, 8);
    expect(entities.getAll(Chaser)).toHaveLength(1);

    entities.remove(spawner);
    entities.update(0.1, 8.1);
    expect(entities.getAll(Chaser)).toHaveLength(0);
  });

  it("starts its spawn schedule from the game-start time", () => {
    UIManager.init(document.createElement("div"));
    entities = new EntityManager(new Group());
    const spawner = entities.add(
      new ChaserSpawner(
        entities,
        new FakeTarget(),
        new PerspectiveCamera(),
        undefined,
        20,
      ),
    );

    entities.update(7.9, 27.9);
    expect(spawner.spawnedCount).toBe(0);
    entities.update(0.1, 28);
    expect(spawner.spawnedCount).toBe(1);
  });
});
