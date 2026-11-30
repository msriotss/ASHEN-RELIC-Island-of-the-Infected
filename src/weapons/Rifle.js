import * as THREE from 'three';
import { WEAPON_UPGRADES, UpgradeBench } from '../survival/UpgradeBench.js';

/**
 * Helix .308 Bolt Rifle: 2x/4x optical zoom scope + Shift breath-hold stabilization.
 */
export class Rifle {
  constructor() {
    this.id = 'rifle';
    this.name = 'Helix .308 Bolt Rifle';
    this.unlocked = false;
    this.ammoType = 'rifle_ammo';
    this.levels = { damage: 0, magSize: 0, reloadSpeed: 0, accuracy: 0 };
    this.mag = 8;
    this.scopeZoom = 2; // 2 or 4
    this.cooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.recalculateStats();
    this.mesh = this._createMesh();
  }

  recalculateStats() {
    const s = WEAPON_UPGRADES.rifle.stats;
    this.damage = s.damage.base + this.levels.damage * s.damage.step;
    this.maxMag = Math.round(s.magSize.base + this.levels.magSize * s.magSize.step);
    this.reloadTime = 2.25 / (1 + this.levels.reloadSpeed * 0.22);
    this.sway = 0.004 / (1 + this.levels.accuracy * 0.3);
  }

  toggleScopeZoom() {
    this.scopeZoom = this.scopeZoom === 2 ? 4 : 2;
    return this.scopeZoom;
  }

  _createMesh() {
    const group = new THREE.Group();
    const polymer = new THREE.MeshStandardMaterial({ color: '#1b2024', roughness: 0.65 });
    const metal = new THREE.MeshStandardMaterial({ color: '#394047', metalness: 0.85, roughness: 0.3 });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.68, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, 0.34);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.07, 0.42), polymer);
    const scope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.022, 0.24, 8), metal);
    scope.rotation.x = Math.PI / 2;
    scope.position.set(0, 0.095, 0.06);
    group.add(barrel, body, scope);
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

  tryFire(breathHeld) {
    if (this.reloading || this.cooldown > 0 || this.mag <= 0) return null;
    this.mag -= 1;
    this.cooldown = 1.05;
    return {
      damage: this.damage,
      spread: breathHeld ? 0.0005 : this.sway,
      piercing: UpgradeBench.isPerkUnlocked(this),
    };
  }
}
