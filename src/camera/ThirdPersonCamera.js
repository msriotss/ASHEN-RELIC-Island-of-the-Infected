import * as THREE from 'three';

const _rayOrigin = new THREE.Vector3();
const _rayDir = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();

/**
 * Spring-arm third-person camera supporting orbit, obstacle pull-in,
 * shoulder swap, ADS + Rifle scope zoom, camera shake, vehicle chase modes,
 * cutscene rails, and Wardrobe turntable inspection.
 */
export class ThirdPersonCamera {
  constructor(camera) {
    this.camera = camera;
    this.yaw = Math.PI;
    this.pitch = 0.18;
    this.shoulderSide = 1; // 1 = right, -1 = left
    this.distance = 3.9;
    this.currentPos = new THREE.Vector3(0, 3, 14);
    this.currentLook = new THREE.Vector3(0, 1.5, 10);

    this.shakeTrauma = 0;
    this.fovBase = 62;
    this.currentFov = 62;
    this.hitStopTimer = 0;

    this.vehicleMode = 0; // 0: chase close, 1: chase far, 2: hood/cockpit
    this.wardrobeFocus = 'full';
    this.wardrobeOrbitYaw = 0.25;
    this.cutsceneTime = 0;

    this.raycaster = new THREE.Raycaster();
  }

  swapShoulder() {
    this.shoulderSide *= -1;
  }

  cycleVehicleMode() {
    this.vehicleMode = (this.vehicleMode + 1) % 3;
  }

  addShake(amount) {
    this.shakeTrauma = Math.min(1, this.shakeTrauma + amount);
  }

  triggerHitStop(duration = 0.055) {
    this.hitStopTimer = Math.max(this.hitStopTimer, duration);
  }

  getAimRay(rayOut) {
    rayOut.setFromCamera(new THREE.Vector2(0, 0), this.camera);
    return rayOut;
  }

  updateMenuPreview(dt, centerPos) {
    this.cutsceneTime += dt;
    const angle = this.cutsceneTime * 0.12 + 0.6;
    const r = 11.5;
    this.camera.position.set(
      centerPos.x + Math.sin(angle) * r,
      centerPos.y + 3.4 + Math.sin(this.cutsceneTime * 0.3) * 0.4,
      centerPos.z + Math.cos(angle) * r
    );
    this.camera.lookAt(centerPos.x, centerPos.y + 1.4, centerPos.z - 2);
  }

  updateCutscene(dt, playerPos) {
    this.cutsceneTime += dt;
    const angle = 0.8 + this.cutsceneTime * 0.18;
    this.camera.position.set(
      playerPos.x + Math.sin(angle) * 5.2,
      playerPos.y + 2.2 + Math.sin(this.cutsceneTime * 0.6) * 0.25,
      playerPos.z + Math.cos(angle) * 5.2
    );
    this.camera.lookAt(playerPos.x, playerPos.y + 1.25, playerPos.z);
    if (this.camera.fov !== 52) {
      this.camera.fov = 52;
      this.camera.updateProjectionMatrix();
    }
  }

  updateWardrobe(dt, playerPos, dragDeltaX) {
    this.wardrobeOrbitYaw += dragDeltaX * 1.4;
    let dist = 2.65;
    let targetY = playerPos.y + 1.02;
    let camYOffset = 0.15;

    if (this.wardrobeFocus === 'face') {
      dist = 0.88;
      targetY = playerPos.y + 1.54;
      camYOffset = 0.04;
    } else if (this.wardrobeFocus === 'upper') {
      dist = 1.55;
      targetY = playerPos.y + 1.22;
      camYOffset = 0.08;
    } else if (this.wardrobeFocus === 'boots') {
      dist = 1.45;
      targetY = playerPos.y + 0.38;
      camYOffset = 0.12;
    }

    const desiredX = playerPos.x + Math.sin(this.wardrobeOrbitYaw) * dist + 0.42;
    const desiredZ = playerPos.z + Math.cos(this.wardrobeOrbitYaw) * dist;
    const desiredY = targetY + camYOffset;

    const damp = 1 - Math.exp(-10 * dt);
    this.currentPos.lerp(new THREE.Vector3(desiredX, desiredY, desiredZ), damp);
    this.currentLook.lerp(new THREE.Vector3(playerPos.x - 0.35, targetY, playerPos.z), damp);
    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);

    if (Math.abs(this.camera.fov - 45) > 0.2) {
      this.camera.fov = 45;
      this.camera.updateProjectionMatrix();
    }
  }

  update(dt, input, player, world, weaponSystem) {
    const look = input.consumeLookDelta();
    const activeWeapon = weaponSystem?.getActiveWeapon();
    const scopeMult = player.isAiming && activeWeapon?.id === 'rifle' ? activeWeapon.scopeZoom : 1;
    const lookScale = scopeMult > 1 ? 0.38 / (scopeMult * 0.5) : 1.0;

    this.yaw -= look.dx * lookScale;
    this.pitch = THREE.MathUtils.clamp(this.pitch - look.dy * lookScale, -0.78, 1.08);
    player.aimPitch = this.pitch;

    // Vehicle chase camera
    if (player.mountedVehicle) {
      const v = player.mountedVehicle;
      const dist = this.vehicleMode === 0 ? 5.6 : this.vehicleMode === 1 ? 8.2 : 1.2;
      const height = this.vehicleMode === 0 ? 2.4 : this.vehicleMode === 1 ? 3.5 : 1.55;
      const backYaw = v.yaw + Math.PI + (this.vehicleMode === 2 ? 0 : look.dx * 0.2);

      _desiredPos.set(
        v.position.x + Math.sin(backYaw) * dist,
        v.position.y + height,
        v.position.z + Math.cos(backYaw) * dist
      );
      if (this.vehicleMode === 2) {
        _desiredPos.set(
          v.position.x + Math.sin(v.yaw) * 0.65,
          v.position.y + 1.45,
          v.position.z + Math.cos(v.yaw) * 0.65
        );
      }

      const damp = 1 - Math.exp(-9 * dt);
      this.currentPos.lerp(_desiredPos, damp);
      const targetLook = new THREE.Vector3(
        v.position.x + Math.sin(v.yaw) * 5,
        v.position.y + 1.15,
        v.position.z + Math.cos(v.yaw) * 5
      );
      this.currentLook.lerp(targetLook, damp);
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.currentLook);

      const speedFov = Math.min(18, v.getSpeedKmh() * 0.16);
      this._applyFov(dt, 64 + speedFov);
      return;
    }

    // Standard / ADS third-person orbit
    const aim = player.isAiming;
    const isCrouch = player.controller.stance === 'crouch';
    const isProne = player.controller.stance === 'prone';
    const targetHeight = isProne ? 0.45 : isCrouch ? 1.05 : 1.48;

    let targetDist = aim ? (activeWeapon?.id === 'rifle' ? 0.9 : 1.95) : 3.8;
    const shoulderOffset = (aim ? 0.56 : 0.46) * this.shoulderSide;

    const cosP = Math.cos(this.pitch);
    const sinP = Math.sin(this.pitch);
    const sinY = Math.sin(this.yaw);
    const cosY = Math.cos(this.yaw);

    // Pivot on player shoulder
    _rayOrigin.set(
      player.position.x + cosY * shoulderOffset,
      player.position.y + targetHeight,
      player.position.z - sinY * shoulderOffset
    );

    _rayDir.set(-sinY * cosP, sinP, -cosY * cosP).normalize();

    // Obstacle collision pull-in against world environment meshes
    if (world?.raycastTargets?.length) {
      this.raycaster.set(_rayOrigin, _rayDir);
      this.raycaster.far = targetDist;
      const hits = this.raycaster.intersectObjects(world.raycastTargets, false);
      if (hits.length > 0 && hits[0].distance < targetDist) {
        targetDist = Math.max(0.65, hits[0].distance - 0.22);
      }
    }

    _desiredPos.copy(_rayOrigin).addScaledVector(_rayDir, targetDist);

    // Keep camera safely above terrain
    if (world) {
      const groundH = world.getHeightAt(_desiredPos.x, _desiredPos.z) + 0.35;
      if (_desiredPos.y < groundH) _desiredPos.y = groundH;
    }

    const followDamp = 1 - Math.exp(-(aim ? 24 : 15) * dt);
    this.currentPos.lerp(_desiredPos, followDamp);

    // Shake decay
    if (this.shakeTrauma > 0) {
      const shake = this.shakeTrauma * this.shakeTrauma * 0.16;
      this.currentPos.x += (Math.random() - 0.5) * shake;
      this.currentPos.y += (Math.random() - 0.5) * shake;
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.4);
    }

    const lookAhead = 12;
    const lookTarget = new THREE.Vector3(
      _rayOrigin.x + sinY * cosP * lookAhead,
      _rayOrigin.y - sinP * lookAhead,
      _rayOrigin.z + cosY * cosP * lookAhead
    );
    this.currentLook.lerp(lookTarget, followDamp);

    this.camera.position.copy(this.currentPos);
    this.camera.lookAt(this.currentLook);

    // Dynamic FOV (sprint kick, ADS zoom, Scope 2x/4x)
    let desiredFov = this.fovBase;
    if (aim) {
      if (activeWeapon?.id === 'rifle') {
        desiredFov = scopeMult >= 4 ? 19 : 31;
      } else {
        desiredFov = 46;
      }
    } else if (player.controller.velocity.length() > 5.8) {
      desiredFov = 69;
    }
    this._applyFov(dt, desiredFov);
  }

  _applyFov(dt, target) {
    this.currentFov = THREE.MathUtils.lerp(this.currentFov, target, 1 - Math.exp(-12 * dt));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.08) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }
  }
}
