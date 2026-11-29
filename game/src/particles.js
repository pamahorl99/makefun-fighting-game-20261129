// Particles: hit sparks, dust, drifting embers, shockwave rings and floating
// damage numbers. Everything is drawn as vector shapes; no image assets.

export class Particles {
  constructor() {
    this.list = [];
    this.texts = [];
  }

  clear() {
    this.list.length = 0;
    this.texts.length = 0;
  }

  // A hit spark: a starburst of fast shards plus a flash ring.
  burst(x, y, color, power = 1) {
    const n = Math.round(14 * power);
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2 + Math.random() * 0.5;
      const sp = (2 + Math.random() * 6) * power;
      this.list.push({
        type: 'shard', x, y,
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 1,
        life: 0, max: 14 + Math.random() * 10,
        size: 2 + Math.random() * 3.5, color,
      });
    }
    this.list.push({ type: 'flash', x, y, vx: 0, vy: 0, life: 0, max: 6, size: 10 + 14 * power, color: '#fff7d6' });
    this.list.push({ type: 'ring', x, y, vx: 0, vy: 0, life: 0, max: 12, size: 8, color });
  }

  dust(x, y, n = 6, color = '#8a7a68') {
    for (let i = 0; i < n; i++) {
      this.list.push({
        type: 'dust', x: x + (Math.random() - 0.5) * 30, y: y - Math.random() * 4,
        vx: (Math.random() - 0.5) * 2.4, vy: -0.4 - Math.random() * 1.2,
        life: 0, max: 22 + Math.random() * 14,
        size: 3 + Math.random() * 5, color,
      });
    }
  }

  // Ambient embers that drift up from the forge floor, for atmosphere.
  ember(x, y) {
    this.list.push({
      type: 'ember', x, y,
      vx: (Math.random() - 0.5) * 0.4, vy: -0.6 - Math.random() * 1.1,
      life: 0, max: 120 + Math.random() * 120,
      size: 1.5 + Math.random() * 2.5,
      color: Math.random() < 0.5 ? '#ff8c2a' : '#ffc46b',
    });
  }

  // A big KO explosion: shards, a flash and an expanding ring.
  explosion(x, y) {
    this.burst(x, y, '#ffb347', 2.2);
    this.burst(x, y, '#ff5a1f', 1.6);
    this.list.push({ type: 'ring', x, y, vx: 0, vy: 0, life: 0, max: 26, size: 12, color: '#fff7d6' });
  }

  damageNumber(x, y, text, color = '#ffffff') {
    this.texts.push({ x, y, text, color, life: 0, max: 40 });
  }

  update() {
    for (const p of this.list) {
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      if (p.type === 'shard') { p.vy += 0.25; p.vx *= 0.96; }
      if (p.type === 'dust') { p.vy -= 0.02; p.vx *= 0.97; }
      if (p.type === 'ember') { p.x += Math.sin((p.life + p.y) * 0.05) * 0.3; }
    }
    this.list = this.list.filter((p) => p.life < p.max);
    for (const t of this.texts) { t.life++; t.y -= 1.1; }
    this.texts = this.texts.filter((t) => t.life < t.max);
  }

  draw(ctx) {
    for (const p of this.list) {
      const k = 1 - p.life / p.max;
      if (p.type === 'shard') {
        ctx.save();
        ctx.globalAlpha = k;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.life * 0.4);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.size, -p.size * 0.28, p.size * 2, p.size * 0.56);
        ctx.restore();
      } else if (p.type === 'flash') {
        ctx.save();
        ctx.globalAlpha = k * 0.9;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (0.5 + (1 - k) * 0.6), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'ring') {
        ctx.save();
        ctx.globalAlpha = k * 0.8;
        ctx.strokeStyle = p.color;
        ctx.lineWidth = 3 * k + 1;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size + (1 - k) * 90, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      } else if (p.type === 'dust') {
        ctx.save();
        ctx.globalAlpha = k * 0.5;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size * (1 + (1 - k)), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (p.type === 'ember') {
        ctx.save();
        ctx.globalAlpha = Math.min(1, k * 2) * 0.85;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    }
    for (const t of this.texts) {
      const k = 1 - t.life / t.max;
      ctx.save();
      ctx.globalAlpha = Math.min(1, k * 2.5);
      ctx.font = 'bold 26px "Trebuchet MS", sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(0,0,0,0.7)';
      ctx.strokeText(t.text, t.x, t.y);
      ctx.fillStyle = t.color;
      ctx.fillText(t.text, t.x, t.y);
      ctx.restore();
    }
  }
}
