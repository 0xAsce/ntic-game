// @vitest-environment happy-dom
import { EventDispatcher, Group } from "three";
import { afterEach, describe, expect, it } from "vitest";
import InteractionManager from "../InteractionManager";
import type { InteractorSource } from "../InteractionManager";
import Interactable from "../Interactable";
import type { PlayerEventMap } from "../../entities/Player/Player";
import type { ToolId } from "../../entities/Player/tools";

class FakeActor implements InteractorSource {
  readonly object = new Group();
  readonly events = new EventDispatcher<PlayerEventMap>();
  readonly selectedTool: ToolId = "sword";
  readonly isUsingTool = true;

  faceTowards(): void {}
}

describe("InteractionManager", () => {
  afterEach(() => {
    InteractionManager.dispose();
  });

  it("keeps tool-less pickups from blocking attacks during a weapon swing", () => {
    const actor = new FakeActor();
    const pickup = new Interactable(new Group(), {
      actions: [{ id: "collect", label: "Collect" }],
      radius: 2.4,
      promptHeight: 1,
      onAction: () => {},
    });
    const enemy = new Interactable(new Group(), {
      actions: [{ id: "fight-sword", label: "Fight", tool: "sword" }],
      radius: 3.2,
      promptHeight: 1,
      onAction: () => {},
    });
    pickup.object.position.z = 1;
    enemy.object.position.z = 1;

    InteractionManager.register(pickup);
    InteractionManager.register(enemy);
    InteractionManager.init(actor);
    InteractionManager.update();

    expect(InteractionManager.focusedLabel).toBe("Fight");
  });
});
