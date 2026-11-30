import * as THREE from 'three';

/**
 * Procedural terrain heightfield and mesh generator for Isla Cenizas Chapter 1.
 * Models the Crash Clearing -> River Gorge -> Cliff Overlook -> Fisherman Valley
 * -> Helix Dig Camp -> Causeway Abyss -> Sunken Temple Forecourt.
 */
export function sampleChapter1Height(x, z) {
  // Base organic hill noise
  const wave = Math.sin(x * 0.085) * Math.cos(z * 0.075) * 0.65 + Math.sin(x * 0.2 + z * 0.14) * 0.22;

  // Valley walls framing the playable corridor
  const wallX = Math.max(0, Math.abs(x) - 27);
  const rimLift = Math.pow(wallX, 1.35) * 0.24;

  // 1. River Gorge channel (-50 < z < -32)
  if (z <= -30 && z >= -53) {
    const center = -41.5;
    const d = Math.abs(z - center);
    if (d < 10.5) {
      const t = 1 - d / 10.5;
      return 1.0 - t * 5.2 + rimLift * 0.4;
    }
  }

  // 2. Cliff Overlook ridge (-76 < z < -62)
  if (z < -62 && z >= -78) {
    const cliffPlateau = THREE.MathUtils.smoothstep(-z, 62, 66) * 5.2;
    const descent = z < -70 ? THREE.MathUtils.smoothstep(-z, 70, 78) * 4.6 : 0;
    return 1.0 + cliffPlateau - descent + wave * 0.35 + rimLift;
  }

  // 3. Causeway Abyss (-189 < z < -155)
  if (z < -154 && z >= -190) {
    const center = -172;
    const d = Math.abs(z - center);
    if (d < 17) {
      const t = 1 - d / 17;
      return 1.4 - t * 7.2 + rimLift * 0.4;
    }
  }

  // 4. Sunken Temple Forecourt plateau (z < -190)
  if (z < -190) {
    return 2.0 + wave * 0.18 + rimLift * 0.5;
  }

  // Flatten Fisherman Hut & Dig Camp pads slightly for clean prop grounding
  const distHut = Math.hypot(x + 12, z + 96);
  if (distHut < 10) return 1.55 + rimLift;
  const distCamp = Math.hypot(x - 14, z + 134);
  if (distCamp < 16) return 1.55 + rimLift;

  return 1.1 + wave + rimLift;
}

export class Terrain {
  constructor(scene, assets) {
    this.scene = scene;
    const width = 180;
    const depth = 290;
    const segX = 110;
    const segZ = 160;

    const geo = new THREE.PlaneGeometry(width, depth, segX, segZ);
    geo.rotateX(-Math.PI / 2);
    // Shift center to cover z from +38 to -252
    geo.translate(0, 0, -107);

    const pos = geo.attributes.position;
    const colors = new Float32Array(pos.count * 3);
    const cGrass = new THREE.Color('#304229');
    const cMud = new THREE.Color('#473b2c');
    const cRock = new THREE.Color('#4d5454');
    const cTemp = new THREE.Color();

    for (let i = 0; i < pos.count; i++) {
      const vx = pos.getX(i);
      const vz = pos.getZ(i);
      const vy = sampleChapter1Height(vx, vz);
      pos.setY(i, vy);

      if (vy < -0.5) {
        cTemp.copy(cRock);
      } else if (Math.abs(vx) < 5.5 && vz > -155) {
        cTemp.copy(cMud).lerp(cGrass, 0.35);
      } else if (vy > 4.2) {
        cTemp.copy(cRock);
      } else {
        cTemp.copy(cGrass);
      }
      colors[i * 3] = cTemp.r;
      colors[i * 3 + 1] = cTemp.g;
      colors[i * 3 + 2] = cTemp.b;
    }

    geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    geo.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      map: assets?.textures?.jungleGround || null,
      bumpMap: assets?.textures?.bumpGrain || null,
      bumpScale: 0.14,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.02,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);
  }

  getHeightAt(x, z) {
    return sampleChapter1Height(x, z);
  }
}
