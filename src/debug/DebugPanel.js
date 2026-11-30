import * as THREE from 'three';

/**
 * Developer & Playtest Debug Panel toggled with F3.
 * Provides live telemetry, god mode, weather/time controls, teleports,
 * item/weapon grants, and enemy/vehicle spawning.
 */
export class DebugPanel {
  constructor(rootEl, ctx) {
    this.ctx = ctx;
    this.visible = false;
    this.el = document.createElement('div');
    this.el.className = 'debug-panel interactive hidden';
    rootEl.appendChild(this.el);
    this._render();
  }

  toggle() {
    this.visible = !this.visible;
    this.el.classList.toggle('hidden', !this.visible);
  }

  _render() {
    this.el.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;border-bottom:1px solid rgba(47,181,163,0.35);padding-bottom:6px;margin-bottom:8px;">
        <strong style="color:#2fb5a3;">DEBUG CONSOLE [F3]</strong>
        <button class="debug-btn" data-act="close">X</button>
      </div>
      <div id="dbg-stats" style="color:#b8c2c8;line-height:1.45;margin-bottom:8px;">FPS: -- | Pos: --</div>
      <div class="debug-grid">
        <button class="debug-btn" data-act="god">God Mode: OFF</button>
        <button class="debug-btn" data-act="heal">Full Heal</button>
        <button class="debug-btn" data-act="gear">All Weapons+Ammo</button>
        <button class="debug-btn" data-act="parts">+10 Upgrade Parts</button>
      </div>
      <div style="margin-top:8px;color:#9b9589;">TELEPORT</div>
      <div class="debug-grid">
        <button class="debug-btn" data-tp="crash">Crash Site</button>
        <button class="debug-btn" data-tp="gorge">River Gorge</button>
        <button class="debug-btn" data-tp="cliff">Cliff Overlook</button>
        <button class="debug-btn" data-tp="hut">Safe Room Hut</button>
        <button class="debug-btn" data-tp="camp">Dig Camp</button>
        <button class="debug-btn" data-tp="causeway">Causeway</button>
        <button class="debug-btn" data-tp="temple">Temple Gate</button>
      </div>
      <div style="margin-top:8px;color:#9b9589;">SPAWN AHEAD</div>
      <div class="debug-grid">
        <button class="debug-btn" data-spawn="wolf">Wolf</button>
        <button class="debug-btn" data-spawn="cultist">Cultist</button>
        <button class="debug-btn" data-spawn="mutant">Mutant</button>
        <button class="debug-btn" data-spawn="boss">Boss: Warden</button>
        <button class="debug-btn" data-spawn="moto">Motorcycle</button>
        <button class="debug-btn" data-spawn="jeep">4x4 Jeep</button>
        <button class="debug-btn" data-spawn="heli">Helicopter</button>
      </div>
      <div style="margin-top:8px;color:#9b9589;">WEATHER & TIME</div>
      <div class="debug-grid">
        <button class="debug-btn" data-weather="clear">Clear</button>
        <button class="debug-btn" data-weather="rain">Rain</button>
        <button class="debug-btn" data-weather="storm">Storm</button>
      </div>
      <input id="dbg-time" type="range" min="0" max="24" step="0.5" value="16.5" style="width:100%;margin-top:6px;" />
    `;

    this.statsEl = this.el.querySelector('#dbg-stats');
    this.godBtn = this.el.querySelector('[data-act="god"]');

    this.el.addEventListener('click', (e) => {
      const btn = e.target.closest('button');
      if (!btn) return;
      const act = btn.dataset.act;
      const tp = btn.dataset.tp;
      const spawn = btn.dataset.spawn;
      const weather = btn.dataset.weather;

      if (act === 'close') this.toggle();
      else if (act === 'god') {
        this.ctx.player.godMode = !this.ctx.player.godMode;
        this.godBtn.textContent = `God Mode: ${this.ctx.player.godMode ? 'ON' : 'OFF'}`;
      } else if (act === 'heal') {
        this.ctx.player.heal(100);
        this.ctx.player.stamina.restore(100);
      } else if (act === 'gear') {
        ['bow', 'pistol', 'shotgun', 'rifle'].forEach((w) => this.ctx.weapons.unlockWeapon(w));
        this.ctx.inventory.addItem('arrows', 20);
        this.ctx.inventory.addItem('fire_arrows', 10);
        this.ctx.inventory.addItem('pistol_ammo', 36);
        this.ctx.inventory.addItem('shotgun_ammo', 18);
        this.ctx.inventory.addItem('rifle_ammo', 16);
        this.ctx.inventory.addItem('medkit', 2);
      } else if (act === 'parts') {
        this.ctx.inventory.addItem('upgrade_parts', 10);
      }

      if (tp) {
        const coords = {
          crash: [0, 10],
          gorge: [0, -28],
          cliff: [0, -68],
          hut: [-9, -95],
          camp: [14, -126],
          causeway: [0, -154],
          temple: [0, -198],
        }[tp];
        if (coords) {
          const y = this.ctx.levelManager.activeLevel.getHeightAt(coords[0], coords[1]) + 0.5;
          this.ctx.player.setPosition(coords[0], y, coords[1]);
        }
      }

      if (spawn) {
        const p = this.ctx.player;
        const pos = new THREE.Vector3(
          p.position.x + Math.sin(p.yaw) * 6,
          p.position.y + 0.5,
          p.position.z + Math.cos(p.yaw) * 6
        );
        this.ctx.debugSpawn(spawn, pos);
      }

      if (weather) {
        this.ctx.levelManager.weather.setMode(weather);
      }
    });

    this.el.querySelector('#dbg-time').addEventListener('input', (e) => {
      this.ctx.levelManager.sky.setTimeOfDay(parseFloat(e.target.value));
    });
  }

  update(fps) {
    if (!this.visible) return;
    const p = this.ctx.player.position;
    const aliveEnemies = this.ctx.enemies.filter((e) => !e.dead).length;
    this.statsEl.textContent = `FPS: ${fps} | XYZ: ${p.x.toFixed(1)}, ${p.y.toFixed(1)}, ${p.z.toFixed(1)} | Hostiles: ${aliveEnemies}`;
  }
}
