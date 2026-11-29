// Bootstrap: canvas setup, the fixed-timestep game loop, menu navigation,
// per-player pads (keyboard or CPU), screen shake, and screenshot staging
// (?shot=title|fight|special|ko poses one deterministic frame, then freezes).

import { Game } from './game.js';
import { drawStage, drawFighter, drawProjectile } from './render.js';
import { drawHUD, drawTitle, drawMatchEnd } from './hud.js';
import { initInput, makePad, setFrame, endFrame, keyPressed, anyKeyPressed, getMouse } from './input.js';
import { KEYS, VIEW_W, VIEW_H } from './config.js';
import { ensureAudio, toggleMute, startMusic } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW_W;
canvas.height = VIEW_H;

const game = new Game();
window.__game = game; // handy for debugging in the console

initInput(canvas);

const pad1 = makePad(KEYS.p1);
const pad2 = makePad(KEYS.p2);

const params = new URLSearchParams(location.search);
const shot = params.get('shot');
if (shot) {
  // Screenshots are exactly the canvas: hide the page hint below it.
  const hint = document.getElementById('hint');
  if (hint) hint.style.display = 'none';
  game.stageShot(shot);
} else {
  game.startMatch('cpu'); // attract mode runs behind the title until a mode is picked
  game.phase = 'title';
}

function resize() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', resize);
resize();

// Menu navigation: number keys, arrows + Enter, or clicking an item.
function handleMenu() {
  const mouse = getMouse();
  let hovered = -1;
  for (let i = 0; i < game.menuItems.length; i++) {
    const y = 330 + i * 76;
    if (mouse.x > 430 && mouse.x < 850 && mouse.y > y - 26 && mouse.y < y + 26) hovered = i;
  }
  if (hovered >= 0) {
    game.menuIndex = hovered;
    if (mouse.clicked) {
      pickMode(game.menuItems[hovered].id);
      return;
    }
  }
  if (keyPressed('Digit1')) pickMode('cpu');
  else if (keyPressed('Digit2')) pickMode('versus');
  else if (keyPressed('Digit3')) pickMode('demo');
  else if (keyPressed('ArrowUp')) game.menuIndex = (game.menuIndex + game.menuItems.length - 1) % game.menuItems.length;
  else if (keyPressed('ArrowDown')) game.menuIndex = (game.menuIndex + 1) % game.menuItems.length;
  else if (keyPressed('Enter') || keyPressed('Space')) pickMode(game.menuItems[game.menuIndex].id);
}

function pickMode(mode) {
  ensureAudio();
  startMusic();
  game.startMatch(mode);
}

function handleMatchEnd() {
  if (keyPressed('KeyR')) {
    game.startMatch(game.mode);
  } else if (keyPressed('KeyM') || keyPressed('Escape')) {
    game.phase = 'title';
    game.menuIndex = 0;
    game.fighters[0].reset(1);
    game.fighters[1].reset(1);
  }
}

function tick() {
  setFrame(game.frame);
  if (!game.frozen) {
    if (keyPressed('KeyM')) {
      // Mute is global; on the match-end screen M returns to the menu instead.
      if (game.phase === 'matchEnd') handleMatchEnd();
      else toggleMute();
    }
    if (game.phase === 'title') {
      handleMenu();
      if (anyKeyPressed()) ensureAudio();
    } else if (game.phase === 'matchEnd') {
      handleMatchEnd();
    }
    // Build this frame's pads: AI where a CPU plays, keyboard otherwise.
    const pads = [null, null];
    for (let i = 0; i < 2; i++) {
      if (game.ai[i]) pads[i] = game.ai[i].padFor(game.fighters[i], game.fighters[1 - i], game.frame);
      else pads[i] = i === 0 ? pad1 : pad2;
    }
    game.update(pads);
  }
  render();
  endFrame();
}

function render() {
  ctx.save();
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  if (game.shake > 0.5) {
    const s = game.shake;
    ctx.translate((Math.random() - 0.5) * s, (Math.random() - 0.5) * s);
  }
  drawStage(ctx, game.frame);
  for (const f of game.fighters) drawFighter(ctx, f, game.frame);
  for (const p of game.projectiles) drawProjectile(ctx, p, game.frame);
  game.particles.draw(ctx);
  ctx.restore();

  if (game.phase === 'title') {
    drawTitle(ctx, game, getMouse());
  } else if (game.phase === 'matchEnd') {
    drawMatchEnd(ctx, game);
  } else {
    drawHUD(ctx, game);
  }
}

// Fixed timestep: the game always advances at 60 Hz, however fast the
// display refreshes, so fights play identically on every machine.
let last = performance.now();
let acc = 0;
function loop(now) {
  const dt = Math.min(100, now - last);
  last = now;
  acc += dt;
  let steps = 0;
  while (acc >= 1000 / 60 && steps < 5) {
    tick();
    acc -= 1000 / 60;
    steps++;
  }
  if (steps === 5) acc = 0; // drop backlog rather than spiral
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);
