import { afterEach, describe, expect, it } from "vitest";
import InputManager from "../InputManager";

describe("InputManager virtual input", () => {
  afterEach(() => {
    InputManager.dispose();
  });

  it("sets and releases a virtual key", () => {
    InputManager.setPressed("KeyW", true);
    expect(InputManager.isPressed("KeyW")).toBe(true);

    InputManager.setPressed("KeyW", false);
    expect(InputManager.isPressed("KeyW")).toBe(false);
  });

  it("clears virtual input on dispose", () => {
    InputManager.setPressed("MouseLeft", true);
    InputManager.dispose();
    expect(InputManager.isPressed("MouseLeft")).toBe(false);
  });
});
