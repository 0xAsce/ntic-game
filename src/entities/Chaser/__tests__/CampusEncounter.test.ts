// @vitest-environment happy-dom
import { EventDispatcher, Group, PerspectiveCamera, Vector3 } from "three";
import { afterEach, describe, expect, it } from "vitest";
import { EntityManager } from "../../../EntityManager";
import InteractionManager from "../../../interaction/InteractionManager";
import type { InteractorSource } from "../../../interaction/InteractionManager";
import UIManager from "../../../UIManager";
import type { PlayerEventMap } from "../../Player/Player";
import type { RewardWeaponId, ToolId } from "../../Player/tools";
import CampusEncounter from "../CampusEncounter";
import Chaser from "../Chaser";
import type { ChaserTarget } from "../Chaser";
import RewardPickup from "../../Rewards/RewardPickup";

class FakeTarget implements ChaserTarget, InteractorSource {
  readonly object = new Group();
  readonly events = new EventDispatcher<PlayerEventMap>();
  readonly selectedTool: ToolId = "axe";
  readonly isUsingTool = false;

  takeDamage(): void {}

  boostHealth(): void {}

  unlockWeapon(_id: RewardWeaponId): boolean {
    return true;
  }

  faceTowards(): void {}
}

describe("CampusEncounter", () => {
  let entities: EntityManager | null = null;

  afterEach(() => {
    entities?.dispose();
    entities = null;
    InteractionManager.dispose();
    UIManager.dispose();
  });

  it("spawns ten progressively stronger Ajouns before the final Bahri fight", () => {
    UIManager.init(document.createElement("div"));
    const target = new FakeTarget();
    InteractionManager.init(target);
    entities = new EntityManager(new Group());
    const encounter = entities.add(
      new CampusEncounter(
        entities,
        target,
        new PerspectiveCamera(),
        new Vector3(0, 0, 1.5),
      ),
    );

    let elapsed = 0;
    for (let wave = 0; wave < 10; wave++) {
      const ajoun = entities.getAll(Chaser)[0];
      expect(ajoun?.name).toBe("Ajoun");
      expect(ajoun?.maxHealth).toBe(100 + wave * 25);

      while (ajoun && ajoun.health > 0) {
        target.events.dispatchEvent({ type: "toolHit", tool: "axe" });
      }
      expect(ajoun?.health).toBe(0);
      entities.update(0.75, (elapsed += 0.75));
      expect(encounter.ajounsDefeated).toBe(wave + 1);
      const rewards = entities.getAll(RewardPickup);
      expect(rewards).toHaveLength(wave + 1);
      if (wave === 0) {
        expect(rewards[0]?.rewardLabel).toBe("Health Boost (+25)");
      }
      if (wave === 1) {
        expect(rewards[1]?.rewardLabel).toBe("New weapon: Sword");
      }
    }

    const bahri = entities.getAll(Chaser)[0];
    expect(encounter.progressLabel).toBe("Bahri - Final fight");
    expect(bahri?.name).toBe("Bahri");
    expect(bahri?.maxHealth).toBe(650);

    while (bahri && bahri.health > 0) {
      target.events.dispatchEvent({ type: "toolHit", tool: "axe" });
    }
    entities.update(0.75, (elapsed += 0.75));

    expect(encounter.progressLabel).toBe("Campus clear");
    expect(entities.getAll(Chaser)).toHaveLength(0);
    expect(entities.getAll(RewardPickup)).toHaveLength(11);
  });
});
