import * as THREE from 'three';
import { Terrain } from './Terrain.js';
import { WaterPlane } from './Water.js';
import { FoliageManager } from './Foliage.js';
import { CollapsingPlatform, RotatingPillar } from './Puzzles.js';
import { InfectedWolf } from '../enemies/InfectedWolf.js';
import { InfectedCultist } from '../enemies/InfectedCultist.js';
import { HelixMutant } from '../enemies/HelixMutant.js';
import { Motorcycle } from '../vehicles/Motorcycle.js';
import { ITEM_DB } from '../survival/ItemDatabase.js';

/**
 * Chapter 1: "Wreckage" — Complete playable vertical slice from the plane crash
 * clearing to the Sunken Temple gate puzzle.
 */
export class Chapter1 {
  constructor(scene, assets, physicsWorld, qualityConfig, eventBus, story, audio) {
    this.scene = scene;
    this.assets = assets;
    this.physicsWorld = physicsWorld;
    this.bus = eventBus;
    this.story = story;
    this.audio = audio;

    this.colliders = [];
    this.climbables = [];
    this.vaultables = [];
    this.beams = [];
    this.ropes = [];
    this.platforms = [];
    this.pillars = [];
    this.pickups = [];
    this.journalNodes = [];
    this.sporeNests = [];
    this.enemies = [];
    this.vehicles = [];
    this.interactables = [];
    this.raycastTargets = [];
    this.dynamicLights = [];

    this.tentUnlocked = false;
    this.gateOpened = false;
    this.chapterEnded = false;
    this.gateOpenProgress = 0;

    this.terrain = new Terrain(scene, assets);
    this.water = new WaterPlane(scene, { x: 0, y: -1.65, z: -41.5, width: 170, depth: 22 });
    this.foliage = new FoliageManager(scene, assets, this.terrain, qualityConfig?.foliageRatio ?? 1.0);

    this._buildCrashSite();
    this._buildRiverGorge();
    this._buildCliffWall();
    this._buildFishermanHut();
    this._buildDigCamp();
    this._buildCauseway();
    this._buildTempleForecourt();
    this._spawnEnemies();
    this._spawnPickupsAndNotes();
  }

  _addBox(x, y, z, w, h, d, color, matTex = null, castShadow = true, collider = true) {
    const mat = new THREE.MeshStandardMaterial({
      color,
      map: matTex,
      roughness: 0.84,
      metalness: 0.12,
    });
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    this.scene.add(mesh);
    this.raycastTargets.push(mesh);

    const col = collider
      ? {
          minX: x - w * 0.5,
          maxX: x + w * 0.5,
          minY: y - h * 0.5,
          maxY: y + h * 0.5,
          minZ: z - d * 0.5,
          maxZ: z + d * 0.5,
          disabled: false,
        }
      : null;
    if (col) this.colliders.push(col);
    return { mesh, collider: col };
  }

  _buildCrashSite() {
    const metal = this.assets?.textures?.metalWorn || null;
    const y0 = this.terrain.getHeightAt(0, 14);

    // Broken aircraft fuselage & sheared wing
    const hull = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05, 1.25, 6.2, 12),
      new THREE.MeshStandardMaterial({ color: '#8f989e', map: metal, roughness: 0.55, metalness: 0.65 })
    );
    hull.rotation.set(0.25, 0.5, Math.PI * 0.44);
    hull.position.set(-4.5, y0 + 0.95, 15.5);
    hull.castShadow = true;
    this.scene.add(hull);
    this.raycastTargets.push(hull);

    const wing = this._addBox(-1.2, y0 + 0.6, 14.5, 4.8, 0.18, 1.4, '#7d858b', metal);
    wing.mesh.rotation.z = -0.22;
    wing.mesh.rotation.y = 0.4;

    // Smoldering wreck fire & beacon
    const fireLight = new THREE.PointLight('#ff7722', 2.8, 15, 2);
    fireLight.position.set(-4.2, y0 + 1.8, 13.8);
    this.scene.add(fireLight);
    this.dynamicLights.push({ light: fireLight, base: 2.8, phase: 0.4 });
  }

  _buildRiverGorge() {
    const wood = this.assets?.textures?.woodPlank || null;
    // Fallen moss-covered balance beam at x = -4, z from -30 to -52
    const beamMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.26, 0.3, 22, 10),
      new THREE.MeshStandardMaterial({ map: wood, color: '#5b432b', roughness: 0.9 })
    );
    beamMesh.rotation.x = Math.PI / 2;
    beamMesh.position.set(-4, 1.15, -41);
    beamMesh.castShadow = true;
    beamMesh.receiveShadow = true;
    this.scene.add(beamMesh);
    this.beams.push({
      start: new THREE.Vector3(-4, 1.42, -30.5),
      end: new THREE.Vector3(-4, 1.42, -51.5),
      y: 1.42,
      width: 0.72,
    });

    // Rope swing across gorge at x = 4
    const post = this._addBox(4, 4.8, -41, 0.35, 8.6, 0.35, '#4d3926', wood, true, false);
    const arm = this._addBox(4, 8.6, -41, 0.25, 0.25, 5.2, '#4d3926', wood, true, false);
    void post;
    void arm;

    const ropeMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(0.035, 0.035, 6.2, 6),
      new THREE.MeshStandardMaterial({ color: '#9c8359', roughness: 0.95 })
    );
    ropeMesh.position.set(4, 5.4, -41);
    this.scene.add(ropeMesh);
    this.ropes.push({
      anchor: new THREE.Vector3(4, 8.5, -41),
      length: 5.8,
      dir: new THREE.Vector3(0, 0, -1),
      mesh: ropeMesh,
    });
  }

  _buildCliffWall() {
    const stone = this.assets?.textures?.stoneRuins || null;
    // Sheer cliff wall at z = -63.5 rising to y = 6.3
    this._addBox(0, 3.2, -64.2, 24, 6.4, 3.2, '#4c5252', stone);

    // Yellow-painted Tomb Raider climbable ledge grips on the south face
    const paintMat = new THREE.MeshStandardMaterial({ color: '#e5b832', roughness: 0.7 });
    for (let y = 1.6; y <= 5.6; y += 1.0) {
      const grip = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.14, 0.22), paintMat);
      grip.position.set(0, y, -62.55);
      this.scene.add(grip);
    }

    this.climbables.push({
      x: 0,
      z: -62.55,
      yaw: 0,
      width: 9.2,
      bottomY: 0.9,
      topY: 6.4,
    });

    // Overlook wooden platform
    this._addBox(0, 6.1, -67.5, 10, 0.4, 4.2, '#5e452f', this.assets?.textures?.woodPlank);
  }

  _buildFishermanHut() {
    const wood = this.assets?.textures?.woodPlank || null;
    const hx = -12;
    const hz = -96;
    const hy = this.terrain.getHeightAt(hx, hz);

    // Floor deck
    this._addBox(hx, hy - 0.05, hz, 7.2, 0.25, 7.2, '#5a412a', wood, false, false);
    // Back, left, right walls (East doorway open toward trail)
    this._addBox(hx, hy + 1.5, hz - 3.4, 7.2, 3.0, 0.35, '#59422d', wood);
    this._addBox(hx - 3.4, hy + 1.5, hz, 0.35, 3.0, 7.0, '#59422d', wood);
    this._addBox(hx, hy + 1.5, hz + 3.4, 7.2, 3.0, 0.35, '#59422d', wood);
    // Roof
    this._addBox(hx, hy + 3.2, hz, 7.8, 0.28, 7.8, '#3f3021', wood, true, false);

    // Warm Safe Room Campfire outside porch
    const fx = hx + 4.4;
    const fz = hz + 1.2;
    const fireRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.55, 0.14, 7, 12),
      new THREE.MeshStandardMaterial({ color: '#555b5a', roughness: 0.9 })
    );
    fireRing.rotation.x = Math.PI / 2;
    fireRing.position.set(fx, hy + 0.1, fz);
    this.scene.add(fireRing);

    const flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.28, 0.68, 7),
      new THREE.MeshBasicMaterial({ color: '#ff8c2e' })
    );
    flame.position.set(fx, hy + 0.42, fz);
    this.scene.add(flame);

    const campLight = new THREE.PointLight('#ff9b3d', 4.6, 20, 1.8);
    campLight.position.set(fx, hy + 1.4, fz);
    this.scene.add(campLight);
    this.dynamicLights.push({ light: campLight, base: 4.6, phase: 1.7 });

    this.safeRoomData = {
      id: 'fisherman_hut',
      name: 'Fisherman Hut Campfire',
      position: new THREE.Vector3(fx, hy, fz),
    };

    this.interactables.push({
      id: 'saferoom_campfire',
      label: 'Rest at Campfire (Safe Room)',
      position: new THREE.Vector3(fx, hy + 0.6, fz),
      radius: 2.8,
      onInteract: () => {
        this.bus.emit('openSafeRoom', this.safeRoomData);
      },
    });
  }

  _buildDigCamp() {
    const cx = 14;
    const cz = -134;
    const cy = this.terrain.getHeightAt(cx, cz);
    const metal = this.assets?.textures?.metalWorn || null;
    const wood = this.assets?.textures?.woodPlank || null;

    // Floodlight Tower
    this._addBox(cx - 7, cy + 2.8, cz + 5, 0.35, 5.6, 0.35, '#464d54', metal);
    const campFlood = new THREE.PointLight('#d8f2ff', 4.2, 28, 1.7);
    campFlood.position.set(cx - 6.5, cy + 5.2, cz + 4.8);
    this.scene.add(campFlood);

    // Supply crates (vaultable)
    for (const [bx, bz] of [
      [cx - 3, cz + 2],
      [cx + 3.5, cz - 1],
      [cx - 1.5, cz - 4.5],
    ]) {
      this._addBox(bx, cy + 0.55, bz, 1.3, 1.1, 1.3, '#6e5236', wood);
      this.vaultables.push({ x: bx, z: bz, baseY: cy, topY: cy + 1.1, radius: 0.72 });
    }

    // Locked Command Tent
    this._addBox(cx + 1, cy + 1.5, cz - 9.5, 5.2, 3.0, 0.28, '#394638', null);
    this._addBox(cx - 1.5, cy + 1.5, cz - 7.0, 0.28, 3.0, 5.0, '#394638', null);
    this._addBox(cx + 3.5, cy + 1.5, cz - 7.0, 0.28, 3.0, 5.0, '#394638', null);
    this._addBox(cx + 1, cy + 3.1, cz - 7.0, 5.6, 0.25, 5.4, '#2d372c', null, true, false);
    this.tentDoor = this._addBox(cx + 1, cy + 1.4, cz - 4.6, 4.6, 2.8, 0.26, '#4c3826', wood);

    this.interactables.push({
      id: 'locked_tent',
      label: 'Unlock Helix Command Tent (Requires Dig Key)',
      position: new THREE.Vector3(cx + 1, cy + 1.1, cz - 4.2),
      radius: 2.6,
      onInteract: (ctx) => {
        if (this.tentUnlocked) return;
        if (ctx.inventory.consumeItem('dig_key', 1)) {
          this.tentUnlocked = true;
          this.tentDoor.mesh.visible = false;
          this.tentDoor.collider.disabled = true;
          this.bus.emit('toast', 'Unlocked Command Tent! Collected Shotgun & Relic Fragment.');
          ctx.weapons.unlockWeapon('shotgun');
          ctx.inventory.addItem('shotgun_ammo', 8);
          ctx.inventory.addItem('relic_fragment', 1);
          this.story.journal.unlockDoc('doc_hale_memo');
        } else {
          this.bus.emit('toast', 'Locked — Search the fuel barrels in Dig Camp for the Key.');
        }
      },
    });

    // Burnable Bloom Spore Nests (cyan glowing clusters)
    for (const [nx, nz] of [
      [cx - 6.5, cz - 3],
      [cx + 6.5, cz - 5],
      [cx, cz - 12],
    ]) {
      const ny = this.terrain.getHeightAt(nx, nz);
      const nestMat = new THREE.MeshStandardMaterial({
        color: '#2cf2d8',
        emissive: '#1bd6be',
        emissiveIntensity: 1.9,
        roughness: 0.45,
      });
      const nestMesh = new THREE.Mesh(new THREE.DodecahedronGeometry(0.78, 1), nestMat);
      nestMesh.position.set(nx, ny + 0.45, nz);
      this.scene.add(nestMesh);
      const nLight = new THREE.PointLight('#38f2d9', 1.8, 8, 2);
      nLight.position.set(nx, ny + 0.9, nz);
      this.scene.add(nLight);

      this.sporeNests.push({
        position: nestMesh.position,
        mesh: nestMesh,
        light: nLight,
        burned: false,
        burn: (effects) => {
          nestMesh.visible = false;
          nLight.intensity = 0;
          effects?.spawnBurst(nestMesh.position, 'fire', 18, 5.5);
          this.bus.emit('toast', 'Bloom Spore Nest Destroyed! (+2 Upgrade Parts)');
          this.bus.emit('bonusLoot', { id: 'upgrade_parts', qty: 2 });
        },
      });
    }

    // Drivable Trail Motorcycle parked east of camp
    const my = this.terrain.getHeightAt(22, -126);
    const moto = new Motorcycle(this.scene, this.physicsWorld, new THREE.Vector3(22, my + 0.5, -126));
    moto.yaw = Math.PI * 0.85;
    this.vehicles.push(moto);
  }

  _buildCauseway() {
    const coords = [
      [0, 1.45, -158],
      [-1.4, 1.55, -165],
      [1.4, 1.65, -172],
      [-1.0, 1.75, -179],
      [0, 1.88, -186],
    ];
    for (const [x, y, z] of coords) {
      this.platforms.push(new CollapsingPlatform(this.scene, x, y, z, 3.4, 3.4));
    }
  }

  _buildTempleForecourt() {
    const stone = this.assets?.textures?.stoneRuins || null;
    const ty = this.terrain.getHeightAt(0, -206);

    // Temple Stone Gate Arch + Left/Right Sliding Doors at z = -216
    this._addBox(-7.5, ty + 3.2, -216, 7.5, 6.4, 2.2, '#4e524f', stone);
    this._addBox(7.5, ty + 3.2, -216, 7.5, 6.4, 2.2, '#4e524f', stone);
    this._addBox(0, ty + 6.4, -216, 22, 1.8, 2.6, '#575b57', stone);

    this.gateDoorL = this._addBox(-1.9, ty + 2.6, -216, 3.8, 5.2, 0.9, '#393d3a', stone);
    this.gateDoorR = this._addBox(1.9, ty + 2.6, -216, 3.8, 5.2, 0.9, '#393d3a', stone);

    // Glowing Threshold inside the gate
    const portalLight = new THREE.PointLight('#3cf2db', 3.4, 16, 1.8);
    portalLight.position.set(0, ty + 2.5, -221);
    this.scene.add(portalLight);

    // 3 Rotating Sun Pillars (target step = 0 so golden emblem faces +Z toward Aria)
    const starts = [1, 2, 3];
    [-6.5, 0, 6.5].forEach((px, idx) => {
      const py = this.terrain.getHeightAt(px, -205);
      const pillar = new RotatingPillar(this.scene, px, py, -205, starts[idx], 0);
      this.pillars.push(pillar);
      this.interactables.push({
        id: `sun_pillar_${idx}`,
        label: `Rotate Sun Pillar ${idx + 1}`,
        position: new THREE.Vector3(px, py + 1.2, -205),
        radius: 2.4,
        onInteract: () => {
          if (this.gateOpened) return;
          pillar.rotate();
          this.audio?.sfx?.playUI('confirm');
          const alignedCount = this.pillars.filter((p) => p.isAligned()).length;
          if (alignedCount === this.pillars.length) {
            this.gateOpened = true;
            this.gateDoorL.collider.disabled = true;
            this.gateDoorR.collider.disabled = true;
            this.audio?.sfx?.playThunder();
            this.story.objectives.completeAll();
            this.bus.emit('toast', 'The Sunken Temple Gate unseals! Step inside.');
          } else {
            this.bus.emit('toast', `Sun Pillars Aligned: ${alignedCount}/3 (Face golden emblems outward)`);
          }
        },
      });
    });

    // Ambient Temple torches
    for (const tx of [-4.5, 4.5]) {
      const torch = new THREE.PointLight('#ff9838', 3.5, 16, 1.8);
      torch.position.set(tx, ty + 3.0, -214);
      this.scene.add(torch);
      this.dynamicLights.push({ light: torch, base: 3.5, phase: tx });
    }
  }

  _spawnEnemies() {
    const place = (Cls, x, z, arg) => {
      const y = this.terrain.getHeightAt(x, z);
      const e = new Cls(this.scene, new THREE.Vector3(x, y, z), arg);
      e.onDeathCallback = (deadEnemy) => {
        this.bus.emit('enemyKilled', deadEnemy);
        const dropId = deadEnemy.dropTable[Math.floor(Math.random() * deadEnemy.dropTable.length)];
        this._spawnPickup(dropId, dropId.includes('ammo') ? 4 : 1, deadEnemy.position.x, deadEnemy.position.z);
      };
      this.enemies.push(e);
    };

    // River Gorge north bank Wolf pack
    place(InfectedWolf, -6, -55);
    place(InfectedWolf, 7, -58);

    // Trail & Valley Infected Cultists
    place(InfectedCultist, 6, -124, true);
    place(InfectedCultist, 17, -133, false);
    place(InfectedCultist, 11, -143, true);

    // Helix Mutant near Causeway entrance
    place(HelixMutant, 2, -150);

    // Forecourt Guardian Wolf
    place(InfectedWolf, -5, -198);
  }

  _spawnPickup(itemId, qty, x, z, labelOverride = null) {
    const y = this.terrain.getHeightAt(x, z);
    const def = ITEM_DB[itemId] || { name: itemId, color: '#d9822b' };
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.32, 0.24, 0.32),
      new THREE.MeshStandardMaterial({
        color: def.color || '#d9822b',
        emissive: def.color || '#d9822b',
        emissiveIntensity: 0.45,
        roughness: 0.45,
      })
    );
    mesh.position.set(x, y + 0.22, z);
    this.scene.add(mesh);

    this.pickups.push({
      itemId,
      qty,
      label: labelOverride || `${def.name} x${qty}`,
      position: mesh.position,
      mesh,
      collected: false,
    });
  }

  _spawnPickupsAndNotes() {
    // Crash site pickups
    this._spawnPickup('green_herb', 2, 2.5, 11);
    this._spawnPickup('arrows', 6, -2.5, 8);
    this._spawnPickup('bandage', 1, 1.5, 16);

    // River gorge supplies
    this._spawnPickup('green_herb', 1, -3, -29);
    this._spawnPickup('gunpowder', 1, 5, -54);

    // Cliff overlook: Bow arrows & Fire Arrows
    const overY = this.terrain.getHeightAt(1.5, -68);
    const fireMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.25, 0.45),
      new THREE.MeshStandardMaterial({ color: '#ff7a2b', emissive: '#993409', emissiveIntensity: 0.6 })
    );
    fireMesh.position.set(1.5, overY + 0.2, -68);
    this.scene.add(fireMesh);
    this.pickups.push({
      itemId: 'fire_arrows',
      qty: 5,
      label: 'Fire Arrows x5 + Recurve Quiver',
      position: fireMesh.position,
      mesh: fireMesh,
      collected: false,
      extraItem: { id: 'arrows', qty: 6 },
    });

    // Fisherman hut supplies
    this._spawnPickup('ink_ribbon', 1, -12, -96);
    this._spawnPickup('alcohol', 1, -13.2, -94.5);

    // Dig Camp: 9mm Tactical Pistol & Dig Key
    const py = this.terrain.getHeightAt(11.5, -130);
    const pistolCrate = new THREE.Mesh(
      new THREE.BoxGeometry(0.5, 0.28, 0.36),
      new THREE.MeshStandardMaterial({ color: '#d9822b', emissive: '#6e3b0d', emissiveIntensity: 0.6 })
    );
    pistolCrate.position.set(11.5, py + 0.25, -130);
    this.scene.add(pistolCrate);
    this.pickups.push({
      itemId: 'pistol_ammo',
      qty: 12,
      label: '9mm Tactical Pistol + 12 Rounds',
      position: pistolCrate.position,
      mesh: pistolCrate,
      collected: false,
      unlockWeapon: 'pistol',
    });

    this._spawnPickup('dig_key', 1, 18.5, -129, 'Dig Tent Key');
    this._spawnPickup('upgrade_parts', 3, 10, -137);
    this._spawnPickup('blue_herb', 1, 16, -137);

    // 9 collectible Journal Documents along the route (plus starting Flight Manifest = 10 total!)
    const notes = [
      ['doc_daniel_beacon', -2.8, 12.5],
      ['doc_ranger_warning', 2.4, -22],
      ['doc_botany_report', -1.8, -68],
      ['doc_fisherman_diary', -10.5, -97],
      ['doc_cultist_scribble', 17.5, -128],
      ['doc_ammo_ledger', 11.0, -135],
      ['doc_daniel_trail', 2.2, -154],
      ['doc_temple_rubbing', -2.5, -196],
    ];
    for (const [docId, nx, nz] of notes) {
      const ny = this.terrain.getHeightAt(nx, nz);
      const page = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.05, 0.42),
        new THREE.MeshStandardMaterial({ color: '#efe5ce', emissive: '#635843', emissiveIntensity: 0.45 })
      );
      page.position.set(nx, ny + 0.14, nz);
      this.scene.add(page);
      this.journalNodes.push({ docId, mesh: page, position: page.position, collected: false });
    }
  }

  getHeightAt(x, z) {
    return this.terrain.getHeightAt(x, z);
  }

  getPlatformHeightAt(x, z, playerY) {
    for (const plat of this.platforms) {
      const h = plat.getSurfaceHeightAt(x, z, playerY);
      if (h !== null) return h;
    }
    return null;
  }

  isWaterAt(x, z, y) {
    return this.water.isWaterAt(x, z, y);
  }

  update(dt, player, inventory, weaponSystem) {
    this.water.update(dt);
    this.foliage.update(dt);

    // Flicker fire/torch lights
    const t = performance.now() * 0.005;
    for (const item of this.dynamicLights) {
      item.light.intensity = item.base + Math.sin(t + item.phase) * 0.45 + Math.cos(t * 2.3) * 0.2;
    }

    for (const plat of this.platforms) plat.update(dt);
    for (const pillar of this.pillars) pillar.update(dt);

    // Slide Temple Gate doors apart when solved
    if (this.gateOpened && this.gateOpenProgress < 1) {
      this.gateOpenProgress = Math.min(1, this.gateOpenProgress + dt * 0.55);
      this.gateDoorL.mesh.position.x = -1.9 - this.gateOpenProgress * 3.4;
      this.gateDoorR.mesh.position.x = 1.9 + this.gateOpenProgress * 3.4;
    }

    // Story trigger zones & objective progression
    const pz = player.position.z;
    if (pz < -24) {
      this.story.triggerRadio('gorge');
      this.story.objectives.advanceTo('cross_gorge');
    }
    if (pz < -53) {
      this.story.objectives.advanceTo('claim_bow');
    }
    if (pz < -66 && player.position.y > 5.0) {
      this.story.triggerRadio('bow_pickup');
      this.story.objectives.advanceTo('reach_hut');
    }
    if (player.position.distanceTo(this.safeRoomData.position) < 9.5) {
      this.story.triggerRadio('hut_arrive');
      player.character.unlockPreset('jungle_ranger');
      this.story.objectives.advanceTo('search_camp');
    }
    if (pz < -118) {
      this.story.triggerRadio('dig_camp');
    }
    if (pz < -148) {
      this.story.triggerRadio('causeway');
      this.story.objectives.advanceTo('cross_causeway');
    }
    if (pz < -191) {
      this.story.triggerRadio('temple_gate');
      this.story.objectives.advanceTo('solve_gate');
    }

    // Chapter 1 Completion threshold inside opened Temple Gate
    if (this.gateOpened && pz < -220 && !this.chapterEnded) {
      this.chapterEnded = true;
      player.character.unlockPreset('midnight_op');
      this.bus.emit('chapterComplete', { chapter: 1 });
    }

    // Rotate pickups gently & collect on proximity
    for (const p of this.pickups) {
      if (p.collected) continue;
      p.mesh.rotation.y += dt * 1.6;
      if (player.position.distanceTo(p.position) < 1.65) {
        p.collected = true;
        p.mesh.visible = false;
        if (p.unlockWeapon) weaponSystem.unlockWeapon(p.unlockWeapon);
        inventory.addItem(p.itemId, p.qty);
        if (p.extraItem) inventory.addItem(p.extraItem.id, p.extraItem.qty);
        this.audio?.sfx?.playUI('confirm');
      }
    }

    // Collect Journal notes on proximity
    for (const n of this.journalNodes) {
      if (n.collected) continue;
      if (player.position.distanceTo(n.position) < 1.75) {
        n.collected = true;
        n.mesh.visible = false;
        this.story.journal.unlockDoc(n.docId);
        this.audio?.sfx?.playUI('confirm');
      }
    }
  }

  getClosestInteractable(playerPos) {
    let best = null;
    let bestDist = Infinity;

    for (const inter of this.interactables) {
      if (inter.id === 'locked_tent' && this.tentUnlocked) continue;
      if (inter.id.startsWith('sun_pillar') && this.gateOpened) continue;
      const d = playerPos.distanceTo(inter.position);
      if (d <= inter.radius && d < bestDist) {
        best = inter;
        bestDist = d;
      }
    }

    for (const v of this.vehicles) {
      const d = playerPos.distanceTo(v.position);
      if (d <= 2.9 && d < bestDist) {
        best = {
          id: `vehicle_${v.id}`,
          label: `Drive ${v.name}`,
          vehicle: v,
          position: v.position,
        };
        bestDist = d;
      }
    }

    return best;
  }
}
