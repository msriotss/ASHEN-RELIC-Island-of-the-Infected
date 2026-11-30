import * as THREE from 'three';
import { EnemyBase } from './EnemyBase.js';

/**
 * Infected Helix Mercenary / Cultist (humanoid armed enemy):
 * Patrols the Dig Camp, fires erratic warning/combat shots at mid-range or slashes up close.
 */
export class InfectedCultist extends EnemyBase {
  constructor(scene, position, ranged = true) {
    super(scene, {
      type: 'infected_cultist',
      name: ranged ? 'Infected Helix Guard' : 'Bloom Zealot',
      isMutated: false,
      position,
      maxHp: 95,
      speed: 3.9,
      attackDamage: ranged ? 11 : 18,
      attackRange: ranged ? 12.5 : 1.9,
      sightRange: 22,
      headHeight: 1.56,
      bodyRadius: 0.45,
      dropTable: ['pistol_ammo', 'gunpowder', 'bandage', 'upgrade_parts'],
    });
    this.ranged = ranged;
    this.limbs = {};
    this._buildMesh();
  }

  _buildMesh() {
    const suitMat = new THREE.MeshStandardMaterial({ color: '#2b3238', roughness: 0.78 });
    const armorMat = new THREE.MeshStandardMaterial({ color: '#424742', roughness: 0.55, metalness: 0.35 });
    const skinMat = new THREE.MeshStandardMaterial({ color: '#9c8b7f', roughness: 0.68 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#3cf2db',
      emissive: '#22c7b2',
      emissiveIntensity: 1.4,
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.54, 0.25), suitMat);
    torso.position.y = 1.15;
    torso.castShadow = true;
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.38, 0.29), armorMat);
    vest.position.y = 1.18;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 10), skinMat);
    head.position.y = 1.57;
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.055, 0.06), glowMat);
    visor.position.set(0, 1.58, 0.12);

    this.armL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.5, 0.13), suitMat);
    this.armL.position.set(0.29, 1.12, 0.05);
    this.armR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.5, 0.13), suitMat);
    this.armR.position.set(-0.29, 1.12, 0.08);
    if (this.ranged) {
      const gun = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.36), armorMat);
      gun.position.set(0, -0.2, 0.18);
      this.armR.add(gun);
      this.armR.rotation.x = -0.9;
    }

    this.legL = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.82, 0.16), suitMat);
    this.legL.position.set(0.11, 0.41, 0);
    this.legL.castShadow = true;
    this.legR = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.82, 0.16), suitMat);
    this.legR.position.set(-0.11, 0.41, 0);
    this.legR.castShadow = true;

    this.root.add(torso, vest, head, visor, this.armL, this.armR, this.legL, this.legR);
  }

  performAttack(player, audio, effects, difficultyMult) {
    if (this.ranged && this.position.distanceTo(player.position) > 2.4) {
      this.attackCooldown = 1.45;
      audio?.sfx?.playGunshot('pistol');
      const muzzle = this.position.clone().add(new THREE.Vector3(0, 1.25, 0));
      const pChest = player.position.clone().add(new THREE.Vector3(0, 1.1, 0));
      effects?.spawnMuzzleFlash(muzzle);
      effects?.spawnTracer(muzzle, pChest);

      // Erratic infected aim accuracy
      const dist = muzzle.distanceTo(pChest);
      const hitChance = Math.max(0.28, 0.78 - dist * 0.035);
      if (Math.random() < hitChance) {
        player.takeDamage(this.attackDamage * difficultyMult, 'cultist_shot');
      }
    } else {
      super.performAttack(player, audio, effects, difficultyMult);
    }
  }

  updateAnimation() {
    const moving = this.aiState === 'Patrol' || this.aiState === 'Chase' || this.aiState === 'Investigate';
    const amp = moving ? (this.aiState === 'Chase' ? 0.55 : 0.3) : 0.02;
    const freq = this.aiState === 'Chase' ? 9.5 : 5.2;
    this.legL.rotation.x = Math.sin(this.animTime * freq) * amp;
    this.legR.rotation.x = -Math.sin(this.animTime * freq) * amp;
    if (!this.ranged) {
      this.armR.rotation.x = -0.35 + Math.sin(this.animTime * freq) * amp;
    }
  }
}
