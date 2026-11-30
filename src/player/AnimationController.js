import * as THREE from 'three';

/**
 * Procedural skeletal animation mixer for Aria Vance.
 * Smoothly interpolates hip/spine/limb/hair bones based on locomotion, climb,
 * parkour, aiming, melee, and wardrobe poses.
 */
export class AnimationController {
  constructor(character) {
    this.char = character;
    this.time = 0;
    this.blinkTimer = 2.6;
    this.blinkPhase = 0;
    this.meleeTimer = 0;
    this.wardrobePose = 'idle';
  }

  triggerMelee() {
    this.meleeTimer = 0.38;
  }

  update(dt, state) {
    this.time += dt;
    const b = this.char.bones;
    const damp = 1 - Math.exp(-14 * dt);

    // Subtle eyelid blink
    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.blinkPhase = 0.14;
      this.blinkTimer = 2.5 + Math.random() * 3.2;
    }
    if (this.blinkPhase > 0) this.blinkPhase = Math.max(0, this.blinkPhase - dt);
    const lidScaleY = this.blinkPhase > 0 ? 4.2 : 1.0;
    if (this.char.eyelids) {
      for (const lid of this.char.eyelids) {
        lid.scale.y = lidScaleY;
      }
    }

    const speed = state.horizontalSpeed || 0;
    const mode = state.mode || 'idle'; // idle, walk, run, sprint, crouch, prone, jump, slide, climb, swing, beam, wardrobe
    const aiming = Boolean(state.aiming);
    const weaponId = state.weaponId || 'bow';

    let hipY = 0.92;
    let spineX = 0;
    let chestY = 0;
    let armLX = 0.08, armLY = 0, armLZ = 0.14;
    let armRX = 0.08, armRY = 0, armRZ = -0.14;
    let foreLX = -0.18, foreRX = -0.18;
    let thighLX = 0, thighRX = 0, shinLX = 0, shinRX = 0;

    if (mode === 'wardrobe') {
      const breath = Math.sin(this.time * 2.1) * 0.015;
      spineX = breath;
      if (this.wardrobePose === 'bow_aim') {
        chestY = -0.5;
        armLX = -1.35;
        armLZ = 0.2;
        armRX = -1.25;
        foreRX = -1.2;
      } else if (this.wardrobePose === 'pistol_ready') {
        armRX = -1.15;
        foreRX = -0.3;
        armLX = -0.8;
        foreLX = -0.6;
      } else if (this.wardrobePose === 'crouch_alert') {
        hipY = 0.64;
        spineX = 0.35;
        thighLX = -1.1;
        shinLX = 1.45;
        thighRX = -0.85;
        shinRX = 1.2;
      } else {
        // Confident explorer stance
        armLX = 0.05;
        armLZ = 0.18;
        armRX = 0.08;
        armRZ = -0.2;
      }
    } else if (mode === 'prone') {
      hipY = 0.22;
      spineX = 1.42;
      const crawl = Math.sin(this.time * 5.2) * (speed > 0.2 ? 0.45 : 0);
      armLX = -1.3 + crawl;
      armRX = -1.3 - crawl;
      thighLX = -crawl * 0.6;
      thighRX = crawl * 0.6;
    } else if (mode === 'slide') {
      hipY = 0.52;
      spineX = -0.42;
      thighLX = -1.1;
      shinLX = 0.25;
      thighRX = -0.45;
      shinRX = 1.35;
      armLX = -0.5;
      armRX = 0.45;
    } else if (mode === 'climb') {
      const climbWave = Math.sin(this.time * 6.0) * (state.climbMoving ? 0.55 : 0.05);
      hipY = 0.92;
      spineX = 0.14;
      armLX = -2.2 + climbWave;
      armRX = -2.2 - climbWave;
      foreLX = -0.6;
      foreRX = -0.6;
      thighLX = -0.6 - climbWave * 0.6;
      thighRX = -0.6 + climbWave * 0.6;
      shinLX = 0.9;
      shinRX = 0.9;
    } else if (mode === 'swing') {
      hipY = 0.88;
      armLX = -2.85;
      armRX = -2.85;
      thighLX = -0.45;
      shinLX = 0.7;
      thighRX = -0.25;
      shinRX = 0.4;
    } else if (mode === 'jump') {
      hipY = 0.96;
      spineX = 0.12;
      thighLX = -0.55;
      shinLX = 0.85;
      thighRX = 0.2;
      shinRX = 0.35;
      armLX = -0.4;
      armLZ = 0.45;
      armRX = -0.4;
      armRZ = -0.45;
    } else if (mode === 'crouch') {
      hipY = 0.62;
      spineX = 0.3;
      const walk = speed > 0.2 ? Math.sin(this.time * 6.8) : 0;
      thighLX = -0.9 + walk * 0.45;
      shinLX = 1.25 - walk * 0.25;
      thighRX = -0.9 - walk * 0.45;
      shinRX = 1.25 + walk * 0.25;
      armLX = -0.2 + walk * 0.25;
      armRX = -0.2 - walk * 0.25;
    } else if (speed > 0.25) {
      const freq = mode === 'sprint' ? 11.2 : 7.8;
      const amp = mode === 'sprint' ? 0.88 : 0.52;
      const s = Math.sin(this.time * freq);
      hipY = 0.92 + Math.abs(Math.cos(this.time * freq)) * (mode === 'sprint' ? 0.05 : 0.025);
      spineX = mode === 'sprint' ? 0.26 : 0.1;
      thighLX = s * amp;
      thighRX = -s * amp;
      shinLX = Math.max(0, -s * amp * 1.15);
      shinRX = Math.max(0, s * amp * 1.15);
      armLX = -s * amp * 0.75;
      armRX = s * amp * 0.75;
      foreLX = -0.55;
      foreRX = -0.55;
      if (mode === 'beam') {
        armLZ = 1.15;
        armRZ = -1.15;
        armLX = Math.sin(this.time * 3.5) * 0.18;
        armRX = -Math.sin(this.time * 3.5) * 0.18;
      }
    } else {
      // Idle breathing
      const breath = Math.sin(this.time * 2.2);
      hipY = 0.92 + breath * 0.008;
      spineX = breath * 0.018;
    }

    // Aiming upper-body override
    if (aiming && mode !== 'climb' && mode !== 'swing') {
      if (weaponId === 'bow') {
        chestY = -0.55;
        armLX = -1.42 + (state.aimPitch || 0) * 0.7;
        armLZ = 0.18;
        foreLX = -0.08;
        armRX = -1.3 + (state.aimPitch || 0) * 0.7;
        armRY = -0.25;
        foreRX = -1.35 + (state.drawProgress || 0) * 0.25;
      } else {
        armRX = -1.48 + (state.aimPitch || 0) * 0.8;
        foreRX = -0.15;
        armLX = -1.15 + (state.aimPitch || 0) * 0.8;
        armLY = 0.35;
        foreLX = -0.65;
      }
    }

    // Melee slash override
    if (this.meleeTimer > 0) {
      this.meleeTimer = Math.max(0, this.meleeTimer - dt);
      const p = 1 - this.meleeTimer / 0.38;
      chestY = THREE.MathUtils.lerp(-0.6, 0.7, p);
      armRX = -1.2;
      armRY = THREE.MathUtils.lerp(-1.1, 0.9, p);
      foreRX = -0.4;
    }

    b.hips.position.y = THREE.MathUtils.lerp(b.hips.position.y, hipY, damp);
    b.spine.rotation.x = THREE.MathUtils.lerp(b.spine.rotation.x, spineX, damp);
    b.chest.rotation.y = THREE.MathUtils.lerp(b.chest.rotation.y, chestY, damp);

    b.upperArmL.rotation.set(
      THREE.MathUtils.lerp(b.upperArmL.rotation.x, armLX, damp),
      THREE.MathUtils.lerp(b.upperArmL.rotation.y, armLY, damp),
      THREE.MathUtils.lerp(b.upperArmL.rotation.z, armLZ, damp)
    );
    b.upperArmR.rotation.set(
      THREE.MathUtils.lerp(b.upperArmR.rotation.x, armRX, damp),
      THREE.MathUtils.lerp(b.upperArmR.rotation.y, armRY, damp),
      THREE.MathUtils.lerp(b.upperArmR.rotation.z, armRZ, damp)
    );
    b.forearmL.rotation.x = THREE.MathUtils.lerp(b.forearmL.rotation.x, foreLX, damp);
    b.forearmR.rotation.x = THREE.MathUtils.lerp(b.forearmR.rotation.x, foreRX, damp);

    b.thighL.rotation.x = THREE.MathUtils.lerp(b.thighL.rotation.x, thighLX, damp);
    b.thighR.rotation.x = THREE.MathUtils.lerp(b.thighR.rotation.x, thighRX, damp);
    b.shinL.rotation.x = THREE.MathUtils.lerp(b.shinL.rotation.x, shinLX, damp);
    b.shinR.rotation.x = THREE.MathUtils.lerp(b.shinR.rotation.x, shinRX, damp);

    // Secondary hair physics bounce
    if (b.hairSwingPivot) {
      const targetHairX = -0.15 - Math.min(0.65, speed * 0.09) + Math.sin(this.time * 4.5) * (0.04 + speed * 0.025);
      const targetHairZ = Math.cos(this.time * 3.8) * (0.03 + speed * 0.015);
      b.hairSwingPivot.rotation.x = THREE.MathUtils.lerp(b.hairSwingPivot.rotation.x, targetHairX, damp);
      b.hairSwingPivot.rotation.z = THREE.MathUtils.lerp(b.hairSwingPivot.rotation.z, targetHairZ, damp);
    }
  }
}
