/**
 * Chapter 1 sequential objectives with world target coordinates for compass & minimap.
 */
export const CHAPTER1_OBJECTIVES = [
  {
    id: 'explore_crash',
    title: 'Salvage the Crash Clearing',
    desc: 'Gather herbs and supplies around the wreckage and follow the jungle trail north.',
    target: { x: 0, z: -18 },
    checkpoint: 'Crash Clearing',
  },
  {
    id: 'cross_gorge',
    title: 'Cross the River Gorge',
    desc: 'Use the log beam or rope swing to cross the flooded gorge and reach the cliff.',
    target: { x: 4, z: -48 },
    checkpoint: 'River Gorge',
  },
  {
    id: 'claim_bow',
    title: 'Climb the Cliff & Claim the Bow',
    desc: 'Scale the yellow-painted cliff ledges and recover the Recurve Bow near the camp overlook.',
    target: { x: 8, z: -72 },
    checkpoint: 'Cliff Overlook',
  },
  {
    id: 'reach_hut',
    title: 'Find Shelter at the Fisherman Hut',
    desc: 'Locate the safe room campfire ahead to rest, save progress, and craft supplies.',
    target: { x: -12, z: -96 },
    checkpoint: 'Fisherman Hut Safe Room',
  },
  {
    id: 'search_camp',
    title: 'Infiltrate the Helix Dig Camp',
    desc: 'Find the 9mm Pistol and locate the Dig Tent Key to unlock Daniel’s research data.',
    target: { x: 18, z: -134 },
    checkpoint: 'Helix Dig Camp',
  },
  {
    id: 'cross_causeway',
    title: 'Traverse the Crumbling Causeway',
    desc: 'Sprint and leap across the ancient collapsing stone platforms toward the temple plaza.',
    target: { x: 6, z: -176 },
    checkpoint: 'Sunken Causeway',
  },
  {
    id: 'solve_gate',
    title: 'Align the Three Sun Pillars',
    desc: 'Rotate the 3 ancient pillars until all golden emblems face inward, then enter the Sunken Temple.',
    target: { x: 0, z: -214 },
    checkpoint: 'Temple Gate',
  },
];

export class ObjectivesManager {
  constructor(eventBus) {
    this.bus = eventBus;
    this.currentIndex = 0;
    this.completedIds = new Set();
  }

  getCurrent() {
    return CHAPTER1_OBJECTIVES[this.currentIndex] || CHAPTER1_OBJECTIVES[CHAPTER1_OBJECTIVES.length - 1];
  }

  advanceTo(id) {
    const idx = CHAPTER1_OBJECTIVES.findIndex((o) => o.id === id);
    if (idx === -1) return;
    if (idx <= this.currentIndex) return;
    for (let i = 0; i < idx; i++) {
      this.completedIds.add(CHAPTER1_OBJECTIVES[i].id);
    }
    this.currentIndex = idx;
    const obj = this.getCurrent();
    this.bus.emit('objectiveUpdated', obj);
    this.bus.emit('toast', `Objective Updated: ${obj.title}`);
  }

  completeAll() {
    CHAPTER1_OBJECTIVES.forEach((o) => this.completedIds.add(o.id));
    this.bus.emit('objectiveUpdated', {
      id: 'ch1_done',
      title: 'Chapter 1 Complete',
      desc: 'Enter the Sunken Temple descent.',
      target: { x: 0, z: -222 },
      checkpoint: 'Temple Threshold',
    });
  }

  serialize() {
    return {
      currentIndex: this.currentIndex,
      completedIds: Array.from(this.completedIds),
    };
  }

  deserialize(data) {
    if (!data) return;
    this.currentIndex = data.currentIndex ?? 0;
    this.completedIds = new Set(data.completedIds || []);
    this.bus.emit('objectiveUpdated', this.getCurrent());
  }
}
