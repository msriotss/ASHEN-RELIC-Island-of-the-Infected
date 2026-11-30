import * as THREE from 'three';
import { VehicleBase } from './VehicleBase.js';

/**
 * Trail Motorcycle found near the Helix Dig Camp.
 * Supports agile steering lean, Shift turbo wheelie, and ramp jumps.
 */
export class Motorcycle extends VehicleBase {
  constructor(scene, physicsWorld, position) {
    super(scene, physicsWorld, {
      id: 'motorcycle',
      name: 'Helix Trail Scrambler',
      position,
      mass: 190,
      halfExtents: [0.38, 0.48, 1.05],
    });
    this.leanAngle = 0;
    this.wheeliePitch = 0;
    this.wheels = [];
    this._buildMesh();
  }

  _buildMesh() {
    const frameMat = new THREE.MeshStandardMaterial({ color: '#9c3a1f', roughness: 0.45, metalness: 0.45 });
    const metalMat = new THREE.MeshStandardMaterial({ color: '#272c32', roughness: 0.35, metalness: 0.85 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#141517', roughness: 0.88 });

    this.chassis = new THREE.Group();
    this.root.add(this.chassis);

    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.42, 1.35), frameMat);
    frame.position.set(0, 0.56, 0);
    frame.castShadow = true;
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.62), metalMat);
    seat.position.set(0, 0.78, -0.18);
    const handlebar = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.05, 0.06), metalMat);
    handlebar.position.set(0, 0.96, 0.48);
    const fork = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.78, 8), metalMat);
    fork.position.set(0, 0.62, 0.62);
    fork.rotation.x = -0.35;
    this.chassis.add(frame, seat, handlebar, fork);

    const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.14, 16);
    wheelGeo.rotateZ(Math.PI / 2);
    for (const wz of [0.76, -0.74]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(0, 0.34, wz);
      w.castShadow = true;
      this.chassis.add(w);
      this.wheels.push(w);
    }
  }

  update(dt, input, world) {
    if (this.occupied && input) {
      const move = input.getMoveVector();
      const boost = input.isDown('sprint');
      const throttle = move.y;
      const steer = -move.x;

      const fwdX = Math.sin(this.yaw);
      const fwdZ = Math.cos(this.yaw);
      const speed = Math.hypot(this.body.velocity.x, this.body.velocity.z);
      const accel = (boost ? 32 : 21) * throttle;

      this.body.velocity.x += fwdX * accel * dt;
      this.body.velocity.z += fwdZ * accel * dt;

      // Lateral tire grip
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);
      const latSpeed = this.body.velocity.x * rightX + this.body.velocity.z * rightZ;
      this.body.velocity.x -= rightX * latSpeed * Math.min(1, 8 * dt);
      this.body.velocity.z -= rightZ * latSpeed * Math.min(1, 8 * dt);

      // Speed cap
      const maxSpeed = boost ? 24 : 16;
      if (speed > maxSpeed) {
        const s = maxSpeed / speed;
        this.body.velocity.x *= s;
        this.body.velocity.z *= s;
      }

      const steerFactor = Math.min(1, speed / 3.5) * (throttle < -0.1 ? -1 : 1);
      this.yaw += steer * 2.2 * steerFactor * dt;

      // Visual lean & wheelie
      this.leanAngle = THREE.MathUtils.lerp(this.leanAngle, steer * 0.42 * steerFactor, 10 * dt);
      this.wheeliePitch = THREE.MathUtils.lerp(this.wheeliePitch, boost && throttle > 0.4 ? -0.22 : 0, 7 * dt);
      this.rpm = Math.min(1, speed / 18 + (boost ? 0.25 : 0.1));

      for (const w of this.wheels) {
        w.rotation.x += speed * dt * 2.8;
      }
    } else {
      this.leanAngle = THREE.MathUtils.lerp(this.leanAngle, 0.12, 5 * dt);
      this.wheeliePitch = THREE.MathUtils.lerp(this.wheeliePitch, 0, 6 * dt);
      this.rpm = 0;
    }

    super.update(dt, input, world);
    this.chassis.rotation.z = this.leanAngle;
    this.chassis.rotation.x = this.wheeliePitch;
  }
}
