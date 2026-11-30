import * as THREE from 'three';
import { Bow } from './Bow.js';
import { Pistol } from './Pistol.js';
import { Shotgun } from './Shotgun.js';
import { Rifle } from './Rifle.js';

const _ray = new THREE.Ray();
const _dir = new THREE.Vector3();
const _origin = new THREE.Vector3();
const _right = new THREE.Vector3();

/**
 * Manages Aria's 4 weapons, melee combat/stealth takedown, hitscan ballistics,
 * bow projectiles, and weapon socket attachment on Aria's 3D rig.
 */
export class WeaponSystem {
  constructor(scene, player, inventory, projectiles, effects, cameraCtrl, audio, eventBus) {
    this.scene = scene;
    this.player = player;
    this.inventory = inventory;
    this.projectiles = projectiles;
    this.effects = effects;
    this.cameraCtrl = cameraCtrl;
    this.audio = audio;
    this.bus = eventBus;

    this.weapons = [new Bow(), new Pistol(), new Shotgun(), new Rifle()];
    this.activeIndex = 0;
    this.meleeCooldown = 0;
    this.breathHold = false;

    this._attachWeaponMeshes();
  }

  _attachWeaponMeshes() {
    const rightHand = this.player.character.bones.rightHandSocket;
    const leftHand = this.player.character.bones.leftHandSocket;
    const back = this.player.character.bones.backSocket;

    for (let i = 0; i < this.weapons.length; i++) {
      const w = this.weapons[i];
      w.mesh.removeFromParent();
      if (i === this.activeIndex && w.unlocked) {
        if (w.id === 'bow') {
          leftHand.add(w.mesh);
          w.mesh.position.set(0, -0.02, 0.04);
          w.mesh.rotation.set(0, 0, 0);
        } else {
          rightHand.add(w.mesh);
          w.mesh.position.set(0, -0.03, 0.06);
          w.mesh.rotation.set(0, 0, 0);
        }
        w.mesh.visible = true;
      } else if (w.unlocked) {
        back.add(w.mesh);
        w.mesh.position.set(i === 0 ? 0.06 : -0.06, 0, 0);
        w.mesh.rotation.set(0, 0, i === 0 ? 0.45 : -0.45);
        w.mesh.visible = true;
      } else {
        w.mesh.visible = false;
      }
    }
  }

  getActiveWeapon() {
    return this.weapons[this.activeIndex];
  }

  getById(id) {
    return this.weapons.find((w) => w.id === id);
  }

  unlockWeapon(id) {
    const idx = this.weapons.findIndex((w) => w.id === id);
    if (idx === -1) return;
    this.weapons[idx].unlocked = true;
    this.equip(idx);
    this.bus.emit('weaponUnlocked', this.weapons[idx]);
    this.bus.emit('toast', `Acquired ${this.weapons[idx].name}`);
  }

  equip(index) {
    if (index < 0 || index >= this.weapons.length) return false;
    if (!this.weapons[index].unlocked) return false;
    this.activeIndex = index;
    this._attachWeaponMeshes();
    this.bus.emit('weaponChanged', this.weapons[index]);
    return true;
  }

  getAmmoInfo() {
    const w = this.getActiveWeapon();
    if (!w) return { mag: 0, maxMag: 0, reserve: 0 };
    if (w.id === 'bow') {
      return {
        mag: this.inventory.countItem(w.ammoType),
        maxMag: 0,
        reserve: this.inventory.countItem(w.ammoType === 'arrows' ? 'fire_arrows' : 'arrows'),
        ammoLabel: w.ammoType === 'fire_arrows' ? 'FIRE ARROWS' : 'ARROWS',
      };
    }
    return {
      mag: w.mag,
      maxMag: w.maxMag,
      reserve: this.inventory.countItem(w.ammoType),
      reloading: w.reloading,
    };
  }

  update(dt, input, enemies, world) {
    if (this.meleeCooldown > 0) this.meleeCooldown -= dt;

    if (input.wasPressed('weapon1')) this.equip(0);
    if (input.wasPressed('weapon2')) this.equip(1);
    if (input.wasPressed('weapon3')) this.equip(2);
    if (input.wasPressed('weapon4')) this.equip(3);

    if (input.wasRawPressed('KeyB')) {
      const bow = this.getById('bow');
      if (this.getActiveWeapon().id === 'bow') {
        const mode = bow.toggleFireArrows();
        this.bus.emit('toast', mode === 'fire_arrows' ? 'Equipped Fire Arrows' : 'Equipped Standard Arrows');
      }
    }

    const active = this.getActiveWeapon();
    const aiming = input.isMouseDown(2) && !this.player.climb.isClimbing && !this.player.parkour.isSwinging;
    this.player.isAiming = aiming;

    // Rifle scope scroll zoom & breath-hold
    if (aiming && active.id === 'rifle') {
      const wheel = input.consumeWheel();
      if (wheel !== 0) {
        const z = active.toggleScopeZoom();
        this.bus.emit('toast', `Scope Zoom: ${z}x`);
      }
      this.breathHold = input.isDown('sprint') && this.player.stamina.canUse(5);
      if (this.breathHold) this.player.stamina.consume(12 * dt);
    } else {
      this.breathHold = false;
      input.consumeWheel();
    }

    // Reload
    if (input.wasPressed('reload') && active.startReload) {
      if (active.startReload(this.inventory)) {
        this.audio?.sfx?.playReload();
      }
    }

    // Melee / Stealth Takedown
    if (input.wasPressed('melee') && this.meleeCooldown <= 0) {
      this._performMelee(enemies);
    }

    // Weapon update & firing
    if (active.id === 'bow') {
      const shot = active.update(dt, aiming, input.isMouseDown(0), this.inventory);
      if (shot?.fired) {
        this.cameraCtrl.getAimRay(_ray);
        const spawnOrigin = this.player.position.clone().add(new THREE.Vector3(0, 1.45, 0));
        this.projectiles.spawnArrow({
          origin: spawnOrigin,
          direction: _ray.direction,
          speed: shot.speed,
          damage: shot.damage,
          isFire: shot.isFire,
          piercing: shot.piercing,
        });
        this.audio?.sfx?.playBowTwang();
        this.cameraCtrl.addShake(0.18);
      }
    } else {
      active.update(dt, this.inventory);
      const fireInput = active.id === 'pistol' || active.id === 'shotgun' || active.id === 'rifle'
        ? input.wasMousePressed(0)
        : input.isMouseDown(0);

      if (aiming && fireInput) {
        if (active.mag <= 0 && !active.reloading) {
          if (active.startReload(this.inventory)) this.audio?.sfx?.playReload();
        } else {
          const shot = active.tryFire(this.breathHold);
          if (shot) {
            this._fireBallistic(active, shot, enemies, world);
          }
        }
      }
    }
  }

  _fireBallistic(weapon, shot, enemies, world) {
    this.audio?.sfx?.playGunshot(weapon.id);
    this.cameraCtrl.addShake(weapon.id === 'shotgun' ? 0.55 : weapon.id === 'rifle' ? 0.45 : 0.25);

    this.cameraCtrl.getAimRay(_ray);
    const muzzle = this.player.position.clone().add(new THREE.Vector3(0, 1.42, 0)).addScaledVector(_ray.direction, 0.7);
    this.effects.spawnMuzzleFlash(muzzle);

    _right.set(Math.cos(this.player.yaw), 0, -Math.sin(this.player.yaw));
    this.projectiles.spawnCasing(muzzle, _right);

    // Noise alerts nearby enemies
    this.player.controller.noiseLevel = 1.5;

    const pellets = shot.pellets || 1;
    const hitscanRay = new THREE.Raycaster();
    hitscanRay.far = weapon.id === 'shotgun' ? 28 : 115;

    for (let i = 0; i < pellets; i++) {
      _dir.copy(_ray.direction);
      _dir.x += (Math.random() - 0.5) * shot.spread;
      _dir.y += (Math.random() - 0.5) * shot.spread;
      _dir.z += (Math.random() - 0.5) * shot.spread;
      _dir.normalize();

      _origin.copy(_ray.origin);
      let closestDist = hitscanRay.far;
      let hitEnemy = null;
      let hitZone = 'body';
      let hitPoint = _origin.clone().addScaledVector(_dir, 60);

      // Check enemy hitboxes
      for (const enemy of enemies) {
        if (enemy.dead) continue;
        const hit = enemy.raycastHit(_origin, _dir, closestDist);
        if (hit && hit.dist < closestDist) {
          closestDist = hit.dist;
          hitEnemy = enemy;
          hitZone = hit.zone;
          hitPoint = hit.point;
        }
      }

      // Check world geometry closer than enemy
      if (world?.raycastTargets?.length) {
        hitscanRay.set(_origin, _dir);
        hitscanRay.far = closestDist;
        const worldHits = hitscanRay.intersectObjects(world.raycastTargets, false);
        if (worldHits.length > 0 && worldHits[0].distance < closestDist) {
          closestDist = worldHits[0].distance;
          hitEnemy = null;
          hitPoint = worldHits[0].point;
          this.effects.spawnBurst(hitPoint, 'spark', 6, 4.2);
          this.audio?.sfx?.playImpact('stone');
        }
      }

      if (hitEnemy) {
        const mult = hitZone === 'head' ? 2.2 * (shot.headshotBonus || 1) : hitZone === 'core' ? 2.1 : 1.0;
        hitEnemy.takeDamage(shot.damage * mult, hitZone, false, shot.heavyStagger);
        this.effects.spawnBurst(hitPoint, hitEnemy.isMutated ? 'spore' : 'blood', 10, 4.5);
        this.audio?.sfx?.playImpact('flesh');
        if (hitZone === 'head') this.cameraCtrl.triggerHitStop(0.045);
      }

      this.effects.spawnTracer(muzzle, hitPoint);
    }
  }

  _performMelee(enemies) {
    this.meleeCooldown = 0.55;
    this.player.anim.triggerMelee();
    this.player.stamina.consume(8);
    this.audio?.sfx?.playMelee();

    const pPos = this.player.position;
    for (const enemy of enemies) {
      if (enemy.dead) continue;
      const d = pPos.distanceTo(enemy.position);
      if (d < 2.3) {
        // Check stealth backstab
        const isUnaware = enemy.aiState === 'Idle' || enemy.aiState === 'Patrol' || enemy.aiState === 'Investigate';
        if (isUnaware) {
          enemy.takeDamage(999, 'head', false, true);
          this.cameraCtrl.triggerHitStop(0.08);
          this.bus.emit('toast', 'Stealth Takedown!');
        } else {
          enemy.takeDamage(32, 'body', false, true);
          this.cameraCtrl.triggerHitStop(0.04);
        }
        this.effects.spawnBurst(enemy.position.clone().add(new THREE.Vector3(0, 1.0, 0)), enemy.isMutated ? 'spore' : 'blood', 10, 4.2);
        this.audio?.sfx?.playImpact('flesh');
        break;
      }
    }
  }

  serialize() {
    return {
      activeIndex: this.activeIndex,
      weapons: this.weapons.map((w) => ({
        id: w.id,
        unlocked: w.unlocked,
        mag: w.mag ?? 0,
        ammoType: w.ammoType,
        levels: { ...w.levels },
      })),
    };
  }

  deserialize(data) {
    if (!data) return;
    if (Array.isArray(data.weapons)) {
      data.weapons.forEach((saved) => {
        const w = this.getById(saved.id);
        if (!w) return;
        w.unlocked = Boolean(saved.unlocked);
        if (typeof saved.mag === 'number') w.mag = saved.mag;
        if (saved.ammoType) w.ammoType = saved.ammoType;
        if (saved.levels) w.levels = { ...w.levels, ...saved.levels };
        w.recalculateStats();
      });
    }
    this.activeIndex = data.activeIndex ?? 0;
    this._attachWeaponMeshes();
  }
}
