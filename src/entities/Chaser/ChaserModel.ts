import {
  BoxGeometry,
  BufferGeometry,
  CapsuleGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
} from "three";
import type { Object3D } from "three";

export type ChaserAppearance =
  | "professor"
  | "fezProfessor"
  | "hijabProfessor"
  | "tabletProfessor"
  | "security";

interface Palette {
  jacket: number;
  shirt: number;
  pants: number;
  shoes: number;
  hair: number;
  beard: number;
  scarf: number;
  hat: number;
  bag: number;
  skin: number;
}

interface ChaserMaterials {
  jacket: MeshStandardMaterial;
  shirt: MeshStandardMaterial;
  pants: MeshStandardMaterial;
  shoes: MeshStandardMaterial;
  hair: MeshStandardMaterial;
  beard: MeshStandardMaterial;
  scarf: MeshStandardMaterial;
  hat: MeshStandardMaterial;
  bag: MeshStandardMaterial;
  skin: MeshStandardMaterial;
  glasses: MeshStandardMaterial;
  eye: MeshStandardMaterial;
  paper: MeshStandardMaterial;
  screen: MeshStandardMaterial;
}

export interface ChaserModelRig {
  readonly object: Group;
  readonly body: Group;
  readonly leftArm: Group;
  readonly rightArm: Group;
  readonly leftLeg: Group;
  readonly rightLeg: Group;
}

const PALETTES: Record<ChaserAppearance, Palette> = {
  professor: {
    jacket: 0x686247,
    shirt: 0xd5c4a0,
    pants: 0x353435,
    shoes: 0x523b2b,
    hair: 0x777878,
    beard: 0x777878,
    scarf: 0x927c60,
    hat: 0x632d3b,
    bag: 0x68462f,
    skin: 0xe7b286,
  },
  fezProfessor: {
    jacket: 0x785238,
    shirt: 0xd8c6a5,
    pants: 0x35302d,
    shoes: 0x4d392f,
    hair: 0x88847b,
    beard: 0xa39e91,
    scarf: 0x8e7155,
    hat: 0x762e3a,
    bag: 0x65432e,
    skin: 0xe5b184,
  },
  hijabProfessor: {
    jacket: 0x243b53,
    shirt: 0xe5d6be,
    pants: 0x263344,
    shoes: 0x342c2b,
    hair: 0x55403e,
    beard: 0x55403e,
    scarf: 0xb77b80,
    hat: 0x762e3a,
    bag: 0x61452f,
    skin: 0xeac09c,
  },
  tabletProfessor: {
    jacket: 0x5f6746,
    shirt: 0xcbbd9e,
    pants: 0x3c3a38,
    shoes: 0x463326,
    hair: 0x393735,
    beard: 0x393735,
    scarf: 0x927c60,
    hat: 0x762e3a,
    bag: 0x67452e,
    skin: 0xd9a47e,
  },
  security: {
    jacket: 0x2d6345,
    shirt: 0x3e6047,
    pants: 0x283244,
    shoes: 0x242a29,
    hair: 0x49382e,
    beard: 0x49382e,
    scarf: 0x826b52,
    hat: 0x202c42,
    bag: 0x252b2a,
    skin: 0xe7b286,
  },
};

export function createChaserModel(appearance: ChaserAppearance): ChaserModelRig {
  const palette = PALETTES[appearance];
  const materials = {
    jacket: material(palette.jacket),
    shirt: material(palette.shirt),
    pants: material(palette.pants),
    shoes: material(palette.shoes),
    hair: material(palette.hair),
    beard: material(palette.beard),
    scarf: material(palette.scarf),
    hat: material(palette.hat),
    bag: material(palette.bag),
    skin: material(palette.skin),
    glasses: material(0x342a26),
    eye: material(0x211d1a),
    paper: material(0xf0e4cb),
    screen: material(0x435969),
  };
  const object = new Group();
  const body = new Group();
  object.add(body);

  addCapsule(body, materials.jacket, 0, 1.02, 0, 0.25, 0.34);
  addCapsule(body, materials.shirt, 0, 1.03, 0.235, 0.105, 0.31);
  addBox(body, materials.jacket, 0.13, 0.5, 0.08, -0.16, 1.03, 0.19);
  addBox(body, materials.jacket, 0.13, 0.5, 0.08, 0.16, 1.03, 0.19);
  addSphere(body, materials.skin, 0, 1.36, 0, 0.12, 0.13, 0.12);

  const leftArm = makeArm(body, -1, materials);
  const rightArm = makeArm(body, 1, materials);
  const leftLeg = makeLeg(object, -1, materials);
  const rightLeg = makeLeg(object, 1, materials);

  addSphere(body, materials.skin, 0, 1.56, 0, 0.24, 0.28, 0.22);
  if (appearance === "hijabProfessor") {
    addSphere(body, materials.scarf, 0, 1.62, -0.08, 0.27, 0.31, 0.18);
    addSphere(body, materials.scarf, -0.19, 1.4, -0.02, 0.105, 0.26, 0.15);
    addSphere(body, materials.scarf, 0.19, 1.4, -0.02, 0.105, 0.26, 0.15);
  } else {
    addSphere(body, materials.hair, 0, 1.76, -0.015, 0.25, 0.14, 0.23);
    addSphere(body, materials.hair, -0.18, 1.64, -0.025, 0.11, 0.18, 0.2);
    addSphere(body, materials.hair, 0.18, 1.64, -0.025, 0.11, 0.18, 0.2);
    addSphere(body, materials.beard, 0, 1.38, 0.105, 0.17, 0.14, 0.14);
  }
  addFace(body, materials, appearance !== "security");

  if (appearance === "fezProfessor") {
    addCylinder(body, materials.hat, 0, 1.83, -0.015, 0.17, 0.2, 0.16);
    addSphere(body, materials.hat, 0, 1.91, -0.015, 0.035, 0.025, 0.035);
  } else if (appearance === "security") {
    addCylinder(body, materials.hat, 0, 1.82, -0.015, 0.23, 0.24, 0.14);
    addBox(body, materials.hat, 0.44, 0.035, 0.28, 0, 1.78, 0.12);
    addBox(body, materials.paper, 0.14, 0.06, 0.015, 0, 1.83, 0.22);
  } else if (appearance !== "hijabProfessor") {
    addSphere(body, materials.hair, 0, 1.72, 0.01, 0.14, 0.09, 0.16);
  }

  if (appearance === "security") {
    addBox(body, materials.bag, 0.5, 0.08, 0.28, 0, 0.79, 0);
    addBox(body, materials.paper, 0.14, 0.19, 0.025, -0.15, 1.15, 0.3);
    addBox(body, materials.bag, 0.12, 0.18, 0.12, 0.3, 0.85, 0.02);
  } else {
    addTorus(body, materials.scarf, 0, 1.35, 0, 0.2, 0.035).rotation.x =
      Math.PI / 2;
    addBag(body, materials);
  }

  if (appearance === "professor") {
    addBox(rightArm, materials.paper, 0.13, 0.24, 0.04, 0, -0.43, 0.1);
  } else if (appearance === "fezProfessor") {
    addCylinder(rightArm, materials.paper, 0, -0.44, 0.1, 0.035, 0.12, 0.08);
  } else if (appearance === "hijabProfessor") {
    addCylinder(leftArm, materials.paper, 0, -0.45, 0.1, 0.012, 0.12, 0.06);
  } else if (appearance === "security") {
    addBox(leftArm, materials.bag, 0.12, 0.18, 0.07, 0, -0.4, 0.1);
    addCylinder(leftArm, materials.hat, 0, -0.28, 0.1, 0.012, 0.012, 0.12);
  } else {
    addBox(leftArm, materials.bag, 0.2, 0.25, 0.045, 0, -0.43, 0.1);
    addBox(leftArm, materials.screen, 0.17, 0.21, 0.012, 0, -0.43, 0.13);
  }

  return { object, body, leftArm, rightArm, leftLeg, rightLeg };
}

export function animateChaserModel(
  rig: ChaserModelRig,
  elapsed: number,
  phase: number,
  moving: boolean,
  attackProgress: number | null,
  hitProgress: number | null,
  deathProgress: number | null,
): void {
  const isDying = deathProgress !== null;
  if (isDying) {
    const fall = deathProgress!;
    rig.object.rotation.z = Math.sin(phase + 1) * fall * 1.25;
    rig.object.position.y = -fall * 0.08;
    rig.body.position.set(0, -fall * 0.35, 0);
    rig.body.rotation.set(fall * 0.7, 0, fall * 0.25);
    rig.leftArm.rotation.x = -0.7 * fall;
    rig.rightArm.rotation.x = -0.7 * fall;
    rig.leftArm.rotation.z = -0.8 * fall;
    rig.rightArm.rotation.z = 0.8 * fall;
    rig.leftLeg.rotation.x = -0.9 * fall;
    rig.rightLeg.rotation.x = -0.9 * fall;
    return;
  }

  rig.object.rotation.z = 0;
  rig.object.position.y = 0;
  const gait = moving ? Math.sin(elapsed * 10 + phase) * 0.45 : 0;
  const hit = hitProgress === null ? 0 : Math.sin(hitProgress * Math.PI);
  const attack =
    attackProgress === null
      ? 0
      : Math.sin((0.15 + attackProgress * 0.85) * Math.PI);
  rig.leftLeg.rotation.x = gait;
  rig.rightLeg.rotation.x = -gait;
  rig.leftArm.rotation.x = -gait * 0.6 - hit * 0.8;
  rig.rightArm.rotation.x = gait * 0.6 - attack * 1.35 - hit * 0.8;
  rig.leftArm.rotation.z = hit * 0.45;
  rig.rightArm.rotation.z = -hit * 0.45;
  rig.body.position.set(
    0,
    moving ? Math.abs(Math.sin(elapsed * 10 + phase)) * 0.035 : 0,
    -hit * 0.12,
  );
  rig.body.rotation.set(
    attack * -0.12 + hit * 0.35,
    0,
    (moving ? Math.sin(elapsed * 5 + phase) * 0.025 : 0) + hit * 0.2,
  );
}

function makeArm(
  parent: Object3D,
  side: -1 | 1,
  materials: ChaserMaterials,
): Group {
  const arm = new Group();
  arm.position.set(side * 0.3, 1.22, 0);
  parent.add(arm);
  addSphere(arm, materials.jacket, 0, -0.07, 0, 0.12, 0.13, 0.12);
  addCapsule(arm, materials.jacket, 0, -0.25, 0, 0.105, 0.27);
  addCapsule(arm, materials.shirt, 0, -0.42, 0.015, 0.09, 0.12);
  addSphere(arm, materials.skin, 0, -0.49, 0.045, 0.075, 0.09, 0.075);
  return arm;
}

function makeLeg(
  parent: Object3D,
  side: -1 | 1,
  materials: ChaserMaterials,
): Group {
  const leg = new Group();
  leg.position.set(side * 0.13, 0.68, 0);
  parent.add(leg);
  addCapsule(leg, materials.pants, 0, -0.21, 0, 0.105, 0.3);
  addSphere(leg, materials.shoes, 0, -0.49, 0.06, 0.13, 0.075, 0.19);
  return leg;
}

function addFace(
  parent: Object3D,
  materials: ChaserMaterials,
  withGlasses = true,
): void {
  for (const side of [-1, 1] as const) {
    addSphere(parent, materials.eye, side * 0.09, 1.57, 0.199, 0.025, 0.034, 0.018);
    if (withGlasses) {
      addTorus(
        parent,
        materials.glasses,
        side * 0.095,
        1.58,
        0.206,
        0.082,
        0.012,
      );
      addBox(parent, materials.glasses, 0.1, 0.018, 0.018, side * 0.095, 1.7, 0.19);
    }
  }
  if (withGlasses) {
    addBox(parent, materials.glasses, 0.04, 0.012, 0.012, 0, 1.58, 0.207);
  }
  addSphere(parent, materials.skin, 0, 1.49, 0.218, 0.035, 0.045, 0.04);
}

function addBag(
  parent: Object3D,
  materials: ChaserMaterials,
): void {
  addBox(parent, materials.bag, 0.34, 0.38, 0.16, 0, 0.99, -0.26);
  addBox(parent, materials.bag, 0.14, 0.44, 0.04, 0.22, 1.07, -0.03)
    .rotation.z = -0.28;
}

function material(color: number): MeshStandardMaterial {
  return new MeshStandardMaterial({ color, roughness: 0.82 });
}

function addBox(
  parent: Object3D,
  material: MeshStandardMaterial,
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
): Mesh<BoxGeometry, MeshStandardMaterial> {
  return addMesh(
    parent,
    new BoxGeometry(width, height, depth),
    material,
    x,
    y,
    z,
  );
}

function addSphere(
  parent: Object3D,
  material: MeshStandardMaterial,
  x: number,
  y: number,
  z: number,
  scaleX: number,
  scaleY: number,
  scaleZ: number,
): Mesh<SphereGeometry, MeshStandardMaterial> {
  const mesh = addMesh(
    parent,
    new SphereGeometry(1, 12, 8),
    material,
    x,
    y,
    z,
  );
  mesh.scale.set(scaleX, scaleY, scaleZ);
  return mesh;
}

function addCapsule(
  parent: Object3D,
  material: MeshStandardMaterial,
  x: number,
  y: number,
  z: number,
  radius: number,
  length: number,
): Mesh<CapsuleGeometry, MeshStandardMaterial> {
  return addMesh(
    parent,
    new CapsuleGeometry(radius, length, 4, 8),
    material,
    x,
    y,
    z,
  );
}

function addCylinder(
  parent: Object3D,
  material: MeshStandardMaterial,
  x: number,
  y: number,
  z: number,
  radiusTop: number,
  radiusBottom: number,
  height: number,
): Mesh<CylinderGeometry, MeshStandardMaterial> {
  return addMesh(
    parent,
    new CylinderGeometry(radiusTop, radiusBottom, height, 12),
    material,
    x,
    y,
    z,
  );
}

function addTorus(
  parent: Object3D,
  material: MeshStandardMaterial,
  x: number,
  y: number,
  z: number,
  radius: number,
  tube: number,
): Mesh<TorusGeometry, MeshStandardMaterial> {
  const mesh = addMesh(
    parent,
    new TorusGeometry(radius, tube, 6, 16),
    material,
    x,
    y,
    z,
  );
  return mesh;
}

function addMesh<G extends BufferGeometry>(
  parent: Object3D,
  geometry: G,
  material: MeshStandardMaterial,
  x: number,
  y: number,
  z: number,
): Mesh<G, MeshStandardMaterial> {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}
