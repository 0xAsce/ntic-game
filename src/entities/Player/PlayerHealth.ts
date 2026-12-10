export default class PlayerHealth {
  #maximum: number;
  #current: number;

  constructor(maximum = 100) {
    if (!Number.isFinite(maximum) || maximum <= 0) {
      throw new RangeError("maximum health must be a positive finite number");
    }
    this.#maximum = maximum;
    this.#current = maximum;
  }

  get maximum(): number {
    return this.#maximum;
  }

  get current(): number {
    return this.#current;
  }

  boost(amount: number): void {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new RangeError("health boost must be a positive finite number");
    }

    this.#maximum += amount;
    this.#current += amount;
  }

  damage(amount: number): number {
    if (!Number.isFinite(amount) || amount <= 0) {
      throw new RangeError("damage must be a positive finite number");
    }

    const applied = Math.min(amount, this.#current);
    this.#current -= applied;
    return applied;
  }
}
