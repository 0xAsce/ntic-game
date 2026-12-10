import type { EventDispatcher } from "three";
import type { PlayerEventMap } from "../../entities/Player/Player";
import { UIComponent } from "../UIComponent";
import { h } from "../dom";
import styles from "./HealthBar.module.css";

export interface HealthBarSource {
  readonly health: number;
  readonly maxHealth: number;
  readonly events: EventDispatcher<PlayerEventMap>;
}

const MESSAGE_DURATION = 1.8;

export default class HealthBar extends UIComponent {
  readonly #source: HealthBarSource;
  readonly #message: HTMLDivElement;
  #messageRemaining = 0;

  constructor(source: HealthBarSource) {
    const fill = h("div", { className: styles.fill });
    const bar = h("div", { className: styles.track }, fill);
    bar.setAttribute("role", "progressbar");
    bar.setAttribute("aria-label", "Health");
    bar.setAttribute("aria-valuemin", "0");

    const value = h("span", { className: styles.value });
    const header = h(
      "div",
      { className: styles.header },
      h("span", { className: styles.label }, "Health"),
      value,
    );
    const panel = h("div", { className: styles.panel }, header, bar);
    const message = h("div", { className: styles.message }, "");
    message.setAttribute("role", "status");
    message.setAttribute("aria-live", "assertive");
    message.classList.add(styles.hidden);

    super(h("div", { className: styles.container }, panel, message));
    this.#source = source;
    this.#message = message;

    this.bind(
      () => this.#source.health,
      (health) => {
        const percentage = Math.max(
          0,
          Math.min(100, (health / this.#source.maxHealth) * 100),
        );
        fill.style.width = `${percentage}%`;
        fill.classList.toggle(styles.low, percentage <= 25);
        value.textContent = `${Math.ceil(health)} / ${this.#source.maxHealth}`;
        bar.setAttribute("aria-valuemax", String(this.#source.maxHealth));
        bar.setAttribute("aria-valuenow", String(Math.ceil(health)));
      },
    );
  }

  override onMounted(): void {
    this.#source.events.addEventListener("damaged", this.#handleDamage);
  }

  override update(delta: number): void {
    if (this.#messageRemaining <= 0) return;
    this.#messageRemaining = Math.max(0, this.#messageRemaining - delta);
    if (this.#messageRemaining === 0) {
      this.#message.classList.add(styles.hidden);
    }
  }

  override onUnmounted(): void {
    this.#source.events.removeEventListener("damaged", this.#handleDamage);
  }

  readonly #handleDamage = (event: PlayerEventMap["damaged"]): void => {
    this.#message.textContent = `${event.attacker} caught you! -${Math.ceil(event.amount)} HP`;
    this.#message.classList.remove(styles.hidden);
    this.#message.classList.remove(styles.pulse);
    void this.#message.offsetWidth;
    this.#message.classList.add(styles.pulse);
    this.#messageRemaining = MESSAGE_DURATION;
  };
}
