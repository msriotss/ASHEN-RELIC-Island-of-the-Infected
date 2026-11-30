import * as THREE from 'three';
import { CharacterBuilder } from './CharacterBuilder.js';
import { AnimationController } from './AnimationController.js';
import { StaminaSystem } from './StaminaSystem.js';
import { ClimbSystem } from './ClimbSystem.js';
import { ParkourSystem } from './ParkourSystem.js';
import { PlayerController } from './PlayerController.js';

/**
 * Top-level Player entity combining Aria's 3D character mesh, controller,
 * traversal systems, flashlight, vehicle occupancy, and survival stats.
 */
export class Player {
  constructor(scene, assets, eventBus) {
    this.scene = scene;
    this.bus = eventBus;
    this.character = new CharacterBuilder(assets);
    this.anim = new AnimationController(this.character);
    this.stamina = new StaminaSystem(100);
    this.climb = new ClimbSystem();
    this.parkour = new ParkourSystem();
    this.controller = new PlayerController(this);

    this.hp = 100;
    this.maxHp = 100;
    this.godMode = false;
    this.isAiming = false;
    this.aimPitch = 0;
    this.flashlightOn = false;
    this.flashlightBattery = 100;
    this.mountedVehicle = null;
    this.damageFlash = 0;

    // Grounded contact shadow under Aria
    const shadowGeo = new THREE.PlaneGeometry(0.95, 0.95);
    shadowGeo.rotateX(-Math.PI / 2);
    const shadowMat = new THREE.MeshBasicMaterial({
      map: assets?.textures?.contactShadow || null,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
    });
    this.contactShadow = new THREE.Mesh(shadowGeo, shadowMat);
    this.contactShadow.position.y = 0.03;
    this.character.root.add(this.contactShadow);

    // Tactical Flashlight attached to chest
    this.flashlight = new THREE.SpotLight('#e8f4ff', 0, 26, Math.PI * 0.22, 0.55, 1.4);
    this.flashlight.position.set(0.14, 0.12, 0.14);
    this.flashlightTarget = new THREE.Object3D();
    this.flashlightTarget.position.set(0.1, -0.05, 8);
    this.character.bones.chest.add(this.flashlight);
    this.character.bones.chest.add(this.flashlightTarget);
    this.flashlight.target = this.flashlightTarget;

    scene.add(this.character.root);
  }

  get position() {
    return this.controller.position;
  }

  get yaw() {
    return this.controller.yaw;
  }

  setPosition(x, y, z) {
    this.controller.position.set(x, y, z);
    this.controller.velocity.set(0, 0, 0);
    this.controller.fallPeakY = y;
    this.character.root.position.copy(this.controller.position);
  }

  heal(amount) {
    this.hp = Math.min(this.maxHp, this.hp + amount);
    this.character.setWeathering(
      this.character.weathering.dirt,
      Math.max(0, this.character.weathering.blood - 0.5),
      this.character.weathering.wetness
    );
    this.bus.emit('playerHealth', { hp: this.hp, maxHp: this.maxHp });
  }

  takeDamage(amount, source = 'enemy') {
    if (this.godMode || this.hp <= 0) return;
    this.hp = Math.max(0, this.hp - amount);
    this.damageFlash = 1.0;
    this.character.setWeathering(
      this.character.weathering.dirt,
      Math.min(1, this.character.weathering.blood + 0.35),
      this.character.weathering.wetness
    );
    this.bus.emit('playerDamaged', { amount, source, hp: this.hp, maxHp: this.maxHp });
    if (this.hp <= 0) {
      this.bus.emit('playerDied', source);
    }
  }

  toggleFlashlight() {
    if (this.flashlightBattery <= 0 && !this.flashlightOn) {
      this.bus.emit('toast', 'Flashlight battery depleted (use Battery in Inventory)');
      return;
    }
    this.flashlightOn = !this.flashlightOn;
  }

  update(dt, input, cameraYaw, world, audio, weaponSystem, isRaining) {
    if (this.damageFlash > 0) {
      this.damageFlash = Math.max(0, this.damageFlash - dt * 2.2);
    }

    // Rain / mud weathering
    if (isRaining) {
      this.character.setWeathering(
        Math.min(0.65, this.character.weathering.dirt + dt * 0.01),
        this.character.weathering.blood,
        Math.min(1, this.character.weathering.wetness + dt * 0.14)
      );
    } else if (this.character.weathering.wetness > 0) {
      this.character.setWeathering(
        this.character.weathering.dirt,
        this.character.weathering.blood,
        Math.max(0, this.character.weathering.wetness - dt * 0.05)
      );
    }

    // Flashlight battery & intensity
    if (this.flashlightOn) {
      this.flashlightBattery = Math.max(0, this.flashlightBattery - dt * 0.45);
      if (this.flashlightBattery <= 0) this.flashlightOn = false;
    }
    this.flashlight.intensity = this.flashlightOn ? 4.2 : 0;

    if (this.mountedVehicle) {
      this.character.root.visible = this.mountedVehicle.showRider;
      if (this.mountedVehicle.showRider) {
        this.character.root.position.copy(this.mountedVehicle.getRiderSeatWorld());
        this.character.root.rotation.y = this.mountedVehicle.yaw;
        this.anim.update(dt, { mode: 'crouch', horizontalSpeed: 0 });
      }
      this.controller.position.copy(this.mountedVehicle.position);
      return;
    }

    this.character.root.visible = true;
    const moveState = this.controller.update(dt, input, cameraYaw, world, audio);

    this.character.root.position.copy(this.controller.position);
    this.character.root.rotation.y = this.controller.yaw;

    // Grounded contact shadow height
    const groundY = world ? world.getHeightAt(this.position.x, this.position.z) : 0;
    const heightAbove = Math.max(0, this.position.y - groundY);
    this.contactShadow.visible = heightAbove < 3.5;
    this.contactShadow.material.opacity = Math.max(0, 0.55 - heightAbove * 0.14);

    const activeWeapon = weaponSystem?.getActiveWeapon();
    this.anim.update(dt, {
      ...moveState,
      aiming: this.isAiming,
      aimPitch: this.aimPitch,
      weaponId: activeWeapon?.id || 'bow',
      drawProgress: activeWeapon?.drawProgress || 0,
    });
  }

  updateWardrobePreview(dt) {
    this.character.root.visible = true;
    this.contactShadow.visible = true;
    this.flashlight.intensity = 0;
    this.anim.update(dt, { mode: 'wardrobe', horizontalSpeed: 0 });
  }

  serialize() {
    return {
      hp: this.hp,
      maxHp: this.maxHp,
      stamina: this.stamina.current,
      flashlightBattery: this.flashlightBattery,
      position: { x: this.position.x, y: this.position.y, z: this.position.z },
      yaw: this.yaw,
      character: this.character.serialize(),
    };
  }

  deserialize(data) {
    if (!data) return;
    this.hp = data.hp ?? 100;
    this.maxHp = data.maxHp ?? 100;
    this.stamina.current = data.stamina ?? 100;
    this.flashlightBattery = data.flashlightBattery ?? 100;
    if (data.position) {
      this.setPosition(data.position.x, data.position.y, data.position.z);
    }
    if (typeof data.yaw === 'number') this.controller.yaw = data.yaw;
    if (data.character) this.character.deserialize(data.character);
  }
}
