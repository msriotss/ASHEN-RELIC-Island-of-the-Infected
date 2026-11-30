import * as THREE from 'three';
import { WEAPON_UPGRADES, UpgradeBench } from '../survival/UpgradeBench.js';

/**
 * 9mm Tactical Pistol: reliable semi-auto sidearm found in Chapter 1 Dig Camp.
 */
export class Pistol {
  constructor() {
    this.id = 'pistol';
    this.name = '9mm Tactical Pistol';
    this.unlocked = false;
    this.ammoType = 'pistol_ammo';
    this.levels = { damage: 0, magSize: 0, reloadSpeed: 0, accuracy: 0 };
    this.mag = 12;
    this.cooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.recalculateStats();
    this.mesh = this._createMesh();
  }

  recalculateStats() {
    const s = WEAPON_UPGRADES.pistol.stats;
    this.damage = s.damage.base + this.levels.damage * s.damage.step;
    this.maxMag = Math.round(s.magSize.base + this.levels.magSize * s.magSize.step);
    this.reloadTime = 1.45 / (1 + this.levels.reloadSpeed * 0.22);
    this.spread = 0.018 / (1 + this.levels.accuracy * 0.25);
  }

  _createMesh() {
    const group = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: '#22262b', metalness: 0.82, roughness: 0.3 });
    const gripMat = new THREE.MeshStandardMaterial({ color: '#17191c', roughness: 0.85 });
    const slide = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.042, 0.22), metal);
    slide.position.set(0, 0.04, 0.05);
    const grip = new THREE.Mesh(new THREE.BoxGeometry(0.028, 0.11, 0.045), gripMat);
    grip.position.set(0, -0.02, -0.02);
    grip.rotation.x = 0.2;
    group.add(slide, grip);
    return group;
  }

  startReload(inventory) {
    if (this.reloading || this.mag >= this.maxMag) return false;
    if (inventory.countItem(this.ammoType) <= 0) return false;
    this.reloading = true;
    this.reloadTimer = this.reloadTime;
    return true;
  }

  update(dt, inventory) {
    if (this.cooldown > 0) this.cooldown -= dt;
    if (this.reloading) {
      this.reloadTimer -= dt;
      if (this.reloadTimer <= 0) {
        this.reloading = false;
        const needed = this.maxMag - this.mag;
        const avail = inventory.countItem(this.ammoType);
        const take = Math.min(needed, avail);
        if (take > 0 && inventory.consumeItem(this.ammoType, take)) {
          this.mag += take;
        }
      }
    }
  }

  tryFire() {
    if (this.reloading || this.cooldown > 0 || this.mag <= 0) return null;
    this.mag -= 1;
    this.cooldown = 0.21;
    return {
      damage: this.damage,
      spread: this.spread,
      headshotBonus: UpgradeBench.isPerkUnlocked(this) ? 1.35 : 1.0,
    };
  }
}
