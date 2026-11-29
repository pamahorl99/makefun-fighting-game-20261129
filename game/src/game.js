// Game: the match itself. Phases (title → intro → fight → round end → match
// end), hit resolution between attack boxes and body boxes, projectiles,
// hitstop and screen shake, the round timer, and the staged states the
// screenshots are taken from.

import { Fighter } from './fighter.js';
import { Particles } from './particles.js';
import { AIController } from './ai.js';
import { FIGHTERS, ROUND_TIME, ROUNDS_TO_WIN, MENU_ITEMS, VIEW_W, VIEW_H, GROUND_Y } from './config.js';
import { sfx, startMusic } from './audio.js';

function boxesOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export class Game {
  constructor() {
    this.fighters = [new Fighter(FIGHTERS.kael, 0), new Fighter(FIGHTERS.orin, 1)];
    this.particles = new Particles();
    this.sfx = sfx;
    this.phase = 'title';
    this.menuItems = MENU_ITEMS;
    this.menuIndex = 0;
    this.mode = 'cpu';
    this.ai = [null, new AIController(0.6)];
    this.demoAI = [new AIController(0.55), new AIController(0.55)];
    this.frame = 0;
    this.round = 1;
    this.roundsPlayed = 0;
    this.timer = ROUND_TIME * 60;
    this.announcement = null;
    this.hitstop = 0;
    this.shake = 0;
    this.projectiles = [];
    this.matchWinner = null;
    this.frozen = false; // screenshot staging: state is posed, updates stop
    this.inDemo = false; // true while the attract fight resolves hits
  }

  startMatch(mode) {
    this.mode = mode;
    this.fighters[0].wins = 0;
    this.fighters[1].wins = 0;
    this.round = 1;
    this.roundsPlayed = 0;
    this.matchWinner = null;
    this.projectiles = [];
    this.particles.clear();
    // P2 is CPU in 'cpu' mode, human in 'versus', CPU in 'demo' (both are).
    this.ai = [
      mode === 'demo' ? this.demoAI[0] : null,
      mode === 'versus' ? null : (mode === 'demo' ? this.demoAI[1] : new AIController(0.6)),
    ];
    this.startRound();
    startMusic();
  }

  startRound() {
    for (const f of this.fighters) f.reset(this.round);
    this.timer = ROUND_TIME * 60;
    this.projectiles = [];
    this.phase = 'intro';
    this.announce(`ROUND ${this.round}`, '', 70);
    this.introUntil = this.frame + 70;
    this.fightAt = this.frame + 90;
  }

  announce(text, sub, dur = 60, color = '#ffd166') {
    this.announcement = { text, sub, startFrame: this.frame, dur, color };
  }

  // ---- hit reactions: called from Fighter.takeHit, kept here so the game
  // owns particles, sound, shake and hitstop in one place.
  onHit(defender, attacker, move, dmg) {
    const box = defender.bodyBox();
    const hx = defender.x - attacker.facing * 10;
    const hy = box.y + box.h * 0.4;
    this.particles.burst(hx, hy, '#ffd166', move.damage >= 9 ? 1.5 : 1);
    this.particles.damageNumber(hx, hy - 30, `-${dmg}`, '#ffffff');
    this.hitstop = move.damage >= 9 ? 5 : 3; // heavy hits freeze the action
    this.shake = Math.max(this.shake, move.damage >= 9 ? 7 : 4);
    if (move.damage >= 9) this.sfx.kick();
    else this.sfx.punch();
  }

  onBlock(defender, attacker, move) {
    const hx = defender.x + defender.facing * (defender.width / 2);
    const hy = defender.y - defender.height * 0.65;
    this.particles.burst(hx, hy, '#9fd0ff', 0.6);
    this.particles.damageNumber(hx, hy - 26, 'BLOCK', '#9fd0ff');
    this.hitstop = 2;
    this.shake = Math.max(this.shake, 2);
    this.sfx.block();
  }

  onKO(loser, winner) {
    // During the title screen's attract fight a KO just resets the loser —
    // the demo never ends, and never leaves the title phase.
    if (this.inDemo) {
      this.particles.explosion(loser.x, loser.y - 80);
      loser.hp = loser.maxHp;
      if (loser.ghost !== undefined) loser.ghost = loser.hp;
      loser.setState('idle');
      loser.vx = 0;
      loser.vy = 0;
      loser.y = GROUND_Y;
      loser.onGround = true;
      return;
    }
    this.phase = 'roundEnd';
    this.roundsPlayed++;
    winner.wins += 1;
    this.particles.explosion(loser.x, loser.y - 80);
    this.shake = 14;
    this.hitstop = 10;
    this.sfx.ko();
    this.announce('K.O.!', `${winner.def.name} takes round ${this.round}`, 110, '#ff5a4d');
    this.roundEndAt = this.frame + 150;
    if (winner.wins >= ROUNDS_TO_WIN) {
      this.matchWinner = winner;
      winner.setState('win');
      this.sfx.roundWin();
    }
  }

  onTimeUp() {
    const [p1, p2] = this.fighters;
    this.phase = 'roundEnd';
    this.roundsPlayed++;
    let winner = null;
    if (p1.hp > p2.hp) winner = p1;
    else if (p2.hp > p1.hp) winner = p2;
    if (winner) {
      winner.wins += 1;
      const loser = winner === p1 ? p2 : p1;
      loser.setState('ko');
      this.announce('TIME UP', `${winner.def.name} takes round ${this.round} on health`, 110, '#ffd166');
      if (winner.wins >= ROUNDS_TO_WIN) {
        this.matchWinner = winner;
        winner.setState('win');
        this.sfx.roundWin();
      }
    } else {
      this.announce('DRAW', 'Neither fighter yields — round again', 110, '#ffffff');
    }
    this.sfx.bell();
    this.roundEndAt = this.frame + 150;
  }

  spawnProjectile(fighter) {
    const s = fighter.def.special;
    const y = fighter.y - fighter.def.build.height * 0.7;
    this.projectiles.push({
      x: fighter.x + fighter.facing * (fighter.width / 2 + 20),
      y,
      vx: fighter.facing * s.speed,
      vy: fighter.def.id === 'orin' ? -2.5 : 0,
      damage: s.damage,
      owner: fighter,
      size: s.size,
      color: s.color,
      life: 0,
    });
    this.particles.dust(fighter.x + fighter.facing * 40, fighter.y, 8, s.color);
  }

  // ---- per-frame update. `pads` are the two players' pads (keyboard or AI).
  update(pads) {
    this.frame++;
    // Ghost health drains toward real health, so damage stays visible.
    for (const f of this.fighters) {
      if (f.ghost === undefined) f.ghost = f.hp;
      if (f.ghost > f.hp) f.ghost = Math.max(f.hp, f.ghost - 0.6);
      else f.ghost = f.hp;
    }
    if (this.announcement && this.frame - this.announcement.startFrame > this.announcement.dur) {
      this.announcement = null;
    }
    if (this.shake > 0) this.shake *= 0.85;
    if (this.shake < 0.3) this.shake = 0;

    // Ambient embers drift up from the forge floor.
    if (this.frame % 9 === 0) {
      this.particles.ember(60 + Math.random() * (VIEW_W - 120), GROUND_Y + 4);
    }

    if (this.phase === 'title' || this.phase === 'matchEnd') {
      // Attract mode: the two CPU fighters spar behind the menu.
      if (this.phase === 'title') this.updateDemoFight();
      this.particles.update();
      return;
    }

    if (this.phase === 'intro') {
      if (this.frame >= this.fightAt) {
        this.phase = 'fight';
        this.announce('FIGHT!', '', 40, '#ffffff');
        this.sfx.bell();
      }
      this.particles.update();
      return;
    }

    if (this.phase === 'roundEnd') {
      this.particles.update();
      this.updateProjectiles();
      // Fighters settle (the loser stays down, the winner poses).
      for (const f of this.fighters) f.applyPhysics(this);
      if (this.frame >= this.roundEndAt) {
        if (this.matchWinner) {
          this.phase = 'matchEnd';
        } else {
          this.round++;
          this.startRound();
        }
      }
      return;
    }

    // Fight phase.
    if (this.hitstop > 0) {
      this.hitstop--;
      this.particles.update();
      return;
    }

    this.timer--;
    if (this.timer <= 0) {
      this.onTimeUp();
      return;
    }

    const [p1, p2] = this.fighters;
    p1.update(pads[0], p2, this, this.frame);
    p2.update(pads[1], p1, this, this.frame);
    this.resolveHits();
    this.updateProjectiles();
    this.separateBodies();
    this.particles.update();
  }

  // Demo fight behind the title screen: both fighters CPU-driven, no rounds.
  updateDemoFight() {
    const [p1, p2] = this.fighters;
    if (p1.state === 'ko' || p2.state === 'ko' || this.demoResetAt === undefined) {
      if (p1.state === 'ko' || p2.state === 'ko') {
        p1.reset(1);
        p2.reset(1);
      }
      this.demoResetAt = this.frame + 60 * 45;
    }
    if (this.frame > this.demoResetAt) {
      p1.reset(1);
      p2.reset(1);
      this.demoResetAt = this.frame + 60 * 45;
    }
    const pad1 = this.demoAI[0].padFor(p1, p2, this.frame);
    const pad2 = this.demoAI[1].padFor(p2, p1, this.frame);
    p1.update(pad1, p2, this, this.frame);
    p2.update(pad2, p1, this, this.frame);
    this.inDemo = true;
    this.resolveHits();
    this.updateProjectiles();
    this.inDemo = false;
    this.separateBodies();
    // Demo hits never end the fun: revive a KO'd fighter quietly.
    for (const f of this.fighters) {
      if (f.hp <= 0) {
        f.hp = f.maxHp;
        if (f.ghost !== undefined) f.ghost = f.hp;
        if (f.state === 'ko') f.setState('idle');
      }
    }
  }

  resolveHits() {
    const [p1, p2] = this.fighters;
    for (const [atk, def] of [[p1, p2], [p2, p1]]) {
      if (atk.state !== 'attack' || atk.hasHit || !atk.moveData) continue;
      const box = atk.attackBox();
      if (!box) continue;
      if (boxesOverlap(box, def.bodyBox())) {
        atk.hasHit = true;
        def.takeHit(atk.moveData, atk, this);
      }
    }
  }

  updateProjectiles() {
    for (const p of this.projectiles) {
      p.life++;
      p.x += p.vx;
      p.y += p.vy;
      if (p.vy !== 0) p.vy += 0.12; // Orin's boulder arcs
      if (p.life % 3 === 0) {
        this.particles.list.push({
          type: 'ember', x: p.x, y: p.y, vx: -p.vx * 0.05, vy: -0.3,
          life: 0, max: 20, size: 2, color: p.color,
        });
      }
    }
    // Projectile vs fighter.
    for (const p of this.projectiles) {
      const target = p.owner === this.fighters[0] ? this.fighters[1] : this.fighters[0];
      if (target.state === 'ko') continue;
      const tb = target.bodyBox();
      if (p.x > tb.x - 8 && p.x < tb.x + tb.w + 8 && p.y > tb.y - 8 && p.y < tb.y + tb.h + 8) {
        target.takeHit(
          { damage: p.damage, hitstun: 16, blockstun: 9, knockback: 5, height: 'mid', meter: 8 },
          p.owner, this,
        );
        this.particles.burst(p.x, p.y, p.color, 1.2);
        p.life = 9999;
      }
    }
    // Projectile vs projectile: they cancel in a spark.
    for (let i = 0; i < this.projectiles.length; i++) {
      for (let j = i + 1; j < this.projectiles.length; j++) {
        const a = this.projectiles[i];
        const b = this.projectiles[j];
        if (a.owner !== b.owner && Math.abs(a.x - b.x) < 40 && Math.abs(a.y - b.y) < 40) {
          this.particles.burst((a.x + b.x) / 2, (a.y + b.y) / 2, '#ffd166', 1.4);
          a.life = 9999;
          b.life = 9999;
        }
      }
    }
    this.projectiles = this.projectiles.filter(
      (p) => p.life < 240 && p.x > -60 && p.x < VIEW_W + 60,
    );
  }

  // Fighters cannot walk through each other; push them apart.
  separateBodies() {
    const [p1, p2] = this.fighters;
    const a = p1.bodyBox();
    const b = p2.bodyBox();
    if (!boxesOverlap(a, b)) return;
    const overlap = Math.min(a.x + a.w - b.x, b.x + b.w - a.x);
    if (overlap <= 0) return;
    const push = overlap / 2 + 0.5;
    const dir = p1.x < p2.x ? -1 : 1;
    p1.x += dir * push;
    p2.x -= dir * push;
  }

  // ---- screenshot staging: pose a deterministic, readable moment.
  // The caller freezes updates after staging, so the frame stays put.
  stageShot(name) {
    this.particles.clear();
    this.projectiles = [];
    const [p1, p2] = this.fighters;
    if (name === 'title') {
      this.phase = 'title';
      p1.reset(1);
      p2.reset(1);
      p1.x = 330; p2.x = 950; // clear of the centred menu
      p1.setState('idle');
      p2.setState('idle');
      this.frozen = true;
      return;
    }
    if (name === 'fight') {
      this.phase = 'fight';
      this.mode = 'versus';
      p1.reset(1);
      p2.reset(1);
      p1.x = 540; p2.x = 665;
      p1.facing = 1; p2.facing = -1;
      p1.hp = 82; p1.ghost = 88; p1.meter = 64;
      p2.hp = 61; p2.ghost = 74; p2.meter = 38;
      // Kael's kick is mid-swing, connecting: sparks already flying.
      p1.startAttack('kick');
      p1.stateFrame = 9; // first active frame
      p2.setState('hitstun');
      p2.stunFrames = 17;
      p2.hitFlash = 0; // flash already passed: the lean-back pose reads the hit
      p2.vx = 4;
      this.particles.burst(668, 470, '#ffd166', 1.6);
      this.particles.damageNumber(668, 430, '-9', '#ffffff');
      this.frozen = true;
      return;
    }
    if (name === 'special') {
      this.phase = 'fight';
      this.mode = 'versus';
      p1.reset(1);
      p2.reset(1);
      p1.x = 430; p2.x = 880;
      p1.facing = 1; p2.facing = -1;
      p1.hp = 90; p1.ghost = 90; p1.meter = 12;
      p2.hp = 78; p2.ghost = 78; p2.meter = 55;
      p1.startSpecial();
      p1.stateFrame = 12; // hands forward, projectile just launched
      p1.specialSpawned = true;
      this.projectiles.push({
        x: 560, y: p1.y - p1.def.build.height * 0.7, vx: 9, vy: 0,
        damage: 12, owner: p1, size: 26, color: '#ff7a2a', life: 0,
      });
      p2.setState('block');
      this.particles.dust(430, GROUND_Y, 8, '#ff7a2a');
      this.frozen = true;
      return;
    }
    if (name === 'ko') {
      this.phase = 'roundEnd';
      this.mode = 'cpu';
      p1.reset(1);
      p2.reset(1);
      p1.x = 520; p2.x = 760;
      p1.facing = 1; p2.facing = -1;
      p1.hp = 34; p1.ghost = 34; p1.meter = 70;
      p2.hp = 0; p2.ghost = 0;
      p1.wins = 1; p2.wins = 1;
      p2.setState('ko');
      p1.setState('win');
      this.matchWinner = p1;
      this.round = 3;
      this.roundsPlayed = 2;
      this.announce('K.O.!', 'KAEL takes round 3 — and the match', 100000, '#ff5a4d');
      this.particles.explosion(760, 520);
      // Advance the explosion a few frames so the ring reads.
      for (let i = 0; i < 6; i++) this.particles.update();
      this.frozen = true;
      return;
    }
    // Unknown shot name: fall back to the title.
    this.stageShot('title');
  }
}
