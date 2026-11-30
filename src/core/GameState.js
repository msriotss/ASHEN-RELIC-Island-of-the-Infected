/**
 * Central state definitions, difficulty tuning, and graphics quality presets.
 */
export const STATES = {
  MENU: 'MENU',
  LOADING: 'LOADING',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  CUTSCENE: 'CUTSCENE',
  WARDROBE: 'WARDROBE',
  SAFE_ROOM: 'SAFE_ROOM',
  DEAD: 'DEAD',
  ENDING: 'ENDING',
};

export const DIFFICULTIES = {
  Story: {
    id: 'Story',
    label: 'Story',
    desc: 'Focus on exploration and narrative. Generous supplies and unlimited saves.',
    damageMult: 0.55,
    dropMult: 1.5,
    inkRibbonRequired: false,
    aimAssist: true,
  },
  Explorer: {
    id: 'Explorer',
    label: 'Explorer',
    desc: 'Balanced Tomb Raider-style adventure with fair survival tension.',
    damageMult: 1.0,
    dropMult: 1.0,
    inkRibbonRequired: false,
    aimAssist: false,
  },
  Survivor: {
    id: 'Survivor',
    label: 'Survivor',
    desc: 'Scarce ammo, sharper enemies, and limited Ink Ribbon campfire saves.',
    damageMult: 1.35,
    dropMult: 0.72,
    inkRibbonRequired: true,
    aimAssist: false,
  },
  Nightmare: {
    id: 'Nightmare',
    label: 'Nightmare',
    desc: 'Brutal Helix outbreak. Every arrow and herb counts.',
    damageMult: 1.85,
    dropMult: 0.5,
    inkRibbonRequired: true,
    aimAssist: false,
  },
};

export const QUALITY_PRESETS = {
  Low: {
    shadows: false,
    shadowSize: 512,
    ssao: false,
    bloom: false,
    foliageRatio: 0.35,
    particleMult: 0.45,
    pixelRatioCap: 1.0,
  },
  Medium: {
    shadows: true,
    shadowSize: 1024,
    ssao: false,
    bloom: true,
    foliageRatio: 0.65,
    particleMult: 0.75,
    pixelRatioCap: 1.35,
  },
  High: {
    shadows: true,
    shadowSize: 2048,
    ssao: false,
    bloom: true,
    foliageRatio: 1.0,
    particleMult: 1.0,
    pixelRatioCap: 1.75,
  },
  Ultra: {
    shadows: true,
    shadowSize: 2048,
    ssao: true,
    bloom: true,
    foliageRatio: 1.0,
    particleMult: 1.25,
    pixelRatioCap: 2.0,
  },
};

export class GameStateManager {
  constructor(eventBus) {
    this.bus = eventBus;
    this.current = STATES.LOADING;
    this.previous = STATES.MENU;
    this.difficulty = 'Explorer';
    this.chapter = 1;
    this.playtimeSeconds = 0;
  }

  setState(next) {
    if (this.current === next) return;
    this.previous = this.current;
    this.current = next;
    this.bus.emit('stateChange', { prev: this.previous, next });
  }

  is(state) {
    return this.current === state;
  }

  getDifficultyConfig() {
    return DIFFICULTIES[this.difficulty] || DIFFICULTIES.Explorer;
  }
}
