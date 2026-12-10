// @vitest-environment happy-dom
import { Group, PerspectiveCamera } from "three";
import { afterEach, describe, expect, it } from "vitest";
import UIManager from "../../../UIManager";
import ChaserHUD from "../ChaserHUD";
import type { ChaserHUDSource } from "../ChaserHUD";
import styles from "../ChaserHUD.module.css";

class FakeSource implements ChaserHUDSource {
  readonly object = new Group();
  readonly name = "obeid";
  readonly maxHealth = 100;
  health = 75;
}

describe("ChaserHUD", () => {
  afterEach(() => {
    UIManager.dispose();
  });

  it("shows a projected name, health bar, and temporary arrival dialog", () => {
    const root = document.createElement("div");
    UIManager.init(root);
    const source = new FakeSource();
    const camera = new PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    const hud = UIManager.add(new ChaserHUD(source, camera), "world");
    UIManager.update(0);

    expect(hud.element.classList.contains(styles.visible)).toBe(true);
    expect(hud.element.textContent).toContain("obeid");
    expect(hud.element.textContent).toContain("There you are!");
    expect(hud.element.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow")).toBe("75");

    source.health = 50;
    UIManager.update(0);
    expect(hud.element.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow")).toBe("50");
    expect(hud.element.querySelector(`.${styles.healthFill}`)?.getAttribute("style")).toContain("width: 50%");

    UIManager.update(4);
    expect(hud.element.querySelector(`.${styles.dialog}`)?.classList.contains(styles.dialogHidden)).toBe(true);
  });

  it("hides the tag when its character is outside the camera view", () => {
    UIManager.init(document.createElement("div"));
    const source = new FakeSource();
    source.object.position.x = 100;
    const camera = new PerspectiveCamera(60, 1, 0.1, 100);
    camera.position.set(0, 0, 5);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld(true);

    const hud = UIManager.add(new ChaserHUD(source, camera), "world");
    UIManager.update(0);

    expect(hud.element.classList.contains(styles.visible)).toBe(false);
  });
});
