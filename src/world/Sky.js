import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/**
 * Procedural atmospheric Sky, PMREM IBL environment, directional sun with soft shadows,
 * exponential height fog, and volumetric-style light shaft cones.
 */
export class SkySystem {
  constructor(scene, renderer, qualityConfig) {
    this.scene = scene;
    this.renderer = renderer;
    this.timeOfDay = 16.4; // moody golden-teal late afternoon
    this.godRays = [];

    // Fog
    this.scene.fog = new THREE.FogExp2('#132122', 0.0145);
    this.scene.background = new THREE.Color('#0f1b1d');

    // Procedural Sky dome
    this.sky = new Sky();
    this.sky.scale.setScalar(1200);
    scene.add(this.sky);

    const uniforms = this.sky.material.uniforms;
    uniforms.turbidity.value = 7.5;
    uniforms.rayleigh.value = 1.8;
    uniforms.mieCoefficient.value = 0.008;
    uniforms.mieDirectionalG.value = 0.82;

    // Environment IBL via RoomEnvironment + PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    this.envRT = pmrem.fromScene(roomEnv, 0.04);
    this.scene.environment = this.envRT.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Hemisphere fill + Directional Sun
    this.hemiLight = new THREE.HemisphereLight('#5c898d', '#1d281a', 0.65);
    scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight('#ffd39e', 2.4);
    this.sunLight.position.set(35, 42, -25);
    this.applyQuality(qualityConfig);
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);

    this.setTimeOfDay(this.timeOfDay);
  }

  applyQuality(qualityConfig) {
    const shadows = Boolean(qualityConfig?.shadows);
    const size = qualityConfig?.shadowSize || 1024;
    this.sunLight.castShadow = shadows;
    this.sunLight.shadow.mapSize.set(size, size);
    this.sunLight.shadow.camera.near = 2;
    this.sunLight.shadow.camera.far = 140;
    const d = 38;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.bias = -0.0005;
  }

  addGodRay(x, y, z, radius = 4.2, height = 18, color = '#9bd4c7', opacity = 0.085) {
    const geo = new THREE.ConeGeometry(radius, height, 12, 1, true);
    const mat = new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
    });
    const cone = new THREE.Mesh(geo, mat);
    cone.position.set(x, y + height * 0.45, z);
    cone.rotation.z = 0.16;
    this.scene.add(cone);
    this.godRays.push(cone);
    return cone;
  }

  setTimeOfDay(hours) {
    this.timeOfDay = ((hours % 24) + 24) % 24;
    const elevation = THREE.MathUtils.clamp(
      Math.sin(((this.timeOfDay - 6) / 12) * Math.PI) * 58,
      -8,
      62
    );
    const phi = THREE.MathUtils.degToRad(90 - elevation);
    const theta = THREE.MathUtils.degToRad(145);
    const sunDir = new THREE.Vector3().setFromSphericalCoords(1, phi, theta);
    this.sky.material.uniforms.sunPosition.value.copy(sunDir);

    const daylight = THREE.MathUtils.clamp((elevation + 4) / 36, 0.12, 1);
    this.sunLight.intensity = 0.35 + daylight * 2.15;
    this.hemiLight.intensity = 0.25 + daylight * 0.45;
  }

  update(playerPos, lightningBoost = 0) {
    if (playerPos) {
      this.sunLight.position.set(playerPos.x + 28, playerPos.y + 36, playerPos.z + 18);
      this.sunLight.target.position.copy(playerPos);
    }
    if (lightningBoost > 0) {
      this.hemiLight.intensity = 0.75 + lightningBoost * 2.5;
    }
  }

  dispose() {
    this.envRT?.dispose();
  }
}
