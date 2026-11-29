// Ember Clash — the match: states, rounds, timer, hit resolution and AI.
// States: title → intro → fight → roundEnd → (next intro | matchEnd).

import { FIGHTERS, FLOOR_Y, ROUNDS_TO_WIN, ROUND_TIME, VIEW_H, VIEW_W } from './config.js';
import { Fighter } from './fighter.js';
import { Effects } from './effects.js';
import { Renderer } from './render.js';
import { SoundBank } from './audio.js';
import { Keyboard, PlayerInput, P1_KEYS, P2_KEYS } from './input.js';

const INTRO_TICKS = 130; // "ROUND n" then "FIGHT!" before control is live
const KO_TICKS = 150; // K.O. banner + slow-mo before the next round

export class Game {
  constructor(canvas) {
    this.renderer = new Renderer(canvas);
    this.fx = new Effects();
    this.sounds = new SoundBank();
    this.kb = new Keyboard();
    this.kb.attach();
    this.kb.onFirstGesture = () => this.sounds.unlock();
    this.p1Input = new PlayerInput(P1_KEYS);
    this.p2Input = new PlayerInput(P2_KEYS);
    this.p1 = new Fighter(FIGHTERS.bara, 300, 1);
    this.p2 = new Fighter(FIGHTERS.nila, 660, -1);
    this.state = 'title';
    this.stateT = 0;
    this.round = 1;
    this.timer = ROUND_TIME * 60;
    this.banner = '';
    this.bannerSub = '';
    this.hitstop = 0;
    this.paused = false;
    this.tick = 0;
    // Demo driver for screenshots / attract: { aiP1, aiP2, freezeOn }.
    this.demo = null;
    this.frozen = false;
    this.aiMemory = { p1: { nextThink: 0, plan: 'approach' }, p2: { nextThink: 0, plan: 'approach' } };
  }

  startMatch() {
    this.p1.roundsWon = 0;
    this.p2.roundsWon = 0;
    this.round = 1;
    this.startRound();
  }

  startRound() {
    this.p1.reset(300, 1);
    this.p2.reset(660, -1);
    this.timer = ROUND_TIME * 60;
    this.state = 'intro';
    this.stateT = 0;
    this.banner = `ROUND ${this.round}`;
    this.bannerSub = '';
    this.hitstop = 0;
    this.sounds.bell();
  }

  endRound(winner, loser) {
    if (winner) winner.roundsWon++;
    this.roundWinner = winner;
    this.roundLoser = loser;
    this.state = 'roundEnd';
    this.stateT = 0;
    this.banner = winner ? 'K.O.!' : "TIME UP!";
    this.bannerSub = winner ? `${winner.def.name} takes round ${this.round}` : 'Even — the round is replayed';
    if (winner) winner.state = 'win';
    if (winner) this.sounds.ko();
  }

  endMatch(winner) {
    this.state = 'matchEnd';
    this.stateT = 0;
    this.matchWinner = winner;
  }

  // ---- AI (demo / screenshot driver only) --------------------------------
  _aiThink(me, foe, mem) {
    if (this.tick < mem.nextThink) return mem.plan;
    mem.nextThink = this.tick + 12 + Math.floor(Math.random() * 18);
    const dist = Math.abs(me.x - foe.x);
    const r = Math.random();
    if (foe.state === 'attack' && dist < 140 && r < 0.35) mem.plan = 'block';
    else if (dist > 110) mem.plan = 'approach';
    else if (r < 0.45) mem.plan = 'jab';
    else if (r < 0.65) mem.plan = 'heavy';
    else if (r < 0.8) mem.plan = 'uppercut';
    else if (r < 0.9) mem.plan = 'retreat';
    else mem.plan = 'approach';
    return mem.plan;
  }

  _aiInput(me, foe, mem) {
    const plan = this._aiThink(me, foe, mem);
    const toward = me.x < foe.x;
    const input = { toward: false, away: false, jump: false, block: false, jab: false, heavy: false, uppercut: false };
    if (plan === 'approach') input.toward = true;
    if (plan === 'retreat') input.away = true;
    if (plan === 'block') input.block = true;
    if (plan === 'jab' && me.canAct()) input.jab = true;
    if (plan === 'heavy' && me.canAct()) input.heavy = true;
    if (plan === 'uppercut' && me.canAct()) input.uppercut = true;
    if (plan === 'jump' && me.canAct()) input.jump = true;
    if (Math.random() < 0.01 && me.canAct() && !me.airborne) input.jump = true;
    return input;
  }

  // ---- hit resolution ------------------------------------------------------
  _resolveHits() {
    for (const [attacker, defender] of [[this.p1, this.p2], [this.p2, this.p1]]) {
      if (attacker.state !== 'attack' || !attacker.attack || attacker.attack.hasHit) continue;
      const box = attacker.attackRect();
      if (!box) continue;
      const body = defender.bodyRect;
      const overlap =
        box.x < body.x + body.w && box.x + box.w > body.x &&
        box.y < body.y + body.h && box.y + box.h > body.y;
      if (!overlap) continue;
      attacker.attack.hasHit = true;
      const move = attacker.attack.move;
      const wasBlocking = defender.blocking && !defender.airborne;
      const result = defender.takeHit(move, attacker);
      const hitX = attacker.facing === 1 ? box.x + box.w : box.x;
      const hitY = box.y + box.h * 0.4;
      if (result === 'blocked') {
        this.fx.blockSpark(hitX, hitY);
        this.fx.damageNumber(defender.x, defender.y - 130, 0, true);
        this.hitstop = 3;
        this.sounds.block();
      } else {
        const heavy = attacker.attack.name !== 'jab';
        this.cleanHitTick = this.tick;
        this.fx.hitSpark(hitX, hitY, heavy);
        this.fx.damageNumber(defender.x, defender.y - 130, move.damage, false);
        this.hitstop = heavy ? (attacker.attack.name === 'heavy' ? 7 : 6) : 4;
        if (heavy) this.sounds.heavyHit();
        else this.sounds.hit();
        if (defender.hp <= 0) this._onKo(attacker, defender);
      }
      if (wasBlocking) defender._lastHitMove = null;
    }
  }

  _onKo(winner, loser) {
    // Freeze the moment, then let the round-end banner play.
    this.hitstop = 10;
    this.fx.burst(loser.x, loser.y - 60, '#ffd76a', 26, 7, 30, 5);
    this._koWinner = winner;
    this._koLoser = loser;
  }

  // ---- main update -----------------------------------------------------------
  update() {
    this.tick++;
    this.stateT++;
    if (this.frozen) return;

    // Global keys.
    if (this.kb.wasPressed('KeyM')) this.sounds.toggleMute();
    if (this.kb.wasPressed('KeyP') && (this.state === 'fight' || this.state === 'intro')) {
      this.paused = !this.paused;
    }
    if (this.paused) {
      this.kb.endFrame();
      return;
    }

    if (this.state === 'title') {
      // Idle poses on the title screen.
      this.p1.state = 'idle';
      this.p2.state = 'idle';
      this.p1.stateT++;
      this.p2.stateT++;
      if (this.kb.wasPressed('Enter') || this.kb.wasPressed('NumpadEnter')) {
        this.sounds.select();
        this.startMatch();
      }
      this.fx.update();
      this.kb.endFrame();
      return;
    }

    if (this.state === 'matchEnd') {
      this.p1.stateT++;
      this.p2.stateT++;
      if (this.kb.wasPressed('Enter') || this.kb.wasPressed('NumpadEnter')) {
        this.sounds.select();
        this.startMatch();
      }
      this.fx.update();
      this.kb.endFrame();
      return;
    }

    if (this.state === 'intro') {
      if (this.stateT === 70) {
        this.banner = 'FIGHT!';
        this.sounds.bell();
      }
      if (this.stateT >= INTRO_TICKS) {
        this.state = 'fight';
        this.stateT = 0;
        this.banner = '';
      }
      this.fx.update();
      this.kb.endFrame();
      return;
    }

    if (this.state === 'roundEnd') {
      // Slow-motion tumble, then the next round or the match result.
      this.p1.update({ toward: false, away: false, jump: false, block: false, jab: false, heavy: false, uppercut: false }, this.p2);
      this.p2.update({ toward: false, away: false, jump: false, block: false, jab: false, heavy: false, uppercut: false }, this.p1);
      this.fx.update();
      if (this.stateT >= KO_TICKS) {
        const winner = this.roundWinner;
        this.roundWinner = null;
        this.roundLoser = null;
        this._koWinner = null;
        this._koLoser = null;
        if (!winner) {
          // Timeout draw: replay the round.
          this.startRound();
        } else if (winner.roundsWon >= ROUNDS_TO_WIN) {
          this.endMatch(winner);
        } else {
          this.round++;
          this.startRound();
        }
      }
      this.kb.endFrame();
      return;
    }

    // state === 'fight'
    if (this.hitstop > 0) {
      this.hitstop--;
      this.kb.endFrame();
      return;
    }
    this.timer--;
    if (this.timer <= 0) {
      const winner = this.p1.hp === this.p2.hp ? null : this.p1.hp > this.p2.hp ? this.p1 : this.p2;
      this._koWinner = winner;
      this._koLoser = winner === this.p1 ? this.p2 : this.p1;
      this.endRound(winner, this._koLoser);
      this.kb.endFrame();
      return;
    }

    const in1 = this.demo?.aiP1
      ? this._aiInput(this.p1, this.p2, this.aiMemory.p1)
      : this.p1Input.read(this.kb, this.p1.facing);
    const in2 = this.demo?.aiP2
      ? this._aiInput(this.p2, this.p1, this.aiMemory.p2)
      : this.p2Input.read(this.kb, this.p2.facing);
    // Jump sound on take-off.
    const p1WasGrounded = !this.p1.airborne;
    const p2WasGrounded = !this.p2.airborne;
    this.p1.update(in1, this.p2);
    this.p2.update(in2, this.p1);
    if (this.p1.airborne && p1WasGrounded) this.sounds.jump();
    if (this.p2.airborne && p2WasGrounded) this.sounds.jump();
    // Swing whoosh at the start of an attack.
    for (const f of [this.p1, this.p2]) {
      if (f.state === 'attack' && f.stateT === 1) this.sounds.swing();
    }
    this._resolveHits();
    // A KO decided by _resolveHits moves to the round-end banner.
    if (this._koWinner && (this.p1.hp <= 0 || this.p2.hp <= 0)) {
      const winner = this._koWinner;
      const loser = winner === this.p1 ? this.p2 : this.p1;
      this._koWinner = null;
      this.endRound(winner, loser);
    }
    // Demo freeze hooks (screenshots): stop on the first clean hit / block / KO.
    if (this.demo?.freezeOn === 'hit' && this.cleanHitTick === this.tick) {
      this.frozen = true;
    }
    if (this.demo?.freezeOn === 'block' && this.p2.state === 'blockstun') {
      this.frozen = true;
    }
    this.fx.update();
    this.kb.endFrame();
  }

  // ---- drawing ---------------------------------------------------------------
  draw() {
    const ctx = this.renderer.ctx;
    const r = this.renderer;
    ctx.save();
    const shake = this.fx.shakeOffset();
    ctx.translate(shake.x, shake.y);
    r.drawStage(ctx);
    r.drawShadow(ctx, this.p1);
    r.drawShadow(ctx, this.p2);
    // Draw the fighter further back first (by y, then x) — here the one
    // standing left is drawn first so the right one overlaps slightly.
    const first = this.p1.x <= this.p2.x ? this.p1 : this.p2;
    const second = first === this.p1 ? this.p2 : this.p1;
    r.drawFighter(ctx, first);
    r.drawFighter(ctx, second);
    this.fx.draw(ctx);
    ctx.restore();

    if (this.state !== 'title') {
      r.drawHealthBar(ctx, this.p1, true);
      r.drawHealthBar(ctx, this.p2, false);
      r.drawTimer(ctx, this.timer / 60);
    }
    if (this.state === 'title') {
      r.drawTitle(ctx, this.tick);
    } else if (this.state === 'intro' && this.banner) {
      r.drawCenterText(ctx, this.banner, 210, this.banner === 'FIGHT!' ? 72 : 56, this.banner === 'FIGHT!' ? '#ffc53d' : '#ffffff', '');
    } else if (this.state === 'roundEnd') {
      r.drawCenterText(ctx, this.banner, 200, 68, '#ff5a4d', this.bannerSub);
    } else if (this.state === 'matchEnd' && this.matchWinner) {
      r.drawWinner(ctx, this.matchWinner, this.tick);
    }
    if (this.paused) r.drawPause(ctx);
    // Corner credit line (small, part of the game chrome).
    ctx.save();
    ctx.font = '12px "Trebuchet MS", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillStyle = 'rgba(255, 233, 201, 0.75)';
    ctx.fillText('EMBER CLASH · an original game', VIEW_W - 10, VIEW_H - 10);
    ctx.restore();
  }
}
