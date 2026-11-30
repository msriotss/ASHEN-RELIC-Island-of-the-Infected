/**
 * Weapon Upgrade Bench definitions and stat scaling across 3 levels per stat + max perks.
 */
export const WEAPON_UPGRADES = {
  bow: {
    name: 'Compound Recurve Bow',
    perk: 'Piercing Draw: Max-drawn arrows pierce armor and recover +25% durability.',
    stats: {
      damage: { label: 'Draw Damage', base: 42, step: 14, costs: [1, 2, 3] },
      magSize: { label: 'Quiver Speed', base: 1, step: 0.25, costs: [1, 2, 3] },
      reloadSpeed: { label: 'Nock Speed', base: 1.0, step: 0.2, costs: [1, 2, 3] },
      accuracy: { label: 'Draw Stability', base: 1.0, step: 0.25, costs: [1, 2, 3] },
    },
  },
  pistol: {
    name: '9mm Tactical Pistol',
    perk: 'Hollow-Point Slide: Critical headshots deal +35% bonus trauma.',
    stats: {
      damage: { label: 'Firepower', base: 26, step: 8, costs: [1, 2, 4] },
      magSize: { label: 'Mag Capacity', base: 12, step: 3, costs: [1, 2, 3] },
      reloadSpeed: { label: 'Reload Speed', base: 1.0, step: 0.22, costs: [1, 2, 3] },
      accuracy: { label: 'Recoil Control', base: 1.0, step: 0.25, costs: [1, 2, 3] },
    },
  },
  shotgun: {
    name: 'M12 Trench Shotgun',
    perk: 'Dragonsbreath Choke: Heavy stagger knockback at close range.',
    stats: {
      damage: { label: 'Pellet Damage', base: 14, step: 4, costs: [2, 3, 5] },
      magSize: { label: 'Tube Shells', base: 6, step: 2, costs: [2, 3, 4] },
      reloadSpeed: { label: 'Pump & Load', base: 1.0, step: 0.2, costs: [1, 2, 4] },
      accuracy: { label: 'Tight Choke', base: 1.0, step: 0.25, costs: [1, 2, 3] },
    },
  },
  rifle: {
    name: 'Helix .308 Bolt Rifle',
    perk: 'Match Penetrator: Rounds punch through multiple targets.',
    stats: {
      damage: { label: 'Ballistic Power', base: 82, step: 22, costs: [2, 4, 6] },
      magSize: { label: 'Mag Capacity', base: 8, step: 2, costs: [2, 3, 4] },
      reloadSpeed: { label: 'Bolt Cycle', base: 1.0, step: 0.22, costs: [1, 3, 4] },
      accuracy: { label: 'Scope Sway', base: 1.0, step: 0.3, costs: [1, 2, 4] },
    },
  },
};

export class UpgradeBench {
  static getCost(weaponId, statKey, currentLevel) {
    if (currentLevel >= 3) return null;
    return WEAPON_UPGRADES[weaponId]?.stats[statKey]?.costs[currentLevel] ?? 2;
  }

  static upgradeStat(weapon, statKey, inventory) {
    const level = weapon.levels[statKey] || 0;
    if (level >= 3) return false;
    const cost = UpgradeBench.getCost(weapon.id, statKey, level);
    if (!inventory.consumeItem('upgrade_parts', cost)) return false;
    weapon.levels[statKey] = level + 1;
    weapon.recalculateStats?.();
    return true;
  }

  static isPerkUnlocked(weapon) {
    return Object.values(weapon.levels).every((lvl) => lvl >= 3);
  }
}
