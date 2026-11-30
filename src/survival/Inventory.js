import { ITEM_DB } from './ItemDatabase.js';

/**
 * Grid-based survival inventory (8 -> 12 -> 16 slots via backpack upgrade)
 * plus shared Safe Room storage chest.
 */
export class Inventory {
  constructor(eventBus) {
    this.bus = eventBus;
    this.capacity = 8;
    this.slots = new Array(16).fill(null); // Fixed backing array, capacity governs active slots
    this.chest = []; // Shared safe room chest items
    this.upgradeParts = 2;
    this.relicFragments = 0;
  }

  setCapacity(cap) {
    this.capacity = Math.max(8, Math.min(16, cap));
    this.bus.emit('inventoryChanged', this);
  }

  addItem(itemId, qty = 1) {
    const def = ITEM_DB[itemId];
    if (!def) return false;

    if (itemId === 'upgrade_parts') {
      this.upgradeParts += qty;
      this.bus.emit('pickup', { item: def, qty });
      this.bus.emit('inventoryChanged', this);
      return true;
    }

    let remaining = qty;

    // 1. Stack into existing slots
    for (let i = 0; i < this.capacity; i++) {
      const slot = this.slots[i];
      if (slot && slot.id === itemId && slot.qty < def.maxStack) {
        const take = Math.min(remaining, def.maxStack - slot.qty);
        slot.qty += take;
        remaining -= take;
        if (remaining <= 0) break;
      }
    }

    // 2. Fill empty slots
    while (remaining > 0) {
      const emptyIdx = this.findEmptySlot();
      if (emptyIdx === -1) break;
      const take = Math.min(remaining, def.maxStack);
      this.slots[emptyIdx] = { id: itemId, qty: take, rotated: false };
      remaining -= take;
    }

    const added = qty - remaining;
    if (added > 0) {
      if (itemId === 'relic_fragment') {
        this.relicFragments += added;
      }
      this.bus.emit('pickup', { item: def, qty: added });
      this.bus.emit('inventoryChanged', this);
    }
    return remaining === 0;
  }

  findEmptySlot() {
    for (let i = 0; i < this.capacity; i++) {
      if (!this.slots[i]) return i;
    }
    return -1;
  }

  countItem(itemId) {
    if (itemId === 'upgrade_parts') return this.upgradeParts;
    let total = 0;
    for (let i = 0; i < this.capacity; i++) {
      if (this.slots[i]?.id === itemId) total += this.slots[i].qty;
    }
    return total;
  }

  consumeItem(itemId, qty = 1) {
    if (itemId === 'upgrade_parts') {
      if (this.upgradeParts < qty) return false;
      this.upgradeParts -= qty;
      this.bus.emit('inventoryChanged', this);
      return true;
    }
    if (this.countItem(itemId) < qty) return false;
    let rem = qty;
    for (let i = this.capacity - 1; i >= 0; i--) {
      const s = this.slots[i];
      if (s && s.id === itemId) {
        const take = Math.min(rem, s.qty);
        s.qty -= take;
        rem -= take;
        if (s.qty <= 0) this.slots[i] = null;
        if (rem <= 0) break;
      }
    }
    this.bus.emit('inventoryChanged', this);
    return true;
  }

  moveOrSwap(fromIdx, toIdx) {
    if (fromIdx === toIdx) return;
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= this.capacity || toIdx >= this.capacity) return;
    const a = this.slots[fromIdx];
    const b = this.slots[toIdx];
    if (a && b && a.id === b.id) {
      const def = ITEM_DB[a.id];
      const space = def.maxStack - b.qty;
      if (space > 0) {
        const move = Math.min(space, a.qty);
        b.qty += move;
        a.qty -= move;
        if (a.qty <= 0) this.slots[fromIdx] = null;
        this.bus.emit('inventoryChanged', this);
        return;
      }
    }
    this.slots[fromIdx] = b;
    this.slots[toIdx] = a;
    this.bus.emit('inventoryChanged', this);
  }

  rotateSlot(idx) {
    if (this.slots[idx]) {
      this.slots[idx].rotated = !this.slots[idx].rotated;
      this.bus.emit('inventoryChanged', this);
    }
  }

  discardSlot(idx) {
    if (this.slots[idx]) {
      this.slots[idx] = null;
      this.bus.emit('inventoryChanged', this);
    }
  }

  useSlot(idx, player) {
    const slot = this.slots[idx];
    if (!slot) return false;
    const def = ITEM_DB[slot.id];
    if (!def) return false;

    if (def.category === 'medical' && def.heal) {
      if (player.hp >= player.maxHp && !def.staminaBoost) return false;
      player.heal(def.heal);
      if (def.staminaBoost) player.stamina.restore(def.staminaBoost);
      slot.qty -= 1;
      if (slot.qty <= 0) this.slots[idx] = null;
      this.bus.emit('inventoryChanged', this);
      this.bus.emit('toast', `Used ${def.name} (+${def.heal}% HP)`);
      return true;
    }

    if (slot.id === 'battery') {
      player.flashlightBattery = 100;
      slot.qty -= 1;
      if (slot.qty <= 0) this.slots[idx] = null;
      this.bus.emit('inventoryChanged', this);
      this.bus.emit('toast', 'Flashlight battery recharged to 100%');
      return true;
    }

    return false;
  }

  quickHeal(player) {
    const priority = ['bandage', 'green_herb', 'painkillers', 'strong_herb', 'medkit', 'blue_herb'];
    for (const itemId of priority) {
      for (let i = 0; i < this.capacity; i++) {
        if (this.slots[i]?.id === itemId) {
          if (this.useSlot(i, player)) return true;
        }
      }
    }
    return false;
  }

  storeToChest(idx) {
    const slot = this.slots[idx];
    if (!slot) return false;
    this.chest.push({ ...slot });
    this.slots[idx] = null;
    this.bus.emit('inventoryChanged', this);
    return true;
  }

  takeFromChest(chestIdx) {
    const item = this.chest[chestIdx];
    if (!item) return false;
    if (this.addItem(item.id, item.qty)) {
      this.chest.splice(chestIdx, 1);
      this.bus.emit('inventoryChanged', this);
      return true;
    }
    return false;
  }

  serialize() {
    return {
      capacity: this.capacity,
      slots: this.slots.slice(0, this.capacity),
      chest: this.chest,
      upgradeParts: this.upgradeParts,
      relicFragments: this.relicFragments,
    };
  }

  deserialize(data) {
    if (!data) return;
    this.capacity = data.capacity || 8;
    this.slots = new Array(16).fill(null);
    if (Array.isArray(data.slots)) {
      data.slots.forEach((s, i) => {
        if (i < 16) this.slots[i] = s;
      });
    }
    this.chest = Array.isArray(data.chest) ? data.chest : [];
    this.upgradeParts = data.upgradeParts ?? 0;
    this.relicFragments = data.relicFragments ?? 0;
    this.bus.emit('inventoryChanged', this);
  }
}
