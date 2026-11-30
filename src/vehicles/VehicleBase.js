import * as THREE from 'three';
import * as CANNON from 'cannon-es';

/**
 * Base physics vehicle backed by a cannon-es Body plus Three.js mesh sync,
 * headlights, rider seat offset, and mount/dismount helpers.
 */
export class VehicleBase {
  constructor(scene, physicsWorld, { id, name, position, mass = 220, halfExtents = [0.6, 0.45, 1.1] }) {
    this.id = id;
    this.name = name;
    this.scene = scene;
    this.physicsWorld = physicsWorld;
    this.occupied = false;
    this.showRider = true;
    this.headlightsOn = true;
    this.rpm = 0;
    this.yaw = 0;

    this.root = new THREE.Group();
    this.root.position.set(position.x, position.y, position.z);
    scene.add(this.root);

    this.body = new CANNON.Body({
      mass,
      position: new CANNON.Vec3(position.x, position.y + 0.5, position.z),
      linearDamping: 0.42,
      angularDamping: 0.85,
    });
    this.body.addShape(new CANNON.Box(new CANNON.Vec3(...halfExtents)));
    this.body.allowSleep = false;
    physicsWorld.addBody(this.body);

    this.headlight = new THREE.SpotLight('#fff2d2', 3.5, 34, Math.PI * 0.24, 0.45, 1.3);
    this.headlight.position.set(0, 0.75, 1.0);
    this.headlightTarget = new THREE.Object3D();
    this.headlightTarget.position.set(0, 0.25, 14);
    this.root.add(this.headlight, this.headlightTarget);
    this.headlight.target = this.headlightTarget;
  }

  get position() {
    return this.root.position;
  }

  getSpeedKmh() {
    return Math.hypot(this.body.velocity.x, this.body.velocity.z) * 3.6;
  }

  getRiderSeatWorld() {
    return this.root.position.clone().add(new THREE.Vector3(0, 0.65, 0));
  }

  getDismountPosition() {
    return this.root.position.clone().add(new THREE.Vector3(Math.cos(this.yaw) * 1.5, 0.4, -Math.sin(this.yaw) * 1.5));
  }

  toggleHeadlights() {
    this.headlightsOn = !this.headlightsOn;
    this.headlight.intensity = this.headlightsOn ? 3.5 : 0;
  }

  update(dt, input, world) {
    // Keep body upright and clamped to procedural terrain height
    const groundY = world ? world.getHeightAt(this.body.position.x, this.body.position.z) : 0;
    const minCenterY = groundY + 0.55;
    if (this.body.position.y < minCenterY) {
      this.body.position.y = minCenterY;
      if (this.body.velocity.y < 0) this.body.velocity.y = 0;
    }

    // Clamp world boundaries
    this.body.position.x = THREE.MathUtils.clamp(this.body.position.x, -82, 82);
    this.body.position.z = THREE.MathUtils.clamp(this.body.position.z, -240, 32);

    this.root.position.set(this.body.position.x, this.body.position.y - 0.45, this.body.position.z);
    this.root.rotation.y = this.yaw;
    this.headlight.intensity = this.occupied && this.headlightsOn ? 4.2 : this.headlightsOn ? 1.2 : 0;
  }

  dispose() {
    this.scene.remove(this.root);
    this.physicsWorld.removeBody(this.body);
  }
}
