import {
  SKIN_TONES,
  EYE_COLORS,
  WARDROBE_CATALOG,
  CHARACTER_PRESETS,
} from '../player/CharacterBuilder.js';

/**
 * Interactive 3D Character Creator & Wardrobe Studio with live turntable inspection,
 * zoom angles, animation poses, color pickers, presets, and 3 outfit save slots.
 */
export class WardrobeUI {
  constructor(rootEl, player, inventory, cameraCtrl, onClose) {
    this.player = player;
    this.inventory = inventory;
    this.cameraCtrl = cameraCtrl;
    this.onClose = onClose;

    this.el = document.createElement('div');
    this.el.className = 'hub-backdrop transparent-viewport interactive hidden';
    rootEl.appendChild(this.el);

    this.tab = 'presets'; // presets | face | outfit | gear
    this.dragging = false;
    this.dragDeltaX = 0;

    this.el.addEventListener('mousedown', (e) => {
      if (e.target === this.el) {
        this.dragging = true;
      }
    });
    window.addEventListener('mouseup', () => {
      this.dragging = false;
    });
    window.addEventListener('mousemove', (e) => {
      if (this.dragging) {
        this.dragDeltaX += (e.movementX || 0) * 0.012;
      }
    });
  }

  consumeDragDelta() {
    const d = this.dragDeltaX;
    this.dragDeltaX = 0;
    return d;
  }

  show() {
    this.cameraCtrl.wardrobeFocus = 'full';
    this.render();
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }

  _syncCapacity() {
    const cap = this.player.character.getBackpackCapacity();
    this.inventory.setCapacity(cap);
  }

  render() {
    const char = this.player.character;
    const cfg = char.config;

    let bodyHtml = '';
    if (this.tab === 'presets') {
      bodyHtml = `
        <div class="wardrobe-items-grid">
          ${CHARACTER_PRESETS.map((p) => {
            const unlocked = char.unlockedPresets.has(p.id);
            return `
              <button class="wardrobe-card" data-preset="${p.id}" ${unlocked ? '' : 'disabled'}>
                <div style="font-weight:700;font-size:14px;">${p.name}</div>
                <div style="font-size:11px;color:${unlocked ? '#2fb5a3' : '#9b9589'};margin-top:2px;">
                  ${unlocked ? 'Unlocked' : p.unlockHint}
                </div>
              </button>
            `;
          }).join('')}
        </div>
        <div style="margin-top:10px;font-size:12px;color:#9b9589;">SAVED OUTFIT SLOTS</div>
        <div style="display:flex;gap:8px;margin-top:6px;">
          ${[0, 1, 2].map((slotIdx) => {
            const has = Boolean(char.savedOutfitSlots[slotIdx]);
            return `
              <div style="flex:1;display:flex;flex-direction:column;gap:4px;">
                <button class="btn-relic" style="padding:6px 8px;font-size:12px;" data-load-slot="${slotIdx}" ${has ? '' : 'disabled'}>Load #${slotIdx + 1}</button>
                <button class="btn-relic teal" style="padding:4px 8px;font-size:11px;" data-save-slot="${slotIdx}">Save #${slotIdx + 1}</button>
              </div>
            `;
          }).join('')}
        </div>
      `;
    } else if (this.tab === 'face') {
      bodyHtml = `
        <div style="font-size:12px;color:#9b9589;">SKIN TONE</div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          ${SKIN_TONES.map((s) => `<button class="wardrobe-card ${cfg.skinTone === s.hex ? 'active' : ''}" style="padding:6px 10px;" data-skin="${s.hex}">${s.name}</button>`).join('')}
          <input type="color" id="wb-skin-custom" value="${cfg.skinTone}" title="Custom Skin Tone" />
        </div>
        <div style="font-size:12px;color:#9b9589;margin-top:6px;">FACE & EYES</div>
        <div class="wardrobe-items-grid" style="max-height:110px;">
          ${WARDROBE_CATALOG.faces.map((f) => `<button class="wardrobe-card ${cfg.face === f.id ? 'active' : ''}" data-face="${f.id}">${f.name}</button>`).join('')}
        </div>
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:6px;">
          ${EYE_COLORS.map((ec) => `<button class="wardrobe-card ${cfg.eyeColor === ec.hex ? 'active' : ''}" style="padding:5px 9px;font-size:12px;" data-eye="${ec.hex}">${ec.name}</button>`).join('')}
        </div>
        <div style="font-size:12px;color:#9b9589;margin-top:6px;">HAIRSTYLE & COLOR <input type="color" id="wb-hair-color" value="${cfg.hairColor}" /></div>
        <div class="wardrobe-items-grid" style="max-height:140px;">
          ${WARDROBE_CATALOG.hairstyles.map((h) => `<button class="wardrobe-card ${cfg.hairstyle === h.id ? 'active' : ''}" data-hair="${h.id}">${h.name}</button>`).join('')}
        </div>
      `;
    } else if (this.tab === 'outfit') {
      bodyHtml = `
        <div style="font-size:12px;color:#9b9589;">TOP & JACKET <input type="color" id="wb-top-c1" value="${cfg.topPrimary}" /> <input type="color" id="wb-top-c2" value="${cfg.topSecondary}" /></div>
        <div class="wardrobe-items-grid" style="max-height:130px;">
          ${WARDROBE_CATALOG.tops.map((t) => `<button class="wardrobe-card ${cfg.top === t.id ? 'active' : ''}" data-top="${t.id}">${t.name}</button>`).join('')}
        </div>
        <div style="font-size:12px;color:#9b9589;margin-top:6px;">PANTS <input type="color" id="wb-pants-color" value="${cfg.pantsColor}" /></div>
        <div class="wardrobe-items-grid" style="max-height:115px;">
          ${WARDROBE_CATALOG.pants.map((p) => `<button class="wardrobe-card ${cfg.pants === p.id ? 'active' : ''}" data-pants="${p.id}">${p.name}</button>`).join('')}
        </div>
        <div style="font-size:12px;color:#9b9589;margin-top:6px;">BOOTS</div>
        <div class="wardrobe-items-grid" style="max-height:95px;">
          ${WARDROBE_CATALOG.boots.map((b) => `<button class="wardrobe-card ${cfg.boots === b.id ? 'active' : ''}" data-boots="${b.id}">${b.name}</button>`).join('')}
        </div>
      `;
    } else {
      bodyHtml = `
        <div style="font-size:12px;color:#9b9589;">GLOVES</div>
        <div class="wardrobe-items-grid" style="max-height:90px;">
          ${WARDROBE_CATALOG.gloves.map((g) => `<button class="wardrobe-card ${cfg.gloves === g.id ? 'active' : ''}" data-gloves="${g.id}">${g.name}</button>`).join('')}
        </div>
        <div style="font-size:12px;color:#9b9589;margin-top:6px;">BACKPACK (CAPACITY)</div>
        <div class="wardrobe-items-grid" style="max-height:105px;">
          ${WARDROBE_CATALOG.backpacks.map((b) => `<button class="wardrobe-card ${cfg.backpack === b.id ? 'active' : ''}" data-bag="${b.id}">${b.name}</button>`).join('')}
        </div>
        <div style="font-size:12px;color:#9b9589;margin-top:6px;">ACCESSORIES</div>
        <div class="wardrobe-items-grid" style="max-height:120px;">
          ${[
            ['pendant', 'Jade Pendant'],
            ['choker', 'Leather Choker'],
            ['holster', 'Thigh Holster'],
            ['goggles', 'Expedition Goggles'],
            ['scarf', 'Neck Scarf'],
            ['harness', 'Climbing Harness'],
          ].map(([k, label]) => `
            <button class="wardrobe-card ${cfg.accessories[k] ? 'active' : ''}" data-acc="${k}">
              ${label}: ${cfg.accessories[k] ? 'ON' : 'OFF'}
            </button>
          `).join('')}
        </div>
      `;
    }

    this.el.innerHTML = `
      <div class="panel-metal wardrobe-shell">
        <div style="display:flex;justify-content:space-between;align-items:center;">
          <div>
            <div style="font-size:11px;letter-spacing:0.18em;color:#2fb5a3;font-weight:700;">CHARACTER STUDIO</div>
            <h2 class="font-display" style="font-size:20px;">ARIA VANCE</h2>
          </div>
          <button class="btn-relic primary" id="wb-done">Done</button>
        </div>

        <div class="hub-tabs">
          <button class="hub-tab ${this.tab === 'presets' ? 'active' : ''}" data-tab="presets">Presets</button>
          <button class="hub-tab ${this.tab === 'face' ? 'active' : ''}" data-tab="face">Face & Hair</button>
          <button class="hub-tab ${this.tab === 'outfit' ? 'active' : ''}" data-tab="outfit">Outfit</button>
          <button class="hub-tab ${this.tab === 'gear' ? 'active' : ''}" data-tab="gear">Gear</button>
        </div>

        ${bodyHtml}

        <div style="border-top:1px solid rgba(155,149,137,0.22);padding-top:10px;display:flex;justify-content:space-between;gap:6px;flex-wrap:wrap;">
          <div style="display:flex;gap:4px;">
            ${['full', 'face', 'upper', 'boots'].map((z) => `<button class="btn-relic" style="padding:4px 8px;font-size:11px;" data-zoom="${z}">${z.toUpperCase()}</button>`).join('')}
          </div>
          <div style="display:flex;gap:4px;">
            ${[
              ['idle', 'Idle'],
              ['bow_aim', 'Bow'],
              ['pistol_ready', 'Pistol'],
              ['crouch_alert', 'Crouch'],
            ].map(([p, l]) => `<button class="btn-relic" style="padding:4px 8px;font-size:11px;" data-pose="${p}">${l}</button>`).join('')}
          </div>
        </div>
        <div style="font-size:11px;color:#9b9589;">Tip: Click & drag on the right viewport to rotate Aria 360°.</div>
      </div>
    `;

    this.el.querySelector('#wb-done').addEventListener('click', () => this.onClose?.());
    this.el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => {
      this.tab = b.dataset.tab;
      this.render();
    }));

    this.el.querySelectorAll('[data-zoom]').forEach((b) => b.addEventListener('click', () => {
      this.cameraCtrl.wardrobeFocus = b.dataset.zoom;
    }));
    this.el.querySelectorAll('[data-pose]').forEach((b) => b.addEventListener('click', () => {
      this.player.anim.wardrobePose = b.dataset.pose;
    }));

    this.el.querySelectorAll('[data-preset]').forEach((b) => b.addEventListener('click', () => {
      char.applyPreset(b.dataset.preset);
      this._syncCapacity();
      this.render();
    }));

    this.el.querySelectorAll('[data-save-slot]').forEach((b) => b.addEventListener('click', () => {
      char.savedOutfitSlots[parseInt(b.dataset.saveSlot, 10)] = structuredClone(char.config);
      this.render();
    }));
    this.el.querySelectorAll('[data-load-slot]').forEach((b) => b.addEventListener('click', () => {
      const saved = char.savedOutfitSlots[parseInt(b.dataset.loadSlot, 10)];
      if (saved) {
        char.config = structuredClone(saved);
        char.rebuildAppearance();
        this._syncCapacity();
        this.render();
      }
    }));

    // Individual attribute bindings
    this.el.querySelectorAll('[data-skin]').forEach((b) => b.addEventListener('click', () => {
      cfg.skinTone = b.dataset.skin;
      char.rebuildAppearance();
      this.render();
    }));
    this.el.querySelector('#wb-skin-custom')?.addEventListener('input', (e) => {
      cfg.skinTone = e.target.value;
      char.rebuildAppearance();
    });
    this.el.querySelectorAll('[data-face]').forEach((b) => b.addEventListener('click', () => {
      cfg.face = b.dataset.face;
      char.rebuildAppearance();
      this.render();
    }));
    this.el.querySelectorAll('[data-eye]').forEach((b) => b.addEventListener('click', () => {
      cfg.eyeColor = b.dataset.eye;
      char.rebuildAppearance();
      this.render();
    }));
    this.el.querySelector('#wb-hair-color')?.addEventListener('input', (e) => {
      cfg.hairColor = e.target.value;
      char.rebuildAppearance();
    });
    this.el.querySelectorAll('[data-hair]').forEach((b) => b.addEventListener('click', () => {
      cfg.hairstyle = b.dataset.hair;
      char.rebuildAppearance();
      this.render();
    }));

    this.el.querySelectorAll('[data-top]').forEach((b) => b.addEventListener('click', () => {
      const spec = WARDROBE_CATALOG.tops.find((t) => t.id === b.dataset.top);
      cfg.top = spec.id;
      cfg.topPrimary = spec.defaultPrimary;
      cfg.topSecondary = spec.defaultSecondary;
      char.rebuildAppearance();
      this.render();
    }));
    this.el.querySelector('#wb-top-c1')?.addEventListener('input', (e) => {
      cfg.topPrimary = e.target.value;
      char.rebuildAppearance();
    });
    this.el.querySelector('#wb-top-c2')?.addEventListener('input', (e) => {
      cfg.topSecondary = e.target.value;
      char.rebuildAppearance();
    });

    this.el.querySelectorAll('[data-pants]').forEach((b) => b.addEventListener('click', () => {
      const spec = WARDROBE_CATALOG.pants.find((p) => p.id === b.dataset.pants);
      cfg.pants = spec.id;
      cfg.pantsColor = spec.defaultColor;
      char.rebuildAppearance();
      this.render();
    }));
    this.el.querySelector('#wb-pants-color')?.addEventListener('input', (e) => {
      cfg.pantsColor = e.target.value;
      char.rebuildAppearance();
    });

    this.el.querySelectorAll('[data-boots]').forEach((b) => b.addEventListener('click', () => {
      cfg.boots = b.dataset.boots;
      char.rebuildAppearance();
      this.render();
    }));
    this.el.querySelectorAll('[data-gloves]').forEach((b) => b.addEventListener('click', () => {
      cfg.gloves = b.dataset.gloves;
      char.rebuildAppearance();
      this.render();
    }));
    this.el.querySelectorAll('[data-bag]').forEach((b) => b.addEventListener('click', () => {
      cfg.backpack = b.dataset.bag;
      char.rebuildAppearance();
      this._syncCapacity();
      this.render();
    }));
    this.el.querySelectorAll('[data-acc]').forEach((b) => b.addEventListener('click', () => {
      const k = b.dataset.acc;
      cfg.accessories[k] = !cfg.accessories[k];
      char.rebuildAppearance();
      this.render();
    }));
  }
}
