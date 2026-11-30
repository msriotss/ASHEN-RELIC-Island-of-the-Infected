import * as THREE from 'three';
import { EnemyBase } from './EnemyBase.js';

/**
 * "The Ashen Warden" — Chapter 4 Boss architecture (spawnable & testable via F3 Debug Panel).
 */
export class BossWarden extends EnemyBase {
  constructor(scene, position) {
    super(scene, {
      type: 'the_warden',
      name: 'The Ashen Warden',
      isMutated: true,
      position,
      maxHp: 560,
      speed: 3.7,
      attackDamage: 35,
      attackRange: 3.1,
      sightRange: 30,
      headHeight: 2.7,
      bodyRadius: 0.95,
      dropTable: ['medkit', 'upgrade_parts', 'relic_fragment'],
    });
    this._buildMesh();
  }

  _buildMesh() {
    const armorMat = new THREE.MeshStandardMaterial({ color: '#1b1d20', roughness: 0.6, metalness: 0.45 });
    const glowMat = new THREE.MeshStandardMaterial({
      color: '#3cf2db',
      emissive: '#3cf2db',
      emissiveIntensity: 2.5,
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(1.15, 1.35, 0.72), armorMat);
    torso.position.y = 1.85;
    torso.castShadow = true;

    this.core = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 12), glowMat);
    this.core.position.set(0, 1.85, 0.38);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.26), armorMat);
    head.position.set(0, 2.75, 0.1);

    this.armL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.35, 0.32), armorMat);
    this.armL.position.set(0.78, 1.68, 0.15);
    this.armR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.35, 0.32), armorMat);
    this.armR.position.set(-0.78, 1.68, 0.15);

    this.legL = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.25, 0.36), armorMat);
    this.legL.position.set(0.3, 0.62, 0);
    this.legR = new THREE.Mesh(new THREE.BoxGeometry(0.32, 1.25, 0.36), armorMat);
    this.legR.position.set(-0.3, 0.62, 0);

    this.root.add(torso, this.core, head, this.armL, this.armR, this.legL, this.legR);
  }

  performAttack(player, audio, effects, difficultyMult) {
    this.attackCooldown = 1.6;
    effects?.spawnBurst(this.position.clone().add(new THREE.Vector3(0, 0.3, 0)), 'spore', 18, 6.5);
    audio?.sfx?.playCreatureGrowl('mutant');
    if (this.position.distanceTo(player.position) <= this.attackRange + 0.8) {
      player.takeDamage(this.attackDamage * difficultyMult, 'the_warden');
    }
  }

  updateAnimation() {
    this.core.scale.setScalar(1 + Math.sin(this.animTime * 5) * 0.18);
    const amp = this.aiState === 'Chase' ? 0.38 : 0.06;
    this.legL.rotation.x = Math.sin(this.animTime * 4.5) * amp;
    this.legR.rotation.x = -Math.sin(this.animTime * 4.5) * amp;
  }
}
