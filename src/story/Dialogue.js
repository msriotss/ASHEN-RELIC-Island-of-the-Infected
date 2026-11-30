/**
 * Dialogue & Cutscene sequence controller with letterbox bars and timed subtitles.
 */
export const OPENING_CUTSCENE = [
  {
    speaker: 'DANIEL VANCE [RADIO - STATIC]',
    text: 'Aria... if you pick up this beacon, stay off the main ridge. Helix dug up something under the temple.',
    duration: 4.5,
  },
  {
    speaker: 'ARIA VANCE',
    text: 'Mayday, Mayday — tail rotor lost! Holding pitch... bracing for canopy impact!',
    duration: 4.2,
  },
  {
    speaker: 'ARIA VANCE',
    text: 'Still breathing. The plane is torn in half, and Daniel’s transponder is pinging past the river gorge.',
    duration: 4.6,
  },
  {
    speaker: 'DR. MARCUS HALE [INTERCEPTED]',
    text: 'All Sector teams: contain the Bloom specimens before nightfall. Nobody leaves Isla Cenizas.',
    duration: 4.4,
  },
];

export const RADIO_TRIGGERS = {
  gorge: {
    speaker: 'ARIA VANCE',
    text: 'That bridge collapsed years ago. Looks like a climbing rope and pine beams still hold across the gorge.',
    duration: 4.4,
  },
  bow_pickup: {
    speaker: 'ARIA VANCE',
    text: 'A recurve bow and a quiver of arrows. Quiet enough to avoid drawing every infected pack in the valley.',
    duration: 4.2,
  },
  hut_arrive: {
    speaker: 'ARIA VANCE',
    text: 'An old fisherman’s hut... and a dry fire pit. I can catch my breath, store gear, and tune my weapons here.',
    duration: 4.6,
  },
  dig_camp: {
    speaker: 'DANIEL VANCE [RECORDED LOG]',
    text: 'Hale’s men aren’t security anymore. They’re guarding spore nests. Find the dig tent key in the supply crates.',
    duration: 4.8,
  },
  causeway: {
    speaker: 'ARIA VANCE',
    text: 'The ancient stone causeway is crumbling into the abyss. Move fast—those slabs won’t hold my weight long.',
    duration: 4.3,
  },
  temple_gate: {
    speaker: 'ARIA VANCE',
    text: 'Three carved sun-sigil pillars flanking the Sunken Temple gate. Rotate them to match the sun-crest reliefs.',
    duration: 4.6,
  },
};

export class DialogueController {
  constructor(eventBus) {
    this.bus = eventBus;
    this.queue = [];
    this.activeLine = null;
    this.timer = 0;
    this.inCutscene = false;
    this.onCutsceneEnd = null;
  }

  playSequence(lines, isCutscene = false, onComplete = null) {
    this.queue = lines.map((l) => ({ ...l }));
    this.inCutscene = isCutscene;
    this.onCutsceneEnd = onComplete;
    if (isCutscene) {
      this.bus.emit('cutsceneStart');
    }
    this._nextLine();
  }

  enqueueLine(line) {
    if (this.activeLine && this.activeLine.text === line.text) return;
    this.queue.push({ ...line });
    if (!this.activeLine) {
      this._nextLine();
    }
  }

  skipCutscene() {
    if (!this.inCutscene) return;
    this.queue = [];
    this.activeLine = null;
    this.timer = 0;
    this.inCutscene = false;
    this.bus.emit('subtitle', null);
    this.bus.emit('cutsceneEnd');
    this.onCutsceneEnd?.();
    this.onCutsceneEnd = null;
  }

  _nextLine() {
    if (this.queue.length === 0) {
      this.activeLine = null;
      this.bus.emit('subtitle', null);
      if (this.inCutscene) {
        this.inCutscene = false;
        this.bus.emit('cutsceneEnd');
        this.onCutsceneEnd?.();
        this.onCutsceneEnd = null;
      }
      return;
    }
    this.activeLine = this.queue.shift();
    this.timer = this.activeLine.duration || 4.0;
    this.bus.emit('subtitle', this.activeLine);
  }

  update(dt) {
    if (!this.activeLine) return;
    this.timer -= dt;
    if (this.timer <= 0) {
      this._nextLine();
    }
  }
}
