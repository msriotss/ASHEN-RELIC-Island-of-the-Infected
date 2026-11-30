/**
 * Versioned localStorage save/load system with schema migration fallback.
 */
const SAVE_KEY = 'ashen_relic_save_v1';
const SETTINGS_KEY = 'ashen_relic_settings_v1';
const CURRENT_VERSION = 1;

export class SaveSystem {
  static hasSave() {
    try {
      return Boolean(localStorage.getItem(SAVE_KEY));
    } catch {
      return false;
    }
  }

  static loadMeta() {
    const data = SaveSystem.load();
    if (!data) return null;
    return {
      chapter: data.chapter || 1,
      checkpoint: data.checkpoint || 'Crash Clearing',
      playtimeSeconds: data.playtimeSeconds || 0,
      difficulty: data.difficulty || 'Explorer',
      savedAt: data.savedAt || Date.now(),
      hp: data.player?.hp ?? 100,
    };
  }

  static save(payload) {
    try {
      const record = {
        version: CURRENT_VERSION,
        savedAt: Date.now(),
        ...payload,
      };
      localStorage.setItem(SAVE_KEY, JSON.stringify(record));
      return true;
    } catch {
      return false;
    }
  }

  static load() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return SaveSystem.migrate(parsed);
    } catch {
      return null;
    }
  }

  static migrate(data) {
    if (!data || typeof data !== 'object') return null;
    if (!data.version) data.version = 1;
    return data;
  }

  static deleteSave() {
    try {
      localStorage.removeItem(SAVE_KEY);
      return true;
    } catch {
      return false;
    }
  }

  static saveSettings(settings) {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore storage errors
    }
  }

  static loadSettings(defaults) {
    try {
      const raw = localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { ...defaults };
      return { ...defaults, ...JSON.parse(raw) };
    } catch {
      return { ...defaults };
    }
  }
}
