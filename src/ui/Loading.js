/**
 * Atmospheric Loading screen with live progress bar and smooth fade-out.
 */
export class LoadingScreen {
  constructor(rootEl) {
    this.el = document.createElement('div');
    this.el.className = 'loading-screen interactive';
    this.el.innerHTML = `
      <div style="max-width:520px;">
        <div style="font-size:12px;letter-spacing:0.24em;color:#2fb5a3;font-weight:700;">ISLA CENIZAS EXPEDITION</div>
        <h1 class="font-display" style="font-size:clamp(2rem,4vw,3rem);letter-spacing:0.14em;margin-top:6px;">ASHEN RELIC</h1>
        <p id="loading-status" style="color:#9b9589;margin-top:10px;font-size:15px;">Initializing jungle terrain & procedural audio...</p>
        <div class="loading-bar-track">
          <div id="loading-bar-fill" class="loading-bar-fill"></div>
        </div>
      </div>
    `;
    rootEl.appendChild(this.el);
    this.statusEl = this.el.querySelector('#loading-status');
    this.fillEl = this.el.querySelector('#loading-bar-fill');
  }

  setProgress(pct, text) {
    this.fillEl.style.width = `${Math.min(100, Math.max(0, pct))}%`;
    if (text) this.statusEl.textContent = text;
  }

  hide() {
    this.setProgress(100, 'Ready.');
    this.el.classList.add('fade-out');
    setTimeout(() => {
      this.el.classList.add('hidden');
    }, 460);
  }
}
