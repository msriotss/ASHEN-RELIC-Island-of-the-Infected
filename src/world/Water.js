import * as THREE from 'three';

/**
 * Animated reflective-look water plane for the River Gorge and coastal streams.
 */
export class WaterPlane {
  constructor(scene, { x = 0, y = -1.65, z = -41.5, width = 160, depth = 22 } = {}) {
    this.yLevel = y;
    this.zCenter = z;
    this.depth = depth;

    this.uniforms = {
      uTime: { value: 0 },
      uDeepColor: { value: new THREE.Color('#0c2b2f') },
      uShallowColor: { value: new THREE.Color('#1d5e5f') },
      uFoamColor: { value: new THREE.Color('#9cd7d6') },
    };

    const geo = new THREE.PlaneGeometry(width, depth, 48, 12);
    geo.rotateX(-Math.PI / 2);

    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      transparent: true,
      vertexShader: `
        uniform float uTime;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          vUv = uv;
          vec3 p = position;
          float w = sin(p.x * 0.45 + uTime * 2.2) * 0.06 + cos(p.z * 0.7 - uTime * 1.8) * 0.05;
          p.y += w;
          vWave = w;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
        }
      `,
      fragmentShader: `
        uniform float uTime;
        uniform vec3 uDeepColor;
        uniform vec3 uShallowColor;
        uniform vec3 uFoamColor;
        varying vec2 vUv;
        varying float vWave;
        void main() {
          float edge = abs(vUv.y - 0.5) * 2.0;
          vec3 col = mix(uDeepColor, uShallowColor, clamp(edge * 0.8 + vWave * 3.5, 0.0, 1.0));
          float foam = smoothstep(0.84, 0.98, edge + sin(vUv.x * 38.0 + uTime * 3.0) * 0.06);
          col = mix(col, uFoamColor, foam * 0.65);
          gl_FragColor = vec4(col, 0.84);
        }
      `,
    });

    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.set(x, y, z);
    scene.add(this.mesh);
  }

  isWaterAt(x, z, y) {
    return Math.abs(z - this.zCenter) < this.depth * 0.5 && y <= this.yLevel + 0.35;
  }

  update(dt) {
    this.uniforms.uTime.value += dt;
  }
}
