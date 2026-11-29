// Ember Clash — one fighter: physics, states, attacks and hitboxes.
// States: idle, walk, jump, attack, hitstun, blockstun, block, ko, win.

import { FLOOR_Y, GRAVITY, VIEW_W } from './config.js';

const BODY_W = 46;
const BODY_H = 108;

export class Fighter {
  constructor(def, x, facing) {
    this.def = def;
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing; // 1 = faces right, -1 = faces left
    this.hp = 100;
    this.maxHp = 100;
    this.roundsWon = 0;
    this.state = 'idle';
    this.stateT = 0; // ticks spent in the current state
    this.attack = null; // { name, move, hasHit }
    this.blocking = false;
    this.walkPhase = 0;
    this.airborne = false;
    this.koLaunched = false;
  }

  get bodyRect() {
    return { x: this.x - BODY_W / 2, y: this.y - BODY_H, w: BODY_W, h: BODY_H };
  }

  // The active attack's reach box, or null when no attack is swinging.
  attackRect() {
    if (this.state !== 'attack' || !this.attack) return null;
    const move = this.attack.move;
    const t = this.stateT - move.startup;
    if (t < 0 || t >= move.active) return null;
    const dir = this.facing;
    const front = this.x + (dir * BODY_W) / 2;
    return {
      x: dir === 1 ? front : front - move.reach,
      y: this.y - move.height,
      w: move.reach,
      h: move.height,
    };
  }

  isBusy() {
    return ['attack', 'hitstun', 'blockstun', 'ko'].includes(this.state);
  }

  canAct() {
    return ['idle', 'walk'].includes(this.state) && !this.airborne;
  }

  startAttack(name) {
    const move = this.def[name];
    if (!move) return false;
    this.state = 'attack';
    this.stateT = 0;
    this.attack = { name, move, hasHit: false };
    this.vx = 0;
    return true;
  }

  startJump() {
    if (this.airborne || this.isBusy()) return false;
    this.vy = -13.5;
    this.airborne = true;
    this.state = 'jump';
    this.stateT = 0;
    return true;
  }

  // Called when an opponent's attack connects. Returns 'hit' or 'blocked'.
  takeHit(move, attacker) {
    if (this.state === 'ko') return 'hit';
    const facingAttacker =
      (attacker.x > this.x && this.facing === 1) || (attacker.x < this.x && this.facing === -1);
    if (this.blocking && facingAttacker && !this.airborne) {
      this.hp = Math.max(1, this.hp - 1); // chip damage never KOs
      this.state = 'blockstun';
      this.stateT = 0;
      this.vx = attacker.facing * 1.6;
      return 'blocked';
    }
    this.hp = Math.max(0, this.hp - move.damage);
    this._lastHitMove = move;
    this.state = 'hitstun';
    this.stateT = 0;
    this.vx = attacker.facing * move.knockback;
    if (move.lift) {
      this.vy = move.lift;
      this.airborne = true;
    }
    if (this.hp <= 0) {
      this.state = 'ko';
      this.stateT = 0;
      this.koLaunched = true;
      this.vy = -8;
      this.airborne = true;
      this.vx = attacker.facing * 7;
    }
    return 'hit';
  }

  update(input, opponent) {
    this.stateT++;
    // Face the opponent whenever free on the ground.
    if (!this.isBusy() && !this.airborne) {
      this.facing = opponent.x >= this.x ? 1 : -1;
    }

    switch (this.state) {
      case 'idle':
      case 'walk': {
        this.blocking = !!input.block;
        if (this.blocking) {
          this.state = 'idle';
          this.vx = 0;
          break;
        }
        if (input.jump) {
          this.startJump();
          break;
        }
        if (input.jab) { this.startAttack('jab'); break; }
        if (input.heavy) { this.startAttack('heavy'); break; }
        if (input.uppercut) { this.startAttack('uppercut'); break; }
        if (input.toward || input.away) {
          const dir = input.toward ? this.facing : -this.facing;
          this.vx = dir * this.def.speed;
          this.state = 'walk';
          this.walkPhase += 0.28;
        } else {
          this.vx = 0;
          this.state = 'idle';
        }
        break;
      }
      case 'jump': {
        // Air drift toward / away from the opponent.
        if (input.toward) this.vx = this.facing * this.def.speed * 0.85;
        else if (input.away) this.vx = -this.facing * this.def.speed * 0.85;
        if (input.jab) { this.startAttack('jab'); break; }
        if (input.heavy) { this.startAttack('heavy'); break; }
        break;
      }
      case 'attack': {
        const move = this.attack.move;
        const total = move.startup + move.active + move.recovery;
        // A little forward lunge on the heavy swing.
        if (this.attack.name === 'heavy' && this.stateT <= move.startup) {
          this.vx = this.facing * 1.4;
        }
        if (this.stateT >= total) {
          this.attack = null;
          this.state = this.airborne ? 'jump' : 'idle';
          this.stateT = 0;
        }
        break;
      }
      case 'hitstun': {
        const move = this._lastHitMove;
        const stun = move ? move.hitstun : 12;
        if (this.stateT >= stun) {
          this.state = this.airborne ? 'jump' : 'idle';
          this.stateT = 0;
        }
        break;
      }
      case 'blockstun': {
        if (this.stateT >= 9) {
          this.state = 'idle';
          this.stateT = 0;
        }
        break;
      }
      case 'ko': {
        // Launched body tumbles; nothing to do here.
        break;
      }
      case 'win': {
        break;
      }
      default:
        break;
    }

    // Physics.
    this.x += this.vx;
    this.y += this.vy;
    if (this.airborne) this.vy += GRAVITY;
    if (this.y >= FLOOR_Y) {
      this.y = FLOOR_Y;
      this.vy = 0;
      if (this.airborne) {
        this.airborne = false;
        if (this.state === 'jump') {
          this.state = 'idle';
          this.stateT = 0;
        }
        if (this.state === 'ko') this.vx *= 0.4;
      }
    }
    // Keep inside the arena.
    const margin = BODY_W / 2 + 6;
    if (this.x < margin) this.x = margin;
    if (this.x > VIEW_W - margin) this.x = VIEW_W - margin;
    // Fighters cannot pass through each other on the ground.
    if (!this.airborne && !opponent.airborne) {
      const gap = Math.abs(this.x - opponent.x);
      if (gap < BODY_W) {
        const push = (BODY_W - gap) / 2;
        const dir = this.x < opponent.x ? -1 : 1;
        this.x += dir * push;
        opponent.x -= dir * push;
      }
    }
    // Friction on the ground.
    if (!this.airborne && this.state !== 'walk' && this.state !== 'attack') {
      this.vx *= 0.6;
      if (Math.abs(this.vx) < 0.1) this.vx = 0;
    }
  }

  reset(x, facing) {
    this.x = x;
    this.y = FLOOR_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = facing;
    this.hp = this.maxHp;
    this.state = 'idle';
    this.stateT = 0;
    this.attack = null;
    this.blocking = false;
    this.airborne = false;
    this.koLaunched = false;
  }
}
