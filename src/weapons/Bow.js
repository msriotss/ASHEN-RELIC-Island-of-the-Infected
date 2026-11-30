import * as THREE from 'three';
import { WEAPON_UPGRADES, UpgradeBench } from '../survival/UpgradeBench.js';

/**
 * Compound Recurve Bow: silent draw-to-charge mechanics, Normal & Fire arrows.
 */
export class Bow {
  constructor() {
    this.id = 'bow';
    this.name = 'Compound Recurve Bow';
    this.unlocked = true;
    this.ammoType = 'arrows'; // or 'fire_arrows'
    this.levels = { damage: 0, magSize: 0, reloadSpeed: 0, accuracy: 0 };
    this.drawProgress = 0;
    this.isDrawing = false;
    this.cooldown = 0;
    this.recalculateStats();
    this.mesh = this._createMesh();
  }

  recalculateStats() {
    const s = WEAPON_UPGRADES.bow.stats;
    this.damage = s.damage.base + this.levels.damage * s.damage.step;
    this.drawSpeed = 1.25 + this.levels.reloadSpeed * 0.25;
    this.stability = 1 + this.levels.accuracy * 0.25;
  }

  toggleFireArrows() {
    this.ammoType = this.ammoType === 'arrows' ? 'fire_arrows' : 'arrows';
    return this.ammoType;
  }

  _createMesh() {
    const group = new THREE.Group();
    const wood = new THREE.MeshStandardMaterial({ color: '#3b2c1e', roughness: 0.65 });
    const metal = new THREE.MeshStandardMaterial({ color: '#24292d', metalness: 0.75, roughness: 0.35 });
    const limb = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.016, 6, 18, Math.PI * 1.1), wood);
    limb.rotation.z = -Math.PI * 0.55;
    group.add(limb);

    const riser = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.28, 0.04), metal);
    group.add(riser);

    const stringGeo = new THREE.CylinderGeometry(0.002, 0.002, 0.82, 4);
    const stringMesh = new THREE.Mesh(stringGeo, new THREE.MeshBasicMaterial({ color: '#c4bcae' }));
    stringMesh.position.z = -0.18;
    group.add(stringMesh);

    return group;
  }

  update(dt, aiming, fireHeld, inventory) {
    if (this.cooldown > 0) this.cooldown -= dt;
    const ammoCount = inventory.countItem(this.ammoType);
    if (aiming && fireHeld && this.cooldown <= 0 && ammoCount > 0) {
      this.isDrawing = true;
      this.drawProgress = Math.min(1, this.drawProgress + this.drawSpeed * dt);
    } else if (this.isDrawing && !fireHeld) {
      // Release shot
      const power = Math.max(0.35, this.drawProgress);
      this.isDrawing = false;
      this.drawProgress = 0;
      if (inventory.consumeItem(this.ammoType, 1)) {
        this.cooldown = 0.32;
        return {
          fired: true,
          damage: this.damage * power,
          speed: 26 + 24 * power,
          isFire: this.ammoType === 'fire_arrows',
          piercing: UpgradeBench.isPerkUnlocked(this) && power > 0.92,
        };
      }
    } else if (!aiming) {
      this.isDrawing = false;
      this.drawProgress = 0;
    }
    return null;
  }
}
