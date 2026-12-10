import {
  CircleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  Vector3,
} from "three";
import type { Camera, Object3D, Vector3Like } from "three";
import { Entity } from "../../Entity";
import Interactable from "../../interaction/Interactable";
import InteractionManager from "../../interaction/InteractionManager";
import UIManager from "../../UIManager";
import ChaserHUD from "../../ui/ChaserHUD/ChaserHUD";
import type { ChaserHUDSource } from "../../ui/ChaserHUD/ChaserHUD";
import type { ToolId } from "../Player/tools";
import { animateChaserModel, createChaserModel } from "./ChaserModel";
import type { ChaserAppearance, ChaserModelRig } from "./ChaserModel";

const CHASER_SPEED = 9.5;
const STOP_DISTANCE = 0.82;
const ATTACK_DISTANCE = 1.5;
const ATTACK_DAMAGE = 8;
const ATTACK_COOLDOWN = 1.5;
const ATTACK_POSE_DURATION = 0.38;
const HIT_POSE_DURATION = 0.32;
const DEATH_ANIMATION_DURATION = 0.75;
const MAX_HEALTH = 100;
const PICKAXE_DAMAGE = 25;
const AXE_DAMAGE = 34;
const FIGHT_REACH = 3.2;
const LASER_UP = new Vector3(0, 1, 0);

export interface ChaserLaserAttack {
  readonly range: number;
  readonly damage: number;
  readonly initialDelay: number;
  readonly cooldown: number;
  readonly windup: number;
  readonly duration: number;
}

export interface ChaserTarget {
  readonly object: Object3D;
  takeDamage(attacker: string, amount: number): void;
}

export interface ChaserConfig {
  readonly name: string;
  readonly appearance: ChaserAppearance;
  readonly initialAttackDelay: number;
  readonly phase: number;
  readonly maxHealth?: number;
  readonly attackDamage?: number;
  readonly attackCooldown?: number;
  readonly laserAttack?: ChaserLaserAttack;
}

export const BAHRI_CHASER: ChaserConfig = {
  name: "Bahri",
  appearance: "professor",
  initialAttackDelay: 0.25,
  phase: 0.6,
  maxHealth: 650,
  attackDamage: 14,
  attackCooldown: 1.6,
  laserAttack: {
    range: 20,
    damage: 22,
    initialDelay: 1,
    cooldown: 3.5,
    windup: 0.55,
    duration: 0.24,
  },
};

const FIGHT_ACTIONS = [
  { id: "fight-pickaxe", label: "Fight", tool: "pickaxe" },
  { id: "fight-axe", label: "Fight", tool: "axe" },
  { id: "fight-sword", label: "Fight", tool: "sword" },
  { id: "fight-spear", label: "Fight", tool: "spear" },
  { id: "fight-hammer", label: "Fight", tool: "hammer" },
  { id: "fight-mace", label: "Fight", tool: "mace" },
] as const;

export const CHASERS: readonly ChaserConfig[] = [
  {
    name: "obeid",
    appearance: "professor",
    initialAttackDelay: 0.25,
    phase: 0,
  },
  {
    name: "3amo samir",
    appearance: "fezProfessor",
    initialAttackDelay: 0.35,
    phase: 1.2,
  },
  {
    name: "Professor in hijab",
    appearance: "hijabProfessor",
    initialAttackDelay: 0.45,
    phase: 2.4,
  },
  {
    name: "Tablet professor",
    appearance: "tabletProfessor",
    initialAttackDelay: 0.55,
    phase: 3.6,
  },
];

export default class Chaser extends Entity implements ChaserHUDSource {
  readonly #target: ChaserTarget;
  readonly #rig: ChaserModelRig;
  readonly #name: string;
  readonly #phase: number;
  readonly #interactable: Interactable;
  readonly #hud: ChaserHUD;
  readonly #maxHealth: number;
  readonly #attackDamage: number;
  readonly #attackCooldownDuration: number;
  readonly #laserAttack: ChaserLaserAttack | null;
  readonly #laserBeams:
    | readonly [
        Mesh<CylinderGeometry, MeshBasicMaterial>,
        Mesh<CylinderGeometry, MeshBasicMaterial>,
      ]
    | null;
  readonly #onDefeated: (() => void) | undefined;
  readonly #targetPosition = new Vector3();
  readonly #laserStartLeft = new Vector3();
  readonly #laserStartRight = new Vector3();
  readonly #laserTarget = new Vector3();
  readonly #laserDirection = new Vector3();
  #laserCooldown: number;
  #laserWindupRemaining: number | null = null;
  #laserBeamRemaining = 0;
  #health: number;
  #attackCooldown: number;
  #initialAttackDelay: number;
  #hasAttacked = false;
  #attackPoseRemaining = 0;
  #hitPoseRemaining = 0;
  #deathRemaining: number | null = null;

  constructor(
    target: ChaserTarget,
    config: ChaserConfig,
    spawnPosition: Vector3Like,
    camera: Camera,
    onDefeated?: () => void,
  ) {
    const maxHealth = config.maxHealth ?? MAX_HEALTH;
    if (!Number.isFinite(maxHealth) || maxHealth <= 0) {
      throw new RangeError("Chaser maxHealth must be a positive finite number");
    }
    const attackDamage = config.attackDamage ?? ATTACK_DAMAGE;
    const attackCooldownDuration = config.attackCooldown ?? ATTACK_COOLDOWN;
    validateLaserAttack(config.laserAttack);

    const rig = createChaserModel(config.appearance);
    const shadow = new Mesh(
      new CircleGeometry(0.42, 16),
      new MeshBasicMaterial({
        color: 0x171612,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
      }),
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.012;

    const laserBeams = config.laserAttack ? createLaserBeams() : null;
    const object = new Group().add(rig.object, shadow);
    if (laserBeams) object.add(...laserBeams);
    super(object);
    this.#target = target;
    this.#rig = rig;
    this.#name = config.name;
    this.#phase = config.phase;
    this.#maxHealth = maxHealth;
    this.#attackDamage = attackDamage;
    this.#attackCooldownDuration = attackCooldownDuration;
    this.#laserAttack = config.laserAttack ?? null;
    this.#laserBeams = laserBeams;
    this.#laserCooldown = config.laserAttack?.initialDelay ?? 0;
    this.#health = this.#maxHealth;
    this.#onDefeated = onDefeated;
    this.#attackCooldown = 0;
    this.#initialAttackDelay = config.initialAttackDelay;
    this.#interactable = new Interactable(this.object, {
      actions: FIGHT_ACTIONS,
      radius: FIGHT_REACH,
      promptHeight: 2.3,
      onAction: (action) => this.#takeToolDamage(action.tool),
      isEnabled: () => this.#health > 0,
    });
    this.#hud = new ChaserHUD(this, camera);
    this.object.position.set(
      spawnPosition.x,
      spawnPosition.y,
      spawnPosition.z,
    );
  }

  get name(): string {
    return this.#name;
  }

  get health(): number {
    return this.#health;
  }

  get maxHealth(): number {
    return this.#maxHealth;
  }

  override onAdded(): void {
    InteractionManager.register(this.#interactable);
    UIManager.add(this.#hud, "world");
  }

  override update(delta: number, elapsed: number): void {
    if (this.#deathRemaining !== null) {
      this.#laserWindupRemaining = null;
      this.#laserBeamRemaining = 0;
      this.#setLaserVisible(false);
      this.#deathRemaining = Math.max(0, this.#deathRemaining - delta);
      animateChaserModel(
        this.#rig,
        elapsed,
        this.#phase,
        false,
        null,
        null,
        1 - this.#deathRemaining / DEATH_ANIMATION_DURATION,
      );
      if (this.#deathRemaining === 0) {
        this.#onDefeated?.();
        this.destroy();
      }
      return;
    }

    this.#target.object.getWorldPosition(this.#targetPosition);
    const position = this.object.position;
    const dx = this.#targetPosition.x - position.x;
    const dz = this.#targetPosition.z - position.z;
    const distance = Math.sqrt(dx * dx + dz * dz);

    if (this.#hasAttacked) {
      this.#attackCooldown = Math.max(0, this.#attackCooldown - delta);
    }
    this.#attackPoseRemaining = Math.max(
      0,
      this.#attackPoseRemaining - delta,
    );
    this.#hitPoseRemaining = Math.max(0, this.#hitPoseRemaining - delta);

    let travelled = 0;
    if (distance > STOP_DISTANCE) {
      travelled = Math.min(CHASER_SPEED * delta, distance - STOP_DISTANCE);
      position.x += (dx / distance) * travelled;
      position.z += (dz / distance) * travelled;
      const targetYaw = Math.atan2(dx, dz);
      const turn = 1 - Math.exp(-12 * delta);
      this.object.rotation.y +=
        shortestAngle(this.object.rotation.y, targetYaw) * turn;
    }

    const distanceAfterMove = distance - travelled;
    this.#updateLaserAttack(
      delta,
      distanceAfterMove,
      this.#hitPoseRemaining === 0 &&
        distanceAfterMove > ATTACK_DISTANCE,
    );

    if (
      this.#hitPoseRemaining === 0 &&
      distanceAfterMove <= ATTACK_DISTANCE
    ) {
      if (!this.#hasAttacked) {
        this.#initialAttackDelay = Math.max(
          0,
          this.#initialAttackDelay - delta,
        );
      }
      if (
        (!this.#hasAttacked && this.#initialAttackDelay === 0) ||
        (this.#hasAttacked && this.#attackCooldown === 0)
      ) {
        this.#target.takeDamage(this.#name, this.#attackDamage);
        this.#hasAttacked = true;
        this.#attackCooldown = this.#attackCooldownDuration;
        this.#attackPoseRemaining = ATTACK_POSE_DURATION;
      }
    }

    animateChaserModel(
      this.#rig,
      elapsed,
      this.#phase,
      travelled > 0,
      this.#attackPoseRemaining > 0
      ? 1 - this.#attackPoseRemaining / ATTACK_POSE_DURATION
      : null,
      this.#hitPoseRemaining > 0
      ? 1 - this.#hitPoseRemaining / HIT_POSE_DURATION
      : null,
      null,
    );
    if (this.#laserBeamRemaining > 0) this.#updateLaserBeams();
  }

  override onRemoved(): void {
    InteractionManager.unregister(this.#interactable);
    UIManager.remove(this.#hud);
  }

  #takeToolDamage(tool: ToolId | undefined): void {
    let damage: number;
    switch (tool) {
      case "pickaxe":
        damage = PICKAXE_DAMAGE;
        break;
      case "axe":
        damage = AXE_DAMAGE;
        break;
      case "sword":
        damage = 45;
        break;
      case "spear":
        damage = 40;
        break;
      case "hammer":
        damage = 65;
        break;
      case "mace":
        damage = 55;
        break;
      default:
        return;
    }
    if (this.#health === 0) return;

    this.#health = Math.max(0, this.#health - damage);
    if (this.#health === 0) {
      this.#attackPoseRemaining = 0;
      this.#hitPoseRemaining = 0;
      this.#deathRemaining = DEATH_ANIMATION_DURATION;
      return;
    }

    this.#attackPoseRemaining = 0;
    this.#hitPoseRemaining = HIT_POSE_DURATION;
  }

  #updateLaserAttack(
    delta: number,
    distance: number,
    canStart: boolean,
  ): void {
    const attack = this.#laserAttack;
    if (!attack) return;

    this.#laserCooldown = Math.max(0, this.#laserCooldown - delta);
    if (this.#laserBeamRemaining > 0) {
      this.#laserBeamRemaining = Math.max(0, this.#laserBeamRemaining - delta);
      if (this.#laserBeamRemaining === 0) this.#setLaserVisible(false);
    }

    if (!canStart || distance > attack.range) {
      this.#laserWindupRemaining = null;
      return;
    }

    if (this.#laserWindupRemaining !== null) {
      this.#laserWindupRemaining = Math.max(
        0,
        this.#laserWindupRemaining - delta,
      );
      if (this.#laserWindupRemaining === 0) {
        this.#target.takeDamage(this.#name, attack.damage);
        this.#laserBeamRemaining = attack.duration;
        this.#laserCooldown = attack.cooldown;
        this.#laserWindupRemaining = null;
        this.#setLaserVisible(true);
      }
      return;
    }

    if (this.#laserCooldown === 0 && this.#laserBeamRemaining === 0) {
      this.#laserWindupRemaining = attack.windup;
    }
  }

  #updateLaserBeams(): void {
    const beams = this.#laserBeams;
    if (!beams) return;

    this.object.updateMatrixWorld(true);
    this.#laserTarget.copy(this.#targetPosition);
    this.#laserTarget.y += 1.15;
    this.object.worldToLocal(this.#laserTarget);

    this.#rig.body.localToWorld(this.#laserStartLeft.set(-0.09, 1.57, 0.22));
    this.object.worldToLocal(this.#laserStartLeft);
    this.#positionLaserBeam(beams[0], this.#laserStartLeft);

    this.#rig.body.localToWorld(this.#laserStartRight.set(0.09, 1.57, 0.22));
    this.object.worldToLocal(this.#laserStartRight);
    this.#positionLaserBeam(beams[1], this.#laserStartRight);
  }

  #positionLaserBeam(
    beam: Mesh<CylinderGeometry, MeshBasicMaterial>,
    start: Vector3,
  ): void {
    this.#laserDirection.subVectors(this.#laserTarget, start);
    const length = this.#laserDirection.length();
    beam.position.copy(start).add(this.#laserTarget).multiplyScalar(0.5);
    beam.quaternion.setFromUnitVectors(
      LASER_UP,
      this.#laserDirection.normalize(),
    );
    beam.scale.set(1, length, 1);
  }

  #setLaserVisible(visible: boolean): void {
    if (!this.#laserBeams) return;
    this.#laserBeams[0].visible = visible;
    this.#laserBeams[1].visible = visible;
  }
}

function shortestAngle(from: number, to: number): number {
  let difference = to - from;
  while (difference > Math.PI) difference -= Math.PI * 2;
  while (difference < -Math.PI) difference += Math.PI * 2;
  return difference;
}

function createLaserBeams(): readonly [
  Mesh<CylinderGeometry, MeshBasicMaterial>,
  Mesh<CylinderGeometry, MeshBasicMaterial>,
] {
  const createBeam = (name: string) => {
    const beam = new Mesh(
      new CylinderGeometry(0.035, 0.035, 1, 8),
      new MeshBasicMaterial({
        color: 0xff2020,
        transparent: true,
        opacity: 0.92,
        depthWrite: false,
        toneMapped: false,
      }),
    );
    beam.name = name;
    beam.visible = false;
    beam.renderOrder = 10;
    return beam;
  };
  return [createBeam("bahri-laser-left"), createBeam("bahri-laser-right")];
}

function validateLaserAttack(attack: ChaserLaserAttack | undefined): void {
  if (!attack) return;
  for (const [name, value] of Object.entries(attack)) {
    if (!Number.isFinite(value) || value <= 0) {
      throw new RangeError(`Chaser laser ${name} must be a positive finite number`);
    }
  }
}
