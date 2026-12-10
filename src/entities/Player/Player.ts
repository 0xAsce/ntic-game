import RAPIER from "@dimforge/rapier3d-compat";
import type GUI from "lil-gui";
import { EventDispatcher, Group, Quaternion, Vector3 } from "three";
import type { Vector3Like } from "three";
import { Entity } from "../../Entity";
import InputManager from "../../InputManager";
import PhysicsManager from "../../PhysicsManager";
import CharacterAnimator from "../../CharacterAnimator";
import AudioManager from "../../AudioManager";
import ToolHolder from "./ToolHolder";
import ToolUseCycle from "./ToolUseCycle";
import { createPlayerModel } from "./PlayerModel";
import type { PlayerModelMotion } from "./PlayerModel";
import PlayerHealth from "./PlayerHealth";
import { TOOL_HIT_TIME, TOOL_USE_KEY, TOOLS } from "./tools";
import type { RewardWeaponId, Tool, ToolId } from "./tools";

type PlayerState = "idle" | "walk" | "run" | "jump" | "toolUse";

export interface PlayerEventMap {
  toolHit: { tool: ToolId };
  damaged: { attacker: string; amount: number; health: number };
}

export interface PlayerOptions {
  readonly toolsEnabled?: boolean;
}

const FOOTSTEP_RATES: Partial<Record<PlayerState, number>> = {
  walk: 1,
  run: 1.3,
};

const HEIGHT = 1.8;
const RADIUS = 0.3;
// Swing period of the ToolUseCycle, in place of the ToolUse clip duration
const STATIC_TOOL_USE_DURATION = 0.8;

export default class Player extends Entity {
  static readonly #UP = new Vector3(0, 1, 0);
  readonly events = new EventDispatcher<PlayerEventMap>();
  readonly #health = new PlayerHealth();
  #walkSpeed = 4;
  #runSpeed = 8;
  #isJumping = false;
  #isGrounded = false;
  #selectedTool: Tool = TOOLS[0];
  readonly #unlockedTools = new Set<ToolId>(["pickaxe", "axe", "torch"]);
  #toolLoadout: string;
  readonly #toolsEnabled: boolean;
  #isUsingTool = false;
  #toolSwingActive = false;
  #toolUseTime = 0;
  #toolHits = 0;
  readonly #facingPoint = new Vector3();
  #hasFacingPoint = false;

  readonly #direction = new Vector3();
  readonly #movement = new Vector3();
  readonly #turnSpeed = 15;
  readonly #targetQuaternion = new Quaternion();
  // Null while the player model has no animation clips: gameplay then runs on the
  // static ToolUseCycle, and an animated GLB drop-in restores the full state machine
  readonly #animator: CharacterAnimator<PlayerState> | null;
  readonly #toolUseCycle = new ToolUseCycle(
    STATIC_TOOL_USE_DURATION,
    TOOL_HIT_TIME,
  );
  readonly #motion: PlayerModelMotion | null;
  readonly #toolHolder: ToolHolder | null;
  readonly #body: RAPIER.RigidBody;
  readonly #collider: RAPIER.Collider;
  readonly #controller: RAPIER.KinematicCharacterController;
  #verticalVelocity = 0;
  #footsteps: number | null = null;
  #footstepsState: PlayerState | null = null;

  constructor(
    position: Vector3 = new Vector3(0, 0, 0),
    { toolsEnabled = true }: PlayerOptions = {},
  ) {
    // The model is fitted to the capsule here: scale, orientation, and feet pivot
    const rig = createPlayerModel("mascot", HEIGHT);
    super(new Group().add(rig.object), { castShadow: true });

    this.object.position.copy(position);

    this.#animator = rig.animated
      ? new CharacterAnimator<PlayerState>(rig.object, {
          idle: { clip: "Idle" },
          walk: { clip: "Walk" },
          run: { clip: "Run" },
          jump: { clip: "Jump", timeScale: 1.35, once: true },
          toolUse: { clip: "ToolUse" },
        })
      : null;

    this.#motion = rig.motion;
    this.#toolsEnabled = toolsEnabled;
    this.#toolHolder = toolsEnabled ? new ToolHolder(rig.hand) : null;
    this.#toolHolder?.equip(this.#selectedTool);
    this.#toolLoadout = this.#formatToolLoadout();

    const world = PhysicsManager.world;
    // The body sits at the capsule's center, the object at the feet
    this.#body = world.createRigidBody(
      RAPIER.RigidBodyDesc.kinematicPositionBased().setTranslation(
        position.x,
        position.y + HEIGHT / 2,
        position.z,
      ),
    );
    this.#collider = world.createCollider(
      RAPIER.ColliderDesc.capsule(HEIGHT / 2 - RADIUS, RADIUS),
      this.#body,
    );
    this.#controller = world.createCharacterController(0.01);
    this.#controller.setMaxSlopeClimbAngle((45 * Math.PI) / 180);
    this.#controller.setMinSlopeSlideAngle((30 * Math.PI) / 180);
    this.#controller.enableAutostep(0.3, 0.2, false);
    this.#controller.enableSnapToGround(0.3);
  }

  get isMoving(): boolean {
    return this.#direction.lengthSq() > 0;
  }

  get isRunning(): boolean {
    return this.isMoving && InputManager.isPressed("ShiftLeft");
  }

  get isJumping(): boolean {
    return this.#isJumping;
  }

  get isGrounded(): boolean {
    return this.#isGrounded;
  }

  get tools(): readonly Tool[] {
    return TOOLS.filter((tool) => this.#unlockedTools.has(tool.id));
  }

  get selectedTool(): ToolId {
    return this.#selectedTool.id;
  }

  get selectedToolName(): string {
    return this.#selectedTool.name;
  }

  get toolLoadout(): string {
    return this.#toolLoadout;
  }

  selectTool(id: ToolId): boolean {
    if (!this.#unlockedTools.has(id)) return false;
    const tool = TOOLS.find((candidate) => candidate.id === id);
    if (!tool) return false;
    this.#selectedTool = tool;
    this.#toolLoadout = this.#formatToolLoadout();
    this.#toolHolder?.equip(tool);
    return true;
  }

  get isUsingTool(): boolean {
    return this.#isUsingTool || this.#toolSwingActive;
  }

  get toolHits(): number {
    return this.#toolHits;
  }

  get health(): number {
    return this.#health.current;
  }

  get maxHealth(): number {
    return this.#health.maximum;
  }

  get state(): PlayerState {
    if (this.isJumping) return "jump";
    if (this.#toolSwingActive) return "toolUse";
    if (!this.isMoving) return "idle";
    return this.isRunning ? "run" : "walk";
  }

  // Interaction focus lets the player face the target during a swing while still moving.
  faceTowards(point: Vector3Like | null): void {
    this.#hasFacingPoint = point !== null;
    if (point) this.#facingPoint.copy(point);
  }

  takeDamage(attacker: string, amount: number): void {
    const applied = this.#health.damage(amount);
    if (applied === 0) return;

    this.events.dispatchEvent({
      type: "damaged",
      attacker,
      amount: applied,
      health: this.health,
    });
  }

  boostHealth(amount: number): void {
    this.#health.boost(amount);
  }

  unlockWeapon(id: RewardWeaponId): boolean {
    if (this.#unlockedTools.has(id)) return false;

    const tool = TOOLS.find((candidate) => candidate.id === id);
    if (!tool) throw new Error(`Unknown reward weapon "${id}"`);

    this.#unlockedTools.add(id);
    this.#selectedTool = tool;
    this.#toolLoadout = this.#formatToolLoadout();
    this.#toolHolder?.equip(tool);
    return true;
  }

  override onAdded(): void {
    this.#animator?.play(this.state);
  }

  override update(delta: number, _elapsed: number): void {
    this.#readInput();
    this.#move(delta);
    if (this.#toolSwingActive && this.#hasFacingPoint && !this.isJumping) {
      const position = this.object.position;
      this.#turn(
        Math.atan2(
          this.#facingPoint.x - position.x,
          this.#facingPoint.z - position.z,
        ),
        delta,
      );
    } else if (this.isMoving) {
      this.#turn(Math.atan2(this.#direction.x, this.#direction.z), delta);
    }
    this.#animator?.play(this.state);
    this.#animator?.update(delta);
    this.#updateToolHit(delta);
    this.#motion?.update(
      this.#locomotionState(),
      _elapsed,
      this.#toolUseCycle.time / STATIC_TOOL_USE_DURATION,
      this.#toolSwingActive && !this.isJumping,
    );
    this.#toolHolder?.update(delta);
    this.#updateFootsteps();
  }

  override onRemoved(): void {
    this.#stopFootsteps();
  }

  override dispose(): void {
    this.#toolHolder?.dispose();
    this.#animator?.dispose();
    const world = PhysicsManager.world;
    world.removeCharacterController(this.#controller);
    world.removeRigidBody(this.#body);
  }

  #readInput(): void {
    const axis = (negative: string, positive: string) =>
      Number(InputManager.isPressed(positive)) -
      Number(InputManager.isPressed(negative));

    if (InputManager.isPressed("Space")) this.#jump();

    if (this.#toolsEnabled) {
      for (const tool of TOOLS) {
        if (
          this.#unlockedTools.has(tool.id) &&
          InputManager.isPressed(tool.key)
        ) {
          this.#selectedTool = tool;
        }
      }
      this.#toolHolder?.equip(this.#selectedTool);
    }

    const isUsingTool =
      this.#toolsEnabled &&
      InputManager.isAnyPressed("MouseLeft", TOOL_USE_KEY);
    if (isUsingTool && !this.#isUsingTool) {
      this.#toolSwingActive = true;
      this.#toolUseTime = 0;
      this.#toolUseCycle.reset();
    }
    this.#isUsingTool = isUsingTool;

    this.#direction.set(axis("KeyA", "KeyD"), 0, axis("KeyW", "KeyS"));
    if (this.isMoving) this.#direction.normalize();
  }

  #locomotionState(): PlayerState {
    if (this.isJumping) return "jump";
    if (!this.isMoving) return "idle";
    return this.isRunning ? "run" : "walk";
  }

  #formatToolLoadout(): string {
    return TOOLS.filter((tool) => this.#unlockedTools.has(tool.id))
      .map((tool) => `${tool.key.slice(-1)} ${tool.name}`)
      .join(" | ");
  }

  #updateToolHit(delta: number): void {
    if (!this.#toolSwingActive || this.isJumping) return;

    let crossed: boolean;
    let finished = false;
    if (this.#animator !== null) {
      // The animated model hits when the ToolUse clip time crosses TOOL_HIT_TIME,
      // wrapping like the clip does
      const previous = this.#toolUseTime;
      const time = this.#animator.time;
      this.#toolUseTime = time;
      finished = time < previous && !this.#isUsingTool;
      crossed =
        time >= previous
          ? previous < TOOL_HIT_TIME && time >= TOOL_HIT_TIME
          : previous < TOOL_HIT_TIME || time >= TOOL_HIT_TIME;
    } else {
      const step = this.#toolUseCycle.advance(delta, this.#isUsingTool);
      crossed = step.hit;
      finished = step.finished;
    }

    if (crossed) {
      this.#toolHits++;
      this.events.dispatchEvent({ type: "toolHit", tool: this.#selectedTool.id });
    }

    if (finished) {
      this.#toolSwingActive = false;
      this.#toolUseTime = 0;
      this.#toolUseCycle.reset();
    }
  }

  #jump(): void {
    if (this.#controller.computedGrounded()) {
      this.#verticalVelocity = 5;
      this.#isJumping = true;
      AudioManager.play("jump", { volume: 0.5 });
    }
  }

  #updateFootsteps(): void {
    const state = this.#locomotionState();
    if (state === this.#footstepsState) return;
    this.#footstepsState = state;

    const rate = FOOTSTEP_RATES[state];
    if (rate === undefined) {
      this.#stopFootsteps();
    } else if (this.#footsteps === null) {
      this.#footsteps = AudioManager.play("steps", { loop: true, rate });
    } else {
      AudioManager.setRate("steps", rate, this.#footsteps);
    }
  }

  #stopFootsteps(): void {
    if (this.#footsteps === null) return;
    AudioManager.stop("steps", this.#footsteps);
    this.#footsteps = null;
  }

  #jumpFinished(): void {
    this.#isJumping = false;
    this.#verticalVelocity = 0;
  }

  #move(delta: number): void {
    const speed = this.isRunning ? this.#runSpeed : this.#walkSpeed;
    this.#verticalVelocity += PhysicsManager.GRAVITY.y * delta;
    this.#movement
      .copy(this.#direction)
      .multiplyScalar(speed * delta)
      .setY(this.#verticalVelocity * delta);

    this.#controller.computeColliderMovement(this.#collider, this.#movement);
    const corrected = this.#controller.computedMovement();
    this.#isGrounded = this.#controller.computedGrounded();
    if (this.#isGrounded) this.#jumpFinished();

    const current = this.#body.translation();
    const next = {
      x: current.x + corrected.x,
      y: current.y + corrected.y,
      z: current.z + corrected.z,
    };
    this.#body.setNextKinematicTranslation(next);
    this.object.position.set(next.x, next.y - HEIGHT / 2, next.z);
  }

  #turn(yaw: number, delta: number): void {
    this.#targetQuaternion.setFromAxisAngle(Player.#UP, yaw);
    const alpha = 1 - Math.exp(-this.#turnSpeed * delta);
    this.object.quaternion.slerp(this.#targetQuaternion, alpha);
  }

  override onDebugGuiCreate(folder: GUI): void {
    const privateParams = {
      walkSpeed: this.#walkSpeed,
      runSpeed: this.#runSpeed,
    };

    folder.add(this, "isMoving").listen().disable();
    folder.add(this, "isRunning").listen().disable();
    folder.add(this, "isJumping").listen().disable();
    folder.add(this, "state").listen().disable();
    folder.add(this, "health").listen().disable();
    folder.add(this, "selectedTool").listen().disable();
    folder.add(this, "isUsingTool").listen().disable();
    folder.add(this, "toolHits").listen().disable();
    folder.add(privateParams, "walkSpeed").onChange((value: number) => {
      this.#walkSpeed = value;
    });
    folder.add(privateParams, "runSpeed").onChange((value: number) => {
      this.#runSpeed = value;
    });
  }
}
