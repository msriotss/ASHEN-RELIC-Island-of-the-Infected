import * as THREE from 'three';
import { VehicleBase } from './VehicleBase.js';

/**
 * Helix Extraction Helicopter (Chapter 4 preview, spawnable via F3 Debug Panel).
 * Supports Space ascend, C descend, WASD pitch/bank flight, and spinning rotors.
 */
export class Helicopter extends VehicleBase {
  constructor(scene, physicsWorld, position) {
    super(scene, physicsWorld, {
      id: 'helicopter',
      name: 'UH-4 Extraction Chopper',
      position,
      mass: 1600,
      halfExtents: [1.1, 1.0, 2.5],
    });
    this.showRider = false;
    this.rotorSpeed = 0;
    this.pitchTilt = 0;
    this.rollTilt = 0;
    this.body.gravityScale = 0;
    this._buildMesh();
  }

  _buildMesh() {
    const hullMat = new THREE.MeshStandardMaterial({ color: '#2b333a', roughness: 0.48, metalness: 0.65 });
    const glassMat = new THREE.MeshStandardMaterial({ color: '#79b3c4', transparent: true, opacity: 0.55 });
    const bladeMat = new THREE.MeshStandardMaterial({ color: '#14171a', roughness: 0.4, metalness: 0.8 });

    this.visual = new THREE.Group();
    this.root.add(this.visual);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.45, 3.2), hullMat);
    cabin.position.set(0, 1.15, 0.2);
    cabin.castShadow = true;
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.85, 0.9), glassMat);
    canopy.position.set(0, 1.25, 1.75);
    canopy.rotation.x = 0.28;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.42, 3.4), hullMat);
    tail.position.set(0, 1.32, -2.85);
    this.visual.add(cabin, canopy, tail);

    // Skids
    for (const sx of [-0.85, 0.85]) {
      const skid = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.8, 8), bladeMat);
      skid.rotation.x = Math.PI / 2;
      skid.position.set(sx, 0.1, 0.1);
      this.visual.add(skid);
    }

    this.mainRotor = new THREE.Group();
    this.mainRotor.position.set(0, 2.08, 0.15);
    const blade1 = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.04, 0.24), bladeMat);
    const blade2 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.04, 6.8), bladeMat);
    this.mainRotor.add(blade1, blade2);
    this.visual.add(this.mainRotor);

    this.tailRotor = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.15, 0.16), bladeMat);
    this.tailRotor.position.set(0.26, 1.45, -4.45);
    this.visual.add(this.tailRotor);
  }

  getDismountPosition() {
    return this.root.position.clone().add(new THREE.Vector3(2.2, 0.5, 0));
  }

  update(dt, input, world) {
    if (this.occupied && input) {
      this.rotorSpeed = THREE.MathUtils.lerp(this.rotorSpeed, 24, 2.5 * dt);
      const move = input.getMoveVector();
      const ascend = input.isDown('jump') ? 1 : 0;
      const descend = input.isDown('crouch') ? 1 : 0;

      const fwdX = Math.sin(this.yaw);
      const fwdZ = Math.cos(this.yaw);
      const rightX = Math.cos(this.yaw);
      const rightZ = -Math.sin(this.yaw);

      const thrust = 18 * move.y;
      this.body.velocity.x += (fwdX * thrust + rightX * move.x * 8) * dt;
      this.body.velocity.z += (fwdZ * thrust + rightZ * move.x * 8) * dt;
      this.body.velocity.y += (ascend * 16 - descend * 14 - this.body.velocity.y * 1.8) * dt;

      if (input.isRawDown('KeyQ')) this.yaw += 1.4 * dt;
      this.yaw -= move.x * 1.1 * dt;

      this.pitchTilt = THREE.MathUtils.lerp(this.pitchTilt, move.y * 0.22, 6 * dt);
      this.rollTilt = THREE.MathUtils.lerp(this.rollTilt, -move.x * 0.24, 6 * dt);
      this.rpm = Math.min(1, this.rotorSpeed / 24);
    } else {
      this.rotorSpeed = THREE.MathUtils.lerp(this.rotorSpeed, 0, 1.5 * dt);
      this.body.velocity.y -= 9.8 * dt;
      this.pitchTilt = THREE.MathUtils.lerp(this.pitchTilt, 0, 4 * dt);
      this.rollTilt = THREE.MathUtils.lerp(this.rollTilt, 0, 4 * dt);
      this.rpm = this.rotorSpeed / 24;
    }

    this.mainRotor.rotation.y += this.rotorSpeed * dt;
    this.tailRotor.rotation.x += this.rotorSpeed * 1.8 * dt;

    super.update(dt, input, world);
    this.visual.rotation.x = this.pitchTilt;
    this.visual.rotation.z = this.rollTilt;
  }
}
