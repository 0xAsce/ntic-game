import type { ColorRepresentation } from "three";
import type { KeyCode } from "../../InputManager";
import { COLORS } from "../../colors";

export interface ToolLight {
  readonly color: ColorRepresentation;
  readonly intensity: number;
  readonly distance: number;
  readonly decay: number;
}

export interface ToolDefinition {
  readonly id: string;
  readonly name: string;
  readonly key: KeyCode;
  readonly node: string | null;
  readonly light?: ToolLight;
}

export const REWARD_WEAPONS = ["sword", "spear", "hammer", "mace"] as const;
export type RewardWeaponId = (typeof REWARD_WEAPONS)[number];

// Press to swing once or hold to keep swinging the selected tool
export const TOOL_USE_KEY: KeyCode = "KeyJ";
export const TOOL_HIT_TIME = 0.15;

export const TOOLS = [
  { id: "pickaxe", name: "Pickaxe", key: "Digit1", node: "Pickaxe" },
  { id: "axe", name: "Axe", key: "Digit2", node: "Axe" },
  {
    id: "torch",
    name: "Torch",
    key: "Digit3",
    node: "Torch",
    light: {
      color: COLORS.torchLight,
      intensity: 4,
      distance: 12,
      decay: 1,
    },
  },
  { id: "sword", name: "Sword", key: "Digit4", node: null },
  { id: "spear", name: "Spear", key: "Digit5", node: null },
  { id: "hammer", name: "Hammer", key: "Digit6", node: null },
  { id: "mace", name: "Mace", key: "Digit7", node: null },
] as const satisfies readonly ToolDefinition[];

export type Tool = (typeof TOOLS)[number];
export type ToolId = Tool["id"];
