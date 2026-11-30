import * as THREE from 'three';
import { EnemyBase } from './EnemyBase.js';

/**
 * Helix Bloom Stalker Mutant: tall chitinous horror with glowing cyan thoracic core weakspot.
 */
export class HelixMutant extends EnemyBase {
  constructor(scene, position) {
    super(scene, {
      type: 'helix_mutant',
      name: 'Bloom Stalker Mutant',
      isMutated: true,
      position,
      maxHp: 175,
      speed: 4.5,
      attackDamage: 26,
      attackRange: 2.3,
      sightRange: 22,
      headHeight: 1.95,
      bodyRadius: 0.62,
      dropTable: ['strong_herb', 'shotgun_ammo', 'upgrade_parts', 'alcohol'],
    });
    this._buildMesh();
  }

  _buildMesh() {
    const fleshMat = new THREE.MeshStandardMaterial({ color: '#27312e', roughness: 0.72 });
    const coreMat = new THREE.MeshStandardMaterial({
      color: '#3cf2db',
      emissive: '#2ef5d8',
      emissiveIntensity: 2.2,
    });

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.85, 0.4), fleshMat);
    torso.position.y = 1.32;
    torso.castShadow = true;

    // Glowing thoracic weakspot core
    this.coreMesh = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), coreMat);
    this.coreMesh.position.set(0, 1.32, 0.21);

    const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19), fleshMat);
    head.position.set(0, 1.92, 0.08);
    const tendril = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.55, 6), coreMat);
    tendril.position.set(0.22, 1.88, -0.05);
    tendril.rotation.z = -0.35;

    this.armL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 0.16), fleshMat);
    this.armL.position.set(0.42, 1.15, 0.12);
    this.armR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.92, 0.16), fleshMat);
    this.armR.position.set(-0.42, 1.15, 0.12);

    this.legL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.92, 0.22), fleshMat);
    this.legL.position.set(0.17, 0.46, 0);
    this.legR = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.92, 0.22), fleshMat);
    this.legR.position.set(-0.17, 0.46, 0);

    this.root.add(torso, this.coreMesh, head, tendril, this.armL, this.armR, this.legL, this.legR);
  }

  updateAnimation() {
    const pulse = 1 + Math.sin(this.animTime * 4.5) * 0.14;
    this.coreMesh.scale.setScalar(pulse);
    const moving = this.aiState === 'Chase' || this.aiState === 'Patrol';
    const amp = moving ? 0.45 : 0.05;
    this.legL.rotation.x = Math.sin(this.animTime * 6.5) * amp;
    this.legR.rotation.x = -Math.sin(this.animTime * 6.5) * amp;
    this.armL.rotation.x = -0.5 + Math.cos(this.animTime * 6.5) * amp;
    this.armR.rotation.x = -0.5 - Math.cos(this.animTime * 6.5) * amp;
  }
}
