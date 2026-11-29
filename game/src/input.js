// Ember Clash — keyboard input. Two players share one keyboard.
// P1: A/D move, W jump, S block, F jab, G heavy, H uppercut.
// P2: arrows move/jump/block, K jab, L heavy, O uppercut.
// Enter starts / rematches, M mutes, P pauses.

export const P1_KEYS = {
  left: 'KeyA',
  right: 'KeyD',
  jump: 'KeyW',
  block: 'KeyS',
  jab: 'KeyF',
  heavy: 'KeyG',
  uppercut: 'KeyH',
};

export const P2_KEYS = {
  left: 'ArrowLeft',
  right: 'ArrowRight',
  jump: 'ArrowUp',
  block: 'ArrowDown',
  jab: 'KeyK',
  heavy: 'KeyL',
  uppercut: 'KeyO',
};

// Tracks held keys and one-frame "just pressed" edges.
export class Keyboard {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.onFirstGesture = null;
    this._gestured = false;
  }

  attach() {
    window.addEventListener('keydown', (e) => {
      if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (!e.repeat) this.pressed.add(e.code);
      this.held.add(e.code);
      if (!this._gestured) {
        this._gestured = true;
        if (this.onFirstGesture) this.onFirstGesture();
      }
    });
    window.addEventListener('keyup', (e) => {
      this.held.delete(e.code);
    });
    window.addEventListener('blur', () => {
      this.held.clear();
    });
  }

  isHeld(code) {
    return this.held.has(code);
  }

  wasPressed(code) {
    return this.pressed.has(code);
  }

  endFrame() {
    this.pressed.clear();
  }
}

// Reads one player's intent from the keyboard each tick.
export class PlayerInput {
  constructor(keys) {
    this.keys = keys;
  }

  read(kb, facing) {
    // Facing flips the meaning of left/right when a fighter turns around:
    // "toward" always moves toward the opponent, "away" always blocks.
    const toward = facing === 1 ? this.keys.right : this.keys.left;
    const away = facing === 1 ? this.keys.left : this.keys.right;
    return {
      toward: kb.isHeld(toward),
      away: kb.isHeld(away),
      jump: kb.wasPressed(this.keys.jump),
      block: kb.isHeld(this.keys.block) || kb.isHeld(away),
      jab: kb.wasPressed(this.keys.jab),
      heavy: kb.wasPressed(this.keys.heavy),
      uppercut: kb.wasPressed(this.keys.uppercut),
    };
  }
}
