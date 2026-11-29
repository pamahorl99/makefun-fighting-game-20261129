// Rendering: the forge arena and the two fighters, all drawn as vector
// shapes — no image assets. Kael is slim with a trailing scarf and ember
// hair; Orin is broad with stone pauldrons and a crest. Poses are computed
// from the fighter's state, so every move reads at a glance.

import { VIEW_W, VIEW_H, GROUND_Y } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function limb(ctx, x1, y1, x2, y2, w, color) {
  ctx.strokeStyle = color;
  ctx.lineWidth = w;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

export function drawStage(ctx, t) {
  // Dusk sky.
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y);
  sky.addColorStop(0, '#160f2e');
  sky.addColorStop(0.45, '#3a1a33');
  sky.addColorStop(0.75, '#7a2f1d');
  sky.addColorStop(1, '#b45a24');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, VIEW_W, GROUND_Y + 2);

  // Low ember sun.
  const sunX = 640, sunY = 430, sunR = 92;
  const glow = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 260);
  glow.addColorStop(0, 'rgba(255,150,60,0.55)');
  glow.addColorStop(0.5, 'rgba(255,110,40,0.18)');
  glow.addColorStop(1, 'rgba(255,110,40,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 280, sunY - 280, 560, 560);
  ctx.fillStyle = '#ffcf7d';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ff9a3d';
  ctx.beginPath();
  ctx.arc(sunX, sunY, sunR - 16, 0, Math.PI * 2);
  ctx.fill();

  // Distant ruined pillars and a forge chimney, in silhouette.
  ctx.fillStyle = '#241428';
  const pillars = [
    [60, 300, 46, 300], [170, 350, 34, 250], [1050, 320, 40, 280],
    [1140, 360, 52, 240], [940, 380, 30, 220],
  ];
  for (const [x, y, w, h] of pillars) {
    ctx.fillRect(x, y, w, GROUND_Y - y);
    ctx.fillRect(x - 6, y - 14, w + 12, 16); // broken capital
  }
  // Chimney with drifting smoke.
  ctx.fillRect(880, 300, 44, GROUND_Y - 300);
  ctx.fillRect(872, 288, 60, 14);
  for (let i = 0; i < 4; i++) {
    const p = ((t * 0.4 + i * 40) % 160) / 160;
    ctx.globalAlpha = 0.22 * (1 - p);
    ctx.beginPath();
    ctx.arc(902 + Math.sin(p * 9 + i) * 14, 280 - p * 130, 10 + p * 22, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  // A huge broken anvil silhouette on the left.
  ctx.fillStyle = '#1d1020';
  ctx.beginPath();
  ctx.moveTo(150, GROUND_Y);
  ctx.lineTo(150, 520);
  ctx.lineTo(210, 520);
  ctx.lineTo(230, 560);
  ctx.lineTo(300, 560);
  ctx.lineTo(320, 520);
  ctx.lineTo(360, 520);
  ctx.lineTo(360, GROUND_Y);
  ctx.closePath();
  ctx.fill();

  // Ground: dark stone slabs with a warm fighting strip.
  const ground = ctx.createLinearGradient(0, GROUND_Y, 0, VIEW_H);
  ground.addColorStop(0, '#4a3428');
  ground.addColorStop(0.12, '#33241d');
  ground.addColorStop(1, '#1a1210');
  ctx.fillStyle = ground;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);
  ctx.fillStyle = 'rgba(255,140,60,0.10)';
  ctx.fillRect(0, GROUND_Y, VIEW_W, 6);
  // Slab seams.
  ctx.strokeStyle = 'rgba(0,0,0,0.35)';
  ctx.lineWidth = 2;
  for (let x = 40; x < VIEW_W; x += 130) {
    ctx.beginPath();
    ctx.moveTo(x, GROUND_Y + 8);
    ctx.lineTo(x - 26, VIEW_H);
    ctx.stroke();
  }
  ctx.beginPath();
  ctx.moveTo(0, 668);
  ctx.lineTo(VIEW_W, 668);
  ctx.stroke();
  // Warm bounce light under the fighters.
  const bounce = ctx.createRadialGradient(640, GROUND_Y, 20, 640, GROUND_Y, 520);
  bounce.addColorStop(0, 'rgba(255,130,50,0.14)');
  bounce.addColorStop(1, 'rgba(255,130,50,0)');
  ctx.fillStyle = bounce;
  ctx.fillRect(0, GROUND_Y, VIEW_W, VIEW_H - GROUND_Y);

  // Vignette.
  const vig = ctx.createRadialGradient(640, 360, 300, 640, 360, 760);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,0,0,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
}

// Draw one fighter at its position. All poses face +x in local space; the
// caller flips with ctx.scale(facing, 1).
export function drawFighter(ctx, f, t) {
  const c = f.def.colors;
  const b = f.def.build;
  const flash = f.hitFlash > 0;
  const skin = flash ? '#ffffff' : c.skin;
  const cloth = flash ? '#ffffff' : c.cloth;
  const dark = flash ? '#ffe9c9' : c.dark;
  const accent = flash ? '#ffffff' : c.accent;
  const pants = flash ? '#ffffff' : c.pants;
  const boots = flash ? '#ffffff' : c.boots;

  ctx.save();
  ctx.translate(f.x, f.y);
  ctx.scale(f.facing, 1);

  const H = b.height;
  const bob = f.state === 'idle' ? Math.sin(t * 0.09 + f.side * 2) * 2 : 0;
  const crouchK = (f.state === 'crouch' || f.state === 'block' || f.state === 'blockstun') ? 0.62 : 1;
  const hipY = -H * 0.52 * crouchK + bob * 0.4;
  const shoulderY = -H * 0.86 * crouchK + bob;
  const headY = -H * 0.94 * crouchK + bob;
  const lean = f.state === 'hitstun' ? -0.28 : f.state === 'dash' ? 0.3 : f.state === 'walk' ? 0.08 : 0;

  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath();
  ctx.ellipse(0, 2, b.shoulder * 0.9, 7, 0, 0, Math.PI * 2);
  ctx.fill();

  if (f.state === 'ko') {
    drawKO(ctx, f, c, flash);
    ctx.restore();
    return;
  }

  // Legs.
  const step = f.state === 'walk' ? Math.sin(f.walkPhase) * 14 : 0;
  const legSpread = b.slim ? 13 : 18;
  if (f.state === 'jump') {
    limb(ctx, 0, hipY, -10, hipY + 34, 13, pants);
    limb(ctx, 0, hipY, 14, hipY + 26, 13, pants);
    limb(ctx, -10, hipY + 34, -16, hipY + 40, 10, boots);
    limb(ctx, 14, hipY + 26, 22, hipY + 30, 10, boots);
  } else if (f.state === 'crouch' || f.state === 'block') {
    limb(ctx, 0, hipY, -20, -4, 14, pants);
    limb(ctx, 0, hipY, 20, -4, 14, pants);
    limb(ctx, -20, -4, -30, 0, 10, boots);
    limb(ctx, 20, -4, 30, 0, 10, boots);
  } else if (f.state === 'attack' && (f.move === 'kick' || f.move === 'airKick')) {
    // Kicking leg extended, standing leg planted.
    limb(ctx, 0, hipY, -12, 0, 14, pants);
    limb(ctx, -12, 0, -20, 0, 10, boots);
    const reach = f.moveData ? f.moveData.range : 100;
    const kickY = f.move === 'airKick' ? hipY + 30 : hipY + 6;
    limb(ctx, 0, hipY, reach * 0.62, kickY, 14, pants);
    limb(ctx, reach * 0.62, kickY, reach * 0.72, kickY + 4, 11, boots);
  } else if (f.state === 'attack' && f.move === 'sweep') {
    limb(ctx, 0, hipY, -16, 0, 14, pants);
    limb(ctx, -16, 0, -26, 0, 10, boots);
    limb(ctx, 0, hipY, 66, -8, 13, pants);
    limb(ctx, 66, -8, 82, -6, 10, boots);
  } else {
    limb(ctx, 0, hipY, -legSpread + step, 0, 13, pants);
    limb(ctx, 0, hipY, legSpread - step, 0, 13, pants);
    limb(ctx, -legSpread + step, 0, -legSpread + step - 4, 0, 10, boots);
    limb(ctx, legSpread - step, 0, legSpread - step + 4, 0, 10, boots);
  }

  // Torso (leans with the pose).
  ctx.save();
  ctx.translate(0, (shoulderY + hipY) / 2);
  ctx.rotate(lean);
  ctx.fillStyle = cloth;
  rr(ctx, -b.shoulder / 2, -(shoulderY - hipY) / 2 - 4, b.shoulder, (shoulderY - hipY) + 8, 10);
  ctx.fill();
  // Belt / trim.
  ctx.fillStyle = flash ? '#ffffff' : c.trim;
  ctx.fillRect(-b.shoulder / 2 + 2, (shoulderY - hipY) / 2 - 8, b.shoulder - 4, 5);
  ctx.restore();

  // Head.
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(4 + lean * 20, headY, b.headR, 0, Math.PI * 2);
  ctx.fill();
  // Hair — swept-back ember spikes, the silhouette difference from Orin's crest.
  if (f.def.id === 'kael') {
    ctx.fillStyle = flash ? '#ffffff' : c.hair;
    ctx.beginPath();
    ctx.arc(0, headY - 2, b.headR + 1, Math.PI * 0.92, Math.PI * 1.98);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-12, headY - 12);
    ctx.lineTo(-25, headY - 18);
    ctx.lineTo(-14, headY - 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-6, headY - 16);
    ctx.lineTo(-13, headY - 29);
    ctx.lineTo(1, headY - 16);
    ctx.closePath();
    ctx.fill();
    // Scarf trailing behind, angled down and waving.
    const wave = Math.sin(t * 0.14 + f.side) * 4;
    ctx.fillStyle = flash ? '#ffffff' : c.accent;
    ctx.beginPath();
    ctx.moveTo(-4, headY + 4);
    ctx.lineTo(-30 - Math.abs(f.vx), headY + 8 + wave);
    ctx.lineTo(-28 - Math.abs(f.vx), headY + 16 + wave);
    ctx.lineTo(-2, headY + 14);
    ctx.closePath();
    ctx.fill();
  } else {
    // Stone pauldrons.
    ctx.fillStyle = flash ? '#ffffff' : c.dark;
    ctx.beginPath();
    ctx.arc(-b.shoulder / 2 + 4, shoulderY + 2, 15, 0, Math.PI * 2);
    ctx.arc(b.shoulder / 2 - 2, shoulderY + 2, 15, 0, Math.PI * 2);
    ctx.fill();
    // Crest.
    ctx.fillStyle = flash ? '#ffffff' : c.accent;
    ctx.beginPath();
    ctx.moveTo(-8, headY - b.headR + 2);
    ctx.lineTo(0, headY - b.headR - 16);
    ctx.lineTo(12, headY - b.headR + 2);
    ctx.closePath();
    ctx.fill();
  }

  // Arms — the part that sells each move.
  const armY = shoulderY + 6;
  const guardX = 16;
  if (f.state === 'attack' && f.move === 'punch') {
    const ext = f.moveData ? f.moveData.range * 0.72 : 50;
    limb(ctx, 0, armY, ext, armY - 4, 11, skin); // extended fist
    ctx.fillStyle = flash ? '#ffffff' : c.boots;
    ctx.beginPath();
    ctx.arc(ext, armY - 4, 9, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, 0, armY + 8, -8, armY + 20, 11, skin); // rear guard
  } else if (f.state === 'attack' && f.move === 'special') {
    // Both hands forward, charging the projectile.
    limb(ctx, 0, armY, 34, armY - 2, 11, skin);
    limb(ctx, 0, armY + 10, 30, armY + 12, 11, skin);
    const pulse = 10 + Math.sin(t * 0.5) * 4;
    ctx.fillStyle = f.def.special.color;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(44, armY + 4, pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (f.state === 'block' || f.state === 'blockstun') {
    // Forearms crossed in front — the block reads.
    limb(ctx, 0, armY, 22, armY - 16, 12, skin);
    limb(ctx, 0, armY + 10, 22, armY - 4, 12, skin);
    ctx.strokeStyle = flash ? '#ffffff' : c.accent;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(24, armY - 18);
    ctx.lineTo(24, armY + 2);
    ctx.stroke();
  } else if (f.state === 'hitstun') {
    limb(ctx, 0, armY, -18, armY - 22, 11, skin);
    limb(ctx, 0, armY + 8, -14, armY + 26, 11, skin);
  } else if (f.state === 'win') {
    limb(ctx, 0, armY, 26, armY - 44, 11, skin); // raised fist
    ctx.fillStyle = flash ? '#ffffff' : c.boots;
    ctx.beginPath();
    ctx.arc(26, armY - 46, 9, 0, Math.PI * 2);
    ctx.fill();
    limb(ctx, 0, armY + 8, -14, armY + 22, 11, skin);
  } else if (f.state === 'crouch') {
    limb(ctx, 0, armY, 14, armY + 6, 11, skin);
    limb(ctx, 0, armY + 8, -10, armY + 14, 11, skin);
  } else {
    // Guard: fists up, elbows in.
    const sway = Math.sin(t * 0.09 + f.side * 2) * 2;
    limb(ctx, 0, armY, guardX + 6, armY - 14 + sway, 11, skin);
    limb(ctx, 0, armY + 10, guardX - 2, armY - 2 + sway, 11, skin);
    ctx.fillStyle = flash ? '#ffffff' : c.boots;
    ctx.beginPath();
    ctx.arc(guardX + 6, armY - 14 + sway, 8, 0, Math.PI * 2);
    ctx.arc(guardX - 2, armY - 2 + sway, 8, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawKO(ctx, f, c, flash) {
  // Lying flat on the ground, stars circling.
  const skin = flash ? '#ffffff' : c.skin;
  const cloth = flash ? '#ffffff' : c.cloth;
  const pants = flash ? '#ffffff' : c.pants;
  ctx.save();
  ctx.translate(0, -14);
  ctx.rotate(f.facing === 1 ? 0.04 : -0.04);
  ctx.fillStyle = pants;
  rr(ctx, -70, -12, 70, 22, 9);
  ctx.fill();
  ctx.fillStyle = cloth;
  rr(ctx, -6, -16, 62, 30, 10);
  ctx.fill();
  ctx.fillStyle = skin;
  ctx.beginPath();
  ctx.arc(64, -4, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = flash ? '#ffffff' : c.hair;
  ctx.beginPath();
  ctx.arc(64, -12, 12, Math.PI, Math.PI * 2);
  ctx.fill();
  // Dizzy stars.
  ctx.fillStyle = '#ffd166';
  for (let i = 0; i < 3; i++) {
    const a = i * 2.1 + 0.6;
    const sx = 64 + Math.cos(a) * 26;
    const sy = -34 + Math.sin(a) * 8;
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate(a);
    ctx.fillRect(-4, -1.5, 8, 3);
    ctx.fillRect(-1.5, -4, 3, 8);
    ctx.restore();
  }
  ctx.restore();
}

export function drawProjectile(ctx, p, t) {
  ctx.save();
  ctx.translate(p.x, p.y);
  const flicker = 0.75 + Math.sin(t * 0.6) * 0.25;
  ctx.globalAlpha = flicker;
  const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, p.size);
  grad.addColorStop(0, '#fff7d6');
  grad.addColorStop(0.4, p.color);
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, p.size, 0, Math.PI * 2);
  ctx.fill();
  // Trail.
  ctx.globalAlpha = flicker * 0.5;
  ctx.fillStyle = p.color;
  ctx.beginPath();
  ctx.ellipse(-p.vx * 2.4, 0, p.size * 1.6, p.size * 0.45, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}
