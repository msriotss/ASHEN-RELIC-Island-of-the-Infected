import * as THREE from 'three';

/**
 * Ballistic arrow & shell-casing simulation with gravity arcs, fire-arrow ignition,
 * and stuck retrievable arrow pickups.
 */
export class ProjectileManager {
  constructor(scene, effects) {
    this.scene = scene;
    this.effects = effects;
    this.arrows = [];
    this.casings = [];

    this.arrowShaftGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.72, 6);
    this.arrowShaftGeo.rotateX(Math.PI / 2);
    this.arrowMat = new THREE.MeshStandardMaterial({ color: '#4c3824', roughness: 0.7 });
    this.fireTipMat = new THREE.MeshBasicMaterial({ color: '#ff6d1f' });
    this.casingGeo = new THREE.CylinderGeometry(0.007, 0.007, 0.028, 6);
    this.casingMat = new THREE.MeshStandardMaterial({ color: '#cfa346', metalness: 0.85, roughness: 0.25 });
  }

  spawnArrow({ origin, direction, speed, damage, isFire, piercing }) {
    const group = new THREE.Group();
    const shaft = new THREE.Mesh(this.arrowShaftGeo, this.arrowMat);
    group.add(shaft);
    if (isFire) {
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.032, 6, 6), this.fireTipMat);
      tip.position.z = 0.36;
      group.add(tip);
    }
    group.position.copy(origin);
    group.lookAt(origin.clone().add(direction));
    this.scene.add(group);

    this.arrows.push({
      mesh: group,
      vel: direction.clone().multiplyScalar(speed),
      damage,
      isFire,
      piercing,
      stuck: false,
      retrievable: true,
      life: 24,
    });
  }

  spawnCasing(origin, rightDir) {
    if (this.casings.length > 40) return;
    const mesh = new THREE.Mesh(this.casingGeo, this.casingMat);
    mesh.position.copy(origin);
    this.scene.add(mesh);
    this.casings.push({
      mesh,
      vel: rightDir.clone().multiplyScalar(2.4 + Math.random() * 1.4).add(new THREE.Vector3(0, 2.2, 0)),
      life: 3.2,
    });
  }

  update(dt, enemies, world, player, inventory, audio) {
    // Update casings
    for (let i = this.casings.length - 1; i >= 0; i--) {
      const c = this.casings[i];
      c.life -= dt;
      if (c.life <= 0) {
        this.scene.remove(c.mesh);
        this.casings.splice(i, 1);
        continue;
      }
      c.vel.y -= 12 * dt;
      c.mesh.position.addScaledVector(c.vel, dt);
      c.mesh.rotation.x += 12 * dt;
      c.mesh.rotation.z += 9 * dt;
      const floor = world ? world.getHeightAt(c.mesh.position.x, c.mesh.position.z) + 0.02 : 0.02;
      if (c.mesh.position.y < floor) {
        c.mesh.position.y = floor;
        c.vel.y *= -0.35;
        c.vel.x *= 0.6;
        c.vel.z *= 0.6;
      }
    }

    // Update arrows
    for (let i = this.arrows.length - 1; i >= 0; i--) {
      const a = this.arrows[i];
      a.life -= dt;
      if (a.life <= 0) {
        this.scene.remove(a.mesh);
        this.arrows.splice(i, 1);
        continue;
      }

      if (a.stuck) {
        // Player pickup retrieval
        if (a.retrievable && player && player.position.distanceTo(a.mesh.position) < 1.65) {
          inventory?.addItem(a.isFire ? 'fire_arrows' : 'arrows', 1);
          this.scene.remove(a.mesh);
          this.arrows.splice(i, 1);
        }
        continue;
      }

      const prevPos = a.mesh.position.clone();
      a.vel.y -= 9.2 * dt;
      a.mesh.position.addScaledVector(a.vel, dt);
      a.mesh.lookAt(a.mesh.position.clone().add(a.vel));

      if (a.isFire && Math.random() < 0.45) {
        this.effects.spawnBurst(a.mesh.position, 'fire', 1, 1.2);
      }

      // Check Bloom Spore Nest hit (for fire arrows)
      if (a.isFire && world?.sporeNests) {
        for (const nest of world.sporeNests) {
          if (!nest.burned && nest.position.distanceTo(a.mesh.position) < 1.6) {
            nest.burn(this.effects);
            a.stuck = true;
            a.retrievable = false;
            break;
          }
        }
      }

      // Check enemy hit
      let hitEnemy = false;
      if (enemies) {
        for (const enemy of enemies) {
          if (enemy.dead) continue;
          const dist = enemy.checkArrowHit(a.mesh.position, prevPos);
          if (dist) {
            const mult = dist.zone === 'head' ? 2.4 : dist.zone === 'core' ? 2.0 : 1.0;
            enemy.takeDamage(a.damage * mult, dist.zone, a.isFire);
            this.effects.spawnBurst(a.mesh.position, enemy.isMutated ? 'spore' : 'blood', 12, 4.8);
            audio?.sfx?.playImpact('flesh');
            if (!a.piercing) {
              this.scene.remove(a.mesh);
              this.arrows.splice(i, 1);
              hitEnemy = true;
              break;
            }
          }
        }
      }
      if (hitEnemy) continue;

      // Check terrain / obstacle stick
      const groundH = world ? world.getHeightAt(a.mesh.position.x, a.mesh.position.z) : 0;
      if (a.mesh.position.y <= groundH) {
        a.mesh.position.y = groundH + 0.05;
        a.stuck = true;
        this.effects.spawnBurst(a.mesh.position, 'wood', 5, 2.8);
        audio?.sfx?.playImpact('wood');
      }
    }
  }
}
