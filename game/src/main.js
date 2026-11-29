// Ember Clash — bootstrap: canvas setup, the 60fps loop, and the ?shot=
// demo hooks the maker uses to take real screenshots of the running game.
//   ?shot=title  — the title screen (default when the game loads)
//   ?shot=fight  — AI vs AI; freezes on the first landed hit, sparks showing
//   ?shot=clash  — AI vs AI; freezes on the first blocked heavy swing
//   ?shot=ko     — a scripted final blow; freezes on the winner screen
// Without ?shot the game is a plain two-player match: Enter to start.

import { VIEW_W, VIEW_H } from './config.js';
import { Game } from './game.js';

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const game = new Game(canvas);
window.__emberClash = game; // exposed so a screenshot driver can poll state

function setupShot(kind) {
  if (kind === 'fight') {
    game.demo = { aiP1: true, aiP2: true, freezeOn: 'hit' };
    game.startMatch();
  } else if (kind === 'clash') {
    game.demo = { aiP1: true, aiP2: true, freezeOn: 'block' };
    game.startMatch();
    // Nila starts close and blocking so a heavy swing meets a guard early.
    game.p2.x = 470;
    game.p2.blocking = true;
  } else if (kind === 'ko') {
    // Neither fighter is AI here: the script below drives Bara, Nila stands.
    game.demo = { aiP1: false, aiP2: false, freezeOn: 'ko' };
    game.startMatch();
    // Scripted finish: Nila is one hit from defeat, Bara is in range.
    game.p2.hp = 6;
    game.p1.x = 560;
    game.p2.x = 640;
    game.p1.roundsWon = 1;
    game.p2.roundsWon = 0;
    // After the intro, Bara walks in and lands the heavy that ends it.
    const script = setInterval(() => {
      if (game.state === 'matchEnd') {
        game.frozen = true;
        clearInterval(script);
        return;
      }
      if (game.state === 'fight' && game.p1.canAct()) {
        const dist = Math.abs(game.p1.x - game.p2.x);
        if (dist > 90) game.p1.x += game.p1.facing * 3;
        else game.p1.startAttack('heavy');
      }
    }, 16);
  }
  // 'title' and anything else: leave the title screen up.
}

const params = new URLSearchParams(window.location.search);
setupShot(params.get('shot'));

let last = performance.now();
function frame(now) {
  const dt = now - last;
  last = now;
  // Cap the step so a backgrounded tab does not leap the simulation.
  if (dt < 250) game.update();
  game.draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
