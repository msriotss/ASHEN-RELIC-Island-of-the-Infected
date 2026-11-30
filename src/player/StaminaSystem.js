/**
 * Stamina management for sprinting, climbing, jumping, melee, and breath-hold sniping.
 */
export class StaminaSystem {
  constructor(max = 100) {
    this.max = max;
    this.current = max;
    this.exhausted = false;
    this.regenDelay = 0;
  }

  consume(amount) {
    this.current = Math.max(0, this.current - amount);
    this.regenDelay = 0.85;
    if (this.current <= 0.5) {
      this.exhausted = true;
    }
  }

  canUse(minAmount = 1) {
    return !this.exhausted && this.current >= minAmount;
  }

  restore(amount) {
    this.current = Math.min(this.max, this.current + amount);
    if (this.current >= 22) {
      this.exhausted = false;
    }
  }

  update(dt, draining) {
    if (draining) {
      this.regenDelay = 0.85;
      return;
    }
    if (this.regenDelay > 0) {
      this.regenDelay -= dt;
      return;
    }
    const rate = this.exhausted ? 16 : 24;
    this.current = Math.min(this.max, this.current + rate * dt);
    if (this.exhausted && this.current >= 25) {
      this.exhausted = false;
    }
  }
}
