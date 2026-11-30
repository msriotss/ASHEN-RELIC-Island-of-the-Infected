import * as THREE from 'three';
import { WEAPON_UPGRADES, UpgradeBench } from '../survival/UpgradeBench.js';

/**
 * M12 Trench Shotgun: 8-pellet heavy close-quarters spreader with high stagger.
 */
export class Shotgun {
  constructor() {
    this.id = 'shotgun';
    this.name = 'M12 Trench Shotgun';
    this.unlocked = false;
    this.ammoType = 'shotgun_ammo';
    this.levels = { damage: 0, magSize: 0, reloadSpeed: 0, accuracy: 0 };
    this.mag = 6;
    this.pellets = 8;
    this.cooldown = 0;
    this.reloading = false;
    this.reloadTimer = 0;
    this.recalculateStats();
    this.mesh = this._createMesh();
  }

  recalculateStats() {
    const s = WEAPON_UPGRADES.shotgun.stats;
    this.damage = s.damage.base + this.levels.damage * s.damage.step;
    this.maxMag = Math.round(s.magSize.base + this.levels.magSize * s.magSize.step);
    this.reloadTime = 2.05 / (1 + this.levels.reloadSpeed * 0.2);
    this.spread = 0.085 / (1 + this.levels.accuracy * 0.25);
  }

  _createMesh() {
    const group = new THREE.Group();
    const metal = new THREE.MeshStandardMaterial({ color: '#2b3036', metalness: 0.85, roughness: 0.35 });
    const wood = new THREE.MeshStandardMaterial({ color: '#4f3624', roughness: 0.72 });
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.58, 8), metal);
    barrel.rotation.x = Math.PI / 2;
    barrel.position.set(0, 0.04, 0.26);
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.075, 0.22), metal);
    body.position.set(0, 0.02, 0);
    const stock = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.26), wood);
    stock.position.set(0, -0.01, -0.2);
    stock.rotation.x = 0.14;
    group.add(barrel, body, stock);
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
    this.cooldown = 0.78;
    return {
      damage: this.damage,
      pellets: this.pellets,
      spread: this.spread,
      heavyStagger: UpgradeBench.isPerkUnlocked(this),
    };
  }
}
