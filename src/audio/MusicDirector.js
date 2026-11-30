/**
 * Adaptive procedural music director transitioning smoothly across
 * menu, exploration, tension, combat, and safe room moods.
 */
export class MusicDirector {
  constructor(ctx, musicBus) {
    this.ctx = ctx;
    this.musicBus = musicBus;
    this.mood = 'menu';
    this.step = 0;
    this.nextNoteTime = 0;
    this.running = false;
  }

  setMood(nextMood) {
    this.mood = nextMood;
  }

  start() {
    if (this.running) return;
    this.running = true;
    this.nextNoteTime = this.ctx.currentTime + 0.1;
  }

  update() {
    if (!this.running) return;
    const now = this.ctx.currentTime;
    while (this.nextNoteTime < now + 0.25) {
      this._scheduleStep(this.nextNoteTime);
      const interval =
        this.mood === 'combat' ? 0.28 : this.mood === 'tension' ? 0.55 : this.mood === 'saferoom' ? 0.85 : 1.05;
      this.nextNoteTime += interval;
      this.step++;
    }
  }

  _scheduleStep(time) {
    // Minor / Dorian moody intervals
    const scaleExplore = [146.83, 174.61, 196.0, 220.0, 261.63, 293.66]; // D minor pentatonic
    const scaleSafe = [220.0, 261.63, 293.66, 329.63, 392.0, 440.0]; // Warm A minor / C major
    const scaleCombat = [73.42, 77.78, 98.0, 110.0, 116.54]; // Driving low D Phrygian

    if (this.mood === 'saferoom') {
      // Calm piano-like synth arpeggio
      const freq = scaleSafe[(this.step * 2 + (this.step % 3)) % scaleSafe.length];
      this._playTone(freq, time, 1.3, 'triangle', 0.065, 950);
    } else if (this.mood === 'combat') {
      const freq = scaleCombat[this.step % scaleCombat.length];
      this._playTone(freq, time, 0.26, 'sawtooth', 0.09, 380);
      if (this.step % 2 === 0) {
        this._playTone(55, time, 0.16, 'sine', 0.14, 180);
      }
    } else if (this.mood === 'tension') {
      if (this.step % 2 === 0) {
        const freq = scaleExplore[this.step % 3] * 0.5;
        this._playTone(freq, time, 1.1, 'sawtooth', 0.055, 240);
      }
    } else {
      // Exploration / Menu ambient pad
      if (this.step % 2 === 0) {
        const freq = scaleExplore[(this.step / 2) % scaleExplore.length] * 0.5;
        this._playTone(freq, time, 1.8, 'sine', 0.065, 520);
      }
    }
  }

  _playTone(freq, time, dur, type, vol, cutoff) {
    const osc = this.ctx.createOscillator();
    const filter = this.ctx.createBiquadFilter();
    const g = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, time);
    filter.type = 'lowpass';
    filter.frequency.value = cutoff;

    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vol, time + Math.min(0.18, dur * 0.25));
    g.gain.exponentialRampToValueAtTime(0.0001, time + dur);

    osc.connect(filter).connect(g).connect(this.musicBus);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }
}
