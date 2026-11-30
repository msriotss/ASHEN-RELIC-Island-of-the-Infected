/**
 * Interactive Isla Cenizas Chapter 1 Fog-of-War Map Canvas.
 */
const LANDMARKS = [
  { name: 'Crash Clearing', x: 0, z: 12, color: '#d9822b' },
  { name: 'River Gorge', x: 0, z: -41, color: '#2fb5a3' },
  { name: 'Cliff Overlook', x: 0, z: -67, color: '#e5b832' },
  { name: 'Fisherman Hut (Safe Room)', x: -12, z: -96, color: '#2fb5a3' },
  { name: 'Helix Dig Camp', x: 14, z: -134, color: '#e0483e' },
  { name: 'Stone Causeway', x: 0, z: -172, color: '#9b9589' },
  { name: 'Sunken Temple Gate', x: 0, z: -216, color: '#d9822b' },
];

export class MapUI {
  constructor(player, story) {
    this.player = player;
    this.story = story;
    this.discovered = new Set(['Crash Clearing']);
  }

  updateDiscovery() {
    for (const lm of LANDMARKS) {
      if (Math.hypot(this.player.position.x - lm.x, this.player.position.z - lm.z) < 26) {
        this.discovered.add(lm.name);
      }
    }
  }

  render(container) {
    this.updateDiscovery();
    container.innerHTML = `
      <div style="display:grid;grid-template-columns:1fr 290px;gap:18px;height:100%;">
        <div class="panel-metal" style="display:flex;align-items:center;justify-content:center;padding:12px;">
          <canvas id="world-map-canvas" width="560" height="440" style="width:100%;height:auto;max-height:440px;border-radius:4px;background:#0a0f12;"></canvas>
        </div>
        <div class="panel-metal" style="padding:16px;display:flex;flex-direction:column;gap:10px;">
          <div style="font-size:12px;letter-spacing:0.14em;color:#2fb5a3;font-weight:700;">ISLA CENIZAS — SECTOR 1</div>
          <div style="font-weight:700;font-size:18px;">${this.story.objectives.getCurrent().title}</div>
          <div style="font-size:13px;color:#9b9589;line-height:1.45;">${this.story.objectives.getCurrent().desc}</div>
          <div style="border-top:1px solid rgba(155,149,137,0.22);padding-top:10px;font-size:12px;color:#9b9589;">DISCOVERED LANDMARKS</div>
          <div style="display:flex;flex-direction:column;gap:6px;">
            ${LANDMARKS.map((lm) => {
              const seen = this.discovered.has(lm.name);
              return `<div style="font-size:13px;color:${seen ? '#ede6d6' : '#555b5a'};">● ${seen ? lm.name : 'Unexplored Area'}</div>`;
            }).join('')}
          </div>
        </div>
      </div>
    `;

    const canvas = container.querySelector('#world-map-canvas');
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;

    ctx.fillStyle = '#0d1517';
    ctx.fillRect(0, 0, w, h);

    // Coordinate mapping: z in [35, -240] -> x across canvas (North left-to-right or bottom-to-top)
    // Map world Z vertical (North -240 top, South +35 bottom), X horizontal (-70..+70)
    const toMap = (wx, wz) => ({
      mx: w * 0.5 + (wx / 75) * (w * 0.42),
      my: h * 0.9 - ((35 - wz) / 275) * (h * 0.8),
    });

    // River Gorge band
    const gTop = toMap(0, -52).my;
    const gBot = toMap(0, -31).my;
    ctx.fillStyle = 'rgba(29, 94, 95, 0.45)';
    ctx.fillRect(0, gTop, w, gBot - gTop);

    // Causeway chasm band
    const cTop = toMap(0, -189).my;
    const cBot = toMap(0, -155).my;
    ctx.fillStyle = 'rgba(18, 22, 26, 0.85)';
    ctx.fillRect(0, cTop, w, cBot - cTop);

    // Trail spine
    ctx.strokeStyle = 'rgba(217, 130, 43, 0.25)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    LANDMARKS.forEach((lm, idx) => {
      const p = toMap(lm.x, lm.z);
      if (idx === 0) ctx.moveTo(p.mx, p.my);
      else ctx.lineTo(p.mx, p.my);
    });
    ctx.stroke();

    // Landmarks & Fog-of-war veil
    for (const lm of LANDMARKS) {
      const p = toMap(lm.x, lm.z);
      const seen = this.discovered.has(lm.name);
      ctx.fillStyle = seen ? lm.color : 'rgba(155, 149, 137, 0.22)';
      ctx.beginPath();
      ctx.arc(p.mx, p.my, seen ? 6 : 4, 0, Math.PI * 2);
      ctx.fill();
      if (seen) {
        ctx.fillStyle = '#ede6d6';
        ctx.font = '11px Rajdhani, sans-serif';
        ctx.fillText(lm.name, p.mx + 9, p.my + 4);
      }
    }

    // Active Objective Target
    const objTarget = this.story.objectives.getCurrent()?.target;
    if (objTarget) {
      const op = toMap(objTarget.x, objTarget.z);
      ctx.strokeStyle = '#d9822b';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(op.mx, op.my, 11, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Aria Player Marker
    const ap = toMap(this.player.position.x, this.player.position.z);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ap.mx, ap.my, 5, 0, Math.PI * 2);
    ctx.fill();
  }
}
