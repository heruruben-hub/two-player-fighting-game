// Ember Clash — all canvas drawing: the sunset dojo, the two fighters,
// the health-bar HUD and the title / banner / winner screens.

import { VIEW_W, VIEW_H, FLOOR_Y, STAGE } from './config.js';

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
  }

  // ---- stage -----------------------------------------------------------
  drawStage(ctx) {
    // Sunset sky.
    const sky = ctx.createLinearGradient(0, 0, 0, FLOOR_Y);
    sky.addColorStop(0, STAGE.skyTop);
    sky.addColorStop(0.55, STAGE.skyMid);
    sky.addColorStop(1, STAGE.skyLow);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW_W, FLOOR_Y + 2);
    // Sun.
    ctx.fillStyle = STAGE.sun;
    ctx.beginPath();
    ctx.arc(480, 330, 62, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 215, 106, 0.25)';
    ctx.beginPath();
    ctx.arc(480, 330, 84, 0, Math.PI * 2);
    ctx.fill();
    // Far mountains.
    ctx.fillStyle = STAGE.mountainFar;
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y);
    ctx.lineTo(0, 380); ctx.lineTo(120, 300); ctx.lineTo(230, 375);
    ctx.lineTo(340, 310); ctx.lineTo(470, 385); ctx.lineTo(600, 305);
    ctx.lineTo(730, 380); ctx.lineTo(850, 315); ctx.lineTo(960, 380);
    ctx.lineTo(960, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
    // Near hills + a small pagoda silhouette.
    ctx.fillStyle = STAGE.mountainNear;
    ctx.beginPath();
    ctx.moveTo(0, FLOOR_Y);
    ctx.lineTo(0, 430); ctx.lineTo(180, 400); ctx.lineTo(360, 435);
    ctx.lineTo(560, 405); ctx.lineTo(780, 438); ctx.lineTo(960, 408);
    ctx.lineTo(960, FLOOR_Y);
    ctx.closePath();
    ctx.fill();
    this._pagoda(ctx, 76, 428, 0.8);
    this._pagoda(ctx, 884, 424, 0.65);
    // Paper lanterns hanging at the sides.
    this._lantern(ctx, 150, 96, '#ff5a4d');
    this._lantern(ctx, 810, 96, '#ff5a4d');
    // Wooden floor.
    const floor = ctx.createLinearGradient(0, FLOOR_Y, 0, VIEW_H);
    floor.addColorStop(0, STAGE.floorTop);
    floor.addColorStop(1, STAGE.floorDark);
    ctx.fillStyle = floor;
    ctx.fillRect(0, FLOOR_Y, VIEW_W, VIEW_H - FLOOR_Y);
    ctx.fillStyle = 'rgba(0,0,0,0.25)';
    for (let x = 0; x < VIEW_W; x += 96) ctx.fillRect(x, FLOOR_Y + 2, 2, VIEW_H - FLOOR_Y - 2);
    ctx.fillStyle = 'rgba(255,255,255,0.12)';
    ctx.fillRect(0, FLOOR_Y, VIEW_W, 3);
    // Arena edge marks.
    ctx.fillStyle = 'rgba(255, 197, 61, 0.5)';
    ctx.fillRect(24, FLOOR_Y + 6, 4, VIEW_H - FLOOR_Y - 12);
    ctx.fillRect(VIEW_W - 28, FLOOR_Y + 6, 4, VIEW_H - FLOOR_Y - 12);
  }

  _pagoda(ctx, x, baseY, s) {
    ctx.fillStyle = STAGE.mountainNear;
    ctx.fillRect(x - 16 * s, baseY - 52 * s, 32 * s, 52 * s);
    ctx.fillRect(x - 26 * s, baseY - 58 * s, 52 * s, 7 * s);
    ctx.fillRect(x - 20 * s, baseY - 84 * s, 40 * s, 7 * s);
    ctx.fillRect(x - 12 * s, baseY - 104 * s, 24 * s, 20 * s);
    ctx.fillRect(x - 16 * s, baseY - 110 * s, 32 * s, 6 * s);
  }

  _lantern(ctx, x, y, color) {
    ctx.strokeStyle = 'rgba(0,0,0,0.5)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, y - 46);
    ctx.lineTo(x, y - 14);
    ctx.stroke();
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.ellipse(x, y, 15, 20, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    ctx.fillRect(x - 2, y - 20, 4, 40);
    ctx.fillStyle = '#ffc53d';
    ctx.fillRect(x - 5, y + 20, 10, 5);
  }

  // ---- fighters ----------------------------------------------------------
  // Each fighter is drawn from primitives: distinct silhouette and colours,
  // pose driven by state (idle bob, walk cycle, attack reach, block, hit, KO).
  drawFighter(ctx, f) {
    const def = f.def;
    const dir = f.facing;
    const bob = f.state === 'idle' ? Math.sin(f.stateT * 0.08) * 2 : 0;
    const crouch = f.state === 'attack' && f.attack && f.attack.name === 'uppercut' ? 8 : 0;
    const flash = f.state === 'hitstun' && Math.floor(f.stateT / 2) % 2 === 0;
    // A hit flash lightens the fighter toward white instead of blanking it,
    // so a frozen hit frame still shows who got hit.
    const body = flash ? (def.id === 'bara' ? '#ffc9a8' : '#c9d4ff') : def.body;
    const dark = flash ? (def.id === 'bara' ? '#e8a58c' : '#aab8f0') : def.dark;
    const skin = flash ? '#ffe9d6' : def.skin;
    ctx.save();
    ctx.translate(f.x, f.y - bob + crouch);
    ctx.scale(dir, 1);
    if (f.state === 'ko') ctx.rotate(f.koLaunched ? 0.5 : 0.15);

    // Shadow is drawn by the caller on the floor; here the body only.
    const legSwing = f.state === 'walk' ? Math.sin(f.walkPhase) * 10 : 0;
    const airTuck = f.airborne ? -14 : 0;
    // Back leg / front leg.
    ctx.strokeStyle = dark;
    ctx.lineWidth = 9;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(-10 - legSwing * 0.4, -airTuck * 0.4);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(0, -52);
    ctx.lineTo(12 + legSwing, -airTuck * 0.4);
    ctx.stroke();
    // Torso (gi top).
    ctx.fillStyle = body;
    roundRect(ctx, -17, -102, 34, 54, 9);
    ctx.fill();
    // Belt + sash.
    ctx.fillStyle = def.trim;
    ctx.fillRect(-17, -56, 34, 7);
    ctx.fillStyle = def.accent;
    ctx.fillRect(8, -56, 12, 18);
    // Head.
    ctx.fillStyle = skin;
    ctx.beginPath();
    ctx.arc(3, -116, 14, 0, Math.PI * 2);
    ctx.fill();
    // Eye, looking toward the opponent.
    ctx.fillStyle = '#1a1020';
    ctx.beginPath();
    ctx.arc(9, -118, 2.6, 0, Math.PI * 2);
    ctx.fill();
    // Headband with flowing ties.
    ctx.fillStyle = def.trim;
    ctx.fillRect(-11, -126, 28, 5);
    const tieWave = Math.sin(f.stateT * 0.15) * 4;
    ctx.beginPath();
    ctx.moveTo(-11, -124);
    ctx.quadraticCurveTo(-26, -120 + tieWave, -34, -108 + tieWave);
    ctx.quadraticCurveTo(-24, -112, -11, -118);
    ctx.closePath();
    ctx.fill();
    // Fighter-specific silhouette: Bara's fox ears and tail, Nila's crest.
    if (def.id === 'bara') {
      ctx.fillStyle = body;
      ctx.beginPath();
      ctx.moveTo(-6, -126); ctx.lineTo(-2, -142); ctx.lineTo(4, -127);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(8, -127); ctx.lineTo(14, -141); ctx.lineTo(18, -125);
      ctx.closePath();
      ctx.fill();
      // Tail.
      ctx.strokeStyle = def.accent;
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(-14, -58);
      ctx.quadraticCurveTo(-34, -52 + tieWave, -30, -30 + tieWave);
      ctx.stroke();
    } else {
      // Nila's heron crest.
      ctx.strokeStyle = def.trim;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -128);
      ctx.quadraticCurveTo(-14, -146, -26, -142);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(4, -128);
      ctx.quadraticCurveTo(-6, -150, -20, -148);
      ctx.stroke();
      // Long sash.
      ctx.fillStyle = def.trim;
      ctx.beginPath();
      ctx.moveTo(-14, -56);
      ctx.quadraticCurveTo(-30, -30, -22, -6);
      ctx.quadraticCurveTo(-14, -30, -8, -52);
      ctx.closePath();
      ctx.fill();
    }

    // Arms depend on state.
    ctx.strokeStyle = skin;
    ctx.lineWidth = 8;
    if (f.state === 'attack' && f.attack) {
      const move = f.attack.move;
      const t = f.stateT;
      const extending = t >= move.startup && t < move.startup + move.active;
      const ext = extending ? move.reach * 0.85 : (t < move.startup ? 14 : 6);
      if (f.attack.name === 'jab') {
        ctx.strokeStyle = body;
        ctx.beginPath(); ctx.moveTo(4, -88); ctx.lineTo(4 + ext, -88); ctx.stroke();
        ctx.fillStyle = skin;
        ctx.beginPath(); ctx.arc(6 + ext, -88, 6, 0, Math.PI * 2); ctx.fill();
      } else if (f.attack.name === 'heavy') {
        // Roundhouse kick: leg extended, body leaning back.
        ctx.strokeStyle = dark;
        ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(10 + ext, -72); ctx.stroke();
        ctx.fillStyle = def.trim;
        ctx.beginPath(); ctx.arc(12 + ext, -72, 6, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = skin;
        ctx.beginPath(); ctx.moveTo(2, -88); ctx.lineTo(-14, -96); ctx.stroke();
      } else {
        // Uppercut: fist rising high.
        ctx.strokeStyle = body;
        ctx.beginPath(); ctx.moveTo(4, -88); ctx.lineTo(10, -88 - ext); ctx.stroke();
        ctx.fillStyle = skin;
        ctx.beginPath(); ctx.arc(10, -90 - ext, 7, 0, Math.PI * 2); ctx.fill();
      }
      // Rear arm guard.
      ctx.strokeStyle = skin;
      ctx.beginPath(); ctx.moveTo(-2, -88); ctx.lineTo(-16, -74); ctx.stroke();
    } else if (f.blocking || f.state === 'blockstun') {
      // Both forearms up in front: the block reads clearly.
      ctx.strokeStyle = def.trim;
      ctx.lineWidth = 9;
      ctx.beginPath(); ctx.moveTo(0, -88); ctx.lineTo(20, -100); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(20, -76); ctx.stroke();
      ctx.fillStyle = 'rgba(127, 231, 255, 0.35)';
      ctx.beginPath(); ctx.arc(24, -88, 16, -Math.PI / 2, Math.PI / 2); ctx.fill();
    } else if (f.state === 'hitstun') {
      // Recoiling: arms flung back, head back.
      ctx.beginPath(); ctx.moveTo(2, -88); ctx.lineTo(-18, -100); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(2, -84); ctx.lineTo(-16, -70); ctx.stroke();
    } else if (f.state === 'win') {
      // Winner raises a fist.
      ctx.beginPath(); ctx.moveTo(4, -88); ctx.lineTo(14, -122); ctx.stroke();
      ctx.fillStyle = skin;
      ctx.beginPath(); ctx.arc(14, -124, 6, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.moveTo(-2, -88); ctx.lineTo(-16, -72); ctx.stroke();
    } else {
      // Idle / walk guard.
      const guardBob = Math.sin(f.stateT * 0.1) * 2;
      ctx.beginPath(); ctx.moveTo(2, -88); ctx.lineTo(16, -80 + guardBob); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, -84); ctx.lineTo(12, -68 + guardBob); ctx.stroke();
    }
    ctx.restore();
  }

  drawShadow(ctx, f) {
    const h = f.airborne ? Math.max(0.25, 1 - (FLOOR_Y - f.y) / 260) : 1;
    ctx.fillStyle = `rgba(0, 0, 0, ${0.32 * h})`;
    ctx.beginPath();
    ctx.ellipse(f.x, FLOOR_Y + 6, 30 * h + 8, 6, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // ---- HUD ---------------------------------------------------------------
  drawHealthBar(ctx, f, leftSide) {
    const w = 380;
    const h = 22;
    const x = leftSide ? 24 : VIEW_W - 24 - w;
    const y = 20;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 6, 18, 0.75)';
    roundRect(ctx, x - 4, y - 4, w + 8, h + 8, 6);
    ctx.fill();
    // Damage (red) drains behind the yellow health.
    const frac = Math.max(0, f.hp / f.maxHp);
    const shown = Math.max(frac, f._shownHp === undefined ? frac : f._shownHp);
    if (f._shownHp === undefined) f._shownHp = frac;
    f._shownHp += (frac - f._shownHp) * 0.06;
    const drain = Math.max(frac, f._shownHp);
    ctx.fillStyle = '#c22a3a';
    ctx.fillRect(x, y, w, h);
    const grad = ctx.createLinearGradient(x, y, x + w, y);
    grad.addColorStop(0, '#ffe14d');
    grad.addColorStop(1, '#ff9a2e');
    ctx.fillStyle = grad;
    if (leftSide) ctx.fillRect(x, y, w * drain, h);
    else ctx.fillRect(x + w * (1 - drain), y, w * drain, h);
    // Ticks.
    ctx.fillStyle = 'rgba(0,0,0,0.35)';
    for (let i = 1; i < 10; i++) ctx.fillRect(x + (w / 10) * i, y, 2, h);
    ctx.strokeStyle = '#fff2c9';
    ctx.lineWidth = 2;
    roundRect(ctx, x, y, w, h, 3);
    ctx.stroke();
    // Name + round pips.
    ctx.font = `bold 17px ${FONT}`;
    ctx.textAlign = leftSide ? 'left' : 'right';
    ctx.fillStyle = '#ffffff';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,8,20,0.85)';
    const nameX = leftSide ? x : x + w;
    ctx.strokeText(f.def.name, nameX, y + h + 22);
    ctx.fillText(f.def.name, nameX, y + h + 22);
    ctx.font = `12px ${FONT}`;
    ctx.fillStyle = f.def.trim;
    ctx.strokeText(f.def.title, nameX, y + h + 40);
    ctx.fillText(f.def.title, nameX, y + h + 40);
    for (let i = 0; i < 2; i++) {
      const px = leftSide ? x + i * 20 : x + w - 14 - i * 20;
      ctx.beginPath();
      ctx.arc(px + 7, y + h + 52, 6, 0, Math.PI * 2);
      ctx.fillStyle = i < f.roundsWon ? '#ffc53d' : 'rgba(255,255,255,0.25)';
      ctx.fill();
      ctx.strokeStyle = '#fff2c9';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
    ctx.restore();
  }

  drawTimer(ctx, seconds) {
    const cx = VIEW_W / 2;
    const cy = 34;
    ctx.save();
    ctx.fillStyle = 'rgba(10, 6, 18, 0.75)';
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffc53d';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(cx, cy, 26, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = `bold 24px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = seconds <= 10 ? '#ff5a4d' : '#ffffff';
    ctx.fillText(String(Math.max(0, Math.ceil(seconds))), cx, cy + 1);
    ctx.restore();
  }

  drawCenterText(ctx, text, y, size, color, sub) {
    ctx.save();
    ctx.font = `bold ${size}px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = Math.max(4, size / 6);
    ctx.strokeStyle = 'rgba(20,8,20,0.9)';
    ctx.strokeText(text, VIEW_W / 2, y);
    ctx.fillStyle = color;
    ctx.fillText(text, VIEW_W / 2, y);
    if (sub) {
      ctx.font = `bold ${Math.round(size * 0.32)}px ${FONT}`;
      ctx.strokeText(sub, VIEW_W / 2, y + size * 0.75);
      ctx.fillStyle = '#ffffff';
      ctx.fillText(sub, VIEW_W / 2, y + size * 0.75);
    }
    ctx.restore();
  }

  // ---- screens -------------------------------------------------------------
  drawTitle(ctx, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(16, 6, 28, 0.45)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    ctx.textAlign = 'center';
    ctx.font = `bold 76px ${FONT}`;
    const glow = 0.6 + Math.sin(t * 0.05) * 0.25;
    ctx.shadowColor = '#ff7a3d';
    ctx.shadowBlur = 30 * glow;
    ctx.lineWidth = 10;
    ctx.strokeStyle = 'rgba(20,8,20,0.95)';
    ctx.strokeText('EMBER CLASH', VIEW_W / 2, 150);
    const grad = ctx.createLinearGradient(0, 110, 0, 190);
    grad.addColorStop(0, '#ffd76a');
    grad.addColorStop(0.5, '#ff9a2e');
    grad.addColorStop(1, '#e8542f');
    ctx.fillStyle = grad;
    ctx.fillText('EMBER CLASH', VIEW_W / 2, 150);
    ctx.shadowBlur = 0;
    ctx.font = `bold 22px ${FONT}`;
    ctx.lineWidth = 5;
    ctx.strokeText('A TWO-PLAYER FIGHTING GAME', VIEW_W / 2, 198);
    ctx.fillStyle = '#ffffff';
    ctx.fillText('A TWO-PLAYER FIGHTING GAME', VIEW_W / 2, 198);
    // Versus line-up.
    ctx.font = `bold 30px ${FONT}`;
    ctx.fillStyle = '#ffb08a';
    ctx.strokeText('BARA', 330, 258);
    ctx.fillText('BARA', 330, 258);
    ctx.fillStyle = '#ffc53d';
    ctx.font = `bold 40px ${FONT}`;
    ctx.strokeText('VS', VIEW_W / 2, 258);
    ctx.fillText('VS', VIEW_W / 2, 258);
    ctx.fillStyle = '#9db8ff';
    ctx.font = `bold 30px ${FONT}`;
    ctx.strokeText('NILA', 630, 258);
    ctx.fillText('NILA', 630, 258);
    ctx.font = `16px ${FONT}`;
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText('Ember Fox — quick up close', 330, 284);
    ctx.fillText('Tide Heron — long reach', 630, 284);
    // Controls.
    ctx.font = `bold 16px ${FONT}`;
    ctx.fillStyle = '#ffffff';
    ctx.fillText('P1 — A / D move · W jump · S block · F jab · G heavy · H uppercut', VIEW_W / 2, 340);
    ctx.fillText('P2 — ← / → move · ↑ jump · ↓ block · K jab · L heavy · O uppercut', VIEW_W / 2, 366);
    ctx.font = `15px ${FONT}`;
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText('First to win 2 rounds takes the match · M mute · P pause', VIEW_W / 2, 396);
    if (Math.floor(t / 30) % 2 === 0) {
      ctx.font = `bold 24px ${FONT}`;
      ctx.fillStyle = '#ffc53d';
      ctx.fillText('— PRESS ENTER TO FIGHT —', VIEW_W / 2, 448);
    }
    ctx.restore();
  }

  drawWinner(ctx, winner, t) {
    ctx.save();
    ctx.fillStyle = 'rgba(16, 6, 28, 0.55)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    this.drawCenterText(ctx, `${winner.def.name} WINS!`, 175, 64, winner.def.trim, winner.def.title);
    ctx.font = `18px ${FONT}`;
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe9c9';
    ctx.fillText('Best of 3 — the dojo bows to the victor.', VIEW_W / 2, 280);
    if (Math.floor(t / 30) % 2 === 0) {
      ctx.font = `bold 22px ${FONT}`;
      ctx.fillStyle = '#ffc53d';
      ctx.fillText('— PRESS ENTER FOR A REMATCH —', VIEW_W / 2, 335);
    }
    ctx.restore();
  }

  drawPause(ctx) {
    ctx.save();
    ctx.fillStyle = 'rgba(16, 6, 28, 0.6)';
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
    this.drawCenterText(ctx, 'PAUSED', 240, 56, '#ffffff', 'Press P to resume');
    ctx.restore();
  }
}
