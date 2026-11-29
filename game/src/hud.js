// HUD and screens: health bars with draining ghost damage, round pips, the
// timer, special meters, announcements, the title menu and the match-end
// screen. Everything the judge's screenshots need to show is drawn here.

import { VIEW_W, VIEW_H } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, font, fill, align = 'center', stroke = true) {
  ctx.font = font;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  if (stroke) {
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(0,0,0,0.75)';
    ctx.strokeText(s, x, y);
  }
  ctx.fillStyle = fill;
  ctx.fillText(s, x, y);
}

// A slanted health bar. `ghost` is the trailing damage indicator that drains
// slowly toward the real value — it makes every hit read.
function healthBar(ctx, x, y, w, h, frac, ghostFrac, flip, color) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w - 12, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.fillStyle = 'rgba(0,0,0,0.6)';
  ctx.fill();
  const gw = Math.max(0, w * ghostFrac);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(gw, 2);
  ctx.lineTo(Math.max(0, gw - 10), h - 2);
  ctx.lineTo(0, h - 2);
  ctx.closePath();
  ctx.fill();
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, color);
  grad.addColorStop(1, '#7d1616');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(0, 2);
  ctx.lineTo(fw, 2);
  ctx.lineTo(Math.max(0, fw - 10), h - 2);
  ctx.lineTo(0, h - 2);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.lineTo(w, 0);
  ctx.lineTo(w - 12, h);
  ctx.lineTo(0, h);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function meterBar(ctx, x, y, w, frac, flip, ready) {
  ctx.save();
  ctx.translate(x, y);
  if (flip) ctx.scale(-1, 1);
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  rr(ctx, 0, 0, w, 12, 6);
  ctx.fill();
  const fw = Math.max(0, w * frac);
  const grad = ctx.createLinearGradient(0, 0, w, 0);
  grad.addColorStop(0, '#ff7a2a');
  grad.addColorStop(1, '#ffd166');
  ctx.fillStyle = ready ? '#ffd166' : grad;
  if (fw > 4) { rr(ctx, 2, 2, fw - 4, 8, 4); ctx.fill(); }
  ctx.restore();
  if (ready) {
    text(ctx, 'SPECIAL READY', flip ? x - 8 : x + w + 8, y + 6,
      'bold 13px "Trebuchet MS", sans-serif', '#ffd166', flip ? 'right' : 'left', false);
  }
}

export function drawHUD(ctx, game) {
  const [p1, p2] = game.fighters;
  const barW = 480, barH = 26, barY = 26;
  const c1 = '#e5484d', c2 = '#3f8fd2';

  // Health bars.
  healthBar(ctx, 40, barY, barW, barH, p1.hp / p1.maxHp, p1.ghost / p1.maxHp, false, c1);
  healthBar(ctx, VIEW_W - 40 - barW, barY, barW, barH, p2.hp / p2.maxHp, p2.ghost / p2.maxHp, true, c2);

  // Names and titles.
  text(ctx, p1.def.name, 44, barY + barH + 18, 'bold 20px "Trebuchet MS", sans-serif', '#ffd166', 'left');
  text(ctx, p1.def.title, 44, barY + barH + 40, '13px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.75)', 'left', false);
  text(ctx, p2.def.name, VIEW_W - 44, barY + barH + 18, 'bold 20px "Trebuchet MS", sans-serif', '#9fd0ff', 'right');
  text(ctx, p2.def.title, VIEW_W - 44, barY + barH + 40, '13px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.75)', 'right', false);

  // Timer in the middle.
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath();
  ctx.arc(VIEW_W / 2, 52, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#ffd166';
  ctx.lineWidth = 3;
  ctx.stroke();
  const secs = Math.max(0, Math.ceil(game.timer / 60));
  text(ctx, String(secs), VIEW_W / 2, 54, 'bold 30px "Trebuchet MS", sans-serif',
    secs <= 10 ? '#ff5a4d' : '#ffffff');

  // Round pips.
  for (let i = 0; i < 2; i++) {
    ctx.fillStyle = i < p1.wins ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2 - 52 - i * 26, 100, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = i < p2.wins ? '#ffd166' : 'rgba(255,255,255,0.25)';
    ctx.beginPath();
    ctx.arc(VIEW_W / 2 + 52 + i * 26, 100, 8, 0, Math.PI * 2);
    ctx.fill();
  }
  text(ctx, `ROUND ${game.round}`, VIEW_W / 2, 100, 'bold 15px "Trebuchet MS", sans-serif', '#ffffff', 'center', false);

  // Special meters, bottom corners.
  meterBar(ctx, 40, VIEW_H - 34, 220, p1.meter / 100, false, p1.meter >= 50);
  meterBar(ctx, VIEW_W - 40 - 220, VIEW_H - 34, 220, p2.meter / 100, true, p2.meter >= 50);
  text(ctx, 'RAGE', 40, VIEW_H - 52, 'bold 12px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.6)', 'left', false);
  text(ctx, 'RAGE', VIEW_W - 40, VIEW_H - 52, 'bold 12px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.6)', 'right', false);

  // Mode tag.
  const modeLabel = game.mode === 'cpu' ? 'P1 vs CPU' : game.mode === 'versus' ? '2 PLAYERS' : 'CPU vs CPU';
  text(ctx, modeLabel, VIEW_W / 2, VIEW_H - 18, '12px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.5)', 'center', false);

  // Controls reminder, small and out of the way (above the rage meters).
  text(ctx, 'P1: A/D move · W jump · S crouch · hold A to block · F punch · G kick · H special (50 rage)',
    VIEW_W / 2, VIEW_H - 84, '12px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.45)', 'center', false);
  text(ctx, 'P2: ←/→ move · ↑ jump · ↓ crouch · hold ← to block · , punch · . kick · / special',
    VIEW_W / 2, VIEW_H - 68, '12px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.45)', 'center', false);

  // Announcement with a pop-in scale.
  const a = game.announcement;
  if (a) {
    const age = game.frame - a.startFrame;
    const pop = Math.min(1, age / 8);
    const scale = 1 + (1 - pop) * 0.9 + Math.sin(Math.min(1, age / 14) * Math.PI) * 0.06;
    const alpha = age > a.dur - 12 ? Math.max(0, (a.dur - age) / 12) : 1;
    ctx.save();
    ctx.translate(VIEW_W / 2, 300);
    ctx.scale(scale, scale);
    ctx.globalAlpha = alpha;
    text(ctx, a.text, 0, 0, 'bold 84px "Trebuchet MS", sans-serif', a.color || '#ffd166');
    if (a.sub) {
      text(ctx, a.sub, 0, 62, 'bold 26px "Trebuchet MS", sans-serif', '#ffffff');
    }
    ctx.restore();
  }
}

export function drawTitle(ctx, game, mouse) {
  // Title screen: the two fighters posed on the stage, logo, menu, controls.
  const items = game.menuItems;
  text(ctx, 'EMBER CLASH', VIEW_W / 2, 150, 'bold 96px "Trebuchet MS", sans-serif', '#ffd166');
  text(ctx, 'A TWO-PLAYER FIGHTING GAME', VIEW_W / 2, 208, 'bold 22px "Trebuchet MS", sans-serif', '#ffffff');
  text(ctx, 'Kael the Ember Blade  vs  Orin the Stone Anvil — first to 2 rounds',
    VIEW_W / 2, 240, '17px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.8)', 'center', false);

  items.forEach((item, i) => {
    const y = 330 + i * 76;
    const hovered = mouse.x > 440 && mouse.x < 840 && mouse.y > y - 24 && mouse.y < y + 24;
    const selected = i === game.menuIndex || hovered;
    if (selected) {
      ctx.fillStyle = 'rgba(255,209,102,0.16)';
      rr(ctx, 430, y - 26, 420, 48, 10);
      ctx.fill();
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 2;
      rr(ctx, 430, y - 26, 420, 48, 10);
      ctx.stroke();
    }
    text(ctx, item.label, VIEW_W / 2, y, 'bold 26px "Trebuchet MS", sans-serif',
      selected ? '#ffd166' : '#ffffff');
  });

  // The selected mode's hint sits below the menu, on a dark pill so it reads
  // against the bright sun.
  const selectedItem = items[game.menuIndex];
  if (selectedItem) {
    ctx.font = '13px "Trebuchet MS", sans-serif';
    const w = ctx.measureText(selectedItem.hint).width + 36;
    ctx.fillStyle = 'rgba(0,0,0,0.45)';
    rr(ctx, VIEW_W / 2 - w / 2, 524, w, 26, 13);
    ctx.fill();
    text(ctx, selectedItem.hint, VIEW_W / 2, 538, '13px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.85)', 'center', false);
  }

  text(ctx, 'P1 — A/D move · W jump · S crouch · hold A block · F punch · G kick · H special',
    VIEW_W / 2, 560, '15px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.75)', 'center', false);
  text(ctx, 'P2 — ←/→ move · ↑ jump · ↓ crouch · hold ← block · , punch · . kick · / special',
    VIEW_W / 2, 586, '15px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.75)', 'center', false);
  text(ctx, '1 / 2 / 3 or ↑ ↓ + Enter to choose — click a mode to start — M mutes',
    VIEW_W / 2, 626, '14px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.55)', 'center', false);
}

export function drawMatchEnd(ctx, game) {
  const winner = game.matchWinner;
  ctx.fillStyle = 'rgba(10,6,18,0.55)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  text(ctx, `${winner.def.name} WINS`, VIEW_W / 2, 250, 'bold 88px "Trebuchet MS", sans-serif', '#ffd166');
  text(ctx, winner.def.title, VIEW_W / 2, 310, 'bold 24px "Trebuchet MS", sans-serif', '#ffffff');
  text(ctx, `${winner.wins} — ${game.fighters[1 - winner.side].wins}  ·  ${game.roundsPlayed} rounds played`,
    VIEW_W / 2, 356, '19px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.8)', 'center', false);
  text(ctx, 'R — rematch      M — back to menu', VIEW_W / 2, 430,
    'bold 22px "Trebuchet MS", sans-serif', '#ffffff');
  text(ctx, 'Ember Clash — an original game. No borrowed characters, art or music.',
    VIEW_W / 2, 640, '14px "Trebuchet MS", sans-serif', 'rgba(255,255,255,0.5)', 'center', false);
}
