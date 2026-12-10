import { Vector3 } from "three";
import type { Camera, Object3D } from "three";
import { UIComponent } from "../UIComponent";
import { h } from "../dom";
import styles from "./ChaserHUD.module.css";

export interface ChaserHUDSource {
  readonly object: Object3D;
  readonly name: string;
  readonly health: number;
  readonly maxHealth: number;
}

const POPUP_DURATION = 3.5;
const ANCHOR_HEIGHT = 2.45;

export default class ChaserHUD extends UIComponent {
  readonly #source: ChaserHUDSource;
  readonly #camera: Camera;
  readonly #projected = new Vector3();
  readonly #fill: HTMLDivElement;
  readonly #healthValue: HTMLSpanElement;
  readonly #popup: HTMLDivElement;
  #x = 0;
  #y = 0;
  #onScreen = false;
  #popupRemaining = POPUP_DURATION;
  #popupVisible = true;

  constructor(source: ChaserHUDSource, camera: Camera) {
    const fill = h("div", { className: styles.healthFill });
    const healthTrack = h("div", { className: styles.healthTrack }, fill);
    healthTrack.setAttribute("role", "progressbar");
    healthTrack.setAttribute("aria-label", `${source.name} health`);
    healthTrack.setAttribute("aria-valuemin", "0");

    const healthValue = h("span", { className: styles.healthValue });
    const name = h("div", { className: styles.name }, source.name);
    const health = h(
      "div",
      { className: styles.health },
      healthTrack,
      healthValue,
    );
    const popup = h(
      "div",
      { className: styles.dialog },
      "There you are!",
    );
    super(
      h(
        "div",
        { className: styles.container },
        popup,
        name,
        health,
      ),
    );
    this.#source = source;
    this.#camera = camera;
    this.#fill = fill;
    this.#healthValue = healthValue;
    this.#popup = popup;

    this.bind(
      () => this.#onScreen,
      (visible) => this.element.classList.toggle(styles.visible, visible),
    );
    this.bind(
      () => this.#x,
      (x) => this.element.style.setProperty("--x", `${x}px`),
    );
    this.bind(
      () => this.#y,
      (y) => this.element.style.setProperty("--y", `${y}px`),
    );
    this.bind(
      () => this.#source.health,
      (value) => {
        const health = Math.max(0, Math.min(this.#source.maxHealth, value));
        const percentage = (health / this.#source.maxHealth) * 100;
        this.#fill.style.width = `${percentage}%`;
        healthTrack.setAttribute(
          "aria-valuemax",
          String(this.#source.maxHealth),
        );
        healthTrack.setAttribute("aria-valuenow", String(Math.ceil(health)));
        this.#healthValue.textContent = `${Math.ceil(health)} / ${this.#source.maxHealth}`;
      },
    );
    this.bind(
      () => this.#popupVisible,
      (visible) => this.#popup.classList.toggle(styles.dialogHidden, !visible),
    );
  }

  override update(delta: number): void {
    this.#source.object.getWorldPosition(this.#projected);
    this.#projected.y += ANCHOR_HEIGHT;
    this.#projected.project(this.#camera);
    this.#onScreen =
      this.#projected.z > -1 &&
      this.#projected.z < 1 &&
      Math.abs(this.#projected.x) <= 1 &&
      Math.abs(this.#projected.y) <= 1;
    this.#x = Math.round(((this.#projected.x + 1) / 2) * window.innerWidth);
    this.#y = Math.round(((1 - this.#projected.y) / 2) * window.innerHeight);

    if (this.#popupRemaining <= 0) return;
    this.#popupRemaining = Math.max(0, this.#popupRemaining - delta);
    this.#popupVisible = this.#popupRemaining > 0;
  }
}
