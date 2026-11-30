import * as THREE from 'three';

/**
 * GPU-instanced jungle foliage (trees, canopy palms, ferns, grass, boulders)
 * with vertex-shader wind sway and computeBoundingSphere() bounds hygiene.
 */
export class FoliageManager {
  constructor(scene, assets, terrain, ratio = 1.0) {
    this.scene = scene;
    this.timeUniform = { value: 0 };
    this.meshes = [];

    const treeCount = Math.floor(150 * ratio);
    const fernCount = Math.floor(260 * ratio);
    const rockCount = Math.floor(85 * ratio);

    this._buildTrees(treeCount, assets, terrain);
    this._buildFerns(fernCount, terrain);
    this._buildRocks(rockCount, assets, terrain);
  }

  _injectWindShader(mat, strength = 0.14) {
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.uWindTime = this.timeUniform;
      shader.vertexShader = shader.vertexShader
        .replace(
          '#include <common>',
          `#include <common>
           uniform float uWindTime;`
        )
        .replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
           float hFactor = max(0.0, position.y);
           transformed.x += sin(uWindTime * 1.9 + position.z * 0.7 + instanceMatrix[3][0] * 0.35) * ${strength.toFixed(3)} * hFactor;
           transformed.z += cos(uWindTime * 1.4 + position.x * 0.5 + instanceMatrix[3][2] * 0.3) * ${(strength * 0.7).toFixed(3)} * hFactor;`
        );
    };
  }

  _isClearPath(x, z) {
    // Keep main trail, gorge, hut, camp, causeway, and temple plaza clear of trees
    if (Math.abs(x) < 4.8 && z > -225 && z < 16) return true;
    if (z < -30 && z > -53) return true; // River gorge
    if (z < -61 && z > -78 && Math.abs(x) < 12) return true; // Cliff face
    if (Math.hypot(x + 12, z + 96) < 9.5) return true; // Fisherman Hut
    if (Math.hypot(x - 14, z + 134) < 15.5) return true; // Dig Camp
    if (z < -154 && z > -192 && Math.abs(x) < 12) return true; // Causeway chasm
    if (z < -190 && Math.abs(x) < 18) return true; // Temple Forecourt
    return false;
  }

  _buildTrees(count, assets, terrain) {
    const trunkGeo = new THREE.CylinderGeometry(0.18, 0.34, 6.2, 7);
    trunkGeo.translate(0, 3.1, 0);
    const trunkMat = new THREE.MeshStandardMaterial({
      map: assets?.textures?.bark || null,
      color: '#5a4635',
      roughness: 0.92,
    });

    const canopyGeo = new THREE.ConeGeometry(2.3, 4.4, 7);
    canopyGeo.translate(0, 6.6, 0);
    const canopyMat = new THREE.MeshStandardMaterial({
      color: '#1f3e26',
      roughness: 0.85,
    });
    this._injectWindShader(canopyMat, 0.09);

    const trunks = new THREE.InstancedMesh(trunkGeo, trunkMat, count);
    const canopies = new THREE.InstancedMesh(canopyGeo, canopyMat, count);
    trunks.castShadow = true;
    trunks.receiveShadow = true;
    canopies.castShadow = true;

    const dummy = new THREE.Object3D();
    let placed = 0;
    let seed = 4219;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let attempt = 0; attempt < count * 5 && placed < count; attempt++) {
      const x = (rand() - 0.5) * 116;
      const z = 24 - rand() * 246;
      if (this._isClearPath(x, z)) continue;
      const y = terrain.getHeightAt(x, z);
      if (y < 0.2) continue;

      const s = 0.78 + rand() * 0.72;
      dummy.position.set(x, y - 0.15, z);
      dummy.rotation.set((rand() - 0.5) * 0.08, rand() * Math.PI * 2, (rand() - 0.5) * 0.08);
      dummy.scale.set(s, s * (0.9 + rand() * 0.35), s);
      dummy.updateMatrix();
      trunks.setMatrixAt(placed, dummy.matrix);
      canopies.setMatrixAt(placed, dummy.matrix);
      placed++;
    }

    trunks.count = placed;
    canopies.count = placed;
    trunks.computeBoundingSphere();
    canopies.computeBoundingSphere();
    this.scene.add(trunks, canopies);
    this.meshes.push(trunks, canopies);
  }

  _buildFerns(count, terrain) {
    const fernGeo = new THREE.ConeGeometry(0.65, 0.9, 5);
    fernGeo.translate(0, 0.4, 0);
    const fernMat = new THREE.MeshStandardMaterial({
      color: '#2c5431',
      roughness: 0.88,
    });
    this._injectWindShader(fernMat, 0.22);

    const ferns = new THREE.InstancedMesh(fernGeo, fernMat, count);
    ferns.receiveShadow = true;

    const dummy = new THREE.Object3D();
    let placed = 0;
    let seed = 8831;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count * 3 && placed < count; i++) {
      const x = (rand() - 0.5) * 95;
      const z = 22 - rand() * 240;
      if (Math.hypot(x + 12, z + 96) < 4.5) continue;
      const y = terrain.getHeightAt(x, z);
      if (y < 0.3) continue;

      const s = 0.65 + rand() * 0.95;
      dummy.position.set(x, y - 0.05, z);
      dummy.rotation.set(0, rand() * Math.PI * 2, 0);
      dummy.scale.set(s, s * 0.85, s);
      dummy.updateMatrix();
      ferns.setMatrixAt(placed, dummy.matrix);
      placed++;
    }

    ferns.count = placed;
    ferns.computeBoundingSphere();
    this.scene.add(ferns);
    this.meshes.push(ferns);
  }

  _buildRocks(count, assets, terrain) {
    const rockGeo = new THREE.DodecahedronGeometry(1.0, 1);
    const rockMat = new THREE.MeshStandardMaterial({
      map: assets?.textures?.stoneRuins || null,
      color: '#575e5d',
      roughness: 0.92,
    });

    const rocks = new THREE.InstancedMesh(rockGeo, rockMat, count);
    rocks.castShadow = true;
    rocks.receiveShadow = true;

    const dummy = new THREE.Object3D();
    let placed = 0;
    let seed = 3391;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < count * 3 && placed < count; i++) {
      const x = (rand() - 0.5) * 92;
      const z = 22 - rand() * 240;
      if (Math.abs(x) < 4.5 && z > -220) continue;
      const y = terrain.getHeightAt(x, z);
      const sx = 0.7 + rand() * 1.6;
      const sy = 0.5 + rand() * 1.1;
      dummy.position.set(x, y + sy * 0.25, z);
      dummy.rotation.set(rand() * 2, rand() * 3, rand() * 2);
      dummy.scale.set(sx, sy, sx * (0.7 + rand() * 0.5));
      dummy.updateMatrix();
      rocks.setMatrixAt(placed, dummy.matrix);
      placed++;
    }

    rocks.count = placed;
    rocks.computeBoundingSphere();
    this.scene.add(rocks);
    this.meshes.push(rocks);
  }

  update(dt) {
    this.timeUniform.value += dt;
  }
}
