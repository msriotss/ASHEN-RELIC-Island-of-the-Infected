import { QUALITY_PRESETS } from '../core/GameState.js';
import { SaveSystem } from '../save/SaveSystem.js';

/**
 * Settings UI: Graphics Quality presets, Audio mixer sliders,
 * Mouse Sensitivity, Invert Y, Touch Controls toggle, Keybinding rebind, and Save reset.
 */
export class SettingsUI {
  constructor(settings, audio, input, onApplyQuality, onApplyTouch) {
    this.settings = settings;
    this.audio = audio;
    this.input = input;
    this.onApplyQuality = onApplyQuality;
    this.onApplyTouch = onApplyTouch;
    this.listeningAction = null;
  }

  render(container) {
    const s = this.settings;
    container.innerHTML = `
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(290px,1fr));gap:18px;">
        <div class="panel-metal" style="padding:18px;display:flex;flex-direction:column;gap:12px;">
          <h3 class="font-display" style="font-size:17px;color:#d9822b;">GRAPHICS QUALITY</h3>
          <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;">
            ${Object.keys(QUALITY_PRESETS).map((q) => `
              <button class="wardrobe-card ${s.quality === q ? 'active' : ''}" data-qual="${q}">${q}</button>
            `).join('')}
          </div>
          <label style="display:flex;justify-content:space-between;align-items:center;font-size:14px;margin-top:6px;">
            <span>Touch Controls Overlay</span>
            <input type="checkbox" id="set-touch" ${s.touchControls ? 'checked' : ''} />
          </label>
          <div style="border-top:1px solid rgba(155,149,137,0.2);padding-top:10px;margin-top:4px;">
            <button class="btn-relic danger" id="set-clear-save">Delete Saved Expedition</button>
          </div>
        </div>

        <div class="panel-metal" style="padding:18px;display:flex;flex-direction:column;gap:10px;">
          <h3 class="font-display" style="font-size:17px;color:#2fb5a3;">AUDIO MIXER</h3>
          ${[
            ['master', 'Master Volume'],
            ['music', 'Music Score'],
            ['sfx', 'Combat & Foley SFX'],
            ['ambient', 'Rain & Jungle Ambience'],
          ].map(([k, label]) => `
            <label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">
              <div style="display:flex;justify-content:space-between;"><span>${label}</span><span class="font-mono">${Math.round(s.volumes[k] * 100)}%</span></div>
              <input type="range" min="0" max="1" step="0.05" value="${s.volumes[k]}" data-vol="${k}" />
            </label>
          `).join('')}

          <h3 class="font-display" style="font-size:17px;color:#d9822b;margin-top:8px;">CAMERA & AIM</h3>
          <label style="display:flex;flex-direction:column;gap:4px;font-size:13px;">
            <div style="display:flex;justify-content:space-between;"><span>Mouse Sensitivity</span><span class="font-mono">${s.sensitivity.toFixed(1)}</span></div>
            <input type="range" min="0.3" max="2.4" step="0.1" value="${s.sensitivity}" id="set-sens" />
          </label>
          <label style="display:flex;justify-content:space-between;align-items:center;font-size:14px;">
            <span>Invert Y Axis</span>
            <input type="checkbox" id="set-inverty" ${s.invertY ? 'checked' : ''} />
          </label>
        </div>

        <div class="panel-metal" style="padding:18px;display:flex;flex-direction:column;gap:8px;">
          <h3 class="font-display" style="font-size:17px;color:#ede6d6;">REBINDABLE KEYS</h3>
          <div style="display:flex;flex-direction:column;gap:6px;max-height:290px;overflow-y:auto;">
            ${Object.entries(this.input.bindings).map(([act, code]) => `
              <div style="display:flex;justify-content:space-between;align-items:center;font-size:13px;">
                <span style="text-transform:capitalize;color:#cfc7b8;">${act}</span>
                <button class="btn-relic" style="padding:4px 10px;font-size:12px;" data-rebind="${act}">
                  ${this.listeningAction === act ? 'Press key...' : code}
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      </div>
    `;

    container.querySelectorAll('[data-qual]').forEach((b) => b.addEventListener('click', () => {
      s.quality = b.dataset.qual;
      this.onApplyQuality?.(s.quality);
      SaveSystem.saveSettings(s);
      this.render(container);
    }));

    container.querySelector('#set-touch')?.addEventListener('change', (e) => {
      s.touchControls = e.target.checked;
      this.onApplyTouch?.(s.touchControls);
      SaveSystem.saveSettings(s);
    });

    container.querySelector('#set-clear-save')?.addEventListener('click', (e) => {
      SaveSystem.deleteSave();
      e.target.textContent = 'Save Deleted';
      e.target.disabled = true;
    });

    container.querySelectorAll('[data-vol]').forEach((inp) => inp.addEventListener('input', (e) => {
      const k = inp.dataset.vol;
      const v = parseFloat(e.target.value);
      s.volumes[k] = v;
      this.audio.setVolume(k, v);
      SaveSystem.saveSettings(s);
      inp.previousElementSibling.lastElementChild.textContent = `${Math.round(v * 100)}%`;
    }));

    container.querySelector('#set-sens')?.addEventListener('input', (e) => {
      s.sensitivity = parseFloat(e.target.value);
      this.input.sensitivity = s.sensitivity;
      SaveSystem.saveSettings(s);
      e.target.previousElementSibling.lastElementChild.textContent = s.sensitivity.toFixed(1);
    });

    container.querySelector('#set-inverty')?.addEventListener('change', (e) => {
      s.invertY = e.target.checked;
      this.input.invertY = s.invertY;
      SaveSystem.saveSettings(s);
    });

    container.querySelectorAll('[data-rebind]').forEach((btn) => btn.addEventListener('click', () => {
      const act = btn.dataset.rebind;
      this.listeningAction = act;
      this.render(container);
      const handler = (ev) => {
        ev.preventDefault();
        window.removeEventListener('keydown', handler, true);
        this.input.rebind(act, ev.code);
        s.bindings = { ...this.input.bindings };
        SaveSystem.saveSettings(s);
        this.listeningAction = null;
        this.render(container);
      };
      window.addEventListener('keydown', handler, true);
    }));
  }
}
