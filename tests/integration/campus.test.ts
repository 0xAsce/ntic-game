// @vitest-environment happy-dom
import RAPIER from "@dimforge/rapier3d-compat";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import PhysicsManager from "../../src/PhysicsManager";
import Campus from "../../src/entities/World/Campus";

describe("Campus", () => {
  beforeAll(async () => {
    await PhysicsManager.init();
  });

  afterAll(() => {
    PhysicsManager.dispose();
  });

  it("keeps the player from walking through an academic building", () => {
    const world = PhysicsManager.world;
    const campus = new Campus();
    const visitor = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(0, 0.5, -48)
        .setLinvel(0, 0, -8),
    );
    world.createCollider(RAPIER.ColliderDesc.ball(0.5), visitor);

    try {
      for (let index = 0; index < 120; index++) {
        PhysicsManager.step(1 / 60);
      }

      expect(visitor.translation().z).toBeGreaterThan(-54);
    } finally {
      world.removeRigidBody(visitor);
      campus.dispose();
    }
  });

  it("keeps the player outside the side pavilion", () => {
    const world = PhysicsManager.world;
    const campus = new Campus();
    const visitor = world.createRigidBody(
      RAPIER.RigidBodyDesc.dynamic()
        .setTranslation(33, 0.5, -44)
        .setLinvel(-8, 0, 0),
    );
    world.createCollider(RAPIER.ColliderDesc.ball(0.5), visitor);

    try {
      for (let index = 0; index < 120; index++) {
        PhysicsManager.step(1 / 60);
      }

      expect(visitor.translation().x).toBeGreaterThan(30);
    } finally {
      world.removeRigidBody(visitor);
      campus.dispose();
    }
  });
});
