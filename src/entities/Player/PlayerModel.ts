import { Box3, Group, Mesh, Vector3 } from "three";
import type { Object3D } from "three";
import LoaderManager from "../../LoaderManager";
import type { ModelId } from "../../LoaderManager";

export type PlayerMotionState = "idle" | "walk" | "run" | "jump" | "toolUse";

export interface PlayerModelRig {
  /** Fitted model: uniform scale to `height`, lowest point on the local origin (the feet) */
  readonly object: Object3D;
  /** Tool attach point named "handR": the real bone when the model is animated */
  readonly hand: Object3D;
  /** True when the model carries animation clips for `CharacterAnimator` */
  readonly animated: boolean;
  /** Procedural movement for a static model; animated rigs use their authored clips */
  readonly motion: PlayerModelMotion | null;
}

// The mascot's meshes are baked in world coordinates: every node (including the hands)
// sits at the origin, so a "handR" anchor is placed at the hand's actual position.
// The file's L/R names are mirrored: the character faces +Z, so the hand on the -X side
// (named "L_hand") is its anatomical right hand, the side the previous character
// ("explorer") held its tools from.
const HAND_MESH = "L_hand";
// Slight tilt matching the previous handR bone rest orientation; purely cosmetic
const HAND_TILT_X = (-13 * Math.PI) / 180;
const LEFT_LEG_PARTS = [
  "L_thigh",
  "L_knee",
  "L_knee_pad",
  "L_shin",
  "L_ankle",
  "L_boot",
  "L_sole",
  "L_boot_stripe",
];
const RIGHT_LEG_PARTS = [
  "R_thigh",
  "R_knee",
  "R_knee_pad",
  "R_shin",
  "R_ankle",
  "R_boot",
  "R_sole",
  "R_boot_stripe",
];
const LEFT_ARM_PARTS = [
  "L_shoulder",
  "L_upper",
  "L_elbow",
  "L_forearm",
  "L_cuff",
  "L_hand",
  "L_finger0",
  "L_finger1",
  "L_finger2",
  "shoulder_badge",
];
const RIGHT_ARM_PARTS = [
  "R_shoulder",
  "R_upper",
  "R_elbow",
  "R_forearm",
  "R_cuff",
  "R_hand",
  "R_finger0",
  "R_finger1",
  "R_finger2",
  "shoulder_badge_1",
];

const bounds = new Box3();
const size = new Vector3();
const center = new Vector3();
const joint = new Vector3();

/**
 * Instantiates the player model and fits it to the physics capsule, without touching
 * the Rapier controller or the camera: the visual is scaled and offset so its feet sit
 * on the capsule's bottom and its top matches `height`.
 *
 * A future animated GLB that exports a "handR" bone and Idle/Walk/Run/Jump/ToolUse
 * clips is a drop-in replacement: the bone is used directly and `animated` comes back
 * true, so `Player` drives the `CharacterAnimator` as it did with the old character.
 */
export function createPlayerModel(id: ModelId, height: number): PlayerModelRig {
  const model = LoaderManager.instantiate(id);
  model.updateMatrixWorld(true);

  // Uniform fit so a replacement GLB of any exported size lines up with the capsule
  bounds.setFromObject(model);
  bounds.getSize(size);
  const scale = height / size.y;
  model.scale.multiplyScalar(scale);
  // Keep the model centered horizontally and lift it so the lowest point is the pivot
  bounds.getCenter(center);
  model.position.set(
    -center.x * scale,
    -bounds.min.y * scale,
    -center.z * scale,
  );
  model.updateMatrixWorld(true);

  const animated = model.animations.length > 0;
  const motion = animated ? null : createMotion(model);

  return {
    object: model,
    hand: findHand(model, id),
    animated,
    motion,
  };
}

function createMotion(model: Object3D): PlayerModelMotion {
  const leftLeg = createPivot(model, LEFT_LEG_PARTS, "top");
  const rightLeg = createPivot(model, RIGHT_LEG_PARTS, "top");
  const leftArm = createPivot(model, LEFT_ARM_PARTS, "center");
  const rightArm = createPivot(model, RIGHT_ARM_PARTS, "center");

  const headShell = model.getObjectByName("head_shell");
  if (!headShell) {
    throw new Error('Node "head_shell" not found in the player model');
  }
  bounds.setFromObject(headShell);
  const headBottom = bounds.min.y;
  const headParts: Object3D[] = [];
  model.traverse((child) => {
    if (!(child instanceof Mesh) || child === headShell) return;
    bounds.setFromObject(child);
    if (bounds.getCenter(center).y >= headBottom - 0.03) {
      headParts.push(child);
    }
  });
  headParts.push(headShell);
  const head = createPivot(model, headParts, "bottom");

  return new PlayerModelMotion(model, leftLeg, rightLeg, leftArm, rightArm, head);
}

type JointPosition = "center" | "top" | "bottom";

function createPivot(
  model: Object3D,
  parts: readonly (string | Object3D)[],
  jointPosition: JointPosition,
): Group {
  const objects = parts.map((part) => {
    if (typeof part !== "string") return part;
    const object = model.getObjectByName(part);
    if (!object) throw new Error(`Node "${part}" not found in the player model`);
    return object;
  });
  const reference = objects[0];
  if (!reference) throw new Error("Cannot create a player pivot without model parts");

  bounds.setFromObject(reference);
  if (bounds.isEmpty()) {
    throw new Error(`Player model part "${reference.name}" has no geometry`);
  }
  bounds.getCenter(joint);
  if (jointPosition === "top") joint.y = bounds.max.y;
  if (jointPosition === "bottom") joint.y = bounds.min.y;
  model.worldToLocal(joint);

  const pivot = new Group();
  pivot.position.copy(joint);
  model.add(pivot);
  model.updateMatrixWorld(true);
  for (const object of objects) pivot.attach(object);
  return pivot;
}

function findHand(model: Object3D, id: ModelId): Object3D {
  const bone = model.getObjectByName("handR");
  if (bone) return bone;

  const handMesh = model.getObjectByName(HAND_MESH);
  if (!handMesh) {
    throw new Error(
      `Neither "handR" nor "${HAND_MESH}" found in the player model "${id}"`,
    );
  }

  const hand = new Group();
  hand.name = "handR";
  bounds.setFromObject(handMesh);
  if (bounds.isEmpty()) throw new Error(`Hand "${HAND_MESH}" has no geometry`);
  bounds.getCenter(hand.position);
  const parent = handMesh.parent;
  if (!parent) throw new Error(`Hand "${HAND_MESH}" has no parent`);
  parent.worldToLocal(hand.position);
  hand.rotation.x = HAND_TILT_X;
  parent.add(hand);
  return hand;
}

export class PlayerModelMotion {
  readonly #model: Object3D;
  readonly #leftLeg: Group;
  readonly #rightLeg: Group;
  readonly #leftArm: Group;
  readonly #rightArm: Group;
  readonly #head: Group;
  readonly #restY: number;

  constructor(
    model: Object3D,
    leftLeg: Group,
    rightLeg: Group,
    leftArm: Group,
    rightArm: Group,
    head: Group,
  ) {
    this.#model = model;
    this.#leftLeg = leftLeg;
    this.#rightLeg = rightLeg;
    this.#leftArm = leftArm;
    this.#rightArm = rightArm;
    this.#head = head;
    this.#restY = model.position.y;
  }

  update(
    state: PlayerMotionState,
    elapsed: number,
    toolPhase: number,
    toolSwinging = state === "toolUse",
  ): void {
    const moving = state === "walk" || state === "run";
    const running = state === "run";
    const phase = elapsed * (running ? 13 : 9);
    const stride = moving ? Math.sin(phase) * (running ? 0.72 : 0.48) : 0;
    const idleSway = state === "idle" ? Math.sin(elapsed * 1.7) * 0.025 : 0;
    const toolSwing = toolSwinging
      ? -0.12 - Math.sin(toolPhase * Math.PI * 2) * 0.9
      : 0;

    this.#leftLeg.rotation.x = moving ? stride : state === "jump" ? -0.28 : 0;
    this.#rightLeg.rotation.x = moving ? -stride : state === "jump" ? -0.28 : 0;
    this.#leftArm.rotation.x = moving
      ? -stride * 0.55 + toolSwing
      : toolSwinging
        ? toolSwing
        : state === "jump"
          ? -0.2
          : idleSway;
    this.#rightArm.rotation.x = moving
      ? stride * 0.55
      : state === "jump"
        ? -0.2
        : state === "idle"
          ? -idleSway
          : 0;

    const bounce = moving ? Math.abs(Math.sin(phase)) * (running ? 0.045 : 0.025) : 0;
    const breathing = state === "idle" ? Math.sin(elapsed * 2) * 0.012 : 0;
    this.#model.position.y = this.#restY + bounce + breathing;
    this.#head.rotation.x =
      (moving ? -0.035 : 0) + Math.sin(elapsed * 1.3) * 0.02;
    this.#head.rotation.y = Math.sin(elapsed * 0.8) * 0.035;
  }
}
