/**
 * Stand-in for the ToolUse animation clip when the player model has no skeleton:
 * `advance()` accumulates a fixed swing period and reports whether the hit moment was
 * crossed in this step. While the tool is held, it loops; after release, it completes
 * the current swing and reports when the animation can stop.
 */
export interface ToolUseStep {
  readonly hit: boolean;
  readonly finished: boolean;
}

export default class ToolUseCycle {
  readonly #duration: number;
  readonly #hitTime: number;
  #time = 0;
  #previous = 0;

  constructor(duration: number, hitTime: number) {
    if (duration <= 0) throw new RangeError("duration must be positive");
    if (hitTime < 0 || hitTime >= duration) {
      throw new RangeError("hitTime must be within [0, duration)");
    }
    this.#duration = duration;
    this.#hitTime = hitTime;
  }

  /** Seconds elapsed in the current swing, in `[0, duration)` */
  get time(): number {
    return this.#time;
  }

  reset(): void {
    this.#time = 0;
    this.#previous = 0;
  }

  /**
   * Advances the swing, looping while held and completing the current swing after release.
   */
  advance(delta: number, repeating = true): ToolUseStep {
    this.#previous = this.#time;
    const nextTime = this.#time + delta;

    if (!repeating) {
      const hit = this.#previous < this.#hitTime && nextTime >= this.#hitTime;
      const finished = nextTime >= this.#duration;
      this.#time = finished ? 0 : nextTime;
      return { hit, finished };
    }

    this.#time = nextTime;
    // Wrap by subtraction: delta can exceed the duration after a frame drop, and a
    // whole-period step would otherwise hide the wrap (time would equal previous)
    let wrapped = false;
    while (this.#time >= this.#duration) {
      this.#time -= this.#duration;
      wrapped = true;
    }

    const time = this.#time;
    const previous = this.#previous;
    // The step covers the phases [previous, duration) and, when wrapped, [0, time)
    const hit = wrapped
      ? previous < this.#hitTime || time >= this.#hitTime
      : previous < this.#hitTime && time >= this.#hitTime;
    return { hit, finished: false };
  }
}
