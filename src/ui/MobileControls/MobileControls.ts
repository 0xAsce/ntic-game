import type { ToolId } from "../../entities/Player/tools";
import type { Tool } from "../../entities/Player/tools";
import InputManager from "../../InputManager";
import { h } from "../dom";
import { UIComponent } from "../UIComponent";
import styles from "./MobileControls.module.css";

export interface MobileControlsSource {
  readonly tools: readonly Tool[];
  readonly selectedTool: ToolId;
  selectTool(id: ToolId): boolean;
}

export default class MobileControls extends UIComponent {
  readonly #source: MobileControlsSource;

  constructor(source: MobileControlsSource) {
    const joystick = h("div", { className: styles.joystick });
    const knob = h("div", { className: styles.knob });
    joystick.append(knob);

    const attack = h("button", { className: `${styles.button} ${styles.attack}` }, "Hit");
    const jump = h("button", { className: `${styles.button} ${styles.jump}` }, "Jump");
    const interact = h("button", { className: `${styles.button} ${styles.interact}` }, "Use");
    const tool = h("button", { className: `${styles.button} ${styles.tool}` }, "Tool");
    const run = h("button", { className: `${styles.button} ${styles.run}` }, "Run");
    const actions = h(
      "div",
      { className: styles.actions },
      tool,
      run,
      attack,
      jump,
      interact,
    );

    super(
      h(
        "div",
        { className: styles.controls },
        joystick,
        actions,
      ),
    );

    this.#source = source;
    this.#bindHoldButton(attack, "MouseLeft");
    this.#bindHoldButton(jump, "Space");
    this.#bindHoldButton(interact, "KeyE");
    this.#bindHoldButton(run, "ShiftLeft");
    tool.addEventListener(
      "pointerdown",
      (event) => {
        event.preventDefault();
        const tools = this.#source.tools;
        if (tools.length === 0) return;
        const index = tools.findIndex(
          (candidate) => candidate.id === this.#source.selectedTool,
        );
        const next = tools[(index + 1) % tools.length];
        this.#source.selectTool(next.id);
      },
      { signal: this.signal },
    );

    for (const button of [attack, jump, interact, tool, run]) {
      button.setAttribute("type", "button");
      button.setAttribute("aria-label", button.textContent ?? "Control");
      button.addEventListener("contextmenu", (event) => event.preventDefault(), {
        signal: this.signal,
      });
    }

    let joystickPointer: number | null = null;

    const resetJoystick = (): void => {
      joystickPointer = null;
      knob.style.transform = "translate(0, 0)";
      InputManager.setPressed("KeyW", false);
      InputManager.setPressed("KeyA", false);
      InputManager.setPressed("KeyS", false);
      InputManager.setPressed("KeyD", false);
    };

    joystick.addEventListener(
      "pointerdown",
      (event) => {
        event.preventDefault();
        joystickPointer = event.pointerId;
        joystick.setPointerCapture(event.pointerId);
      },
      { signal: this.signal },
    );

    joystick.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerId !== joystickPointer) return;
        event.preventDefault();
        const rect = joystick.getBoundingClientRect();
        const radius = rect.width * 0.34;
        const x = event.clientX - (rect.left + rect.width / 2);
        const y = event.clientY - (rect.top + rect.height / 2);
        const distance = Math.hypot(x, y);
        const scale = distance > radius ? radius / distance : 1;
        const clampedX = x * scale;
        const clampedY = y * scale;
        knob.style.transform = `translate(${clampedX}px, ${clampedY}px)`;
        InputManager.setPressed("KeyA", clampedX < -10);
        InputManager.setPressed("KeyD", clampedX > 10);
        InputManager.setPressed("KeyW", clampedY < -10);
        InputManager.setPressed("KeyS", clampedY > 10);
      },
      { signal: this.signal },
    );

    joystick.addEventListener("pointerup", resetJoystick, {
      signal: this.signal,
    });
    joystick.addEventListener("pointercancel", resetJoystick, {
      signal: this.signal,
    });
    joystick.addEventListener("lostpointercapture", resetJoystick, {
      signal: this.signal,
    });
  }

  override onUnmounted(): void {
    InputManager.setPressed("KeyW", false);
    InputManager.setPressed("KeyA", false);
    InputManager.setPressed("KeyS", false);
    InputManager.setPressed("KeyD", false);
    InputManager.setPressed("ShiftLeft", false);
    InputManager.setPressed("Space", false);
    InputManager.setPressed("KeyE", false);
    InputManager.setPressed("MouseLeft", false);
  }

  #bindHoldButton(button: HTMLButtonElement, code: string): void {
    const release = (): void => {
      button.classList.remove(styles.buttonActive);
      InputManager.setPressed(code, false);
    };

    button.addEventListener(
      "pointerdown",
      (event) => {
        event.preventDefault();
        button.setPointerCapture(event.pointerId);
        button.classList.add(styles.buttonActive);
        InputManager.setPressed(code, true);
      },
      { signal: this.signal },
    );
    button.addEventListener("pointerup", release, { signal: this.signal });
    button.addEventListener("pointercancel", release, {
      signal: this.signal,
    });
    button.addEventListener("lostpointercapture", release, {
      signal: this.signal,
    });
  }
}
