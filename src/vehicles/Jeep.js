import * as THREE from 'three';
import { VehicleBase } from './VehicleBase.js';

/**
 * 4x4 Expedition Jeep (Chapter 2 vehicle preview, spawnable via F3 Debug Panel).
 */
export class Jeep extends VehicleBase {
  constructor(scene, physicsWorld, position) {
    super(scene, physicsWorld, {
      id: 'jeep',
      name: 'Helix 4x4 Reconnaissance Jeep',
      position,
      mass: 950,
      halfExtents: [0.98, 0.65, 1.85],
    });
    this.wheels = [];
    this._buildMesh();
  }

  _buildMesh() {
    const bodyMat = new THREE.MeshStandardMaterial({ color: '#3b4a36', roughness: 0.65, metalness: 0.25 });
    const trimMat = new THREE.MeshStandardMaterial({ color: '#1b1f23', roughness: 0.55, metalness: 0.6 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#141517', roughness: 0.9 });

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.72, 3.45), bodyMat);
    chassis.position.set(0, 0.78, 0);
    chassis.castShadow = true;
    const cage = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.62, 1.55), trimMat);
    cage.position.set(0, 1.38, -0.35);
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.48, 0.08), new THREE.MeshStandardMaterial({ color: '#8ab8c2', transparent: true, opacity: 0.55 }));
    windshield.position.set(0, 1.32, 0.55);
    windshield.rotation.x = -0.2;
    this.root.add(chassis, cage, windshield);

    const wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const [wx, wz] of [
      [-0.9, 1.15], [0.9, 1.15],
      [-0.9, -1.15], [0.9, -1.15],
    ]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(wx, 0.42, wz);
      w.castShadow = true;
      this.root.add(w);
      this.wheels.push(w);
    }
  }

  getRiderSeatWorld() {
    return this.root.position.clone().add(new THREE.Vector3(-0.38, 0.9, -0.2));
  }

  update(dt, input, world) {
    if (this.occupied && input) {
      const move = input.getMoveVector();
      const boost = input.isDown('sprint');
      const fwdX = Math.sin(this.yaw);
      const fwdZ = Math.cos(this.yaw);
      const accel = (boost ? 24 : 16) * move.y;

      this.body.velocity.x += fwdX * accel * dt;
      this.body.velocity.z += fwdZ * accel * dt;

      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      const lat = this.body.velocity.x * rightX + this.body.velocity.z * rightZ;
      this.body.velocity.x -= rightX * lat * Math.min(1, 7 * dt);
      this.body.velocity.z -= rightZ * lat * Math.min(1, 7 * dt);

      const speed = Math.hypot(this.body.velocity.x, this.body.velocity.z);
      const maxS = boost ? 20 : 14;
      if (speed > maxS) {
        const s = maxS / speed;
        this.body.velocity.x *= s;
        this.body.velocity.z *= s;
      }

      const steerDir = move.y < -0.1 ? -1 : 1;
      this.yaw += -move.x * 1.75 * Math.min(1, speed / 3) * steerDir * dt;
      this.rpm = Math.min(1, speed / 15 + 0.15);
      for (const w of this.wheels) w.rotation.x += speed * dt * 2.2;
    } else {
      this.rpm = 0;
    }
    super.update(dt, input, world);
  }
}
