import * as THREE from 'three';

/**
 * Reusable Tomb Raider-style environmental puzzle primitives:
 * - RotatingPillar (3-pillar Sun Gate puzzle in Chapter 1)
 * - CollapsingPlatform (crumbling causeway stones that shudder & fall)
 * - PressurePlate, PushBlock, LeverSwitch, LightBeamPuzzle (extensible for Ch.2+)
 */
export class CollapsingPlatform {
  constructor(scene, x, y, z, w = 3.2, d = 3.2) {
    this.basePos = new THREE.Vector3(x, y, z);
    this.w = w;
    this.d = d;
    this.state = 'solid'; // solid | shaking | fallen
    this.timer = 0;

    const mat = new THREE.MeshStandardMaterial({ color: '#5c5f5a', roughness: 0.88 });
    this.mesh = new THREE.Mesh(new THREE.BoxGeometry(w, 0.48, d), mat);
    this.mesh.position.set(x, y - 0.24, z);
    this.mesh.castShadow = true;
    this.mesh.receiveShadow = true;
    scene.add(this.mesh);
  }

  getSurfaceHeightAt(x, z, playerY) {
    if (this.state === 'fallen') return null;
    if (Math.abs(x - this.basePos.x) <= this.w * 0.52 && Math.abs(z - this.basePos.z) <= this.d * 0.52) {
      if (Math.abs(playerY - this.basePos.y) < 1.1) {
        if (this.state === 'solid') {
          this.state = 'shaking';
          this.timer = 1.65;
        }
        return this.mesh.position.y + 0.24;
      }
    }
    return null;
  }

  update(dt) {
    if (this.state === 'shaking') {
      this.timer -= dt;
      this.mesh.position.x = this.basePos.x + (Math.random() - 0.5) * 0.12;
      this.mesh.position.z = this.basePos.z + (Math.random() - 0.5) * 0.12;
      if (this.timer <= 0) {
        this.state = 'fallen';
        this.timer = 4.6;
      }
    } else if (this.state === 'fallen') {
      this.timer -= dt;
      this.mesh.position.y -= 9.5 * dt;
      if (this.timer <= 0) {
        this.state = 'solid';
        this.mesh.position.set(this.basePos.x, this.basePos.y - 0.24, this.basePos.z);
      }
    }
  }
}

export class RotatingPillar {
  constructor(scene, x, y, z, initialStep = 0, targetStep = 0) {
    this.position = new THREE.Vector3(x, y, z);
    this.step = initialStep % 4;
    this.targetStep = targetStep % 4;
    this.currentAngle = this.step * (Math.PI / 2);
    this.targetAngle = this.currentAngle;

    this.group = new THREE.Group();
    this.group.position.set(x, y, z);
    scene.add(this.group);

    const stoneMat = new THREE.MeshStandardMaterial({ color: '#585c58', roughness: 0.9 });
    const goldMat = new THREE.MeshStandardMaterial({
      color: '#e0a938',
      emissive: '#593b0a',
      emissiveIntensity: 0.45,
      metalness: 0.72,
      roughness: 0.35,
    });

    const base = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.4, 1.4), stoneMat);
    base.position.y = 0.2;
    this.spinner = new THREE.Group();
    this.spinner.position.y = 0.4;
    this.spinner.rotation.y = this.currentAngle;

    const column = new THREE.Mesh(new THREE.BoxGeometry(0.95, 2.5, 0.95), stoneMat);
    column.position.y = 1.25;
    column.castShadow = true;

    // Carved Golden Sun Emblem on the front (+Z local) face
    this.emblem = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 12), goldMat);
    this.emblem.rotation.x = Math.PI / 2;
    this.emblem.position.set(0, 1.45, 0.5);

    this.spinner.add(column, this.emblem);
    this.group.add(base, this.spinner);
  }

  rotate() {
    this.step = (this.step + 1) % 4;
    this.targetAngle += Math.PI / 2;
  }

  isAligned() {
    return this.step === this.targetStep;
  }

  update(dt) {
    this.currentAngle = THREE.MathUtils.lerp(this.currentAngle, this.targetAngle, 1 - Math.exp(-9 * dt));
    this.spinner.rotation.y = this.currentAngle;
    this.emblem.material.emissiveIntensity = this.isAligned() ? 1.4 : 0.35;
  }
}

export class PressurePlate {
  constructor(scene, x, y, z, onActivate) {
    this.position = new THREE.Vector3(x, y, z);
    this.onActivate = onActivate;
    this.pressed = false;
    this.mesh = new THREE.Mesh(
      new THREE.BoxGeometry(1.5, 0.12, 1.5),
      new THREE.MeshStandardMaterial({ color: '#6b6456', roughness: 0.85 })
    );
    this.mesh.position.set(x, y + 0.06, z);
    scene.add(this.mesh);
  }

  update(entities) {
    const active = entities.some((p) => Math.hypot(p.x - this.position.x, p.z - this.position.z) < 0.95);
    if (active && !this.pressed) {
      this.pressed = true;
      this.mesh.position.y = this.position.y + 0.01;
      this.onActivate?.(true);
    } else if (!active && this.pressed) {
      this.pressed = false;
      this.mesh.position.y = this.position.y + 0.06;
      this.onActivate?.(false);
    }
  }
}

export class LeverSwitch {
  constructor(scene, x, y, z, onToggle) {
    this.position = new THREE.Vector3(x, y, z);
    this.onToggle = onToggle;
    this.activated = false;
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.65, 0.45),
      new THREE.MeshStandardMaterial({ color: '#393f44', metalness: 0.6, roughness: 0.5 })
    );
    base.position.set(x, y + 0.32, z);
    this.handle = new THREE.Mesh(
      new THREE.CylinderGeometry(0.04, 0.04, 0.65, 8),
      new THREE.MeshStandardMaterial({ color: '#c4842b', metalness: 0.7 })
    );
    this.handle.position.set(x, y + 0.65, z);
    this.handle.rotation.x = -0.45;
    scene.add(base, this.handle);
  }

  toggle() {
    this.activated = !this.activated;
    this.handle.rotation.x = this.activated ? 0.45 : -0.45;
    this.onToggle?.(this.activated);
  }
}
