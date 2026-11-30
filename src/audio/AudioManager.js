import { ProceduralSFX } from './ProceduralSFX.js';
import { MusicDirector } from './MusicDirector.js';

/**
 * Top-level AudioManager controlling master/music/sfx/ambient gain buses
 * and lazily unlocking Web Audio on first user interaction.
 */
export class AudioManager {
  constructor() {
    this.ctx = null;
    this.master = null;
    this.musicBus = null;
    this.sfxBus = null;
    this.ambientBus = null;
    this.sfx = null;
    this.music = null;
    this.volumes = {
      master: 0.75,
      music: 0.55,
      sfx: 0.85,
      ambient: 0.7,
    };
    this.muted = false;
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') {
        this.ctx.resume().catch(() => {});
      }
      return;
    }
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.master = this.ctx.createGain();
    this.musicBus = this.ctx.createGain();
    this.sfxBus = this.ctx.createGain();
    this.ambientBus = this.ctx.createGain();

    this.musicBus.connect(this.master);
    this.sfxBus.connect(this.master);
    this.ambientBus.connect(this.master);
    this.master.connect(this.ctx.destination);

    this.sfx = new ProceduralSFX(this.ctx, this.sfxBus, this.ambientBus);
    this.music = new MusicDirector(this.ctx, this.musicBus);
    this.music.start();
    this.applyVolumes();
  }

  applyVolumes() {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    this.master.gain.setTargetAtTime(this.muted ? 0 : this.volumes.master, t, 0.04);
    this.musicBus.gain.setTargetAtTime(this.volumes.music, t, 0.04);
    this.sfxBus.gain.setTargetAtTime(this.volumes.sfx, t, 0.04);
    this.ambientBus.gain.setTargetAtTime(this.volumes.ambient, t, 0.04);
  }

  setVolume(channel, val) {
    this.volumes[channel] = Math.max(0, Math.min(1, val));
    this.applyVolumes();
  }

  setMood(mood) {
    this.music?.setMood(mood);
  }

  update(rainActive, vehicleActive, vehicleRpm, isHeli) {
    if (!this.ctx) return;
    this.music?.update();
    this.sfx?.updateRain(rainActive);
    this.sfx?.updateVehicleEngine(vehicleActive, vehicleRpm, isHeli);
  }
}
