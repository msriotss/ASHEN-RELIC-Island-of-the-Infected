import * as THREE from 'three';
import { AIPerception } from './AIPerception.js';

const _raySphereCenter = new THREE.Vector3();

/**
 * Base Enemy FSM with hitbox zones (head/core/body), stagger, fire DoT,
 * loot drops, and world-grounded navigation.
 */
export class EnemyBase {
  constructor(scene, options) {
    this.scene = scene;
    this.type = options.type || 'infected_wolf';
    this.name = options.name || 'Hostile';
    this.isMutated = options.isMutated ?? true;
    this.maxHp = options.maxHp || 80;
    this.hp = this.maxHp;
    this.speed = options.speed || 4.0;
    this.attackDamage = options.attackDamage || 16;
    this.attackRange = options.attackRange || 1.9;
    this.sightRange = options.sightRange || 19;
    this.fovCos = options.fovCos ?? 0.35;
    this.headHeight = options.headHeight ?? 1.45;
    this.bodyRadius = options.bodyRadius ?? 0.52;
    this.dropTable = options.dropTable || ['green_herb', 'arrows'];

    this.root = new THREE.Group();
    this.root.position.copy(options.position);
    scene.add(this.root);

    this.homePos = options.position.clone();
    this.patrolTarget = options.position.clone().add(new THREE.Vector3(3, 0, 2));
    this.lastKnownPlayerPos = options.position.clone();
    this.yaw = Math.random() * Math.PI * 2;
    this.aiState = 'Patrol'; // Idle, Patrol, Investigate, Alert, Chase, Attack, Stagger, Dead
    this.awareness = 0;
    this.attackCooldown = 0;
    this.staggerTimer = 0;
    this.burnTimer = 0;
    this.dead = false;
    this.deadTimer = 0;
    this.animTime = Math.random() * 10;
    this.hasAlertedPack = false;
    this.onDeathCallback = null;
  }

  get position() {
    return this.root.position;
  }

  raycastHit(origin, dir, maxDist) {
    // Check head sphere first, then core, then body sphere
    const checks = [
      { zone: 'head', yOff: this.headHeight, rad: 0.24 },
      { zone: 'core', yOff: this.headHeight * 0.65, rad: 0.24 },
      { zone: 'body', yOff: this.headHeight * 0.55, rad: this.bodyRadius },
    ];
    for (const c of checks) {
      _raySphereCenter.set(this.position.x, this.position.y + c.yOff, this.position.z);
      const ocX = _raySphereCenter.x - origin.x;
      const ocY = _raySphereCenter.y - origin.y;
      const ocZ = _raySphereCenter.z - origin.z;
      const proj = ocX * dir.x + ocY * dir.y + ocZ * dir.z;
      if (proj < 0 || proj > maxDist) continue;
      const dSq = ocX * ocX + ocY * ocY + ocZ * ocZ - proj * proj;
      if (dSq <= c.rad * c.rad) {
        const hitDist = Math.max(0.1, proj - Math.sqrt(Math.max(0, c.rad * c.rad - dSq)));
        return {
          zone: c.zone,
          dist: hitDist,
          point: origin.clone().addScaledVector(dir, hitDist),
        };
      }
    }
    return null;
  }

  checkArrowHit(arrowPos, prevPos) {
    const mid = arrowPos.clone().lerp(prevPos, 0.5);
    for (const p of [arrowPos, mid]) {
      const dx = p.x - this.position.x;
      const dz = p.z - this.position.z;
      const horiz = Math.hypot(dx, dz);
      if (horiz < 0.34 && Math.abs(p.y - (this.position.y + this.headHeight)) < 0.3) {
        return { zone: 'head' };
      }
      if (horiz < this.bodyRadius + 0.12 && p.y >= this.position.y && p.y <= this.position.y + this.headHeight + 0.2) {
        return { zone: 'body' };
      }
    }
    return null;
  }

  takeDamage(amount, zone = 'body', ignite = false, heavyStagger = false) {
    if (this.dead) return;
    this.hp = Math.max(0, this.hp - amount);
    this.awareness = 1.0;
    if (ignite) this.burnTimer = 4.5;
    if (heavyStagger || zone === 'head' || zone === 'core') {
      this.staggerTimer = 0.45;
      this.aiState = 'Stagger';
    } else if (this.aiState === 'Idle' || this.aiState === 'Patrol') {
      this.aiState = 'Alert';
    }

    if (this.hp <= 0) {
      this.die();
    }
  }

  die() {
    if (this.dead) return;
    this.dead = true;
    this.aiState = 'Dead';
    this.deadTimer = 0;
    this.onDeathCallback?.(this);
  }

  update(dt, player, world, allEnemies, audio, effects, difficultyMult = 1.0) {
    if (this.dead) {
      this.deadTimer += dt;
      this.root.rotation.x = THREE.MathUtils.lerp(this.root.rotation.x, Math.PI * 0.46, 8 * dt);
      return;
    }

    this.animTime += dt;
    if (this.attackCooldown > 0) this.attackCooldown -= dt;

    // Fire DoT
    if (this.burnTimer > 0) {
      this.burnTimer -= dt;
      this.hp -= 14 * dt;
      if (Math.random() < 0.35) {
        effects?.spawnBurst(this.position.clone().add(new THREE.Vector3(0, 0.9, 0)), 'fire', 1, 1.8);
      }
      if (this.hp <= 0) {
        this.die();
        return;
      }
    }

    if (this.staggerTimer > 0) {
      this.staggerTimer -= dt;
      if (this.staggerTimer <= 0) this.aiState = 'Chase';
      return;
    }

    const perc = AIPerception.evaluate(this, player, dt);

    if (this.awareness >= 0.85) {
      this.aiState = perc.dist <= this.attackRange ? 'Attack' : 'Chase';
      if (!this.hasAlertedPack) {
        this.hasAlertedPack = true;
        AIPerception.alertNearbyPack(this, allEnemies, 15);
        audio?.sfx?.playCreatureGrowl(this.type === 'infected_wolf' ? 'wolf' : 'mutant');
      }
    } else if (this.awareness >= 0.35) {
      this.aiState = 'Investigate';
    } else {
      this.aiState = 'Patrol';
      this.hasAlertedPack = false;
    }

    let moveTarget = null;
    let moveSpeed = this.speed;

    if (this.aiState === 'Patrol') {
      moveSpeed = this.speed * 0.42;
      if (this.position.distanceTo(this.patrolTarget) < 1.2) {
        const angle = Math.random() * Math.PI * 2;
        this.patrolTarget.set(
          this.homePos.x + Math.cos(angle) * 6,
          this.homePos.y,
          this.homePos.z + Math.sin(angle) * 6
        );
      }
      moveTarget = this.patrolTarget;
    } else if (this.aiState === 'Investigate') {
      moveSpeed = this.speed * 0.65;
      moveTarget = this.lastKnownPlayerPos;
    } else if (this.aiState === 'Chase' || this.aiState === 'Alert') {
      moveTarget = perc.sees ? player.position : this.lastKnownPlayerPos;
    } else if (this.aiState === 'Attack') {
      this._faceTowards(player.position, dt);
      if (this.attackCooldown <= 0) {
        this.performAttack(player, audio, effects, difficultyMult);
      }
    }

    if (moveTarget && this.aiState !== 'Attack') {
      this._moveTowards(moveTarget, moveSpeed, dt, world);
    }

    // Clamp to terrain
    if (world) {
      this.position.y = world.getHeightAt(this.position.x, this.position.z);
    }
    this.root.rotation.y = this.yaw;
    this.updateAnimation(dt);
  }

  _faceTowards(target, dt) {
    const dx = target.x - this.position.x;
    const dz = target.z - this.position.z;
    const desired = Math.atan2(dx, dz);
    const diff = Math.atan2(Math.sin(desired - this.yaw), Math.cos(desired - this.yaw));
    this.yaw += diff * (1 - Math.exp(-10 * dt));
  }

  _moveTowards(target, speed, dt, world) {
    const dx = target.x - this.position.x;
    const dz = target.z - this.position.z;
    const dist = Math.hypot(dx, dz);
    if (dist < 0.25) return;
    this._faceTowards(target, dt);
    this.position.x += (dx / dist) * speed * dt;
    this.position.z += (dz / dist) * speed * dt;

    if (world?.colliders) {
      for (const box of world.colliders) {
        if (box.disabled) continue;
        if (this.position.y + 1.4 < box.minY || this.position.y > box.maxY) continue;
        const cx = THREE.MathUtils.clamp(this.position.x, box.minX, box.maxX);
        const cz = THREE.MathUtils.clamp(this.position.z, box.minZ, box.maxZ);
        const px = this.position.x - cx;
        const pz = this.position.z - cz;
        const dSq = px * px + pz * pz;
        if (dSq < this.bodyRadius * this.bodyRadius) {
          const d = Math.max(0.001, Math.sqrt(dSq));
          const push = this.bodyRadius - d;
          this.position.x += (px / d) * push;
          this.position.z += (pz / d) * push;
        }
      }
    }
  }

  performAttack(player, audio, _effects, difficultyMult) {
    this.attackCooldown = 1.25;
    if (this.position.distanceTo(player.position) <= this.attackRange + 0.5) {
      player.takeDamage(this.attackDamage * difficultyMult, this.type);
      audio?.sfx?.playImpact('flesh');
    }
  }

  updateAnimation(_dt) {}
}
