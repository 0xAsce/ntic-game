import {
  BoxGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  OctahedronGeometry,
  TorusGeometry,
} from "three";
import type { Vector3Like } from "three";
import { Entity } from "../../Entity";
import Interactable from "../../interaction/Interactable";
import InteractionManager from "../../interaction/InteractionManager";
import { TOOLS } from "../Player/tools";
import type { RewardWeaponId } from "../Player/tools";
import { createWeaponModel } from "../Player/ToolModel";

const HEALTH_BOOST = 25;

export type Reward =
  | { readonly kind: "health" }
  | { readonly kind: "weapon"; readonly weapon: RewardWeaponId };

export interface RewardPickupTarget {
  boostHealth(amount: number): void;
  unlockWeapon(id: RewardWeaponId): boolean;
}

export default class RewardPickup extends Entity {
  readonly #target: RewardPickupTarget;
  readonly #reward: Reward;
  readonly #interactable: Interactable;
  readonly #baseY: number;
  readonly #label: string;

  constructor(
    target: RewardPickupTarget,
    reward: Reward,
    position: Vector3Like,
  ) {
    const object = createRewardObject(reward);
    super(object, { castShadow: true });
    this.#target = target;
    this.#reward = reward;
    this.#baseY = position.y;
    this.#label = getRewardLabel(reward);
    this.object.position.set(position.x, position.y, position.z);
    this.#interactable = new Interactable(this.object, {
      actions: [{ id: "collect-reward", label: `Collect ${this.#label}` }],
      radius: 2.4,
      promptHeight: 1.4,
      onAction: () => this.#collect(),
      isEnabled: () => !this.isDestroyed,
    });
  }

  get rewardLabel(): string {
    return this.#label;
  }

  override onAdded(): void {
    InteractionManager.register(this.#interactable);
  }

  override update(_delta: number, elapsed: number): void {
    this.object.rotation.y = elapsed * 1.2;
    this.object.position.y = this.#baseY + 0.1 + Math.sin(elapsed * 3) * 0.08;
  }

  override onRemoved(): void {
    InteractionManager.unregister(this.#interactable);
  }

  #collect(): void {
    if (this.#reward.kind === "health") {
      this.#target.boostHealth(HEALTH_BOOST);
    } else if (!this.#target.unlockWeapon(this.#reward.weapon)) {
      throw new Error(`Reward weapon "${this.#reward.weapon}" is already unlocked`);
    }
    this.destroy();
  }
}

function getRewardLabel(reward: Reward): string {
  if (reward.kind === "health") return "Health Boost (+25)";

  const tool = TOOLS.find((candidate) => candidate.id === reward.weapon);
  if (!tool) throw new Error(`Missing reward weapon "${reward.weapon}"`);
  return `New weapon: ${tool.name}`;
}

function createRewardObject(reward: Reward): Group {
  const object = new Group();
  const ringMaterial = new MeshStandardMaterial({
    color: reward.kind === "health" ? 0x66e38b : 0xe7bd62,
    emissive: reward.kind === "health" ? 0x23753c : 0x75521c,
    emissiveIntensity: 0.7,
    roughness: 0.35,
    metalness: 0.25,
  });
  const ring = new Mesh(new TorusGeometry(0.34, 0.04, 8, 24), ringMaterial);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.12;
  object.add(ring);

  if (reward.kind === "health") {
    const crystal = new Mesh(new OctahedronGeometry(0.23), ringMaterial);
    crystal.position.y = 0.72;
    object.add(crystal);
    const crossMaterial = new MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0x94ffc0,
      emissiveIntensity: 0.55,
    });
    const vertical = new Mesh(
      new BoxGeometry(0.09, 0.42, 0.08),
      crossMaterial,
    );
    const horizontal = new Mesh(
      new BoxGeometry(0.32, 0.1, 0.08),
      crossMaterial,
    );
    vertical.position.y = 0.72;
    horizontal.position.y = 0.72;
    object.add(vertical, horizontal);
  } else {
    const weapon = createWeaponModel(reward.weapon);
    weapon.scale.setScalar(0.52);
    weapon.position.y = 0.12;
    object.add(weapon);
  }

  return object;
}
