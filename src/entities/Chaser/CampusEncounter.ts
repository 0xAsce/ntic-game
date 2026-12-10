import type { Camera, Vector3Like } from "three";
import { Entity } from "../../Entity";
import type { EntityManager } from "../../EntityManager";
import UIManager from "../../UIManager";
import EncounterProgress from "../../ui/EncounterProgress/EncounterProgress";
import type { EncounterProgressSource } from "../../ui/EncounterProgress/EncounterProgress";
import RewardPickup from "../Rewards/RewardPickup";
import type { RewardPickupTarget } from "../Rewards/RewardPickup";
import { REWARD_WEAPONS } from "../Player/tools";
import Chaser, { BAHRI_CHASER } from "./Chaser";
import type { ChaserConfig, ChaserTarget } from "./Chaser";

const AJOUN_COUNT = 10;
const AJOUN_STARTING_HEALTH = 100;
const AJOUN_HEALTH_INCREMENT = 25;

interface CampusEncounterTarget extends ChaserTarget, RewardPickupTarget {}

export default class CampusEncounter
  extends Entity
  implements EncounterProgressSource
{
  readonly #entities: EntityManager;
  readonly #target: CampusEncounterTarget;
  readonly #camera: Camera;
  readonly #spawnPosition: Vector3Like;
  readonly #progress: EncounterProgress;
  #activeChaser: Chaser | null = null;
  #ajounsDefeated = 0;
  #defeats = 0;
  #weaponRewards = 0;
  #finalOpponentSpawned = false;
  #complete = false;

  constructor(
    entities: EntityManager,
    target: CampusEncounterTarget,
    camera: Camera,
    spawnPosition: Vector3Like,
  ) {
    super();
    this.#entities = entities;
    this.#target = target;
    this.#camera = camera;
    this.#spawnPosition = { ...spawnPosition };
    this.#progress = new EncounterProgress(this);
  }

  get ajounsDefeated(): number {
    return this.#ajounsDefeated;
  }

  get progressLabel(): string {
    if (this.#complete) return "Campus clear";
    if (this.#finalOpponentSpawned) return "Bahri - Final fight";
    return `Ajoun ${this.#ajounsDefeated + 1} / ${AJOUN_COUNT}`;
  }

  override onAdded(): void {
    UIManager.add(this.#progress, "topRight");
    this.#spawnOpponent();
  }

  override onRemoved(): void {
    UIManager.remove(this.#progress);
    this.#activeChaser?.destroy();
    this.#activeChaser = null;
  }

  #spawnOpponent(): void {
    let config: ChaserConfig;
    if (this.#ajounsDefeated < AJOUN_COUNT) {
      const wave = this.#ajounsDefeated + 1;
      config = {
        name: "Ajoun",
        appearance: "security",
        initialAttackDelay: 0.25,
        phase: wave * 0.7,
        maxHealth:
          AJOUN_STARTING_HEALTH +
          this.#ajounsDefeated * AJOUN_HEALTH_INCREMENT,
      };
    } else {
      this.#finalOpponentSpawned = true;
      config = BAHRI_CHASER;
    }

    const chaser = new Chaser(
      this.#target,
      config,
      this.#spawnPosition,
      this.#camera,
      () => this.#handleDefeat(chaser),
    );
    this.#activeChaser = this.#entities.add(chaser);
  }

  #handleDefeat(chaser: Chaser): void {
    if (this.#activeChaser !== chaser) return;
    this.#activeChaser = null;
    this.#spawnReward(chaser);

    if (this.#finalOpponentSpawned) {
      this.#complete = true;
      return;
    }

    this.#ajounsDefeated++;
    this.#spawnOpponent();
  }

  #spawnReward(chaser: Chaser): void {
    this.#defeats++;
    const weapon =
      this.#defeats % 2 === 0
        ? REWARD_WEAPONS[this.#weaponRewards]
        : undefined;
    const reward = weapon
      ? { kind: "weapon" as const, weapon }
      : { kind: "health" as const };
    if (weapon) this.#weaponRewards++;

    this.#entities.add(
      new RewardPickup(this.#target, reward, chaser.object.position),
    );
  }
}
