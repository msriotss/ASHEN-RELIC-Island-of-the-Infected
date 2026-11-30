import { DialogueController, OPENING_CUTSCENE, RADIO_TRIGGERS } from './Dialogue.js';
import { JournalManager } from './Journal.js';
import { ObjectivesManager } from './Objectives.js';

/**
 * Coordinates narrative beats, opening cinematic, radio chatter triggers,
 * journal discovery, and chapter progression.
 */
export class StoryManager {
  constructor(eventBus) {
    this.bus = eventBus;
    this.dialogue = new DialogueController(eventBus);
    this.journal = new JournalManager(eventBus);
    this.objectives = new ObjectivesManager(eventBus);
    this.triggeredBeats = new Set();
  }

  resetForNewGame() {
    this.triggeredBeats.clear();
    this.journal = new JournalManager(this.bus);
    this.objectives = new ObjectivesManager(this.bus);
    this.bus.emit('objectiveUpdated', this.objectives.getCurrent());
  }

  playOpeningCutscene(onDone) {
    this.dialogue.playSequence(OPENING_CUTSCENE, true, () => {
      this.bus.emit('objectiveUpdated', this.objectives.getCurrent());
      onDone?.();
    });
  }

  triggerRadio(key) {
    if (this.triggeredBeats.has(key)) return;
    const line = RADIO_TRIGGERS[key];
    if (!line) return;
    this.triggeredBeats.add(key);
    this.dialogue.enqueueLine(line);
  }

  update(dt) {
    this.dialogue.update(dt);
  }

  serialize() {
    return {
      triggeredBeats: Array.from(this.triggeredBeats),
      journal: this.journal.serialize(),
      objectives: this.objectives.serialize(),
    };
  }

  deserialize(data) {
    if (!data) return;
    this.triggeredBeats = new Set(data.triggeredBeats || []);
    this.journal.deserialize(data.journal);
    this.objectives.deserialize(data.objectives);
  }
}
