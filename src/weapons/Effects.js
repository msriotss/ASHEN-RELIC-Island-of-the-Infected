import * as THREE from 'three';

/**
 * Pooled particle & bullet tracer effects system:
 * sparks, wood splinters, flesh/blood bursts, bioluminescent spores, tracers, and fire embers.
 */
export class EffectsManager {
  constructor(scene, assets) {
    this.scene = scene;
    this.particles = [];
    this.tracers = [];
    this.flashTimer = 0;

    this.particleGeo = new THREE.SphereGeometry(0.05, 5, 5);
    this.muzzleLight = new THREE.PointLight('#ffbb66', 0, 10, 2);
    this.scene.add(this.muzzleLight);

    this.materials = {
      spark: new THREE.MeshBasicMaterial({ color: '#ffcf66' }),
      blood: new THREE.MeshBasicMaterial({ color: '#9c1919' }),
      spore: new THREE.MeshBasicMaterial({ color: '#3cf2db' }),
      wood: new THREE.MeshBasicMaterial({ color: '#7b5836' }),
      fire: new THREE.MeshBasicMaterial({ color: '#ff6d1f' }),
      water: new THREE.MeshBasicMaterial({ color: '#bfe6eb' }),
    };

    this.tracerMat = new THREE.LineBasicMaterial({
      color: '#ffdf9e',
      transparent: true,
      opacity: 0.85,
    });
  }

  spawnMuzzleFlash(pos) {
    this.muzzleLight.position.copy(pos);
    this.muzzleLight.intensity = 5.5;
    this.flashTimer = 0.06;
    this.spawnBurst(pos, 'spark', 6, 4.5);
  }

  spawnTracer(start, end) {
    const geom = new THREE.BufferGeometry().setFromPoints([start.clone(), end.clone()]);
    const line = new THREE.Line(geom, this.tracerMat);
    this.scene.add(line);
    this.tracers.push({ line, life: 0.07 });
  }

  spawnBurst(pos, type = 'spark', count = 10, speed = 5.5) {
    const mat = this.materials[type] || this.materials.spark;
    for (let i = 0; i < count; i++) {
      if (this.particles.length > 220) break;
      const mesh = new THREE.Mesh(this.particleGeo, mat);
      mesh.position.copy(pos);
      const scale = 0.5 + Math.random() * 1.1;
      mesh.scale.setScalar(scale);
      this.scene.add(mesh);

      const theta = Math.random() * Math.PI * 2;
      const phi = Math.random() * Math.PI * 0.7;
      const v = (0.4 + Math.random() * 0.8) * speed;
      this.particles.push({
        mesh,
        vx: Math.sin(phi) * Math.cos(theta) * v,
        vy: Math.cos(phi) * v + 1.2,
        vz: Math.sin(phi) * Math.sin(theta) * v,
        life: 0.35 + Math.random() * 0.4,
        maxLife: 0.75,
        gravity: type === 'spore' || type === 'fire' ? -1.5 : 14.0,
      });
    }
  }

  update(dt) {
    if (this.flashTimer > 0) {
      this.flashTimer -= dt;
      if (this.flashTimer <= 0) this.muzzleLight.intensity = 0;
    }

    for (let i = this.tracers.length - 1; i >= 0; i--) {
      const t = this.tracers[i];
      t.life -= dt;
      if (t.life <= 0) {
        this.scene.remove(t.line);
        t.line.geometry.dispose();
        this.tracers.splice(i, 1);
      }
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        this.particles.splice(i, 1);
        continue;
      }
      p.vy -= p.gravity * dt;
      p.mesh.position.x += p.vx * dt;
      p.mesh.position.y += p.vy * dt;
      p.mesh.position.z += p.vz * dt;
      const ratio = Math.max(0.05, p.life / p.maxLife);
      p.mesh.scale.setScalar(ratio);
    }
  }
}
