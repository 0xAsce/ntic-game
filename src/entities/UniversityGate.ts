import RAPIER from "@dimforge/rapier3d-compat";
import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  Vector3,
} from "three";
import type { Object3D } from "three";
import { Entity } from "../Entity";
import PhysicsManager from "../PhysicsManager";

const GATE_POSITION = { x: 0, y: 0, z: -8 } as const;
const PASSAGE_HALF_WIDTH = 1.8;

export interface GateTraveler {
  readonly object: Object3D;
}

export default class UniversityGate extends Entity {
  readonly #traveler: GateTraveler;
  readonly #onPassed: (elapsed: number) => void;
  readonly #position = new Vector3();
  readonly #body: RAPIER.RigidBody;
  #previousZ: number;
  #passed = false;

  constructor(
    traveler: GateTraveler,
    onPassed: (elapsed: number) => void,
  ) {
    super(createGate(), { castShadow: true, receiveShadow: true });
    this.#traveler = traveler;
    this.#onPassed = onPassed;
    this.object.position.set(
      GATE_POSITION.x,
      GATE_POSITION.y,
      GATE_POSITION.z,
    );
    traveler.object.getWorldPosition(this.#position);
    this.#previousZ = this.#position.z;

    const world = PhysicsManager.world;
    this.#body = world.createRigidBody(
      RAPIER.RigidBodyDesc.fixed().setTranslation(
        GATE_POSITION.x,
        GATE_POSITION.y,
        GATE_POSITION.z,
      ),
    );
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(0.5, 2, 0.8).setTranslation(-2.7, 2, 0),
      this.#body,
    );
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(0.5, 2, 0.8).setTranslation(2.7, 2, 0),
      this.#body,
    );
    world.createCollider(
      RAPIER.ColliderDesc.cuboid(3.2, 0.35, 0.9).setTranslation(0, 5, 0),
      this.#body,
    );
  }

  get hasBeenPassed(): boolean {
    return this.#passed;
  }

  override update(_delta: number, elapsed: number): void {
    if (this.#passed) return;

    this.#traveler.object.getWorldPosition(this.#position);
    const currentZ = this.#position.z;
    if (
      this.#previousZ >= GATE_POSITION.z &&
      currentZ < GATE_POSITION.z &&
      this.#position.x >= -PASSAGE_HALF_WIDTH &&
      this.#position.x <= PASSAGE_HALF_WIDTH
    ) {
      this.#passed = true;
      this.#onPassed(elapsed);
    }

    this.#previousZ = currentZ;
  }

  override dispose(): void {
    PhysicsManager.world.removeRigidBody(this.#body);
    super.dispose();
  }
}

function createGate(): Group {
  const gate = new Group();
  gate.name = "university-gate";
  const stone = new MeshStandardMaterial({
    color: 0xc5b18c,
    roughness: 0.9,
  });
  const stoneTrim = new MeshStandardMaterial({
    color: 0x8c795d,
    roughness: 0.92,
  });
  const darkStone = new MeshStandardMaterial({
    color: 0x514b3c,
    roughness: 0.85,
  });
  const green = new MeshStandardMaterial({
    color: 0x174d3e,
    roughness: 0.72,
  });
  const gold = new MeshStandardMaterial({
    color: 0xd1ae62,
    metalness: 0.45,
    roughness: 0.55,
  });
  const iron = new MeshStandardMaterial({
    color: 0x292c27,
    metalness: 0.65,
    roughness: 0.46,
  });
  const red = new MeshStandardMaterial({
    color: 0xc83e38,
    roughness: 0.7,
  });
  const flagWhite = new MeshStandardMaterial({
    color: 0xf2eee2,
    roughness: 0.8,
  });

  for (const side of [-1, 1] as const) {
    addBox(gate, stoneTrim, 1.38, 0.42, 1.85, side * 2.7, 0.21, 0);
    addBox(gate, stone, 1.02, 3.55, 1.4, side * 2.7, 2.19, 0);
    addBox(gate, stoneTrim, 1.32, 0.38, 1.75, side * 2.7, 4.12, 0);
    addBox(gate, stone, 0.12, 1.75, 0.16, side * 2.12, 1.08, 0.05);
    addBox(gate, iron, 0.68, 0.08, 0.1, side * 2.42, 0.35, 0.05);
    addBox(gate, iron, 0.68, 0.08, 0.1, side * 2.42, 1.8, 0.05);

    const seal = new Mesh(
      new CylinderGeometry(0.3, 0.3, 0.1, 24),
      green,
    );
    seal.rotation.x = Math.PI / 2;
    seal.position.set(side * 2.7, 4.12, 0.92);
    gate.add(seal);

    const sealRing = new Mesh(
      new TorusGeometry(0.26, 0.035, 8, 24),
      gold,
    );
    sealRing.position.set(side * 2.7, 4.12, 0.99);
    gate.add(sealRing);
  }

  const arch = new Mesh(
    new TorusGeometry(2.7, 0.22, 10, 48, Math.PI),
    stoneTrim,
  );
  arch.position.set(0, 2.15, -0.12);
  gate.add(arch);

  addBox(gate, darkStone, 4.55, 0.72, 0.3, 0, 4.63, 0.76);
  addBox(gate, green, 4.35, 0.58, 0.22, 0, 4.63, 0.88);
  addBox(gate, gold, 4.45, 0.055, 0.24, 0, 4.94, 0.88);
  addBox(gate, gold, 4.45, 0.055, 0.24, 0, 4.32, 0.88);
  addBox(gate, gold, 0.045, 0.62, 0.24, -2.2, 4.63, 0.88);
  addBox(gate, gold, 0.045, 0.62, 0.24, 2.2, 4.63, 0.88);
  addBox(gate, stoneTrim, 7.3, 0.65, 1.9, 0, 5.13, 0);
  addBox(gate, stone, 7.8, 0.25, 2.15, 0, 5.58, 0);

  const leftRoof = addBox(gate, stone, 3.1, 0.3, 1.85, -1.25, 5.42, 0);
  leftRoof.rotation.z = 0.19;
  const rightRoof = addBox(gate, stone, 3.1, 0.3, 1.85, 1.25, 5.42, 0);
  rightRoof.rotation.z = -0.19;

  const pole = new Mesh(
    new CylinderGeometry(0.045, 0.06, 1.65, 10),
    iron,
  );
  pole.position.set(0, 6.42, 0);
  gate.add(pole);

  const flag = new Group();
  flag.position.set(0.05, 6.8, -0.03);
  gate.add(flag);
  addBox(flag, green, 0.48, 0.48, 0.06, -0.24, 0, 0);
  addBox(flag, flagWhite, 0.48, 0.48, 0.06, 0.24, 0, 0);
  const crescent = new Mesh(new TorusGeometry(0.105, 0.028, 8, 20), red);
  crescent.position.set(0.08, 0, 0.045);
  flag.add(crescent);
  const star = new Mesh(new SphereGeometry(0.055, 8, 6), red);
  star.position.set(0.19, 0.07, 0.045);
  flag.add(star);

  return gate;
}

function addBox(
  parent: Group,
  material: MeshStandardMaterial,
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
): Mesh<BoxGeometry, MeshStandardMaterial> {
  const mesh = new Mesh(new BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
