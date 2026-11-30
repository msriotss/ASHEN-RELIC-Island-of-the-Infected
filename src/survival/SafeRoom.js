/**
 * Safe Room manager: campfire warmth, calming music state, manual save rules,
 * storage chest, upgrade bench access, and wardrobe mirror.
 */
export class SafeRoomManager {
  constructor(eventBus) {
    this.bus = eventBus;
    this.activeRoom = null;
  }

  enter(roomData) {
    this.activeRoom = roomData;
    this.bus.emit('safeRoomEntered', roomData);
  }

  leave() {
    this.activeRoom = null;
    this.bus.emit('safeRoomExited');
  }

  canSave(difficultyConfig, inventory) {
    if (!difficultyConfig.inkRibbonRequired) return true;
    return inventory.countItem('ink_ribbon') > 0;
  }

  consumeSaveToken(difficultyConfig, inventory) {
    if (!difficultyConfig.inkRibbonRequired) return true;
    return inventory.consumeItem('ink_ribbon', 1);
  }
}
