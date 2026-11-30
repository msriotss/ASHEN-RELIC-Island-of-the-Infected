import { DIFFICULTIES } from '../core/GameState.js';
import { CHAPTER_METADATA } from '../world/LevelManager.js';
import { SaveSystem } from '../save/SaveSystem.js';

/**
 * Main Menu rendered over live 3D Isla Cenizas background preview.
 */
export class MainMenu {
  constructor(rootEl, callbacks) {
    this.cb = callbacks;
    this.el = document.createElement('div');
    this.el.className = 'main-menu interactive hidden';
    rootEl.appendChild(this.el);
    this.subView = 'main'; // main | chapters | difficulty | controls
    this.selectedDifficulty = 'Explorer';
    this.render();
  }

  show() {
    this.subView = 'main';
    this.render();
    this.el.classList.remove('hidden');
  }

  hide() {
    this.el.classList.add('hidden');
  }

  render() {
    const saveMeta = SaveSystem.loadMeta();
    const formatTime = (sec) => {
      const m = Math.floor(sec / 60);
      const s = Math.floor(sec % 60);
      return `${m}m ${s}s`;
    };

    let rightPanel = '';
    if (this.subView === 'chapters') {
      rightPanel = `
        <div class="panel-metal" style="width:min(460px,92vw);padding:24px;align-self:center;">
          <h2 class="font-display" style="font-size:20px;letter-spacing:0.1em;margin-bottom:14px;">CHAPTER SELECT</h2>
          <div style="display:flex;flex-direction:column;gap:10px;">
            ${CHAPTER_METADATA.map((c) => `
              <div style="padding:12px;border:1px solid rgba(155,149,137,0.22);border-radius:4px;background:rgba(16,21,25,0.8);display:flex;justify-content:space-between;align-items:center;gap:12px;">
                <div>
                  <div style="font-weight:700;color:${c.playable ? '#ede6d6' : '#857f74'}">${c.title}</div>
                  <div style="font-size:13px;color:#9b9589;">${c.subtitle}</div>
                </div>
                <button class="btn-relic ${c.playable ? 'primary' : ''}" data-launch-ch="${c.id}" ${c.playable ? '' : 'disabled'}>
                  ${c.playable ? 'Play' : 'Stub'}
                </button>
              </div>
            `).join('')}
          </div>
          <button class="btn-relic" style="margin-top:16px;" data-sub="main">Back</button>
        </div>
      `;
    } else if (this.subView === 'difficulty') {
      rightPanel = `
        <div class="panel-metal" style="width:min(460px,92vw);padding:24px;align-self:center;">
          <h2 class="font-display" style="font-size:20px;letter-spacing:0.1em;margin-bottom:14px;">SELECT DIFFICULTY</h2>
          <div style="display:flex;flex-direction:column;gap:8px;">
            ${Object.values(DIFFICULTIES).map((d) => `
              <button class="wardrobe-card ${this.selectedDifficulty === d.id ? 'active' : ''}" data-diff="${d.id}">
                <div style="font-weight:700;font-size:16px;color:#fff2dc;">${d.label}</div>
                <div style="font-size:13px;color:#9b9589;margin-top:2px;">${d.desc}</div>
              </button>
            `).join('')}
          </div>
          <div style="display:flex;gap:10px;margin-top:16px;">
            <button class="btn-relic primary" data-act="start-new">Begin Expedition</button>
            <button class="btn-relic" data-sub="main">Back</button>
          </div>
        </div>
      `;
    } else if (this.subView === 'controls') {
      rightPanel = `
        <div class="panel-metal" style="width:min(460px,92vw);padding:24px;align-self:center;">
          <h2 class="font-display" style="font-size:20px;letter-spacing:0.1em;margin-bottom:12px;">FIELD CONTROLS</h2>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;font-size:13px;color:#cfc7b8;">
            <div><span class="key-cap">WASD</span> Move / Swim / Steer</div>
            <div><span class="key-cap">Mouse</span> Camera Orbit</div>
            <div><span class="key-cap">RMB + LMB</span> Aim & Fire / Draw Bow</div>
            <div><span class="key-cap">Shift</span> Sprint / Breath Hold</div>
            <div><span class="key-cap">Space</span> Jump / Grab Ledge / Mantle</div>
            <div><span class="key-cap">C / Z / Ctrl</span> Crouch / Prone / Slide</div>
            <div><span class="key-cap">1 - 4</span> Switch Weapons</div>
            <div><span class="key-cap">B</span> Toggle Fire Arrows</div>
            <div><span class="key-cap">R / Q</span> Reload / Quick Heal</div>
            <div><span class="key-cap">V / F</span> Knife / Flashlight</div>
            <div><span class="key-cap">E / X</span> Interact / Swap Shoulder</div>
            <div><span class="key-cap">Tab / M / F3</span> Bag / Map / Debug</div>
          </div>
          <button class="btn-relic" style="margin-top:16px;" data-sub="main">Back</button>
        </div>
      `;
    }

    this.el.innerHTML = `
      <div class="menu-rail">
        <div>
          <div class="menu-subtitle">ISLA CENIZAS — VERTICAL SLICE</div>
          <h1 class="menu-title">ASHEN RELIC</h1>
          <p style="color:#9b9589;margin-top:10px;max-width:380px;line-height:1.45;">
            Guide Aria Vance through overgrown ruins, flooded gorges, and Helix Biotech quarantine zones to uncover the Bloom.
          </p>
        </div>

        <nav class="menu-nav">
          <button class="menu-nav-btn" data-act="continue" ${saveMeta ? '' : 'disabled'}>
            <span>CONTINUE EXPEDITION</span>
            <span style="font-size:12px;color:#d9822b;">${saveMeta ? `Ch.${saveMeta.chapter}` : 'NO SAVE'}</span>
          </button>
          <button class="menu-nav-btn" data-sub="difficulty">
            <span>NEW GAME</span>
            <span style="font-size:12px;color:#9b9589;">Ch.1 Wreckage</span>
          </button>
          <button class="menu-nav-btn" data-sub="chapters">
            <span>CHAPTER SELECT</span>
            <span style="font-size:12px;color:#2fb5a3;">1 Playable</span>
          </button>
          <button class="menu-nav-btn" data-act="wardrobe">
            <span>CHARACTER & WARDROBE</span>
            <span style="font-size:12px;color:#9b9589;">Customize Aria</span>
          </button>
          <button class="menu-nav-btn" data-act="settings">
            <span>SETTINGS</span>
            <span style="font-size:12px;color:#9b9589;">Graphics & Audio</span>
          </button>
          <button class="menu-nav-btn" data-sub="controls">
            <span>CONTROLS</span>
            <span style="font-size:12px;color:#9b9589;">Keybindings</span>
          </button>
        </nav>

        <div class="panel-metal menu-save-card">
          ${
            saveMeta
              ? `<strong style="color:#ede6d6;">Last Campfire Save:</strong> ${saveMeta.checkpoint} · ${saveMeta.difficulty} · HP ${Math.round(saveMeta.hp)}% · ${formatTime(saveMeta.playtimeSeconds)}`
              : 'No expedition save recorded yet. Reach the Fisherman Hut campfire to save.'
          }
        </div>
      </div>
      ${rightPanel}
    `;

    this.el.querySelectorAll('[data-sub]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.subView = btn.dataset.sub;
        this.render();
      });
    });

    this.el.querySelectorAll('[data-diff]').forEach((btn) => {
      btn.addEventListener('click', () => {
        this.selectedDifficulty = btn.dataset.diff;
        this.render();
      });
    });

    this.el.querySelector('[data-act="continue"]')?.addEventListener('click', () => this.cb.onContinue?.());
    this.el.querySelector('[data-act="start-new"]')?.addEventListener('click', () => this.cb.onNewGame?.(this.selectedDifficulty));
    this.el.querySelector('[data-act="wardrobe"]')?.addEventListener('click', () => this.cb.onWardrobe?.());
    this.el.querySelector('[data-act="settings"]')?.addEventListener('click', () => this.cb.onSettings?.());
    this.el.querySelectorAll('[data-launch-ch]').forEach((btn) => {
      btn.addEventListener('click', () => this.cb.onNewGame?.(this.selectedDifficulty));
    });
  }
}
