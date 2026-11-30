/**
 * 100% Procedural Web Audio API sound effects synthesizer.
 * Zero external MP3/WAV files required.
 */
export class ProceduralSFX {
  constructor(ctx, sfxBus, ambientBus) {
    this.ctx = ctx;
    this.sfxBus = sfxBus;
    this.ambientBus = ambientBus;
    this.noiseBuffer = this._createNoiseBuffer(2.0);
    this.engineOsc = null;
    this.engineGain = null;
    this.rainNode = null;
    this.rainGain = null;
  }

  _createNoiseBuffer(seconds) {
    const length = Math.floor(this.ctx.sampleRate * seconds);
    const buffer = this.ctx.createBuffer(1, length, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    return buffer;
  }

  _makePanner(pos, listenerPos) {
    if (!pos || !listenerPos || !this.ctx.createPanner) return this.sfxBus;
    const dist = Math.hypot(pos.x - listenerPos.x, pos.y - listenerPos.y, pos.z - listenerPos.z);
    if (dist < 2.5) return this.sfxBus;
    const gain = this.ctx.createGain();
    gain.gain.value = Math.max(0.04, 1 / (1 + dist * 0.085));
    gain.connect(this.sfxBus);
    return gain;
  }

  playUI(kind = 'click') {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    if (kind === 'hover') {
      osc.type = 'sine';
      osc.frequency.setValueAtTime(620, t);
      osc.frequency.exponentialRampToValueAtTime(780, t + 0.035);
      g.gain.setValueAtTime(0.05, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.04);
      osc.connect(g).connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.045);
    } else if (kind === 'error') {
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(175, t);
      osc.frequency.linearRampToValueAtTime(110, t + 0.14);
      g.gain.setValueAtTime(0.12, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
      osc.connect(g).connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.17);
    } else if (kind === 'confirm') {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(420, t);
      osc.frequency.exponentialRampToValueAtTime(690, t + 0.1);
      g.gain.setValueAtTime(0.11, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
      osc.connect(g).connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.15);
    } else {
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(480, t);
      osc.frequency.exponentialRampToValueAtTime(310, t + 0.05);
      g.gain.setValueAtTime(0.09, t);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.055);
      osc.connect(g).connect(this.sfxBus);
      osc.start(t);
      osc.stop(t + 0.06);
    }
  }

  playFootstep(surface = 'dirt', sprint = false) {
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();

    let freq = 420;
    let q = 1.2;
    let vol = sprint ? 0.16 : 0.09;
    let dur = 0.09;

    if (surface === 'stone') {
      freq = 1200;
      q = 3.0;
      dur = 0.07;
    } else if (surface === 'wood') {
      freq = 560;
      q = 4.5;
      dur = 0.085;
    } else if (surface === 'water') {
      freq = 1850;
      q = 0.8;
      dur = 0.16;
      vol *= 1.3;
    } else if (surface === 'metal') {
      freq = 1950;
      q = 6.0;
      dur = 0.11;
    }

    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(freq * (0.9 + Math.random() * 0.2), t);
    filter.Q.value = q;

    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + dur);

    src.connect(filter).connect(g).connect(this.sfxBus);
    src.start(t, Math.random() * 1.2, dur + 0.02);
  }

  playJump(land = false) {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(land ? 115 : 155, t);
    osc.frequency.exponentialRampToValueAtTime(land ? 48 : 220, t + 0.11);
    g.gain.setValueAtTime(land ? 0.18 : 0.08, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.13);
    osc.connect(g).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.14);
  }

  playBowTwang(charge = 1.0) {
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    const baseFreq = 165 + charge * 75;
    osc.frequency.setValueAtTime(baseFreq, t);
    osc.frequency.exponentialRampToValueAtTime(72, t + 0.22);
    g.gain.setValueAtTime(0.24, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.24);
    osc.connect(g).connect(this.sfxBus);
    osc.start(t);
    osc.stop(t + 0.25);

    // Arrow whoosh
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(2200, t);
    bp.frequency.exponentialRampToValueAtTime(700, t + 0.15);
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.14, t);
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    noise.connect(bp).connect(ng).connect(this.sfxBus);
    noise.start(t, 0, 0.18);
  }

  playGunshot(weaponId) {
    const t = this.ctx.currentTime;
    const noise = this.ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';

    const osc = this.ctx.createOscillator();
    osc.type = 'sawtooth';

    const g = this.ctx.createGain();
    const og = this.ctx.createGain();

    let dur = 0.2;
    if (weaponId === 'shotgun') {
      lp.frequency.setValueAtTime(2200, t);
      lp.frequency.exponentialRampToValueAtTime(240, t + 0.34);
      osc.frequency.setValueAtTime(140, t);
      osc.frequency.exponentialRampToValueAtTime(34, t + 0.22);
      g.gain.setValueAtTime(0.45, t);
      og.gain.setValueAtTime(0.4, t);
      dur = 0.36;
    } else if (weaponId === 'rifle') {
      lp.frequency.setValueAtTime(3600, t);
      lp.frequency.exponentialRampToValueAtTime(320, t + 0.38);
      osc.frequency.setValueAtTime(195, t);
      osc.frequency.exponentialRampToValueAtTime(42, t + 0.18);
      g.gain.setValueAtTime(0.42, t);
      og.gain.setValueAtTime(0.35, t);
      dur = 0.4;
    } else {
      // Pistol
      lp.frequency.setValueAtTime(2800, t);
      lp.frequency.exponentialRampToValueAtTime(420, t + 0.18);
      osc.frequency.setValueAtTime(185, t);
      osc.frequency.exponentialRampToValueAtTime(55, t + 0.11);
      g.gain.setValueAtTime(0.28, t);
      og.gain.setValueAtTime(0.24, t);
      dur = 0.2;
    }

    g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    og.gain.exponentialRampToValueAtTime(0.001, t + dur * 0.7);

    noise.connect(lp).connect(g).connect(this.sfxBus);
    osc.connect(og).connect(this.sfxBus);
    noise.start(t, 0, dur + 0.02);
    osc.start(t);
    osc.stop(t + dur);
  }

  playReload() {
    const t = this.ctx.currentTime;
    [0, 0.24, 0.48].forEach((offset, idx) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(520 + idx * 210, t + offset);
      osc.frequency.exponentialRampToValueAtTime(240, t + offset + 0.045);
      g.gain.setValueAtTime(0.08, t + offset);
      g.gain.exponentialRampToValueAtTime(0.001, t + offset + 0.05);
      osc.connect(g).connect(this.sfxBus);
      osc.start(t + offset);
      osc.stop(t + offset + 0.055);
    });
  }

  playMelee(hit = false) {
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = this.ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(hit ? 900 : 2100, t);
    bp.frequency.exponentialRampToValueAtTime(hit ? 280 : 650, t + 0.14);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(hit ? 0.28 : 0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    src.connect(bp).connect(g).connect(this.sfxBus);
    src.start(t, 0, 0.17);
  }

  playImpact(surface = 'stone', pos = null, listenerPos = null) {
    const out = this._makePanner(pos, listenerPos);
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = surface === 'flesh' ? 'sine' : 'triangle';
    osc.frequency.setValueAtTime(surface === 'metal' ? 1450 : surface === 'flesh' ? 140 : 480, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.08);
    g.gain.setValueAtTime(0.14, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.095);
  }

  playCreatureGrowl(pos = null, listenerPos = null, heavy = false) {
    const out = this._makePanner(pos, listenerPos);
    const t = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(heavy ? 68 : 118, t);
    osc.frequency.linearRampToValueAtTime(heavy ? 44 : 84, t + 0.42);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = heavy ? 320 : 680;
    g.gain.setValueAtTime(0.01, t);
    g.gain.linearRampToValueAtTime(0.18, t + 0.08);
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.48);
    osc.connect(lp).connect(g).connect(out);
    osc.start(t);
    osc.stop(t + 0.5);
  }

  playThunder() {
    const t = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(240, t);
    lp.frequency.exponentialRampToValueAtTime(55, t + 1.8);
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.32, t);
    g.gain.exponentialRampToValueAtTime(0.001, t + 1.9);
    src.connect(lp).connect(g).connect(this.ambientBus);
    src.start(t, 0, 1.95);
  }

  playHeartbeat() {
    const t = this.ctx.currentTime;
    [0, 0.22].forEach((off, i) => {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(i === 0 ? 58 : 48, t + off);
      osc.frequency.exponentialRampToValueAtTime(28, t + off + 0.14);
      g.gain.setValueAtTime(0.2, t + off);
      g.gain.exponentialRampToValueAtTime(0.001, t + off + 0.15);
      osc.connect(g).connect(this.sfxBus);
      osc.start(t + off);
      osc.stop(t + off + 0.16);
    });
  }

  updateRain(active) {
    if (active && !this.rainNode) {
      this.rainNode = this.ctx.createBufferSource();
      this.rainNode.buffer = this.noiseBuffer;
      this.rainNode.loop = true;
      const bp = this.ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = 1400;
      bp.Q.value = 0.55;
      this.rainGain = this.ctx.createGain();
      this.rainGain.gain.value = 0.06;
      this.rainNode.connect(bp).connect(this.rainGain).connect(this.ambientBus);
      this.rainNode.start();
    } else if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(active ? 0.06 : 0.001, this.ctx.currentTime, 0.4);
    }
  }

  updateVehicleEngine(active, rpmRatio = 0, isHeli = false) {
    const t = this.ctx.currentTime;
    if (active && !this.engineOsc) {
      this.engineOsc = this.ctx.createOscillator();
      this.engineOsc.type = isHeli ? 'sawtooth' : 'triangle';
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.value = isHeli ? 190 : 320;
      this.engineGain = this.ctx.createGain();
      this.engineGain.gain.value = 0.001;
      this.engineOsc.connect(lp).connect(this.engineGain).connect(this.sfxBus);
      this.engineOsc.start(t);
    }
    if (this.engineOsc && this.engineGain) {
      if (!active) {
        this.engineGain.gain.setTargetAtTime(0.0001, t, 0.08);
      } else {
        const base = isHeli ? 28 : 48;
        const span = isHeli ? 32 : 95;
        this.engineOsc.frequency.setTargetAtTime(base + rpmRatio * span, t, 0.06);
        this.engineGain.gain.setTargetAtTime(0.08 + rpmRatio * 0.1, t, 0.06);
      }
    }
  }
}
