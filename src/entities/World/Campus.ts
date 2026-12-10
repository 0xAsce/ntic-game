import RAPIER from "@dimforge/rapier3d-compat";
import {
  BoxGeometry,
  CircleGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  TorusGeometry,
} from "three";
import { Entity } from "../../Entity";
import PhysicsManager from "../../PhysicsManager";

const CAMPUS_WIDTH = 84;
const CAMPUS_DEPTH = 88;
const CAMPUS_CENTER_Z = -30;
const CAMPUS_HALF_WIDTH = CAMPUS_WIDTH / 2;
const CAMPUS_HALF_DEPTH = CAMPUS_DEPTH / 2;
const FRONT_FENCE_Z = -8;
const GATE_OPENING_HALF_WIDTH = 3.4;
const MAIN_BUILDING_Z = -61;
const MAIN_BUILDING_WIDTH = 42;
const MAIN_BUILDING_DEPTH = 20;
const MAIN_BUILDING_BASE_HEIGHT = 7.5;
const PAVILION_X = 25;
const PAVILION_Z = -44;
const PAVILION_POOL_Z = -30.5;

export const CAMPUS_MAIN_BUILDING_ENTRANCE = {
  x: 0,
  y: 0,
  z: MAIN_BUILDING_Z + MAIN_BUILDING_DEPTH / 2 + 0.8,
} as const;

interface CampusMaterials {
  grass: MeshStandardMaterial;
  path: MeshStandardMaterial;
  stone: MeshStandardMaterial;
  trim: MeshStandardMaterial;
  wall: MeshStandardMaterial;
  mainWall: MeshStandardMaterial;
  roof: MeshStandardMaterial;
  pavilionRoof: MeshStandardMaterial;
  window: MeshStandardMaterial;
  glass: MeshStandardMaterial;
  door: MeshStandardMaterial;
  iron: MeshStandardMaterial;
  trunk: MeshStandardMaterial;
  foliage: MeshStandardMaterial;
  foliageLight: MeshStandardMaterial;
  wood: MeshStandardMaterial;
  lamp: MeshStandardMaterial;
  water: MeshStandardMaterial;
}

interface BuildingSpec {
  readonly x: number;
  readonly z: number;
  readonly width: number;
  readonly height: number;
  readonly depth: number;
  readonly columns: number;
}

export default class Campus extends Entity {
  readonly #body: RAPIER.RigidBody;

  constructor() {
    super(createCampus(), { castShadow: true, receiveShadow: true });
    this.object.name = "campus";

    const world = PhysicsManager.world;
    this.#body = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
    world.createCollider(
      new RAPIER.ColliderDesc(new RAPIER.HalfSpace({ x: 0, y: 1, z: 0 })),
      this.#body,
    );

    addCollider(
      world,
      this.#body,
      0.6,
      2.2,
      CAMPUS_HALF_DEPTH,
      -CAMPUS_HALF_WIDTH,
      1.1,
      CAMPUS_CENTER_Z,
    );
    addCollider(
      world,
      this.#body,
      0.6,
      2.2,
      CAMPUS_HALF_DEPTH,
      CAMPUS_HALF_WIDTH,
      1.1,
      CAMPUS_CENTER_Z,
    );
    addCollider(
      world,
      this.#body,
      CAMPUS_HALF_WIDTH,
      2.2,
      0.6,
      0,
      1.1,
      CAMPUS_CENTER_Z + CAMPUS_HALF_DEPTH,
    );
    addCollider(
      world,
      this.#body,
      CAMPUS_HALF_WIDTH,
      2.2,
      0.6,
      0,
      1.1,
      CAMPUS_CENTER_Z - CAMPUS_HALF_DEPTH,
    );

    const fenceHalfWidth = CAMPUS_HALF_WIDTH - GATE_OPENING_HALF_WIDTH;
    const fenceCenter = (CAMPUS_HALF_WIDTH + GATE_OPENING_HALF_WIDTH) / 2;
    addCollider(
      world,
      this.#body,
      fenceHalfWidth / 2,
      1.1,
      0.3,
      -fenceCenter,
      1.1,
      FRONT_FENCE_Z,
    );
    addCollider(
      world,
      this.#body,
      fenceHalfWidth / 2,
      1.1,
      0.3,
      fenceCenter,
      1.1,
      FRONT_FENCE_Z,
    );

    addMainBuildingColliders(world, this.#body);
    addBuildingCollider(world, this.#body, {
      x: -25,
      z: -34,
      width: 16,
      height: 7,
      depth: 18,
      columns: 3,
    });
    addPavilionColliders(world, this.#body);
  }

  override dispose(): void {
    PhysicsManager.world.removeRigidBody(this.#body);
    super.dispose();
  }
}

function createCampus(): Group {
  const campus = new Group();
  const materials: CampusMaterials = {
    grass: new MeshStandardMaterial({ color: 0x688c59, roughness: 1 }),
    path: new MeshStandardMaterial({ color: 0xb9b5a7, roughness: 0.94 }),
    stone: new MeshStandardMaterial({ color: 0xb7a987, roughness: 0.92 }),
    trim: new MeshStandardMaterial({ color: 0x756950, roughness: 0.9 }),
    wall: new MeshStandardMaterial({ color: 0xc3b99e, roughness: 0.94 }),
    mainWall: new MeshStandardMaterial({
      color: 0xd3cfc5,
      emissive: 0x29251f,
      emissiveIntensity: 0.18,
      roughness: 0.94,
    }),
    roof: new MeshStandardMaterial({ color: 0x746e60, roughness: 0.9 }),
    pavilionRoof: new MeshStandardMaterial({
      color: 0x4c8277,
      roughness: 0.62,
      metalness: 0.12,
    }),
    window: new MeshStandardMaterial({
      color: 0x456875,
      roughness: 0.34,
      metalness: 0.15,
    }),
    glass: new MeshStandardMaterial({
      color: 0x28649a,
      emissive: 0x102b4b,
      emissiveIntensity: 0.3,
      roughness: 0.24,
      metalness: 0.12,
    }),
    door: new MeshStandardMaterial({ color: 0x34564b, roughness: 0.78 }),
    iron: new MeshStandardMaterial({
      color: 0x343a35,
      roughness: 0.58,
      metalness: 0.4,
    }),
    trunk: new MeshStandardMaterial({ color: 0x654b36, roughness: 1 }),
    foliage: new MeshStandardMaterial({ color: 0x3f7144, roughness: 1 }),
    foliageLight: new MeshStandardMaterial({ color: 0x5b8b51, roughness: 1 }),
    wood: new MeshStandardMaterial({ color: 0x795b3b, roughness: 0.9 }),
    lamp: new MeshStandardMaterial({
      color: 0xffdfa0,
      emissive: 0x72531b,
      roughness: 0.5,
    }),
    water: new MeshStandardMaterial({
      color: 0x72b9bf,
      metalness: 0.12,
      roughness: 0.2,
      transparent: true,
      opacity: 0.82,
    }),
  };

  addPlane(
    campus,
    materials.grass,
    CAMPUS_WIDTH,
    CAMPUS_DEPTH,
    0,
    CAMPUS_CENTER_Z,
    0,
  );
  addPlane(campus, materials.path, 5, 50, 0, -33, 0.025);
  addPlane(campus, materials.path, 27, 20, 0, -32, 0.035);
  addPlane(campus, materials.path, 48, 3, 0, -32, 0.045);
  addPlane(campus, materials.path, 3, 14, -25, -19, 0.025);
  addPlane(campus, materials.path, 3, 14, 25, -19, 0.025);
  addPlane(campus, materials.path, 13, 18, PAVILION_X, -31, 0.025);

  buildFenceHorizontal(
    campus,
    materials,
    CAMPUS_WIDTH,
    0,
    CAMPUS_CENTER_Z + CAMPUS_HALF_DEPTH,
  );
  buildFenceHorizontal(
    campus,
    materials,
    CAMPUS_WIDTH,
    0,
    CAMPUS_CENTER_Z - CAMPUS_HALF_DEPTH,
  );
  buildFenceVertical(
    campus,
    materials,
    CAMPUS_DEPTH,
    -CAMPUS_HALF_WIDTH,
    CAMPUS_CENTER_Z,
  );
  buildFenceVertical(
    campus,
    materials,
    CAMPUS_DEPTH,
    CAMPUS_HALF_WIDTH,
    CAMPUS_CENTER_Z,
  );
  const fenceLength = CAMPUS_HALF_WIDTH - GATE_OPENING_HALF_WIDTH;
  const fenceCenter = (CAMPUS_HALF_WIDTH + GATE_OPENING_HALF_WIDTH) / 2;
  buildFenceHorizontal(campus, materials, fenceLength, -fenceCenter, FRONT_FENCE_Z);
  buildFenceHorizontal(campus, materials, fenceLength, fenceCenter, FRONT_FENCE_Z);

  addMainBuilding(campus, materials);
  addBuilding(campus, materials, {
    x: -25,
    z: -34,
    width: 16,
    height: 7,
    depth: 18,
    columns: 3,
  });
  addCampusPavilion(campus, materials);

  addFountain(campus, materials, 0, -32);
  for (const z of [-14, -23, -42]) {
    addTree(campus, materials, -9, z);
    addTree(campus, materials, 9, z);
  }
  for (const z of [-16, -29, -43]) {
    addLamp(campus, materials, -5.2, z);
    addLamp(campus, materials, 5.2, z);
  }
  addBench(campus, materials, -5.5, -25);
  addBench(campus, materials, 5.5, -25);
  addBench(campus, materials, -5.5, -39);
  addBench(campus, materials, 5.5, -39);

  return campus;
}

function addCampusPavilion(parent: Group, materials: CampusMaterials): void {
  const plinth = new Mesh(
    new CylinderGeometry(4.8, 5.2, 1.3, 8),
    materials.stone,
  );
  plinth.position.set(PAVILION_X, 0.65, PAVILION_Z);
  parent.add(plinth);

  const plinthCap = new Mesh(
    new CylinderGeometry(4.95, 4.8, 0.22, 8),
    materials.trim,
  );
  plinthCap.position.set(PAVILION_X, 1.3, PAVILION_Z);
  parent.add(plinthCap);

  const columnRadius = 4.45;
  for (let index = 0; index < 8; index++) {
    const angle = Math.PI / 8 + (index * Math.PI) / 4;
    const x = PAVILION_X + Math.cos(angle) * columnRadius;
    const z = PAVILION_Z + Math.sin(angle) * columnRadius;
    const column = new Mesh(
      new CylinderGeometry(0.18, 0.25, 4.4, 8),
      materials.iron,
    );
    column.position.set(x, 3.5, z);
    parent.add(column);

    for (const y of [1.65, 5.35]) {
      const collar = new Mesh(
        new CylinderGeometry(0.32, 0.32, 0.18, 8),
        materials.trim,
      );
      collar.position.set(x, y, z);
      parent.add(collar);
    }

    const nextAngle = angle + Math.PI / 4;
    const nextX = PAVILION_X + Math.cos(nextAngle) * columnRadius;
    const nextZ = PAVILION_Z + Math.sin(nextAngle) * columnRadius;
    const rail = new Mesh(
      new BoxGeometry(
        Math.hypot(nextX - x, nextZ - z),
        0.12,
        0.12,
      ),
      materials.iron,
    );
    rail.position.set((x + nextX) / 2, 2.08, (z + nextZ) / 2);
    rail.rotation.y = -Math.atan2(nextZ - z, nextX - x);
    parent.add(rail);
  }

  const arches = [
    { x: PAVILION_X, z: PAVILION_Z + columnRadius, rotation: 0 },
    { x: PAVILION_X, z: PAVILION_Z - columnRadius, rotation: 0 },
    { x: PAVILION_X + columnRadius, z: PAVILION_Z, rotation: Math.PI / 2 },
    { x: PAVILION_X - columnRadius, z: PAVILION_Z, rotation: Math.PI / 2 },
  ];
  for (const { x, z, rotation } of arches) {
    const arch = new Mesh(
      new TorusGeometry(1.65, 0.12, 8, 24, Math.PI),
      materials.trim,
    );
    arch.position.set(x, 3.65, z);
    arch.rotation.y = rotation;
    parent.add(arch);
  }

  const frieze = new Mesh(
    new CylinderGeometry(5.05, 5.05, 0.42, 8),
    materials.iron,
  );
  frieze.position.set(PAVILION_X, 5.72, PAVILION_Z);
  parent.add(frieze);

  const eaves = new Mesh(
    new CylinderGeometry(5.1, 6.1, 0.32, 8),
    materials.trim,
  );
  eaves.position.set(PAVILION_X, 5.98, PAVILION_Z);
  parent.add(eaves);

  const roof = new Mesh(
    new CylinderGeometry(3.1, 6, 1.55, 8),
    materials.pavilionRoof,
  );
  roof.position.set(PAVILION_X, 6.78, PAVILION_Z);
  parent.add(roof);

  const cupola = new Mesh(
    new CylinderGeometry(2.1, 2.35, 0.8, 8),
    materials.iron,
  );
  cupola.position.set(PAVILION_X, 7.9, PAVILION_Z);
  parent.add(cupola);
  for (const side of [-1, 1] as const) {
    addBox(
      parent,
      materials.glass,
      0.9,
      0.48,
      0.08,
      PAVILION_X + side * 1.96,
      7.9,
      PAVILION_Z,
    );
    addBox(
      parent,
      materials.glass,
      0.9,
      0.48,
      0.08,
      PAVILION_X,
      7.9,
      PAVILION_Z + side * 1.96,
    );
  }

  const dome = new Mesh(
    new SphereGeometry(2.15, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2),
    materials.pavilionRoof,
  );
  dome.position.set(PAVILION_X, 8.3, PAVILION_Z);
  parent.add(dome);

  const finial = new Mesh(new ConeGeometry(0.18, 0.85, 8), materials.trim);
  finial.position.set(PAVILION_X, 10.6, PAVILION_Z);
  parent.add(finial);

  for (let step = 0; step < 4; step++) {
    addBox(
      parent,
      materials.stone,
      5.2,
      0.3,
      0.95,
      PAVILION_X,
      1.15 - step * 0.3,
      PAVILION_Z + 5.2 + 0.55 + step * 0.85,
    );
  }

  addPavilionPool(parent, materials);
}

function addPavilionPool(parent: Group, materials: CampusMaterials): void {
  const basin = new Mesh(
    new CylinderGeometry(4.2, 4.4, 0.38, 32),
    materials.stone,
  );
  basin.position.set(PAVILION_X, 0.19, PAVILION_POOL_Z);
  parent.add(basin);

  const water = new Mesh(
    new CylinderGeometry(3.7, 3.7, 0.12, 32),
    materials.water,
  );
  water.position.set(PAVILION_X, 0.43, PAVILION_POOL_Z);
  parent.add(water);

  const rim = new Mesh(
    new TorusGeometry(4.15, 0.22, 8, 32),
    materials.trim,
  );
  rim.rotation.x = Math.PI / 2;
  rim.position.set(PAVILION_X, 0.35, PAVILION_POOL_Z);
  parent.add(rim);

  const pedestal = new Mesh(
    new CylinderGeometry(0.28, 0.42, 0.72, 12),
    materials.trim,
  );
  pedestal.position.set(PAVILION_X, 0.79, PAVILION_POOL_Z);
  parent.add(pedestal);

  const fountainTop = new Mesh(
    new SphereGeometry(0.24, 12, 8),
    materials.stone,
  );
  fountainTop.position.set(PAVILION_X, 1.25, PAVILION_POOL_Z);
  parent.add(fountainTop);
}

function addPavilionColliders(world: RAPIER.World, body: RAPIER.RigidBody): void {
  addCollider(world, body, 4.8, 0.65, 4.8, PAVILION_X, 0.65, PAVILION_Z);
  addCollider(world, body, 4.2, 0.19, 4.2, PAVILION_X, 0.19, PAVILION_POOL_Z);
  for (let step = 0; step < 4; step++) {
    addCollider(
      world,
      body,
      2.6,
      0.15,
      0.475,
      PAVILION_X,
      1.15 - step * 0.3,
      PAVILION_Z + 5.2 + 0.55 + step * 0.85,
    );
  }
}

function addMainBuilding(parent: Group, materials: CampusMaterials): void {
  const frontZ = MAIN_BUILDING_Z + MAIN_BUILDING_DEPTH / 2;
  addBox(
    parent,
    materials.mainWall,
    MAIN_BUILDING_WIDTH,
    MAIN_BUILDING_BASE_HEIGHT,
    MAIN_BUILDING_DEPTH,
    0,
    MAIN_BUILDING_BASE_HEIGHT / 2,
    MAIN_BUILDING_Z,
  );
  addFacadeGrid(
    parent,
    materials.stone,
    MAIN_BUILDING_WIDTH,
    MAIN_BUILDING_BASE_HEIGHT - 0.25,
    0,
    0.12,
    frontZ + 0.08,
    2.2,
  );

  const upperWidth = 22;
  const upperHeight = 7.5;
  const upperDepth = 14;
  const upperCenterY = 11.25;
  const upperCenterZ = -62;
  const upperFrontZ = upperCenterZ + upperDepth / 2;
  addBox(
    parent,
    materials.mainWall,
    upperWidth,
    upperHeight,
    upperDepth,
    0,
    upperCenterY,
    upperCenterZ,
  );
  addBox(
    parent,
    materials.trim,
    upperWidth + 0.6,
    0.35,
    upperDepth + 0.6,
    0,
    upperCenterY + upperHeight / 2,
    upperCenterZ,
  );
  addFacadeGrid(
    parent,
    materials.stone,
    upperWidth,
    upperHeight - 0.2,
    0,
    upperCenterY - upperHeight / 2 + 0.1,
    upperFrontZ + 0.08,
    1.6,
  );
  addAtriumWindow(parent, materials, upperFrontZ + 0.16);

  for (const side of [-1, 1] as const) {
    const towerX = side * 13;
    const towerWidth = 6;
    const towerHeight = 17;
    const towerDepth = 18;
    const towerFrontZ = MAIN_BUILDING_Z + towerDepth / 2;
    addBox(
      parent,
      materials.wall,
      towerWidth,
      towerHeight,
      towerDepth,
      towerX,
      towerHeight / 2,
      MAIN_BUILDING_Z,
    );
    addBox(
      parent,
      materials.trim,
      towerWidth + 0.35,
      0.35,
      towerDepth + 0.35,
      towerX,
      towerHeight + 0.18,
      MAIN_BUILDING_Z,
    );
    addBox(
      parent,
      materials.glass,
      3.8,
      14.2,
      0.12,
      towerX,
      9.4,
      towerFrontZ + 0.12,
    );
    for (const mullionSide of [-1, 1] as const) {
      addBox(
        parent,
        materials.trim,
        0.14,
        14.2,
        0.16,
        towerX + mullionSide * 1.34,
        9.4,
        towerFrontZ + 0.2,
      );
    }
    addBox(
      parent,
      materials.trim,
      0.14,
      14.2,
      0.16,
      towerX,
      9.4,
      towerFrontZ + 0.2,
    );
    for (let y = 3; y <= 15; y += 2.3) {
      addBox(
        parent,
        materials.trim,
        3.8,
        0.1,
        0.16,
        towerX,
        y,
        towerFrontZ + 0.2,
      );
    }
    addRoundWindow(parent, materials, side * 17.2, 4, frontZ + 0.16, 1.15);
  }

  for (const x of [-9, -5, 5, 9]) {
    addBox(parent, materials.trim, 2.1, 2.8, 0.16, x, 4.3, frontZ + 0.16);
    addBox(parent, materials.glass, 1.75, 2.45, 0.12, x, 4.3, frontZ + 0.26);
  }

  addBox(parent, materials.trim, 8.6, 4.5, 0.24, 0, 2.45, frontZ + 0.18);
  addBox(parent, materials.door, 7.2, 3.9, 0.14, 0, 2.35, frontZ + 0.34);
  addBox(parent, materials.glass, 0.12, 3.7, 0.08, 0, 2.35, frontZ + 0.44);
  addBox(parent, materials.trim, 11, 0.35, 3.2, 0, 4.95, frontZ + 1.4);
  for (const side of [-1, 1] as const) {
    addBox(
      parent,
      materials.trim,
      0.38,
      3.5,
      0.38,
      side * 4.7,
      2.1,
      frontZ + 2.6,
    );
  }

  addNtIcSign(parent, materials, frontZ);

  for (let step = 0; step < 5; step++) {
    addBox(
      parent,
      materials.stone,
      12,
      0.28,
      1.1,
      0,
      1.26 - step * 0.28,
      frontZ + 0.55 + step * 0.95,
    );
  }
}

function addMainBuildingColliders(world: RAPIER.World, body: RAPIER.RigidBody): void {
  addCollider(
    world,
    body,
    MAIN_BUILDING_WIDTH / 2,
    MAIN_BUILDING_BASE_HEIGHT / 2,
    MAIN_BUILDING_DEPTH / 2,
    0,
    MAIN_BUILDING_BASE_HEIGHT / 2,
    MAIN_BUILDING_Z,
  );
  addCollider(world, body, 11, 4.5, 7, 0, 14, -62);
  for (const x of [-13, 13]) {
    addCollider(world, body, 3, 10, 9, x, 10, MAIN_BUILDING_Z);
  }
}

function addAtriumWindow(
  parent: Group,
  materials: CampusMaterials,
  frontZ: number,
): void {
  const shape = new Shape();
  shape.moveTo(-7, 0);
  shape.lineTo(7, 0);
  shape.lineTo(7, 4.7);
  shape.lineTo(5.2, 6.4);
  shape.lineTo(-5.2, 6.4);
  shape.lineTo(-7, 4.7);
  shape.closePath();

  const window = new Mesh(new ShapeGeometry(shape), materials.glass);
  window.position.set(0, 7.8, frontZ);
  parent.add(window);
  for (const x of [-5.5, -3.7, -1.85, 0, 1.85, 3.7, 5.5]) {
    addBox(parent, materials.trim, 0.11, 6.4, 0.16, x, 11, frontZ + 0.12);
  }
  for (const [y, width] of [
    [9.4, 14],
    [11, 14],
    [12.6, 13.6],
    [14, 11.8],
  ]) {
    addBox(parent, materials.trim, width, 0.1, 0.16, 0, y, frontZ + 0.12);
  }
}

function addFacadeGrid(
  parent: Group,
  material: MeshStandardMaterial,
  width: number,
  height: number,
  centerX: number,
  bottomY: number,
  frontZ: number,
  spacing: number,
): void {
  for (let x = centerX - width / 2; x <= centerX + width / 2; x += spacing) {
    addBox(parent, material, 0.045, height, 0.035, x, bottomY + height / 2, frontZ);
  }
  for (let y = bottomY; y <= bottomY + height; y += spacing) {
    addBox(parent, material, width, 0.045, 0.035, centerX, y, frontZ);
  }
}

function addRoundWindow(
  parent: Group,
  materials: CampusMaterials,
  x: number,
  y: number,
  z: number,
  radius: number,
): void {
  const frame = new Mesh(new TorusGeometry(radius * 1.15, 0.14, 8, 32), materials.trim);
  frame.position.set(x, y, z);
  parent.add(frame);

  const glass = new Mesh(new CircleGeometry(radius, 32), materials.glass);
  glass.position.set(x, y, z + 0.02);
  parent.add(glass);
}

function addNtIcSign(
  parent: Group,
  materials: CampusMaterials,
  frontZ: number,
): void {
  const centerY = 6.2;
  const panelZ = frontZ + 0.29;
  addBox(parent, materials.trim, 10, 1.55, 0.18, 0, centerY, frontZ + 0.14);
  addBox(parent, materials.iron, 9.6, 1.28, 0.12, 0, centerY, panelZ);

  const centers = [-1.35, -0.45, 0.45, 1.35] as const;
  const barZ = frontZ + 0.39;
  const letterHeight = 0.92;
  const stroke = 0.13;
  const halfHeight = letterHeight / 2;
  const halfWidth = 0.28;

  addSignBar(
    parent,
    materials.lamp,
    centers[0] - halfWidth,
    centerY,
    barZ,
    stroke,
    letterHeight,
  );
  addSignBar(
    parent,
    materials.lamp,
    centers[0] + halfWidth,
    centerY,
    barZ,
    stroke,
    letterHeight,
  );
  addSignBar(
    parent,
    materials.lamp,
    centers[0],
    centerY,
    barZ,
    Math.hypot(halfWidth * 2, letterHeight),
    stroke,
    Math.atan2(letterHeight, halfWidth * 2),
  );

  addSignBar(
    parent,
    materials.lamp,
    centers[1],
    centerY + halfHeight,
    barZ,
    0.68,
    stroke,
  );
  addSignBar(
    parent,
    materials.lamp,
    centers[1],
    centerY,
    barZ,
    stroke,
    letterHeight,
  );

  addSignBar(
    parent,
    materials.lamp,
    centers[2],
    centerY,
    barZ,
    stroke,
    letterHeight,
  );
  addSignBar(
    parent,
    materials.lamp,
    centers[2],
    centerY + halfHeight,
    barZ,
    0.62,
    stroke,
  );
  addSignBar(
    parent,
    materials.lamp,
    centers[2],
    centerY - halfHeight,
    barZ,
    0.62,
    stroke,
  );

  addSignBar(
    parent,
    materials.lamp,
    centers[3] - halfWidth,
    centerY,
    barZ,
    stroke,
    letterHeight,
  );
  addSignBar(
    parent,
    materials.lamp,
    centers[3],
    centerY + halfHeight,
    barZ,
    0.58,
    stroke,
  );
  addSignBar(
    parent,
    materials.lamp,
    centers[3],
    centerY - halfHeight,
    barZ,
    0.58,
    stroke,
  );
}

function addSignBar(
  parent: Group,
  material: MeshStandardMaterial,
  x: number,
  y: number,
  z: number,
  width: number,
  height: number,
  rotation = 0,
): void {
  const bar = new Mesh(new BoxGeometry(width, height, 0.06), material);
  bar.position.set(x, y, z);
  bar.rotation.z = rotation;
  parent.add(bar);
}

function addBuildingCollider(
  world: RAPIER.World,
  body: RAPIER.RigidBody,
  spec: BuildingSpec,
): void {
  addCollider(
    world,
    body,
    spec.width / 2,
    spec.height / 2,
    spec.depth / 2,
    spec.x,
    spec.height / 2,
    spec.z,
  );
}

function addCollider(
  world: RAPIER.World,
  body: RAPIER.RigidBody,
  halfWidth: number,
  halfHeight: number,
  halfDepth: number,
  x: number,
  y: number,
  z: number,
): void {
  world.createCollider(
    RAPIER.ColliderDesc.cuboid(halfWidth, halfHeight, halfDepth).setTranslation(
      x,
      y,
      z,
    ),
    body,
  );
}

function addBuilding(
  parent: Group,
  materials: CampusMaterials,
  { x, z, width, height, depth, columns }: BuildingSpec,
): void {
  addBox(
    parent,
    materials.wall,
    width,
    height,
    depth,
    x,
    height / 2,
    z,
  );
  addBox(
    parent,
    materials.roof,
    width + 1,
    0.5,
    depth + 1,
    x,
    height + 0.25,
    z,
  );
  addBox(
    parent,
    materials.trim,
    width + 0.12,
    0.2,
    depth + 0.12,
    x,
    height * 0.53,
    z,
  );

  const frontZ = z + depth / 2 + 0.08;
  const spacing = width / (columns + 1);
  const floors = height > 8 ? [2.4, 5.7] : [2, 4.5];
  for (let column = 0; column < columns; column++) {
    const windowX = x - width / 2 + spacing * (column + 1);
    for (const floor of floors) {
      addBox(parent, materials.trim, 1.72, 1.42, 0.13, windowX, floor, frontZ);
      addBox(
        parent,
        materials.window,
        1.48,
        1.18,
        0.08,
        windowX,
        floor,
        frontZ + 0.08,
      );
    }
  }
  addBox(parent, materials.trim, 2.7, 2.85, 0.15, x, 1.43, frontZ);
  addBox(parent, materials.door, 2.3, 2.55, 0.09, x, 1.3, frontZ + 0.1);
}

function buildFenceHorizontal(
  parent: Group,
  materials: CampusMaterials,
  width: number,
  centerX: number,
  z: number,
): void {
  addBox(
    parent,
    materials.stone,
    width,
    0.72,
    0.48,
    centerX,
    0.36,
    z,
  );
  addBox(
    parent,
    materials.iron,
    width,
    0.12,
    0.12,
    centerX,
    1.95,
    z,
  );
  addBox(
    parent,
    materials.iron,
    width,
    0.1,
    0.12,
    centerX,
    1.14,
    z,
  );
  const start = centerX - width / 2 + 1.4;
  const end = centerX + width / 2 - 1.4;
  for (let x = start; x <= end; x += 2.5) {
    addBox(parent, materials.iron, 0.065, 1.3, 0.065, x, 1.5, z);
  }
  for (let x = centerX - width / 2; x <= centerX + width / 2; x += 10) {
    addBox(parent, materials.trim, 0.38, 2.25, 0.58, x, 1.12, z);
  }
}

function buildFenceVertical(
  parent: Group,
  materials: CampusMaterials,
  depth: number,
  x: number,
  centerZ: number,
): void {
  addBox(parent, materials.stone, 0.48, 0.72, depth, x, 0.36, centerZ);
  addBox(parent, materials.iron, 0.12, 0.12, depth, x, 1.95, centerZ);
  addBox(parent, materials.iron, 0.12, 0.1, depth, x, 1.14, centerZ);
  const start = centerZ - depth / 2 + 1.4;
  const end = centerZ + depth / 2 - 1.4;
  for (let z = start; z <= end; z += 2.5) {
    addBox(parent, materials.iron, 0.065, 1.3, 0.065, x, 1.5, z);
  }
  for (let z = centerZ - depth / 2; z <= centerZ + depth / 2; z += 10) {
    addBox(parent, materials.trim, 0.58, 2.25, 0.38, x, 1.12, z);
  }
}

function addTree(
  parent: Group,
  materials: CampusMaterials,
  x: number,
  z: number,
): void {
  const trunk = new Mesh(
    new CylinderGeometry(0.13, 0.21, 1.9, 8),
    materials.trunk,
  );
  trunk.position.set(x, 0.95, z);
  parent.add(trunk);
  const lower = new Mesh(new ConeGeometry(1.25, 1.8, 8), materials.foliage);
  lower.position.set(x, 2.2, z);
  parent.add(lower);
  const upper = new Mesh(
    new ConeGeometry(0.95, 1.7, 8),
    materials.foliageLight,
  );
  upper.position.set(x, 3.25, z);
  parent.add(upper);
}

function addLamp(
  parent: Group,
  materials: CampusMaterials,
  x: number,
  z: number,
): void {
  const pole = new Mesh(
    new CylinderGeometry(0.07, 0.11, 3.4, 8),
    materials.iron,
  );
  pole.position.set(x, 1.7, z);
  parent.add(pole);
  const lamp = new Mesh(new SphereGeometry(0.27, 10, 8), materials.lamp);
  lamp.position.set(x, 3.55, z);
  parent.add(lamp);
}

function addBench(
  parent: Group,
  materials: CampusMaterials,
  x: number,
  z: number,
): void {
  addBox(parent, materials.wood, 1.9, 0.14, 0.62, x, 0.58, z);
  addBox(parent, materials.wood, 1.9, 0.14, 0.14, x, 1.04, z - 0.24);
  for (const side of [-1, 1] as const) {
    addBox(
      parent,
      materials.iron,
      0.12,
      0.52,
      0.5,
      x + side * 0.7,
      0.3,
      z,
    );
  }
}

function addFountain(
  parent: Group,
  materials: CampusMaterials,
  x: number,
  z: number,
): void {
  const basin = new Mesh(
    new CylinderGeometry(1.85, 2, 0.45, 24),
    materials.stone,
  );
  basin.position.set(x, 0.23, z);
  parent.add(basin);
  const water = new Mesh(
    new CylinderGeometry(1.55, 1.55, 0.12, 24),
    materials.water,
  );
  water.position.set(x, 0.47, z);
  parent.add(water);
  const pedestal = new Mesh(
    new CylinderGeometry(0.32, 0.48, 1.1, 12),
    materials.trim,
  );
  pedestal.position.set(x, 0.98, z);
  parent.add(pedestal);
  const top = new Mesh(new SphereGeometry(0.34, 12, 8), materials.stone);
  top.position.set(x, 1.62, z);
  parent.add(top);
}

function addPlane(
  parent: Group,
  material: MeshStandardMaterial,
  width: number,
  depth: number,
  x: number,
  z: number,
  y: number,
): void {
  const plane = new Mesh(new PlaneGeometry(width, depth), material);
  plane.rotation.x = -Math.PI / 2;
  plane.position.set(x, y, z);
  parent.add(plane);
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
): void {
  const mesh = new Mesh(new BoxGeometry(width, height, depth), material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
}
