import * as THREE from 'three';

const _moveWorld = new THREE.Vector3();
const _fwd = new THREE.Vector3();
const _right = new THREE.Vector3();

/**
 * Kinematic capsule character controller for crisp Tomb Raider-style responsiveness.
 * Resolves terrain height, solid boxes, climbable walls, beams, and platform surfaces.
 */
export class PlayerController {
  constructor(player) {
    this.player = player;
    this.position = new THREE.Vector3(0, 1.5, 10);
    this.velocity = new THREE.Vector3();
    this.yaw = Math.PI; // facing north (-Z)
    this.radius = 0.38;
    this.grounded = false;
    this.coyoteTimer = 0;
    this.jumpBuffer = 0;
    this.stance = 'stand'; // stand | crouch | prone
    this.stepTimer = 0;
    this.currentSurface = 'grass';
    this.fallPeakY = 0;
    this.noiseLevel = 0;
  }

  update(dt, input, cameraYaw, world, audio) {
    const p = this.player;
    const climb = p.climb;
    const parkour = p.parkour;
    const move = input.getMoveVector();
    const jumpPressed = input.wasPressed('jump');
    const crouchPressed = input.wasPressed('crouch');
    const pronePressed = input.wasPressed('prone');
    const slidePressed = input.wasPressed('slide');
    const sprintHeld = input.isDown('sprint');

    if (jumpPressed) this.jumpBuffer = 0.14;
    else this.jumpBuffer = Math.max(0, this.jumpBuffer - dt);

    // 1. Handle Rope Swing
    if (parkour.isSwinging) {
      const res = parkour.updateRope(dt, move.y, jumpPressed);
      if (res?.action === 'swing') {
        this.position.copy(res.position);
        this.yaw = res.yaw;
        this.velocity.set(0, 0, 0);
        this.noiseLevel = 0.25;
        return { mode: 'swing', horizontalSpeed: 3.5 };
      } else if (res?.action === 'launch') {
        this.position.copy(res.position);
        this.velocity.copy(res.velocity);
        this.grounded = false;
        audio?.sfx?.playJump();
      }
    }

    // 2. Handle Climbing
    if (climb.isClimbing) {
      const res = climb.update(dt, move, jumpPressed, crouchPressed, p.stamina);
      if (res?.action === 'hold') {
        this.position.copy(res.position);
        this.yaw = res.yaw;
        this.velocity.set(0, 0, 0);
        this.grounded = false;
        this.fallPeakY = this.position.y;
        this.noiseLevel = res.moving ? 0.35 : 0.05;
        return { mode: 'climb', horizontalSpeed: 0, climbMoving: res.moving };
      } else if (res?.action === 'mantle') {
        this.position.copy(res.position);
        this.velocity.set(0, 1.5, 0);
        this.grounded = true;
        audio?.sfx?.playJump();
      } else if (res?.action === 'drop') {
        this.velocity.set(0, -1.5, 0);
        this.grounded = false;
      }
    }

    // Check stance toggles
    if (crouchPressed && !parkour.isSliding) {
      this.stance = this.stance === 'crouch' ? 'stand' : 'crouch';
    }
    if (pronePressed && !parkour.isSliding) {
      this.stance = this.stance === 'prone' ? 'stand' : 'prone';
    }

    // Compute camera-relative move direction
    _fwd.set(Math.sin(cameraYaw), 0, Math.cos(cameraYaw));
    _right.set(Math.cos(cameraYaw), 0, -Math.sin(cameraYaw));
    _moveWorld.set(0, 0, 0)
      .addScaledVector(_fwd, move.y)
      .addScaledVector(_right, -move.x);
    if (_moveWorld.lengthSq() > 0.0001) _moveWorld.normalize();

    const isMoving = _moveWorld.lengthSq() > 0.01;
    const canSprint = sprintHeld && isMoving && this.stance === 'stand' && !p.isAiming && p.stamina.canUse(4);

    if (slidePressed && canSprint && this.grounded && !parkour.isSliding) {
      parkour.startSlide(_moveWorld);
      p.stamina.consume(10);
    }

    // Check rope grab mid-air or near gorge
    if (!this.grounded && world?.ropes && parkour.tryGrabRope(this.position, world.ropes)) {
      this.noiseLevel = 0.25;
      return { mode: 'swing', horizontalSpeed: 3 };
    }

    // Check climbable grab
    if (
      (jumpPressed || (!this.grounded && move.y > 0.2)) &&
      world?.climbables &&
      climb.tryGrab(this.position, world.climbables, this.velocity.y)
    ) {
      this.noiseLevel = 0.2;
      return { mode: 'climb', horizontalSpeed: 0, climbMoving: false };
    }

    // Check vault over waist-high obstacles
    if (jumpPressed && this.grounded && world?.vaultables) {
      const vaultTarget = parkour.tryVault(this.position, this.yaw, world.vaultables);
      if (vaultTarget) {
        this.position.copy(vaultTarget);
        this.velocity.y = 2.0;
        audio?.sfx?.playJump();
      }
    }

    // Determine target speed
    let speed = 4.6;
    if (parkour.updateSlide(dt)) {
      _moveWorld.copy(parkour.slideDir);
      speed = 8.4;
    } else if (this.stance === 'prone') {
      speed = 1.65;
    } else if (this.stance === 'crouch') {
      speed = 2.65;
    } else if (p.isAiming) {
      speed = 2.8;
    } else if (canSprint) {
      speed = 7.4;
      p.stamina.consume(14 * dt);
    }

    p.stamina.update(dt, canSprint || climb.isClimbing);

    const targetVx = isMoving || parkour.isSliding ? _moveWorld.x * speed : 0;
    const targetVz = isMoving || parkour.isSliding ? _moveWorld.z * speed : 0;
    const accel = this.grounded ? 14 : 5.5;
    const blend = 1 - Math.exp(-accel * dt);

    this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, targetVx, blend);
    this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, targetVz, blend);

    // Character orientation
    if (p.isAiming) {
      const diff = Math.atan2(Math.sin(cameraYaw - this.yaw), Math.cos(cameraYaw - this.yaw));
      this.yaw += diff * (1 - Math.exp(-18 * dt));
    } else if (isMoving) {
      const targetYaw = Math.atan2(_moveWorld.x, _moveWorld.z);
      const diff = Math.atan2(Math.sin(targetYaw - this.yaw), Math.cos(targetYaw - this.yaw));
      this.yaw += diff * (1 - Math.exp(-12 * dt));
    }

    // Gravity & Jump
    if (this.grounded) {
      this.coyoteTimer = 0.14;
      this.fallPeakY = this.position.y;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
      this.fallPeakY = Math.max(this.fallPeakY, this.position.y);
    }

    if (this.jumpBuffer > 0 && this.coyoteTimer > 0 && this.stance !== 'prone') {
      this.velocity.y = 7.25;
      this.grounded = false;
      this.coyoteTimer = 0;
      this.jumpBuffer = 0;
      this.stance = 'stand';
      p.stamina.consume(8);
      audio?.sfx?.playJump();
    }

    this.velocity.y -= 20.5 * dt;
    this.velocity.y = Math.max(-26, this.velocity.y);

    // Horizontal motion + AABB collision pushout
    this.position.x += this.velocity.x * dt;
    this.position.z += this.velocity.z * dt;
    this._resolveHorizontalCollisions(world);

    // World bounds clamp
    this.position.x = THREE.MathUtils.clamp(this.position.x, -85, 85);
    this.position.z = THREE.MathUtils.clamp(this.position.z, -245, 36);

    // Vertical resolution against terrain, beams, and platforms
    this.position.y += this.velocity.y * dt;
    const terrainY = world ? world.getHeightAt(this.position.x, this.position.z) : 0;
    const platY = world ? world.getPlatformHeightAt(this.position.x, this.position.z, this.position.y + 0.6) : null;
    const beamY = world?.beams ? parkour.checkBeam(this.position, world.beams) : null;

    let floorY = terrainY;
    if (platY !== null && platY > floorY) floorY = platY;
    if (beamY !== null && beamY > floorY) floorY = beamY;

    if (this.position.y <= floorY) {
      if (!this.grounded && this.velocity.y < -12.5) {
        const drop = this.fallPeakY - floorY;
        if (drop > 6.5) {
          p.takeDamage(Math.min(45, (drop - 6.0) * 7), 'fall');
        }
        audio?.sfx?.playFootstep(this.currentSurface);
      }
      this.position.y = floorY;
      this.velocity.y = 0;
      this.grounded = true;
    } else if (this.position.y > floorY + 0.12) {
      this.grounded = false;
    }

    // River / Mud surface & Weathering
    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    const inWater = world ? world.isWaterAt(this.position.x, this.position.z, this.position.y) : false;
    if (inWater) {
      this.currentSurface = 'water';
      p.character.setWeathering(
        p.character.weathering.dirt,
        p.character.weathering.blood * 0.96,
        Math.min(1, p.character.weathering.wetness + dt * 0.9)
      );
      if (this.position.y < -2.4) {
        // Deep gorge water pushback toward safe bank
        p.takeDamage(18 * dt, 'gorge');
      }
    } else if (beamY !== null || platY !== null) {
      this.currentSurface = platY !== null ? 'stone' : 'wood';
    } else {
      this.currentSurface = Math.abs(this.position.x) < 6 ? 'mud' : 'grass';
    }

    // Noise radius & footsteps
    if (!this.grounded) {
      this.noiseLevel = 0.35;
    } else if (parkour.isSliding) {
      this.noiseLevel = 0.8;
    } else if (horizSpeed < 0.3) {
      this.noiseLevel = 0.04;
    } else if (this.stance === 'prone') {
      this.noiseLevel = 0.12;
    } else if (this.stance === 'crouch') {
      this.noiseLevel = 0.25;
    } else if (canSprint) {
      this.noiseLevel = 1.0;
    } else {
      this.noiseLevel = 0.55;
    }

    if (this.grounded && horizSpeed > 0.7 && !parkour.isSliding) {
      this.stepTimer -= dt * (horizSpeed / 3.8);
      if (this.stepTimer <= 0) {
        this.stepTimer = 0.42;
        audio?.sfx?.playFootstep(this.currentSurface);
      }
    }

    let mode = 'idle';
    if (!this.grounded) mode = 'jump';
    else if (parkour.isSliding) mode = 'slide';
    else if (this.stance === 'prone') mode = 'prone';
    else if (this.stance === 'crouch') mode = 'crouch';
    else if (parkour.onBeam && horizSpeed > 0.3) mode = 'beam';
    else if (canSprint && horizSpeed > 5.2) mode = 'sprint';
    else if (horizSpeed > 0.4) mode = 'walk';

    return {
      mode,
      horizontalSpeed: horizSpeed,
      canSprint,
    };
  }

  _resolveHorizontalCollisions(world) {
    if (!world?.colliders) return;
    const yBottom = this.position.y + 0.18;
    const yTop = this.position.y + (this.stance === 'prone' ? 0.55 : 1.65);

    for (const box of world.colliders) {
      if (box.disabled) continue;
      if (yTop < box.minY || yBottom > box.maxY) continue;
      // Step-up grace
      if (box.maxY - this.position.y <= 0.45 && this.grounded) {
        this.position.y = Math.max(this.position.y, box.maxY);
        continue;
      }

      const closestX = THREE.MathUtils.clamp(this.position.x, box.minX, box.maxX);
      const closestZ = THREE.MathUtils.clamp(this.position.z, box.minZ, box.maxZ);
      const dx = this.position.x - closestX;
      const dz = this.position.z - closestZ;
      const distSq = dx * dx + dz * dz;

      if (distSq < this.radius * this.radius) {
        const dist = Math.sqrt(distSq);
        if (dist > 0.0001) {
          const push = this.radius - dist;
          this.position.x += (dx / dist) * push;
          this.position.z += (dz / dist) * push;
        } else {
          // Inside box fallback push
          this.position.z += this.radius;
        }
      }
    }
  }
}
