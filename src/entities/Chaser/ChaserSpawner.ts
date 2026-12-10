import type GUI from "lil-gui";
import { Vector3 } from "three";
import type { Camera } from "three";
import { Entity } from "../../Entity";
import type { EntityManager } from "../../EntityManager";
import { createSeededRandom } from "../World/utils";
import type { RandomSource } from "../World/utils";
import Chaser, { CHASERS } from "./Chaser";
import type { ChaserTarget } from "./Chaser";

const FIRST_SPAWN_TIME = 8;
const SPAWN_INTERVAL = 15;
const SPAWN_MIN_DISTANCE = 10;
const SPAWN_MAX_DISTANCE = 16;
const CHASER_SPAWN_SEED = 0x4d454144;

export default class ChaserSpawner extends Entity {
  readonly #entities: EntityManager;
  readonly #target: ChaserTarget;
  readonly #camera: Camera;
  readonly #spawnedChasers: Chaser[] = [];
  readonly #random: RandomSource;
  readonly #startElapsed: number;
  readonly #targetPosition = new Vector3();
  readonly #spawnPosition = new Vector3();
  #spawned = 0;
  #nextSpawnTime = FIRST_SPAWN_TIME;

  constructor(
    entities: EntityManager,
    target: ChaserTarget,
    camera: Camera,
    random: RandomSource = createSeededRandom(CHASER_SPAWN_SEED),
    startElapsed = 0,
  ) {
    super();
    this.#entities = entities;
    this.#target = target;
    this.#camera = camera;
    this.#random = random;
    this.#startElapsed = startElapsed;
  }

  get spawnedCount(): number {
    return this.#spawned;
  }

  override update(_delta: number, elapsed: number): void {
    const gameElapsed = elapsed - this.#startElapsed;
    if (
      this.#spawned >= CHASERS.length ||
      gameElapsed < this.#nextSpawnTime
    ) {
      return;
    }

    const config = CHASERS[this.#spawned];
    if (!config) throw new Error(`Missing chaser configuration ${this.#spawned}`);

    const position = this.#randomSpawnPosition();
    const chaser = this.#entities.add(
      new Chaser(this.#target, config, position, this.#camera),
    );
    this.#spawnedChasers.push(chaser);
    this.#spawned++;
    this.#nextSpawnTime = gameElapsed + SPAWN_INTERVAL;
  }

  override onRemoved(): void {
    for (const chaser of this.#spawnedChasers) {
      chaser.destroy();
    }
    this.#spawnedChasers.length = 0;
  }

  override onDebugGuiCreate(folder: GUI): void {
    folder.add(this, "spawnedCount").listen().disable();
  }

  #randomSpawnPosition(): Vector3 {
    this.#target.object.getWorldPosition(this.#targetPosition);
    const angle = this.#random() * Math.PI * 2;
    const radius = Math.sqrt(
      SPAWN_MIN_DISTANCE ** 2 +
        this.#random() *
          (SPAWN_MAX_DISTANCE ** 2 - SPAWN_MIN_DISTANCE ** 2),
    );
    return this.#spawnPosition.set(
      this.#targetPosition.x + Math.cos(angle) * radius,
      0,
      this.#targetPosition.z + Math.sin(angle) * radius,
    );
  }
}
