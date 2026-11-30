import * as THREE from 'three';

/**
 * Parkour mechanics: sprint slide, waist-high obstacle vault, narrow balance beams,
 * and rope swings across the flooded river gorge.
 */
export class ParkourSystem {
  constructor() {
    this.isSwinging = false;
    this.activeRope = null;
    this.swingAngle = 0;
    this.swingVel = 0;
    this.ropeCooldown = 0;

    this.isSliding = false;
    this.slideTimer = 0;
    this.slideDir = new THREE.Vector3();

    this.onBeam = false;
  }

  startSlide(dir) {
    if (this.isSliding) return false;
    this.isSliding = true;
    this.slideTimer = 0.58;
    this.slideDir.copy(dir).normalize();
    return true;
  }

  tryGrabRope(pos, ropes) {
    if (this.ropeCooldown > 0 || this.isSwinging) return false;
    for (const rope of ropes) {
      const distXZ = Math.hypot(pos.x - rope.anchor.x, pos.z - rope.anchor.z);
      if (distXZ < 2.2 && Math.abs(pos.y - (rope.anchor.y - rope.length)) < 2.4) {
        this.isSwinging = true;
        this.activeRope = rope;
        this.swingAngle = -0.55;
        this.swingVel = 2.4;
        return true;
      }
    }
    return false;
  }

  updateRope(dt, moveY, jumpPressed) {
    if (this.ropeCooldown > 0) this.ropeCooldown -= dt;
    if (!this.isSwinging || !this.activeRope) return null;

    const r = this.activeRope;
    // Pendulum physics
    const gravityTorque = -Math.sin(this.swingAngle) * 6.5;
    const pump = moveY * 4.2;
    this.swingVel += (gravityTorque + pump) * dt;
    this.swingVel *= 0.992;
    this.swingAngle = THREE.MathUtils.clamp(this.swingAngle + this.swingVel * dt, -1.05, 1.05);

    const forwardDir = r.dir; // unit Vector3 along swing plane
    const offsetHoriz = Math.sin(this.swingAngle) * r.length;
    const offsetY = -Math.cos(this.swingAngle) * r.length;
    const pos = new THREE.Vector3(
      r.anchor.x + forwardDir.x * offsetHoriz,
      r.anchor.y + offsetY - 0.9,
      r.anchor.z + forwardDir.z * offsetHoriz
    );

    if (jumpPressed) {
      const launchVel = new THREE.Vector3(
        forwardDir.x * Math.max(5.5, this.swingVel * 3.8),
        6.8,
        forwardDir.z * Math.max(5.5, this.swingVel * 3.8)
      );
      this.isSwinging = false;
      this.activeRope = null;
      this.ropeCooldown = 0.7;
      return { action: 'launch', velocity: launchVel, position: pos };
    }

    return {
      action: 'swing',
      position: pos,
      yaw: Math.atan2(forwardDir.x, forwardDir.z),
    };
  }

  checkBeam(pos, beams) {
    this.onBeam = false;
    for (const b of beams) {
      const abx = b.end.x - b.start.x;
      const abz = b.end.z - b.start.z;
      const lenSq = abx * abx + abz * abz;
      if (lenSq < 0.01) continue;
      const t = THREE.MathUtils.clamp(((pos.x - b.start.x) * abx + (pos.z - b.start.z) * abz) / lenSq, 0, 1);
      const cx = b.start.x + abx * t;
      const cz = b.start.z + abz * t;
      const dist = Math.hypot(pos.x - cx, pos.z - cz);
      if (dist <= b.width * 0.65 && Math.abs(pos.y - b.y) < 0.75) {
        this.onBeam = true;
        return b.y;
      }
    }
    return null;
  }

  tryVault(pos, yaw, vaultables) {
    const fwdX = Math.sin(yaw);
    const fwdZ = Math.cos(yaw);
    for (const v of vaultables) {
      const dx = v.x - pos.x;
      const dz = v.z - pos.z;
      const dist = Math.hypot(dx, dz);
      if (dist < v.radius + 0.85 && Math.abs(pos.y - v.baseY) < 0.6) {
        const dot = (dx * fwdX + dz * fwdZ) / Math.max(0.01, dist);
        if (dot > 0.45) {
          return new THREE.Vector3(
            pos.x + fwdX * (v.radius * 2 + 0.9),
            v.topY + 0.08,
            pos.z + fwdZ * (v.radius * 2 + 0.9)
          );
        }
      }
    }
    return null;
  }

  updateSlide(dt) {
    if (!this.isSliding) return false;
    this.slideTimer -= dt;
    if (this.slideTimer <= 0) {
      this.isSliding = false;
      return false;
    }
    return true;
  }
}
