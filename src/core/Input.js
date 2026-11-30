/**
 * Unified rebindable keyboard, pointer-lock mouse, wheel, and gamepad input manager.
 */
export const DEFAULT_BINDINGS = {
  forward: 'KeyW',
  backward: 'KeyS',
  left: 'KeyA',
  right: 'KeyD',
  sprint: 'ShiftLeft',
  jump: 'Space',
  crouch: 'KeyC',
  prone: 'KeyZ',
  slide: 'ControlLeft',
  flashlight: 'KeyF',
  interact: 'KeyE',
  quickHeal: 'KeyQ',
  reload: 'KeyR',
  inventory: 'Tab',
  map: 'KeyM',
  melee: 'KeyV',
  shoulderSwap: 'KeyX',
  weapon1: 'Digit1',
  weapon2: 'Digit2',
  weapon3: 'Digit3',
  weapon4: 'Digit4',
};

export class InputManager {
  constructor(canvas, eventBus) {
    this.canvas = canvas;
    this.bus = eventBus;
    this.bindings = { ...DEFAULT_BINDINGS };
    this.keysDown = new Set();
    this.justPressed = new Set();
    this.mouseButtons = new Set();
    this.justMousePressed = new Set();
    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    this.wheelDelta = 0;
    this.pointerLocked = false;
    this.sensitivity = 1.0;
    this.invertY = false;
    this.pointerLockEnabled = true;

    // Mobile / touch fallback axes
    this.virtualMove = { x: 0, y: 0 };

    this._bindEvents();
  }

  _bindEvents() {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Tab' || e.code === 'Space') {
        if (document.activeElement?.tagName !== 'INPUT') {
          e.preventDefault();
        }
      }
      if (!this.keysDown.has(e.code)) {
        this.justPressed.add(e.code);
      }
      this.keysDown.add(e.code);
      this.bus.emit('rawKeyDown', e.code);
    });

    window.addEventListener('keyup', (e) => {
      this.keysDown.delete(e.code);
    });

    window.addEventListener('blur', () => {
      this.keysDown.clear();
      this.mouseButtons.clear();
    });

    document.addEventListener('pointerlockchange', () => {
      this.pointerLocked = document.pointerLockElement === this.canvas;
      this.bus.emit('pointerLock', this.pointerLocked);
    });

    window.addEventListener('mousemove', (e) => {
      if (this.pointerLocked || this.mouseButtons.has(2)) {
        this.mouseDeltaX += e.movementX || 0;
        this.mouseDeltaY += e.movementY || 0;
      }
    });

    window.addEventListener('mousedown', (e) => {
      if (e.target === this.canvas && !this.mouseButtons.has(e.button)) {
        this.justMousePressed.add(e.button);
      }
      if (e.target === this.canvas) {
        this.mouseButtons.add(e.button);
      }
    });

    window.addEventListener('mouseup', (e) => {
      this.mouseButtons.delete(e.button);
    });

    window.addEventListener('wheel', (e) => {
      this.wheelDelta += Math.sign(e.deltaY);
    }, { passive: true });

    window.addEventListener('contextmenu', (e) => {
      if (e.target === this.canvas) e.preventDefault();
    });
  }

  requestPointerLock() {
    if (!this.pointerLockEnabled) return;
    if (this.canvas && document.pointerLockElement !== this.canvas) {
      try {
        this.canvas.requestPointerLock?.();
      } catch {
        // Ignore browser pointer lock denial in iframes
      }
    }
  }

  exitPointerLock() {
    if (document.pointerLockElement) {
      try {
        document.exitPointerLock?.();
      } catch {
        // Ignore
      }
    }
  }

  rebind(action, keyCode) {
    if (action in this.bindings) {
      this.bindings[action] = keyCode;
    }
  }

  isDown(action) {
    const code = this.bindings[action];
    if (this.keysDown.has(code)) return true;
    if (action === 'forward' && this.keysDown.has('ArrowUp')) return true;
    if (action === 'backward' && this.keysDown.has('ArrowDown')) return true;
    if (action === 'left' && this.keysDown.has('ArrowLeft')) return true;
    if (action === 'right' && this.keysDown.has('ArrowRight')) return true;
    return false;
  }

  wasPressed(action) {
    return this.justPressed.has(this.bindings[action]);
  }

  isRawDown(code) {
    return this.keysDown.has(code);
  }

  wasRawPressed(code) {
    return this.justPressed.has(code);
  }

  isMouseDown(btn) {
    return this.mouseButtons.has(btn);
  }

  wasMousePressed(btn) {
    return this.justMousePressed.has(btn);
  }

  getMoveVector() {
    let x = this.virtualMove.x;
    let y = this.virtualMove.y;
    if (this.isDown('right')) x += 1;
    if (this.isDown('left')) x -= 1;
    if (this.isDown('forward')) y += 1;
    if (this.isDown('backward')) y -= 1;

    // Basic standard Gamepad axis 0/1 polling
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      if (Math.abs(pad.axes[0]) > 0.18) x += pad.axes[0];
      if (Math.abs(pad.axes[1]) > 0.18) y -= pad.axes[1];
    }

    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }

  consumeLookDelta() {
    let dx = this.mouseDeltaX * 0.0024 * this.sensitivity;
    let dy = this.mouseDeltaY * 0.0022 * this.sensitivity * (this.invertY ? -1 : 1);

    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const pad = pads[0];
    if (pad) {
      if (Math.abs(pad.axes[2]) > 0.18) dx += pad.axes[2] * 0.045 * this.sensitivity;
      if (Math.abs(pad.axes[3]) > 0.18) dy += pad.axes[3] * 0.038 * this.sensitivity * (this.invertY ? -1 : 1);
    }

    this.mouseDeltaX = 0;
    this.mouseDeltaY = 0;
    return { dx, dy };
  }

  consumeWheel() {
    const w = this.wheelDelta;
    this.wheelDelta = 0;
    return w;
  }

  endFrame() {
    this.justPressed.clear();
    this.justMousePressed.clear();
  }
}
