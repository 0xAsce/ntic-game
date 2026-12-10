// @vitest-environment happy-dom
import { EventDispatcher } from "three";
import { describe, expect, it } from "vitest";
import type { PlayerEventMap } from "../../../entities/Player/Player";
import HealthBar from "../HealthBar";
import type { HealthBarSource } from "../HealthBar";
import styles from "../HealthBar.module.css";

class FakeSource implements HealthBarSource {
  health = 100;
  readonly maxHealth = 100;
  readonly events = new EventDispatcher<PlayerEventMap>();

  damage(attacker: string, amount: number): void {
    this.health = Math.max(0, this.health - amount);
    this.events.dispatchEvent({
      type: "damaged",
      attacker,
      amount,
      health: this.health,
    });
  }
}

describe("HealthBar", () => {
  it("shows the current health and updates the progress bar", () => {
    const source = new FakeSource();
    const healthBar = new HealthBar(source);

    healthBar.sync();
    expect(healthBar.element.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow")).toBe("100");

    source.health = 48;
    healthBar.sync();
    expect(healthBar.element.querySelector('[role="progressbar"]')?.getAttribute("aria-valuenow")).toBe("48");
    expect(healthBar.element.querySelector(`.${styles.value}`)?.textContent).toBe(
      "48 / 100",
    );
  });

  it("shows a damage message for every hit and hides it after the timeout", () => {
    const source = new FakeSource();
    const healthBar = new HealthBar(source);
    healthBar.onMounted();
    const message = healthBar.element.querySelector('[role="status"]');
    if (!message) throw new Error("Missing damage message");

    source.damage("Professor", 8);
    expect(message.textContent).toBe("Professor caught you! -8 HP");
    expect(message.classList.contains(styles.hidden)).toBe(false);

    source.damage("Tablet professor", 8);
    expect(message.textContent).toBe("Tablet professor caught you! -8 HP");
    healthBar.update(2);
    expect(message.classList.contains(styles.hidden)).toBe(true);

    healthBar.onUnmounted();
  });

  it("unsubscribes from damage notifications when removed", () => {
    const source = new FakeSource();
    const healthBar = new HealthBar(source);
    healthBar.onMounted();
    healthBar.onUnmounted();
    source.damage("Professor", 8);

    expect(healthBar.element.querySelector('[role="status"]')?.textContent).toBe("");
  });
});
