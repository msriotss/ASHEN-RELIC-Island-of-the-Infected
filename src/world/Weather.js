import * as THREE from 'three';

/**
 * Dynamic storm & weather system: falling rain streaks, occasional lightning flash
 * with delayed thunder sound, and ambient bioluminescent spore motes.
 */
export class WeatherSystem {
  constructor(scene, audio) {
    this.scene = scene;
    this.audio = audio;
    this.mode = 'rain'; // clear | rain | storm
    this.rainCount = 650;
    this.lightningTimer = 14;
    this.lightningFlash = 0;

    // Rain streak geometry
    const positions = new Float32Array(this.rainCount * 6);
    for (let i = 0; i < this.rainCount; i++) {
      const rx = (Math.random() - 0.5) * 44;
      const ry = Math.random() * 22;
      const rz = (Math.random() - 0.5) * 44;
      positions[i * 6] = rx;
      positions[i * 6 + 1] = ry;
      positions[i * 6 + 2] = rz;
      positions[i * 6 + 3] = rx - 0.08;
      positions[i * 6 + 4] = ry - 0.55;
      positions[i * 6 + 5] = rz - 0.05;
    }
    this.rainGeo = new THREE.BufferGeometry();
    this.rainGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: '#a8cdd4',
      transparent: true,
      opacity: 0.34,
    });
    this.rainLines = new THREE.LineSegments(this.rainGeo, this.rainMat);
    this.scene.add(this.rainLines);

    // Floating cyan Bloom spore motes
    const sporeCount = 120;
    const sporePos = new Float32Array(sporeCount * 3);
    for (let i = 0; i < sporeCount; i++) {
      sporePos[i * 3] = (Math.random() - 0.5) * 50;
      sporePos[i * 3 + 1] = 0.6 + Math.random() * 5.5;
      sporePos[i * 3 + 2] = (Math.random() - 0.5) * 50;
    }
    this.sporeGeo = new THREE.BufferGeometry();
    this.sporeGeo.setAttribute('position', new THREE.BufferAttribute(sporePos, 3));
    this.sporePoints = new THREE.Points(
      this.sporeGeo,
      new THREE.PointsMaterial({ color: '#45f5dd', size: 0.14, transparent: true, opacity: 0.65 })
    );
    this.scene.add(this.sporePoints);
  }

  setMode(mode) {
    this.mode = mode;
    this.rainLines.visible = mode !== 'clear';
  }

  isRaining() {
    return this.mode !== 'clear';
  }

  update(dt, playerPos) {
    if (this.lightningFlash > 0) {
      this.lightningFlash = Math.max(0, this.lightningFlash - dt * 3.8);
    }

    if (this.mode !== 'clear') {
      const posAttr = this.rainGeo.getAttribute('position');
      const arr = posAttr.array;
      const fallSpeed = this.mode === 'storm' ? 25 : 18;
      for (let i = 0; i < this.rainCount; i++) {
        const idx = i * 6;
        arr[idx + 1] -= fallSpeed * dt;
        arr[idx + 4] -= fallSpeed * dt;
        if (arr[idx + 1] < -1) {
          const rx = (Math.random() - 0.5) * 44;
          const ry = 18 + Math.random() * 6;
          const rz = (Math.random() - 0.5) * 44;
          arr[idx] = rx;
          arr[idx + 1] = ry;
          arr[idx + 2] = rz;
          arr[idx + 3] = rx - 0.08;
          arr[idx + 4] = ry - 0.58;
          arr[idx + 5] = rz - 0.05;
        }
      }
      posAttr.needsUpdate = true;
      if (playerPos) {
        this.rainLines.position.set(playerPos.x, playerPos.y, playerPos.z);
      }

      if (this.mode === 'storm' || this.mode === 'rain') {
        this.lightningTimer -= dt;
        if (this.lightningTimer <= 0) {
          this.lightningFlash = 1.0;
          this.lightningTimer = this.mode === 'storm' ? 9 + Math.random() * 10 : 18 + Math.random() * 16;
          this.audio?.sfx?.playThunder();
        }
      }
    }

    // Spore drift around player
    if (playerPos) {
      this.sporePoints.position.set(playerPos.x, playerPos.y, playerPos.z);
      this.sporePoints.rotation.y += dt * 0.04;
    }

    return this.lightningFlash;
  }
}
