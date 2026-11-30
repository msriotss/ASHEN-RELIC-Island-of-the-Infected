import * as THREE from 'three';

/**
 * Full modular wardrobe & character customization system for Aria Vance.
 * Supports skin/face/eye/hair/top/pants/boots/gloves/backpack/accessories,
 * dynamic dirt/blood/wetness weathering, and unlockable presets.
 */
export const SKIN_TONES = [
  { id: 'fair', name: 'Porcelain', hex: '#e8c4b0' },
  { id: 'warm', name: 'Sun-Kissed', hex: '#d7a487' },
  { id: 'olive', name: 'Mediterranean', hex: '#c89270' },
  { id: 'tan', name: 'Expedition Tan', hex: '#b67d58' },
  { id: 'brown', name: 'Deep Bronze', hex: '#8b5a3c' },
  { id: 'rich', name: 'Espresso', hex: '#5d3a27' },
];

export const EYE_COLORS = [
  { id: 'hazel', name: 'Amber Hazel', hex: '#7a6338' },
  { id: 'blue', name: 'Glacier Blue', hex: '#4888b8' },
  { id: 'green', name: 'Emerald', hex: '#468a63' },
  { id: 'brown', name: 'Dark Espresso', hex: '#3d281c' },
  { id: 'grey', name: 'Storm Grey', hex: '#778894' },
];

export const WARDROBE_CATALOG = {
  faces: [
    { id: 'aria', name: 'Aria Classic', jawWidth: 0.94, browTilt: 0.04, freckles: true },
    { id: 'claire', name: 'Survivor Sharp', jawWidth: 0.89, browTilt: 0.02, freckles: true },
    { id: 'veteran', name: 'Field Veteran', jawWidth: 1.0, browTilt: 0.08, freckles: false },
    { id: 'ranger', name: 'Jungle Scout', jawWidth: 0.92, browTilt: 0.05, freckles: false },
  ],
  hairstyles: [
    { id: 'ponytail', name: 'Classic Ponytail' },
    { id: 'high_bun', name: 'Survivor High Bun' },
    { id: 'braid', name: 'Expedition Braid' },
    { id: 'side_bangs', name: 'Framing Bangs' },
    { id: 'tac_bob', name: 'Tactical Bob' },
    { id: 'waves', name: 'Shoulder Waves' },
    { id: 'half_up', name: 'Half-Up Tie' },
    { id: 'slicked', name: 'Rain-Slicked Back' },
  ],
  tops: [
    { id: 'tank', name: 'Charcoal Tank Top', defaultPrimary: '#24292d', defaultSecondary: '#15181b', sleeves: false, jacket: false },
    { id: 'red_jacket', name: 'Crimson Leather Jacket', defaultPrimary: '#6d1f1f', defaultSecondary: '#232629', sleeves: true, jacket: true },
    { id: 'utility_vest', name: 'Olive Utility Vest', defaultPrimary: '#46523a', defaultSecondary: '#2d3228', sleeves: false, jacket: true },
    { id: 'tac_shirt', name: 'Tactical Compression', defaultPrimary: '#1f2830', defaultSecondary: '#3b4a54', sleeves: true, jacket: false },
    { id: 'poncho', name: 'Weathered Poncho', defaultPrimary: '#5a4d3d', defaultSecondary: '#362d23', sleeves: true, jacket: true },
    { id: 'parka', name: 'Expedition Parka', defaultPrimary: '#36454f', defaultSecondary: '#8c5327', sleeves: true, jacket: true },
    { id: 'henley', name: 'Sleeveless Henley', defaultPrimary: '#4a5559', defaultSecondary: '#24292b', sleeves: false, jacket: false },
    { id: 'stealth_suit', name: 'Midnight Stealth Suit', defaultPrimary: '#14171c', defaultSecondary: '#25383e', sleeves: true, jacket: false },
  ],
  pants: [
    { id: 'cargo', name: 'Expedition Cargo', defaultColor: '#3e392f', shorts: false },
    { id: 'leggings', name: 'Tactical Leggings', defaultColor: '#1d2228', shorts: false },
    { id: 'shorts', name: 'Tomb Shorts', defaultColor: '#4c4335', shorts: true },
    { id: 'holster_trousers', name: 'Holster Trousers', defaultColor: '#2a2d34', shorts: false },
    { id: 'muddy_jeans', name: 'Weathered Denim', defaultColor: '#2e3e52', shorts: false },
    { id: 'combat_pants', name: 'Camo Combat Pants', defaultColor: '#364131', shorts: false },
  ],
  boots: [
    { id: 'combat', name: 'Combat Boots', color: '#1b1815', height: 0.25 },
    { id: 'hiking', name: 'Trail Hiking Boots', color: '#4f3825', height: 0.19 },
    { id: 'knee_tac', name: 'Knee-High Tactical', color: '#16191c', height: 0.36 },
    { id: 'wraps', name: 'Ankle Cloth Wraps', color: '#5c5346', height: 0.16 },
    { id: 'jungle', name: 'Heavy Jungle Boots', color: '#2b3226', height: 0.28 },
  ],
  gloves: [
    { id: 'fingerless', name: 'Fingerless Leather', color: '#241e1a' },
    { id: 'tactical', name: 'Full Tactical', color: '#1b1f24' },
    { id: 'wraps', name: 'Cloth Hand Wraps', color: '#786f61' },
    { id: 'bare', name: 'Bare Hands', color: null },
  ],
  backpacks: [
    { id: 'small_canvas', name: 'Field Satchel (12 Slots)', capacity: 12, color: '#4e4637', size: [0.24, 0.3, 0.11] },
    { id: 'expedition', name: 'Expedition Pack (16 Slots)', capacity: 16, color: '#394638', size: [0.28, 0.36, 0.15] },
    { id: 'hydration', name: 'Tactical Rig (16 Slots)', capacity: 16, color: '#1f2328', size: [0.25, 0.34, 0.13] },
    { id: 'none', name: 'Minimalist (8 Slots)', capacity: 8, color: null, size: [0, 0, 0] },
  ],
};

export const CHARACTER_PRESETS = [
  {
    id: 'explorer',
    name: 'Explorer (Default)',
    unlockedByDefault: true,
    config: {
      skinTone: '#d7a487',
      face: 'aria',
      eyeColor: '#7a6338',
      hairstyle: 'ponytail',
      hairColor: '#3a2419',
      top: 'tank',
      topPrimary: '#24292d',
      topSecondary: '#15181b',
      pants: 'cargo',
      pantsColor: '#3e392f',
      boots: 'combat',
      gloves: 'fingerless',
      backpack: 'small_canvas',
      accessories: { pendant: true, choker: false, holster: true, goggles: false, scarf: false, harness: true },
    },
  },
  {
    id: 'survivor',
    name: 'Crimson Survivor',
    unlockedByDefault: true,
    config: {
      skinTone: '#e8c4b0',
      face: 'claire',
      eyeColor: '#4888b8',
      hairstyle: 'high_bun',
      hairColor: '#42281c',
      top: 'red_jacket',
      topPrimary: '#6d1f1f',
      topSecondary: '#232629',
      pants: 'muddy_jeans',
      pantsColor: '#2e3e52',
      boots: 'combat',
      gloves: 'fingerless',
      backpack: 'small_canvas',
      accessories: { pendant: false, choker: true, holster: true, goggles: false, scarf: false, harness: false },
    },
  },
  {
    id: 'tactical',
    name: 'Helix Tactical',
    unlockedByDefault: true,
    config: {
      skinTone: '#c89270',
      face: 'veteran',
      eyeColor: '#778894',
      hairstyle: 'tac_bob',
      hairColor: '#1f1b1a',
      top: 'tac_shirt',
      topPrimary: '#1f2830',
      topSecondary: '#3b4a54',
      pants: 'holster_trousers',
      pantsColor: '#2a2d34',
      boots: 'knee_tac',
      gloves: 'tactical',
      backpack: 'hydration',
      accessories: { pendant: false, choker: false, holster: true, goggles: true, scarf: false, harness: true },
    },
  },
  {
    id: 'jungle_ranger',
    name: 'Jungle Ranger',
    unlockedByDefault: false,
    unlockHint: 'Find 1 Relic Fragment or reach Fisherman Hut',
    config: {
      skinTone: '#b67d58',
      face: 'ranger',
      eyeColor: '#468a63',
      hairstyle: 'braid',
      hairColor: '#2d1c13',
      top: 'utility_vest',
      topPrimary: '#46523a',
      topSecondary: '#2d3228',
      pants: 'combat_pants',
      pantsColor: '#364131',
      boots: 'jungle',
      gloves: 'wraps',
      backpack: 'expedition',
      accessories: { pendant: true, choker: false, holster: true, goggles: false, scarf: true, harness: true },
    },
  },
  {
    id: 'midnight_op',
    name: 'Midnight Operative',
    unlockedByDefault: false,
    unlockHint: 'Complete Chapter 1 or unlock via Safe Room',
    config: {
      skinTone: '#d7a487',
      face: 'aria',
      eyeColor: '#4888b8',
      hairstyle: 'side_bangs',
      hairColor: '#141316',
      top: 'stealth_suit',
      topPrimary: '#14171c',
      topSecondary: '#25383e',
      pants: 'leggings',
      pantsColor: '#1d2228',
      boots: 'knee_tac',
      gloves: 'tactical',
      backpack: 'hydration',
      accessories: { pendant: false, choker: true, holster: true, goggles: true, scarf: true, harness: true },
    },
  },
];

export class CharacterBuilder {
  constructor(assets) {
    this.assets = assets;
    this.config = structuredClone(CHARACTER_PRESETS[0].config);
    this.unlockedPresets = new Set(
      CHARACTER_PRESETS.filter((p) => p.unlockedByDefault).map((p) => p.id)
    );
    this.savedOutfitSlots = [null, null, null];

    this.root = new THREE.Group();
    this.bones = {};
    this.materials = {};
    this.weathering = { dirt: 0.08, blood: 0, wetness: 0 };
    this._builtOnce = false;

    this._initMaterials();
    this._createSkeleton();
    this.rebuildAppearance();
  }

  _initMaterials() {
    const texFabric = this.assets?.textures?.fabric || null;
    this.materials.skin = new THREE.MeshStandardMaterial({
      color: this.config.skinTone,
      roughness: 0.62,
      metalness: 0.02,
    });
    this.materials.hair = new THREE.MeshStandardMaterial({
      color: this.config.hairColor,
      roughness: 0.56,
      metalness: 0.08,
    });
    this.materials.eye = new THREE.MeshStandardMaterial({
      color: this.config.eyeColor,
      roughness: 0.18,
      metalness: 0.1,
    });
    this.materials.sclera = new THREE.MeshStandardMaterial({
      color: '#f2ece6',
      roughness: 0.25,
    });
    this.materials.lips = new THREE.MeshStandardMaterial({
      color: '#a3645b',
      roughness: 0.45,
    });
    this.materials.topPrimary = new THREE.MeshStandardMaterial({
      color: this.config.topPrimary,
      map: texFabric,
      roughness: 0.78,
      metalness: 0.06,
    });
    this.materials.topSecondary = new THREE.MeshStandardMaterial({
      color: this.config.topSecondary,
      roughness: 0.65,
      metalness: 0.15,
    });
    this.materials.pants = new THREE.MeshStandardMaterial({
      color: this.config.pantsColor,
      map: texFabric,
      roughness: 0.84,
      metalness: 0.04,
    });
    this.materials.boots = new THREE.MeshStandardMaterial({
      color: '#1b1815',
      roughness: 0.7,
      metalness: 0.12,
    });
    this.materials.gloves = new THREE.MeshStandardMaterial({
      color: '#241e1a',
      roughness: 0.72,
      metalness: 0.08,
    });
    this.materials.metal = new THREE.MeshStandardMaterial({
      color: '#9aa0a6',
      roughness: 0.35,
      metalness: 0.82,
    });
    this.materials.jade = new THREE.MeshStandardMaterial({
      color: '#1f7a64',
      emissive: '#0c3027',
      emissiveIntensity: 0.35,
      roughness: 0.28,
      metalness: 0.15,
    });
    this.materials.backpack = new THREE.MeshStandardMaterial({
      color: '#4e4637',
      map: texFabric,
      roughness: 0.85,
    });
  }

  _createSkeleton() {
    // Root -> Hips (at y=0.92m above ground)
    const hips = new THREE.Group();
    hips.position.y = 0.92;
    this.root.add(hips);
    this.bones.hips = hips;

    const spine = new THREE.Group();
    spine.position.y = 0.11;
    hips.add(spine);
    this.bones.spine = spine;

    const chest = new THREE.Group();
    chest.position.y = 0.18;
    spine.add(chest);
    this.bones.chest = chest;

    const neck = new THREE.Group();
    neck.position.y = 0.22;
    chest.add(neck);
    this.bones.neck = neck;

    const head = new THREE.Group();
    head.position.y = 0.11;
    neck.add(head);
    this.bones.head = head;

    const hairSwingPivot = new THREE.Group();
    hairSwingPivot.position.set(0, 0.05, -0.09);
    head.add(hairSwingPivot);
    this.bones.hairSwingPivot = hairSwingPivot;

    // Arms
    const upperArmL = new THREE.Group();
    upperArmL.position.set(0.18, 0.16, 0);
    chest.add(upperArmL);
    const forearmL = new THREE.Group();
    forearmL.position.set(0, -0.25, 0);
    upperArmL.add(forearmL);
    const handL = new THREE.Group();
    handL.position.set(0, -0.23, 0);
    forearmL.add(handL);

    const upperArmR = new THREE.Group();
    upperArmR.position.set(-0.18, 0.16, 0);
    chest.add(upperArmR);
    const forearmR = new THREE.Group();
    forearmR.position.set(0, -0.25, 0);
    upperArmR.add(forearmR);
    const handR = new THREE.Group();
    handR.position.set(0, -0.23, 0);
    forearmR.add(handR);

    this.bones.upperArmL = upperArmL;
    this.bones.forearmL = forearmL;
    this.bones.handL = handL;
    this.bones.upperArmR = upperArmR;
    this.bones.forearmR = forearmR;
    this.bones.handR = handR;

    // Weapon sockets
    const rightHandWeaponSocket = new THREE.Group();
    handR.add(rightHandWeaponSocket);
    const leftHandWeaponSocket = new THREE.Group();
    handL.add(leftHandWeaponSocket);
    const backWeaponSocket = new THREE.Group();
    backWeaponSocket.position.set(0, 0.08, -0.14);
    chest.add(backWeaponSocket);
    this.bones.rightHandSocket = rightHandWeaponSocket;
    this.bones.leftHandSocket = leftHandWeaponSocket;
    this.bones.backSocket = backWeaponSocket;

    // Legs
    const thighL = new THREE.Group();
    thighL.position.set(0.095, -0.03, 0);
    hips.add(thighL);
    const shinL = new THREE.Group();
    shinL.position.set(0, -0.42, 0);
    thighL.add(shinL);
    const bootL = new THREE.Group();
    bootL.position.set(0, -0.4, 0);
    shinL.add(bootL);

    const thighR = new THREE.Group();
    thighR.position.set(-0.095, -0.03, 0);
    hips.add(thighR);
    const shinR = new THREE.Group();
    shinR.position.set(0, -0.42, 0);
    thighR.add(shinR);
    const bootR = new THREE.Group();
    bootR.position.set(0, -0.4, 0);
    shinR.add(bootR);

    this.bones.thighL = thighL;
    this.bones.shinL = shinL;
    this.bones.bootL = bootL;
    this.bones.thighR = thighR;
    this.bones.shinR = shinR;
    this.bones.bootR = bootR;
  }

  _clearBoneMeshes(group, keepSet) {
    for (let i = group.children.length - 1; i >= 0; i--) {
      const child = group.children[i];
      if (keepSet && keepSet.has(child)) continue;
      if (child.isMesh) child.geometry.dispose();
      group.remove(child);
    }
  }

  rebuildAppearance() {
    const c = this.config;
    const faceSpec = WARDROBE_CATALOG.faces.find((f) => f.id === c.face) || WARDROBE_CATALOG.faces[0];
    const topSpec = WARDROBE_CATALOG.tops.find((t) => t.id === c.top) || WARDROBE_CATALOG.tops[0];
    const pantsSpec = WARDROBE_CATALOG.pants.find((p) => p.id === c.pants) || WARDROBE_CATALOG.pants[0];
    const bootSpec = WARDROBE_CATALOG.boots.find((b) => b.id === c.boots) || WARDROBE_CATALOG.boots[0];
    const gloveSpec = WARDROBE_CATALOG.gloves.find((g) => g.id === c.gloves) || WARDROBE_CATALOG.gloves[0];
    const bagSpec = WARDROBE_CATALOG.backpacks.find((b) => b.id === c.backpack) || WARDROBE_CATALOG.backpacks[0];

    this.materials.skin.color.set(c.skinTone);
    this.materials.hair.color.set(c.hairColor);
    this.materials.eye.color.set(c.eyeColor);
    this.materials.topPrimary.color.set(c.topPrimary);
    this.materials.topSecondary.color.set(c.topSecondary);
    this.materials.pants.color.set(c.pantsColor);
    this.materials.boots.color.set(bootSpec.color);
    if (gloveSpec.color) this.materials.gloves.color.set(gloveSpec.color);
    if (bagSpec.color) this.materials.backpack.color.set(bagSpec.color);

    const keepBones = new Set(Object.values(this.bones));
    for (const bone of Object.values(this.bones)) {
      if (bone === this.bones.rightHandSocket || bone === this.bones.leftHandSocket || bone === this.bones.backSocket) {
        continue;
      }
      this._clearBoneMeshes(bone, keepBones);
    }

    const addMesh = (parent, geom, mat, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) => {
      const m = new THREE.Mesh(geom, mat);
      m.position.set(pos[0], pos[1], pos[2]);
      m.rotation.set(rot[0], rot[1], rot[2]);
      m.scale.set(scale[0], scale[1], scale[2]);
      m.castShadow = true;
      m.receiveShadow = true;
      parent.add(m);
      return m;
    };

    // Hips / Pelvis
    addMesh(this.bones.hips, new THREE.CylinderGeometry(0.125, 0.135, 0.16, 12), this.materials.pants, [0, 0.03, 0], [0, 0, 0], [1.1, 1, 0.78]);
    // Belt
    addMesh(this.bones.hips, new THREE.CylinderGeometry(0.133, 0.135, 0.045, 12), this.materials.topSecondary, [0, 0.09, 0], [0, 0, 0], [1.12, 1, 0.8]);
    addMesh(this.bones.hips, new THREE.BoxGeometry(0.045, 0.04, 0.02), this.materials.metal, [0, 0.09, 0.11]);

    // Spine & Waist
    addMesh(this.bones.spine, new THREE.CylinderGeometry(0.115, 0.112, 0.19, 12), this.materials.topPrimary, [0, 0.08, 0], [0, 0, 0], [1.08, 1, 0.75]);

    // Chest / Torso
    const chestScale = topSpec.jacket ? [1.18, 1, 0.88] : [1.1, 1, 0.78];
    addMesh(this.bones.chest, new THREE.CylinderGeometry(0.132, 0.115, 0.24, 12), this.materials.topPrimary, [0, 0.08, 0], [0, 0, 0], chestScale);
    if (topSpec.jacket) {
      // Jacket collar & lapels
      addMesh(this.bones.chest, new THREE.BoxGeometry(0.055, 0.22, 0.04), this.materials.topSecondary, [0.075, 0.08, 0.095], [0, 0.18, -0.06]);
      addMesh(this.bones.chest, new THREE.BoxGeometry(0.055, 0.22, 0.04), this.materials.topSecondary, [-0.075, 0.08, 0.095], [0, -0.18, 0.06]);
      addMesh(this.bones.chest, new THREE.CylinderGeometry(0.095, 0.105, 0.06, 10, 1, true), this.materials.topSecondary, [0, 0.2, -0.01]);
    }

    // Harness accessory
    if (c.accessories.harness) {
      addMesh(this.bones.chest, new THREE.BoxGeometry(0.032, 0.25, 0.21), this.materials.topSecondary, [0.075, 0.08, 0]);
      addMesh(this.bones.chest, new THREE.BoxGeometry(0.032, 0.25, 0.21), this.materials.topSecondary, [-0.075, 0.08, 0]);
    }

    // Neck & Accessories
    addMesh(this.bones.neck, new THREE.CylinderGeometry(0.043, 0.052, 0.12, 10), this.materials.skin, [0, 0.04, 0]);
    if (c.accessories.choker) {
      addMesh(this.bones.neck, new THREE.CylinderGeometry(0.048, 0.049, 0.024, 12), this.materials.gloves, [0, 0.035, 0]);
      addMesh(this.bones.neck, new THREE.BoxGeometry(0.018, 0.016, 0.012), this.materials.metal, [0, 0.035, 0.05]);
    }
    if (c.accessories.pendant) {
      addMesh(this.bones.neck, new THREE.TorusGeometry(0.062, 0.005, 6, 16), this.materials.gloves, [0, -0.01, 0.02], [Math.PI * 0.44, 0, 0]);
      addMesh(this.bones.chest, new THREE.CylinderGeometry(0.018, 0.018, 0.008, 12), this.materials.jade, [0, 0.15, 0.105], [Math.PI / 2, 0, 0]);
    }
    if (c.accessories.scarf) {
      addMesh(this.bones.neck, new THREE.TorusGeometry(0.072, 0.026, 8, 16), this.materials.topSecondary, [0, 0.01, 0], [Math.PI * 0.48, 0, 0]);
    }

    // Head
    addMesh(
      this.bones.head,
      new THREE.SphereGeometry(0.104, 16, 14),
      this.materials.skin,
      [0, 0.02, 0.01],
      [0, 0, 0],
      [faceSpec.jawWidth, 1.12, 1.0]
    );
    // Nose & lips
    addMesh(this.bones.head, new THREE.ConeGeometry(0.016, 0.036, 6), this.materials.skin, [0, 0.01, 0.112], [Math.PI * 0.35, 0, 0]);
    addMesh(this.bones.head, new THREE.BoxGeometry(0.036, 0.011, 0.012), this.materials.lips, [0, -0.032, 0.098]);

    // Eyes & Blink eyelids
    this.eyelids = [];
    for (const side of [1, -1]) {
      addMesh(this.bones.head, new THREE.SphereGeometry(0.014, 8, 8), this.materials.sclera, [side * 0.034, 0.028, 0.092], [0, 0, 0], [1.1, 0.78, 0.6]);
      addMesh(this.bones.head, new THREE.SphereGeometry(0.0085, 8, 8), this.materials.eye, [side * 0.034, 0.028, 0.099]);
      // Eyebrow
      addMesh(this.bones.head, new THREE.BoxGeometry(0.03, 0.007, 0.012), this.materials.hair, [side * 0.034, 0.048, 0.098], [0, 0, side * -faceSpec.browTilt]);
      const lid = addMesh(this.bones.head, new THREE.BoxGeometry(0.026, 0.004, 0.016), this.materials.skin, [side * 0.034, 0.038, 0.097]);
      this.eyelids.push(lid);
    }

    // Goggles accessory
    if (c.accessories.goggles) {
      addMesh(this.bones.head, new THREE.CylinderGeometry(0.024, 0.024, 0.02, 10), this.materials.metal, [0.035, 0.095, 0.088], [Math.PI / 2, 0, 0]);
      addMesh(this.bones.head, new THREE.CylinderGeometry(0.024, 0.024, 0.02, 10), this.materials.metal, [-0.035, 0.095, 0.088], [Math.PI / 2, 0, 0]);
      addMesh(this.bones.head, new THREE.TorusGeometry(0.106, 0.01, 6, 18), this.materials.gloves, [0, 0.092, 0.004], [Math.PI / 2, 0, 0]);
    }

    // Hairstyles
    this._buildHair(c.hairstyle, addMesh);

    // Arms & Gloves
    const armMat = topSpec.sleeves ? this.materials.topPrimary : this.materials.skin;
    const gloveMat = gloveSpec.color ? this.materials.gloves : this.materials.skin;
    for (const [ua, fa, ha] of [
      [this.bones.upperArmL, this.bones.forearmL, this.bones.handL],
      [this.bones.upperArmR, this.bones.forearmR, this.bones.handR],
    ]) {
      addMesh(ua, new THREE.CylinderGeometry(0.042, 0.036, 0.25, 10), armMat, [0, -0.12, 0]);
      addMesh(fa, new THREE.CylinderGeometry(0.035, 0.028, 0.23, 10), topSpec.jacket ? this.materials.topPrimary : this.materials.skin, [0, -0.11, 0]);
      addMesh(ha, new THREE.BoxGeometry(0.046, 0.075, 0.038), gloveMat, [0, -0.03, 0]);
    }

    // Backpack
    if (bagSpec.id !== 'none') {
      const [bw, bh, bd] = bagSpec.size;
      addMesh(this.bones.chest, new THREE.BoxGeometry(bw, bh, bd), this.materials.backpack, [0, 0.08, -0.12 - bd * 0.35]);
      addMesh(this.bones.chest, new THREE.BoxGeometry(bw * 0.85, bh * 0.35, bd * 0.3), this.materials.topSecondary, [0, 0.14, -0.13 - bd * 0.7]);
    }

    // Legs & Boots
    const upperLegMat = this.materials.pants;
    const lowerLegMat = pantsSpec.shorts ? this.materials.skin : this.materials.pants;
    for (const [side, th, sh, bt] of [
      [1, this.bones.thighL, this.bones.shinL, this.bones.bootL],
      [-1, this.bones.thighR, this.bones.shinR, this.bones.bootR],
    ]) {
      addMesh(th, new THREE.CylinderGeometry(0.068, 0.054, 0.42, 10), upperLegMat, [0, -0.21, 0]);
      addMesh(sh, new THREE.CylinderGeometry(0.052, 0.038, 0.4, 10), lowerLegMat, [0, -0.2, 0]);
      // Boot cuff + foot
      addMesh(sh, new THREE.CylinderGeometry(0.048, 0.042, bootSpec.height, 10), this.materials.boots, [0, -0.4 + bootSpec.height * 0.5, 0]);
      addMesh(bt, new THREE.BoxGeometry(0.088, 0.075, 0.19), this.materials.boots, [0, -0.045, 0.045]);

      if (side === -1 && c.accessories.holster) {
        addMesh(th, new THREE.CylinderGeometry(0.068, 0.068, 0.035, 12), this.materials.gloves, [0, -0.19, 0]);
        addMesh(th, new THREE.BoxGeometry(0.045, 0.11, 0.075), this.materials.gloves, [-0.065, -0.19, 0.01]);
      }
    }

    this.applyWeathering();
  }

  _buildHair(style, addMesh) {
    // Base cranial hair cap
    addMesh(
      this.bones.head,
      new THREE.SphereGeometry(0.111, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62),
      this.materials.hair,
      [0, 0.035, -0.005],
      [-0.22, 0, 0],
      [0.98, 1.08, 1.05]
    );

    // Side framing strands for Aria / Claire feel
    if (style !== 'slicked') {
      addMesh(this.bones.head, new THREE.CylinderGeometry(0.012, 0.005, 0.15, 6), this.materials.hair, [0.088, -0.01, 0.058], [0.15, 0, -0.1]);
      addMesh(this.bones.head, new THREE.CylinderGeometry(0.012, 0.005, 0.16, 6), this.materials.hair, [-0.088, -0.01, 0.055], [0.15, 0, 0.12]);
    }

    if (style === 'side_bangs' || style === 'ponytail' || style === 'half_up') {
      addMesh(this.bones.head, new THREE.BoxGeometry(0.14, 0.055, 0.055), this.materials.hair, [0.02, 0.092, 0.082], [0.22, -0.18, -0.16]);
    }

    if (style === 'ponytail' || style === 'half_up') {
      addMesh(this.bones.hairSwingPivot, new THREE.ConeGeometry(0.048, 0.28, 8), this.materials.hair, [0, -0.12, -0.04], [-0.28, 0, 0]);
    } else if (style === 'braid') {
      for (let i = 0; i < 4; i++) {
        addMesh(this.bones.hairSwingPivot, new THREE.SphereGeometry(0.034 - i * 0.005, 8, 8), this.materials.hair, [0, -0.04 - i * 0.065, -0.02]);
      }
    } else if (style === 'high_bun') {
      addMesh(this.bones.head, new THREE.SphereGeometry(0.068, 10, 10), this.materials.hair, [0, 0.125, -0.075]);
    } else if (style === 'tac_bob' || style === 'waves') {
      const len = style === 'waves' ? 0.24 : 0.15;
      addMesh(this.bones.hairSwingPivot, new THREE.CylinderGeometry(0.085, 0.095, len, 10), this.materials.hair, [0, -len * 0.4, 0.04]);
    }
  }

  getBackpackCapacity() {
    const spec = WARDROBE_CATALOG.backpacks.find((b) => b.id === this.config.backpack);
    return spec ? spec.capacity : 8;
  }

  applyPreset(presetId) {
    const preset = CHARACTER_PRESETS.find((p) => p.id === presetId);
    if (!preset) return false;
    this.config = structuredClone(preset.config);
    this.rebuildAppearance();
    return true;
  }

  unlockPreset(presetId) {
    this.unlockedPresets.add(presetId);
  }

  setWeathering(dirt, blood, wetness) {
    this.weathering.dirt = THREE.MathUtils.clamp(dirt, 0, 1);
    this.weathering.blood = THREE.MathUtils.clamp(blood, 0, 1);
    this.weathering.wetness = THREE.MathUtils.clamp(wetness, 0, 1);
    this.applyWeathering();
  }

  applyWeathering() {
    const wet = this.weathering.wetness;
    const dirt = this.weathering.dirt;
    this.materials.skin.roughness = THREE.MathUtils.lerp(0.64, 0.26, wet);
    this.materials.hair.roughness = THREE.MathUtils.lerp(0.58, 0.22, wet);
    this.materials.pants.roughness = THREE.MathUtils.lerp(0.86, 0.36, wet);
    this.materials.boots.roughness = THREE.MathUtils.lerp(0.72, 0.32, wet);

    const mudTint = new THREE.Color('#453728');
    const basePants = new THREE.Color(this.config.pantsColor);
    basePants.lerp(mudTint, dirt * 0.35);
    this.materials.pants.color.copy(basePants);

    if (this.weathering.blood > 0.05) {
      this.materials.topPrimary.emissive.set('#2c0706');
      this.materials.topPrimary.emissiveIntensity = this.weathering.blood * 0.35;
    } else {
      this.materials.topPrimary.emissiveIntensity = 0;
    }
  }

  serialize() {
    return {
      config: this.config,
      unlockedPresets: Array.from(this.unlockedPresets),
      savedOutfitSlots: this.savedOutfitSlots,
    };
  }

  deserialize(data) {
    if (!data) return;
    if (data.config) this.config = { ...this.config, ...data.config };
    if (Array.isArray(data.unlockedPresets)) {
      this.unlockedPresets = new Set(data.unlockedPresets);
    }
    if (Array.isArray(data.savedOutfitSlots)) {
      this.savedOutfitSlots = data.savedOutfitSlots;
    }
    this.rebuildAppearance();
  }
}
