import * as THREE from 'three';

/**
 * Climbing & Ledge system: handles yellow-painted cliff ledges, vines, and ladders.
 * Allows precise horizontal shimmy, vertical scaling, and top-out mantling.
 */
export class ClimbSystem {
  constructor() {
    this.isClimbing = false;
    this.activeSurface = null;
    this.progressY = 0;
    this.offsetX = 0;
    this.cooldown = 0;
  }

  tryGrab(pos, climbables, velocityY) {
    if (this.cooldown > 0 || this.isClimbing) return false;
    if (velocityY > 4.5) return false;

    for (const surf of climbables) {
      const dx = pos.x - surf.x;
      const dz = pos.z - surf.z;
      const localRight = dx * Math.cos(surf.yaw) - dz * Math.sin(surf.yaw);
      const localForward = dx * Math.sin(surf.yaw) + dz * Math.cos(surf.yaw);

      if (
        Math.abs(localRight) <= surf.width * 0.52 &&
        Math.abs(localForward) <= 1.35 &&
        pos.y >= surf.bottomY - 0.6 &&
        pos.y <= surf.topY - 0.25
      ) {
        this.isClimbing = true;
        this.activeSurface = surf;
        this.offsetX = THREE.MathUtils.clamp(localRight, -surf.width * 0.45, surf.width * 0.45);
        this.progressY = THREE.MathUtils.clamp(pos.y, surf.bottomY, surf.topY - 0.4);
        return true;
      }
    }
    return false;
  }

  release() {
    this.isClimbing = false;
    this.activeSurface = null;
    this.cooldown = 0.45;
  }

  update(dt, moveVec, jumpPressed, crouchPressed, stamina) {
    if (this.cooldown > 0) this.cooldown -= dt;
    if (!this.isClimbing || !this.activeSurface) return null;

    const surf = this.activeSurface;
    if (crouchPressed) {
      this.release();
      return { action: 'drop' };
    }

    const moving = Math.abs(moveVec.x) > 0.1 || Math.abs(moveVec.y) > 0.1;
    if (moving) {
      stamina.consume(8 * dt);
      if (stamina.exhausted) {
        this.release();
        return { action: 'drop' };
      }
    }

    this.offsetX = THREE.MathUtils.clamp(
      this.offsetX + moveVec.x * 2.3 * dt,
      -surf.width * 0.46,
      surf.width * 0.46
    );
    this.progressY += moveVec.y * 2.8 * dt;

    // Top-out mantle onto ledge
    if (this.progressY >= surf.topY - 0.32 || (jumpPressed && moveVec.y >= -0.1 && this.progressY >= surf.topY - 1.5)) {
      const exitPos = new THREE.Vector3(
        surf.x + Math.cos(surf.yaw) * this.offsetX - Math.sin(surf.yaw) * 0.85,
        surf.topY + 0.05,
        surf.z - Math.sin(surf.yaw) * this.offsetX - Math.cos(surf.yaw) * 0.85
      );
      this.release();
      return { action: 'mantle', position: exitPos };
    }

    if (this.progressY < surf.bottomY - 0.25) {
      this.release();
      return { action: 'drop' };
    }

    const pos = new THREE.Vector3(
      surf.x + Math.cos(surf.yaw) * this.offsetX + Math.sin(surf.yaw) * 0.55,
      this.progressY,
      surf.z - Math.sin(surf.yaw) * this.offsetX + Math.cos(surf.yaw) * 0.55
    );

    return {
      action: 'hold',
      position: pos,
      yaw: surf.yaw + Math.PI,
      moving,
    };
  }
}
