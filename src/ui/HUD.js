/**
 * Gameplay HUD overlay: health/stamina/flashlight bars, compass bar, circular minimap,
 * dynamic reticle & rifle scope overlay, weapon pips, vehicle speedometer,
 * cutscene letterbox + subtitles, pickup/objective toasts, and optional touch controls.
 */
export class HUD {
  constructor(rootEl, eventBus) {
    this.bus = eventBus;
    this.el = document.createElement('div');
    this.el.className = 'hud-layer hidden';
    rootEl.appendChild(this.el);

    this.el.innerHTML = `
      <div id="hud-damage" class="damage-vignette"></div>
      <div id="hud-scope" class="hidden" style="position:fixed;inset:0;pointer-events:none;background:radial-gradient(circle at 50% 50%, transparent 25%, rgba(4,6,8,0.92) 44%);border:1px solid rgba(47,181,163,0.35);">
        <div style="position:absolute;left:50%;top:0;bottom:0;width:1px;background:rgba(47,181,163,0.45);"></div>
        <div style="position:absolute;top:50%;left:0;right:0;height:1px;background:rgba(47,181,163,0.45);"></div>
        <div id="hud-scope-tag" class="font-mono" style="position:absolute;left:52%;top:53%;font-size:12px;color:#2fb5a3;">2x · [SHIFT] STEADY</div>
      </div>

      <div class="compass-bar">
        <div id="hud-compass" class="compass-strip"></div>
      </div>

      <div id="hud-objective" class="objective-toast">
        <div style="font-size:11px;letter-spacing:0.15em;color:#2fb5a3;font-weight:700;">OBJECTIVE</div>
        <div id="hud-obj-title" style="font-weight:700;font-size:15px;"></div>
        <div id="hud-obj-desc" style="font-size:13px;color:#9b9589;"></div>
      </div>

      <div class="minimap-wrap">
        <canvas id="hud-minimap" class="minimap-canvas" width="146" height="146"></canvas>
      </div>

      <div id="hud-pickups" class="pickup-stack"></div>

      <svg id="hud-crosshair" class="crosshair" viewBox="0 0 36 36">
        <circle cx="18" cy="18" r="2" fill="#ede6d6" />
        <circle id="hud-ch-ring" cx="18" cy="18" r="11" fill="none" stroke="rgba(237,230,214,0.65)" stroke-width="1.5" stroke-dasharray="69.1" stroke-dashoffset="0" />
      </svg>

      <div id="hud-interact" class="interact-prompt hidden">
        <span class="key-cap">E</span>
        <span id="hud-interact-label">Interact</span>
      </div>

      <div id="hud-hint" class="interact-prompt hidden" style="bottom:17%;border-color:rgba(47,181,163,0.5);background:rgba(11,18,21,0.92);font-size:13px;"></div>

      <div class="hud-bottom-left">
        <div class="hud-card" style="width:250px;">
          <div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:4px;">
            <span style="color:#ede6d6;font-weight:700;">ARIA VANCE</span>
            <span id="hud-hp-txt" class="font-mono">100%</span>
          </div>
          <div class="bar-track"><div id="hud-hp-bar" class="bar-fill" style="width:100%;background:#b3261e;"></div></div>
          <div style="display:flex;justify-content:space-between;font-size:11px;color:#9b9589;margin-top:7px;margin-bottom:3px;">
            <span>STAMINA</span>
            <span id="hud-stance-txt" class="font-mono">STAND</span>
          </div>
          <div class="bar-track" style="height:5px;"><div id="hud-stam-bar" class="bar-fill" style="width:100%;background:#d9822b;"></div></div>
          <div style="display:flex;justify-content:space-between;font-size:11px;color:#9b9589;margin-top:6px;">
            <span>FLASHLIGHT [F]</span>
            <span id="hud-bat-txt" class="font-mono">100%</span>
          </div>
        </div>

        <div id="hud-quickbar" class="quick-bar"></div>
      </div>

      <div class="hud-bottom-right">
        <div id="hud-vehicle-card" class="hud-card hidden" style="text-align:right;min-width:190px;">
          <div id="hud-veh-name" style="font-size:12px;color:#2fb5a3;font-weight:700;">VEHICLE</div>
          <div id="hud-veh-speed" class="font-mono" style="font-size:24px;font-weight:700;">0 km/h</div>
          <div style="font-size:11px;color:#9b9589;">[E] Exit · [C] Cam · [F] Lights</div>
        </div>
        <div class="hud-card" style="min-width:210px;text-align:right;">
          <div id="hud-weapon-name" style="font-size:13px;font-weight:700;color:#d9822b;">COMPOUND BOW</div>
          <div id="hud-ammo-main" class="font-mono" style="font-size:22px;font-weight:700;line-height:1.1;margin-top:2px;">12 / 0</div>
          <div id="hud-ammo-pips" class="ammo-pips"></div>
          <div style="font-size:11px;color:#9b9589;margin-top:4px;">[Q] Quick Heal · [Tab] Bag · [Esc] Pause</div>
        </div>
      </div>

      <div id="hud-wheel" class="weapon-wheel interactive hidden"></div>

      <!-- Touch Controls Fallback -->
      <div id="hud-touch" class="hidden" style="position:fixed;inset:0;pointer-events:none;z-index:22;">
        <div id="touch-pad" class="interactive" style="position:fixed;left:24px;bottom:148px;width:110px;height:110px;border-radius:50%;border:2px solid rgba(255,255,255,0.28);background:rgba(12,16,20,0.5);"></div>
        <div class="interactive" style="position:fixed;right:24px;bottom:155px;display:flex;gap:8px;">
          <button class="btn-relic" id="touch-jump">Jump</button>
          <button class="btn-relic primary" id="touch-interact">Use</button>
        </div>
      </div>
    `;

    // Cutscene letterbox & subtitles live above HUD so they show in CUTSCENE state too
    this.letterTop = document.createElement('div');
    this.letterTop.className = 'letterbox-bar top';
    this.letterBottom = document.createElement('div');
    this.letterBottom.className = 'letterbox-bar bottom';
    this.subtitleEl = document.createElement('div');
    this.subtitleEl.className = 'subtitle-box hidden';
    rootEl.append(this.letterTop, this.letterBottom, this.subtitleEl);

    this.minimapCtx = this.el.querySelector('#hud-minimap').getContext('2d');
    this.pickupsEl = this.el.querySelector('#hud-pickups');
    this.hintTimer = 0;

    this.bus.on('objectiveUpdated', (obj) => {
      this.el.querySelector('#hud-obj-title').textContent = obj.title;
      this.el.querySelector('#hud-obj-desc').textContent = obj.desc;
    });
    this.bus.on('pickup', ({ item, qty }) => this.pushToast(`+${qty} ${item.name}`));
    this.bus.on('toast', (msg) => this.pushToast(msg));
    this.bus.on('subtitle', (line) => this.setSubtitle(line));
    this.bus.on('cutsceneStart', () => this.setLetterbox(true));
    this.bus.on('cutsceneEnd', () => this.setLetterbox(false));
  }

  show() {
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }

  setTouchEnabled(enabled) {
    this.el.querySelector('#hud-touch').classList.toggle('hidden', !enabled);
  }

  setLetterbox(active) {
    this.letterTop.classList.toggle('active', active);
    this.letterBottom.classList.toggle('active', active);
  }

  setSubtitle(line) {
    if (!line) {
      this.subtitleEl.classList.add('hidden');
      return;
    }
    this.subtitleEl.classList.remove('hidden');
    this.subtitleEl.innerHTML = `<div style="font-size:11px;letter-spacing:0.15em;color:#d9822b;font-weight:700;">${line.speaker}</div><div>${line.text}</div>`;
  }

  pushToast(text) {
    const item = document.createElement('div');
    item.className = 'pickup-toast';
    item.textContent = text;
    this.pickupsEl.appendChild(item);
    setTimeout(() => item.remove(), 3400);
  }

  showHint(text, duration = 4) {
    const h = this.el.querySelector('#hud-hint');
    h.textContent = text;
    h.classList.remove('hidden');
    this.hintTimer = duration;
  }

  update(dt, ctx) {
    const { player, weapons, cameraCtrl, levelManager, enemies, story } = ctx;
    if (this.hintTimer > 0) {
      this.hintTimer -= dt;
      if (this.hintTimer <= 0) this.el.querySelector('#hud-hint').classList.add('hidden');
    }

    // Damage vignette
    const vig = this.el.querySelector('#hud-damage');
    const lowHpPulse = player.hp < 30 ? 0.35 : 0;
    vig.style.opacity = String(Math.max(player.damageFlash * 0.85, lowHpPulse));

    // Health, Stamina, Battery
    const hpPct = Math.max(0, (player.hp / player.maxHp) * 100);
    this.el.querySelector('#hud-hp-txt').textContent = `${Math.ceil(player.hp)}%`;
    const hpBar = this.el.querySelector('#hud-hp-bar');
    hpBar.style.width = `${hpPct}%`;
    hpBar.style.background = hpPct > 50 ? '#2fb5a3' : hpPct > 25 ? '#d9822b' : '#b3261e';

    this.el.querySelector('#hud-stam-bar').style.width = `${player.stamina.current}%`;
    this.el.querySelector('#hud-stance-txt').textContent =
      player.climb.isClimbing ? 'CLIMB' : player.parkour.isSwinging ? 'SWING' : player.controller.stance.toUpperCase();
    this.el.querySelector('#hud-bat-txt').textContent = `${Math.ceil(player.flashlightBattery)}% ${player.flashlightOn ? 'ON' : 'OFF'}`;

    // Active Weapon & Ammo
    const activeW = weapons.getActiveWeapon();
    const ammo = weapons.getAmmoInfo();
    this.el.querySelector('#hud-weapon-name').textContent = activeW.name.toUpperCase();
    if (activeW.id === 'bow') {
      this.el.querySelector('#hud-ammo-main').textContent = `${ammo.mag} ${ammo.ammoLabel} (${ammo.reserve} ALT)`;
    } else {
      this.el.querySelector('#hud-ammo-main').textContent = ammo.reloading
        ? 'RELOADING...'
        : `${ammo.mag} / ${ammo.reserve}`;
    }

    const pipsEl = this.el.querySelector('#hud-ammo-pips');
    const pipTotal = Math.min(18, activeW.maxMag || Math.min(12, ammo.mag));
    let pipHtml = '';
    for (let i = 0; i < pipTotal; i++) {
      pipHtml += `<span class="ammo-pip ${i < ammo.mag ? '' : 'spent'}"></span>`;
    }
    pipsEl.innerHTML = pipHtml;

    // Quick weapon slots 1-4
    const qb = this.el.querySelector('#hud-quickbar');
    qb.innerHTML = weapons.weapons
      .map(
        (w, i) => `
      <div class="quick-slot ${i === weapons.activeIndex ? 'active' : ''}" style="opacity:${w.unlocked ? 1 : 0.35}">
        <span class="font-mono" style="font-size:10px;color:#d9822b;">${i + 1}</span>
        <span style="font-size:10px;font-weight:700;">${w.id.slice(0, 4).toUpperCase()}</span>
      </div>`
      )
      .join('');

    // Crosshair & Scope
    const scopeEl = this.el.querySelector('#hud-scope');
    const isScoped = player.isAiming && activeW.id === 'rifle';
    scopeEl.classList.toggle('hidden', !isScoped);
    if (isScoped) {
      this.el.querySelector('#hud-scope-tag').textContent = `${activeW.scopeZoom}x · [SCROLL] ZOOM · [SHIFT] STEADY`;
    }
    const ring = this.el.querySelector('#hud-ch-ring');
    const drawOffset = activeW.id === 'bow' && activeW.isDrawing ? 69.1 * (1 - activeW.drawProgress) : 0;
    ring.setAttribute('stroke-dashoffset', String(drawOffset));
    ring.setAttribute('stroke', player.isAiming ? '#d9822b' : 'rgba(237,230,214,0.5)');

    // Vehicle card
    const vehCard = this.el.querySelector('#hud-vehicle-card');
    if (player.mountedVehicle) {
      vehCard.classList.remove('hidden');
      this.el.querySelector('#hud-veh-name').textContent = player.mountedVehicle.name.toUpperCase();
      this.el.querySelector('#hud-veh-speed').textContent = `${Math.round(player.mountedVehicle.getSpeedKmh())} km/h`;
    } else {
      vehCard.classList.add('hidden');
    }

    // Interact prompt
    const level = levelManager.activeLevel;
    const inter = !player.mountedVehicle && level ? level.getClosestInteractable(player.position) : null;
    const interEl = this.el.querySelector('#hud-interact');
    if (inter) {
      interEl.classList.remove('hidden');
      this.el.querySelector('#hud-interact-label').textContent = inter.label;
    } else {
      interEl.classList.add('hidden');
    }

    // Compass & Minimap
    const obj = story.objectives.getCurrent();
    this._updateCompass(cameraCtrl.yaw, player.position, obj?.target, level?.safeRoomData?.position);
    this._updateMinimap(player, cameraCtrl.yaw, enemies, obj?.target, level?.safeRoomData?.position);
  }

  _updateCompass(camYaw, playerPos, objTarget, safePos) {
    const strip = this.el.querySelector('#hud-compass');
    const cardinals = [
      { label: 'N', angle: Math.PI },
      { label: 'E', angle: Math.PI * 0.5 },
      { label: 'S', angle: 0 },
      { label: 'W', angle: -Math.PI * 0.5 },
    ];
    let html = '';
    const renderMarker = (angle, label, color) => {
      const diff = Math.atan2(Math.sin(angle - camYaw), Math.cos(angle - camYaw));
      if (Math.abs(diff) > 1.35) return;
      const pct = 50 - (diff / 1.35) * 46;
      html += `<span class="compass-marker" style="left:${pct.toFixed(1)}%;color:${color};">${label}</span>`;
    };
    cardinals.forEach((c) => renderMarker(c.angle, c.label, '#9b9589'));
    if (objTarget) {
      const a = Math.atan2(objTarget.x - playerPos.x, objTarget.z - playerPos.z);
      renderMarker(a, '◆ OBJ', '#d9822b');
    }
    if (safePos) {
      const a = Math.atan2(safePos.x - playerPos.x, safePos.z - playerPos.z);
      renderMarker(a, '▲ FIRE', '#2fb5a3');
    }
    strip.innerHTML = html;
  }

  _updateMinimap(player, camYaw, enemies, objTarget, safePos) {
    const ctx = this.minimapCtx;
    const r = 73;
    ctx.clearRect(0, 0, 146, 146);
    ctx.fillStyle = '#0c1215';
    ctx.beginPath();
    ctx.arc(r, r, r, 0, Math.PI * 2);
    ctx.fill();

    // Subtle radar rings
    ctx.strokeStyle = 'rgba(155, 149, 137, 0.16)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(r, r, 32, 0, Math.PI * 2);
    ctx.arc(r, r, 58, 0, Math.PI * 2);
    ctx.stroke();

    const scale = 1.65;
    const plot = (wx, wz, color, size) => {
      const dx = (wx - player.position.x) * scale;
      const dz = (wz - player.position.z) * scale;
      // Rotate relative to camera heading (up = forward)
      const sin = Math.sin(camYaw);
      const cos = Math.cos(camYaw);
      const rx = -(dx * cos - dz * sin);
      const ry = -(dx * sin + dz * cos);
      const dist = Math.hypot(rx, ry);
      const clampR = Math.min(dist, r - 8);
      const px = r + (dist > 0 ? (rx / dist) * clampR : 0);
      const py = r + (dist > 0 ? (ry / dist) * clampR : 0);
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(px, py, size, 0, Math.PI * 2);
      ctx.fill();
    };

    if (safePos) plot(safePos.x, safePos.z, '#2fb5a3', 4);
    if (objTarget) plot(objTarget.x, objTarget.z, '#d9822b', 4.5);
    for (const e of enemies) {
      if (e.dead) continue;
      if (e.position.distanceTo(player.position) < 42) {
        plot(e.position.x, e.position.z, e.awareness > 0.6 ? '#e0483e' : '#8a4a44', 3);
      }
    }

    // Aria center arrow
    ctx.fillStyle = '#ede6d6';
    ctx.beginPath();
    ctx.moveTo(r, r - 6);
    ctx.lineTo(r + 4.5, r + 5);
    ctx.lineTo(r - 4.5, r + 5);
    ctx.closePath();
    ctx.fill();
  }
}
