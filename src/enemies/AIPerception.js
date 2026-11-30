import * as THREE from 'three';

const _toPlayer = new THREE.Vector3();

/**
 * Enemy AI perception: vision cone scaled by player crouch/prone/flashlight,
 * noise hearing radius, and pack alert propagation.
 */
export class AIPerception {
  static evaluate(enemy, player, dt) {
    const pPos = player.position;
    _toPlayer.subVectors(pPos, enemy.position);
    const dist = _toPlayer.length();
    if (dist > 36) {
      enemy.awareness = Math.max(0, enemy.awareness - dt * 0.35);
      return { sees: false, hears: false, dist };
    }

    // Stance stealth factor
    let stealthMult = 1.0;
    if (player.controller.stance === 'crouch') stealthMult = 0.62;
    else if (player.controller.stance === 'prone') stealthMult = 0.38;
    if (player.flashlightOn) stealthMult += 0.45;

    const sightRange = enemy.sightRange * stealthMult;
    let sees = false;
    if (dist <= sightRange) {
      const fwdX = Math.sin(enemy.yaw);
      const fwdZ = Math.cos(enemy.yaw);
      const nx = _toPlayer.x / Math.max(0.001, dist);
      const nz = _toPlayer.z / Math.max(0.001, dist);
      const dot = fwdX * nx + fwdZ * nz;
      if (dot > enemy.fovCos || dist < 3.2) {
        sees = true;
      }
    }

    const noiseRange = 18 * (player.controller.noiseLevel || 0);
    const hears = dist <= noiseRange;

    if (sees) {
      enemy.awareness = Math.min(1, enemy.awareness + dt * (dist < 8 ? 2.4 : 1.1));
      enemy.lastKnownPlayerPos.copy(pPos);
    } else if (hears) {
      enemy.awareness = Math.min(0.85, enemy.awareness + dt * 0.9);
      enemy.lastKnownPlayerPos.copy(pPos);
    } else {
      enemy.awareness = Math.max(0, enemy.awareness - dt * 0.22);
    }

    return { sees, hears, dist };
  }

  static alertNearbyPack(sourceEnemy, allEnemies, radius = 16) {
    for (const other of allEnemies) {
      if (other === sourceEnemy || other.dead) continue;
      if (other.position.distanceTo(sourceEnemy.position) <= radius) {
        other.awareness = Math.max(other.awareness, 0.9);
        other.lastKnownPlayerPos.copy(sourceEnemy.lastKnownPlayerPos);
        if (other.aiState === 'Idle' || other.aiState === 'Patrol') {
          other.aiState = 'Alert';
        }
      }
    }
  }
}
