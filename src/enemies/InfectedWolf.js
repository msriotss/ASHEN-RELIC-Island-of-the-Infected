import * as THREE from 'three';
import { EnemyBase } from './EnemyBase.js';

/**
 * Bloom-Touched Infected Wolf: fast jungle pack predator with glowing cyan eyes & spines.
 */
export class InfectedWolf extends EnemyBase {
  constructor(scene, position) {
    super(scene, {
      type: 'infected_wolf',
      name: 'Bloom-Touched Wolf',
      isMutated: true,
      position,
      maxHp: 68,
      speed: 6.4,
      attackDamage: 14,
      attackRange: 2.0,
      sightRange: 20,
      headHeight: 0.85,
      bodyRadius: 0.45,
      dropTable: ['green_herb', 'arrows', 'gunpowder'],
    });
    this.legs = [];
    this._buildMesh();
  }

  _buildMesh() {
    const furMat = new THREE.MeshStandardMaterial({ color: '#2b2a29', roughness: 0.9 });
    const sporeMat = new THREE.MeshStandardMaterial({
      color: '#3cf2db',
      emissive: '#22c7b2',
      emissiveIntensity: 1.6,
    });

    this.bodyGroup = new THREE.Group();
    this.root.add(this.bodyGroup);

    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.38, 0.95), furMat);
    torso.position.set(0, 0.62, 0);
    torso.castShadow = true;
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.28, 0.38), furMat);
    head.position.set(0, 0.78, 0.56);
    const snout = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.14, 0.22), furMat);
    snout.position.set(0, 0.73, 0.8);
    this.bodyGroup.add(torso, head, snout);

    // Glowing cyan eyes & spore back cluster
    for (const ex of [-0.08, 0.08]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.028, 6, 6), sporeMat);
      eye.position.set(ex, 0.82, 0.74);
      this.bodyGroup.add(eye);
    }
    const spore = new THREE.Mesh(new THREE.DodecahedronGeometry(0.11), sporeMat);
    spore.position.set(0.06, 0.84, 0.08);
    this.bodyGroup.add(spore);

    const legGeo = new THREE.BoxGeometry(0.11, 0.46, 0.11);
    for (const [lx, lz] of [
      [-0.15, 0.32], [0.15, 0.32],
      [-0.15, -0.34], [0.15, -0.34],
    ]) {
      const leg = new THREE.Mesh(legGeo, furMat);
      leg.position.set(lx, 0.24, lz);
      leg.castShadow = true;
      this.bodyGroup.add(leg);
      this.legs.push(leg);
    }
  }

  updateAnimation() {
    const stride = this.aiState === 'Chase' ? 14 : 6;
    const amp = this.aiState === 'Attack' ? 0.55 : 0.4;
    this.legs.forEach((leg, i) => {
      const phase = i % 2 === 0 ? 0 : Math.PI;
      leg.rotation.x = Math.sin(this.animTime * stride + phase) * amp;
    });
  }
}
