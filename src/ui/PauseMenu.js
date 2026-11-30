import { WEAPON_UPGRADES, UpgradeBench } from '../survival/UpgradeBench.js';

/**
 * Unified Pause Hub, Safe Room Campfire Hub, Weapon Upgrade Bench,
 * Death Screen, and Chapter 1 Complete Ending Screen.
 */
export class PauseMenu {
  constructor(rootEl, ctx, views) {
    this.ctx = ctx;
    this.views = views; // { inventoryUI, mapUI, journalUI, settingsUI }
    this.activeTab = 'inventory';
    this.isSafeRoom = false;

    this.el = document.createElement('div');
    this.el.className = 'hub-backdrop interactive hidden';
    rootEl.appendChild(this.el);

    this.endEl = document.createElement('div');
    this.endEl.className = 'hub-backdrop interactive hidden';
    this.endEl.style.justifyContent = 'center';
    this.endEl.style.alignItems = 'center';
    rootEl.appendChild(this.endEl);
  }

  open(tab = 'inventory', isSafeRoom = false) {
    this.activeTab = tab;
    this.isSafeRoom = isSafeRoom;
    this.endEl.classList.add('hidden');
    this.el.classList.remove('hidden');
    this.render();
  }

  close() {
    this.el.classList.add('hidden');
  }

  showDeath(source) {
    this.close();
    this.endEl.classList.remove('hidden');
    this.endEl.innerHTML = `
      <div class="panel-metal" style="max-width:480px;padding:34px;text-align:center;">
        <div style="font-size:12px;letter-spacing:0.24em;color:#e0483e;font-weight:700;">SIGNAL LOST</div>
        <h2 class="font-display" style="font-size:36px;color:#fff2eb;margin-top:8px;">YOU DID NOT SURVIVE</h2>
        <p style="color:#9b9589;margin-top:10px;line-height:1.5;">
          Aria fell on Isla Cenizas (${source}). The Bloom claims the valley unless you rise again.
        </p>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:24px;flex-wrap:wrap;">
          <button class="btn-relic primary" id="dead-load">Load Last Save</button>
          <button class="btn-relic" id="dead-restart">Restart Chapter 1</button>
          <button class="btn-relic" id="dead-menu">Main Menu</button>
        </div>
      </div>
    `;
    this.endEl.querySelector('#dead-load').addEventListener('click', () => {
      this.endEl.classList.add('hidden');
      this.ctx.onLoadLastSave?.();
    });
    this.endEl.querySelector('#dead-restart').addEventListener('click', () => {
      this.endEl.classList.add('hidden');
      this.ctx.onRestartChapter?.();
    });
    this.endEl.querySelector('#dead-menu').addEventListener('click', () => {
      this.endEl.classList.add('hidden');
      this.ctx.onQuitToMenu?.();
    });
  }

  showEnding(stats) {
    this.close();
    this.endEl.classList.remove('hidden');
    const mins = Math.floor(stats.playtimeSeconds / 60);
    const secs = Math.floor(stats.playtimeSeconds % 60);
    this.endEl.innerHTML = `
      <div class="panel-metal" style="max-width:560px;padding:34px;text-align:center;">
        <div style="font-size:12px;letter-spacing:0.24em;color:#2fb5a3;font-weight:700;">CHAPTER 1 COMPLETE</div>
        <h2 class="font-display" style="font-size:34px;color:#fff2dc;margin-top:8px;">INTO THE SUNKEN TEMPLE</h2>
        <p style="color:#cfc7b8;margin-top:12px;line-height:1.55;">
          Aria unsealed the Sun-Gate monoliths and descended into the ancient vaults beneath Isla Cenizas, following Daniel’s beacon deeper into the Bloom outbreak.
        </p>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:20px;text-align:left;padding:14px;background:rgba(12,16,20,0.85);border-radius:4px;">
          <div>Time: <strong class="font-mono">${mins}m ${secs}s</strong></div>
          <div>Hostiles Defeated: <strong class="font-mono">${stats.kills}</strong></div>
          <div>Journal Logs: <strong class="font-mono">${stats.docs}/${stats.totalDocs}</strong></div>
          <div>Difficulty: <strong class="font-mono">${stats.difficulty}</strong></div>
        </div>
        <div style="margin-top:12px;font-size:13px;color:#d9822b;">Unlocked Wardrobe Preset: Midnight Operative!</div>
        <div style="display:flex;gap:10px;justify-content:center;margin-top:22px;flex-wrap:wrap;">
          <button class="btn-relic primary" id="end-replay">Replay Chapter 1</button>
          <button class="btn-relic" id="end-continue">Continue Exploring</button>
          <button class="btn-relic" id="end-menu">Main Menu</button>
        </div>
      </div>
    `;
    this.endEl.querySelector('#end-replay').addEventListener('click', () => {
      this.endEl.classList.add('hidden');
      this.ctx.onRestartChapter?.();
    });
    this.endEl.querySelector('#end-continue').addEventListener('click', () => {
      this.endEl.classList.add('hidden');
      this.ctx.onResume?.();
    });
    this.endEl.querySelector('#end-menu').addEventListener('click', () => {
      this.endEl.classList.add('hidden');
      this.ctx.onQuitToMenu?.();
    });
  }

  render() {
    const tabs = [
      ['inventory', this.isSafeRoom ? 'Bag & Chest' : 'Inventory'],
      ['map', 'Map'],
      ['journal', 'Journal'],
      ['upgrades', 'Upgrade Bench'],
      ['settings', 'Settings'],
    ];

    this.el.innerHTML = `
      <div class="hub-header">
        <div>
          <div style="font-size:11px;letter-spacing:0.2em;color:${this.isSafeRoom ? '#2fb5a3' : '#d9822b'};font-weight:700;">
            ${this.isSafeRoom ? 'SAFE ROOM CAMPFIRE' : 'EXPEDITION PAUSED'}
          </div>
          <h2 class="font-display" style="font-size:24px;">${this.isSafeRoom ? 'FISHERMAN HUT REFUGE' : 'FIELD MENU'}</h2>
        </div>

        <div class="hub-tabs">
          ${tabs.map(([id, label]) => `<button class="hub-tab ${this.activeTab === id ? 'active' : ''}" data-hub="${id}">${label}</button>`).join('')}
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          ${this.isSafeRoom ? '<button class="btn-relic teal" id="hub-save">Save Game</button><button class="btn-relic" id="hub-wardrobe">Wardrobe Mirror</button>' : '<button class="btn-relic" id="hub-wardrobe">Wardrobe</button>'}
          <button class="btn-relic primary" id="hub-resume">Resume</button>
          <button class="btn-relic" id="hub-menu">Main Menu</button>
        </div>
      </div>
      <div id="hub-body" class="hub-content"></div>
    `;

    const body = this.el.querySelector('#hub-body');
    if (this.activeTab === 'inventory') {
      this.views.inventoryUI.render(body, this.isSafeRoom);
    } else if (this.activeTab === 'map') {
      this.views.mapUI.render(body);
    } else if (this.activeTab === 'journal') {
      this.views.journalUI.render(body);
    } else if (this.activeTab === 'settings') {
      this.views.settingsUI.render(body);
    } else if (this.activeTab === 'upgrades') {
      this._renderUpgradeBench(body);
    }

    this.el.querySelectorAll('[data-hub]').forEach((btn) => btn.addEventListener('click', () => {
      this.activeTab = btn.dataset.hub;
      this.render();
    }));

    this.el.querySelector('#hub-resume').addEventListener('click', () => this.ctx.onResume?.());
    this.el.querySelector('#hub-wardrobe').addEventListener('click', () => this.ctx.onOpenWardrobe?.());
    this.el.querySelector('#hub-menu').addEventListener('click', () => this.ctx.onQuitToMenu?.());
    this.el.querySelector('#hub-save')?.addEventListener('click', () => {
      this.ctx.onManualSave?.();
    });
  }

  _renderUpgradeBench(container) {
    const inv = this.ctx.inventory;
    const weapons = this.ctx.weapons.weapons;

    container.innerHTML = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px;">
        <div style="font-size:14px;color:#9b9589;">Invest Salvage Upgrade Parts to permanently tune Aria's weapons. Max all 4 stats to unlock the Master Perk.</div>
        <div class="font-mono" style="font-size:16px;color:#d9822b;font-weight:700;">UPGRADE PARTS: ${inv.upgradeParts}</div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:14px;">
        ${weapons.map((w) => {
          const spec = WEAPON_UPGRADES[w.id];
          const perkReady = UpgradeBench.isPerkUnlocked(w);
          return `
            <div class="panel-metal" style="padding:16px;opacity:${w.unlocked ? 1 : 0.45};">
              <div style="display:flex;justify-content:space-between;align-items:center;">
                <h3 class="font-display" style="font-size:18px;color:#fff2dc;">${spec.name}</h3>
                <span style="font-size:11px;color:${w.unlocked ? '#2fb5a3' : '#9b9589'};">${w.unlocked ? 'UNLOCKED' : 'NOT FOUND'}</span>
              </div>
              <div style="font-size:12px;color:${perkReady ? '#2fb5a3' : '#9b9589'};margin:6px 0 12px;">
                ${perkReady ? '★ PERK ACTIVE: ' : 'Max Perk: '}${spec.perk}
              </div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                ${Object.entries(spec.stats).map(([statKey, st]) => {
                  const lvl = w.levels[statKey] || 0;
                  const cost = UpgradeBench.getCost(w.id, statKey, lvl);
                  const canAfford = w.unlocked && cost !== null && inv.upgradeParts >= cost;
                  return `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;font-size:13px;">
                      <div>
                        <div>${st.label}</div>
                        <div style="display:flex;gap:4px;margin-top:3px;">
                          ${[0, 1, 2].map((i) => `<span style="width:18px;height:5px;border-radius:2px;background:${i < lvl ? '#d9822b' : 'rgba(255,255,255,0.14)'};"></span>`).join('')}
                        </div>
                      </div>
                      <button class="btn-relic ${canAfford ? 'primary' : ''}" style="padding:5px 10px;font-size:12px;" data-upg="${w.id}:${statKey}" ${canAfford ? '' : 'disabled'}>
                        ${cost === null ? 'MAX' : `Upgrade (${cost})`}
                      </button>
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    container.querySelectorAll('[data-upg]').forEach((btn) => btn.addEventListener('click', () => {
      const [wid, statKey] = btn.dataset.upg.split(':');
      const w = this.ctx.weapons.getById(wid);
      if (w && UpgradeBench.upgradeStat(w, statKey, inv)) {
        this.ctx.audio?.sfx?.playUI('confirm');
        this._renderUpgradeBench(container);
      }
    }));
  }
}
