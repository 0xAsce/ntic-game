import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from "three";
import type { BufferGeometry, Material, Object3D } from "three";
import type { RewardWeaponId } from "./tools";

export function createWeaponModel(weapon: RewardWeaponId): Group {
  const model = new Group();
  const metal = new MeshStandardMaterial({
    color: 0xb9c7d2,
    metalness: 0.72,
    roughness: 0.3,
  });
  const darkMetal = new MeshStandardMaterial({
    color: 0x4c5661,
    metalness: 0.7,
    roughness: 0.4,
  });
  const grip = new MeshStandardMaterial({ color: 0x603d27, roughness: 0.82 });

  if (weapon === "sword") {
    addMesh(model, new CylinderGeometry(0.035, 0.035, 0.34, 8), grip, 0, 0, 0);
    addMesh(model, new BoxGeometry(0.32, 0.055, 0.09), darkMetal, 0, 0.2, 0);
    addMesh(model, new BoxGeometry(0.11, 0.7, 0.045), metal, 0, 0.58, 0);
    addMesh(model, new SphereGeometry(0.07, 8, 6), darkMetal, 0, -0.2, 0);
  } else if (weapon === "spear") {
    addMesh(model, new CylinderGeometry(0.027, 0.027, 1.65, 8), grip, 0, 0.15, 0);
    addMesh(model, new ConeGeometry(0.11, 0.32, 8), metal, 0, 1.12, 0);
  } else if (weapon === "hammer") {
    addMesh(model, new CylinderGeometry(0.04, 0.04, 0.95, 8), grip, 0, 0.05, 0);
    addMesh(model, new BoxGeometry(0.48, 0.24, 0.22), darkMetal, 0, 0.62, 0);
    addMesh(model, new BoxGeometry(0.12, 0.26, 0.24), metal, 0, 0.62, 0);
  } else {
    addMesh(model, new CylinderGeometry(0.04, 0.04, 0.9, 8), grip, 0, 0.05, 0);
    addMesh(model, new SphereGeometry(0.2, 12, 8), darkMetal, 0, 0.62, 0);
    for (const side of [-1, 1] as const) {
      addMesh(
        model,
        new ConeGeometry(0.07, 0.18, 6),
        metal,
        side * 0.2,
        0.62,
        0,
      ).rotation.z = side * (Math.PI / 2);
    }
    addMesh(model, new ConeGeometry(0.07, 0.18, 6), metal, 0, 0.82, 0);
  }

  return model;
}

export function disposeWeaponModel(model: Object3D): void {
  const geometries = new Set<BufferGeometry>();
  const materials = new Set<Material>();
  model.traverse((child) => {
    if (!(child instanceof Mesh)) return;
    geometries.add(child.geometry);
    for (const material of Array.isArray(child.material)
      ? child.material
      : [child.material]) {
      materials.add(material);
    }
  });
  for (const geometry of geometries) geometry.dispose();
  for (const material of materials) material.dispose();
}

function addMesh<G extends BufferGeometry>(
  parent: Group,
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
