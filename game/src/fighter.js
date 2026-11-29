// Fighter: one combatant. A small state machine (idle, walk, dash, jump,
// crouch, attack, block, hitstun, blockstun, ko, win) driven by a pad — the
// same pad shape a human keyboard or the CPU fills in. Physics, facing,
// attacks and reactions all live here; hit resolution lives in game.js.
//
// Controls per fighter: toward = walk, away (hold) = block, down = crouch,
// up = jump, punch / kick / special. Crouch + kick is a low sweep. Double-tap
// a direction to dash. Blocking is hold-away, the genre standard: it reads
// clearly, and crouching to sweep leaves you unable to block — a real trade.

import { MOVES, GRAVITY, GROUND_Y, ARENA_LEFT, ARENA_RIGHT } from './config.js';

export class Fighter {
  constructor(def, side) {
    this.def = def;
    this.side = side; // 0 = left start, 1 = right start
    this.reset(0);
    this.wins = 0;
  }

  reset(round) {
    const d = this.def;
    this.x = this.side === 0 ? 400 : 880;
    this.y = GROUND_Y;
    this.vx = 0;
    this.vy = 0;
    this.facing = this.side === 0 ? 1 : -1;
    this.hp = d.hp;
    this.maxHp = d.hp;
    this.meter = 25; // everyone opens with a little rage
    this.state = 'idle';
    this.stateFrame = 0;
    this.move = null;
    this.moveData = null;
    this.hasHit = false;
    this.specialSpawned = false;
    this.specialCooldown = 0;
    this.hitFlash = 0;
    this.walkPhase = 0;
    this.onGround = true;
    this.round = round;
    this.stunFrames = 0;
    this.dashDir = 1;
  }

  get width() {
    return this.def.build.shoulder + 16;
  }

  get height() {
    const base = this.def.build.height;
    if (this.state === 'ko') return 46;
    if (this.state === 'crouch' || this.state === 'block') return base * 0.62;
    return base;
  }

  // The body box hits collide against, in world coordinates.
  bodyBox() {
    const h = this.height;
    return { x: this.x - this.width / 2, y: this.y - h, w: this.width, h };
  }

  // The striking limb's box, only while an attack is in its active frames.
  attackBox() {
    if (this.state !== 'attack' || !this.moveData) return null;
    const m = this.moveData;
    const f = this.stateFrame - m.startup;
    if (f < 0 || f >= m.active) return null;
    const reach = m.range;
    const top = this.move === 'sweep' ? this.y - 46 : this.y - this.def.build.height * 0.72;
    const h = this.move === 'sweep' ? 34 : 44;
    const x = this.facing === 1 ? this.x + this.width / 2 - 6 : this.x - this.width / 2 + 6 - reach;
    return { x, y: top, w: reach, h };
  }

  get blocking() {
    return this.state === 'block';
  }

  get busy() {
    return ['attack', 'hitstun', 'blockstun', 'ko', 'win', 'dash'].includes(this.state);
  }

  setState(state) {
    this.state = state;
    this.stateFrame = 0;
  }

  startAttack(name) {
    const base = MOVES[name];
    const scale = this.def.moveScale[name] ?? 1;
    const m = { ...base, damage: Math.round(base.damage * scale) };
    this.move = name;
    this.moveData = m;
    this.hasHit = false;
    this.specialSpawned = false;
    this.setState('attack');
    this.vx = this.facing * m.lunge;
  }

  startSpecial() {
    const s = this.def.special;
    this.move = 'special';
    this.moveData = {
      damage: s.damage, range: 0, startup: s.startup, active: 2,
      recovery: s.recovery, hitstun: 18, blockstun: 10, knockback: 5,
      height: 'mid', lunge: 0, meter: 0,
    };
    this.hasHit = false;
    this.specialSpawned = false;
    this.setState('attack');
    this.vx = 0;
  }

  // Called by game.js when a move lands on this fighter.
  takeHit(move, attacker, game) {
    if (this.state === 'ko') return;
    const blocked = this.blocking && this.onGround;
    const dmg = blocked ? Math.max(1, Math.round(move.damage * 0.1)) : move.damage;
    this.hp = Math.max(0, this.hp - dmg);
    this.meter = Math.min(100, this.meter + 4);
    attacker.meter = Math.min(100, attacker.meter + (move.meter || 6));
    const dir = attacker.facing;
    if (blocked) {
      this.setState('blockstun');
      this.stunFrames = move.blockstun;
      this.vx = dir * move.knockback * 0.5;
      game.onBlock(this, attacker, move);
    } else {
      this.setState('hitstun');
      this.stunFrames = move.hitstun;
      this.vx = dir * move.knockback * this.def.weight;
      this.hitFlash = 6;
      game.onHit(this, attacker, move, dmg);
    }
    if (this.hp <= 0) {
      this.setState('ko');
      this.vx = dir * 4;
      this.vy = -6;
      this.onGround = false;
      game.onKO(this, attacker);
    }
  }

  update(pad, opp, game, frame) {
    if (this.state === 'ko' || this.state === 'win') {
      this.applyPhysics(game);
      return;
    }
    if (this.hitFlash > 0) this.hitFlash--;
    if (this.specialCooldown > 0) this.specialCooldown--;

    // Face the opponent whenever free to act.
    if (!this.busy && this.onGround) {
      this.facing = opp.x >= this.x ? 1 : -1;
    }
    const toward = this.facing === 1 ? pad.right() : pad.left();
    const away = this.facing === 1 ? pad.left() : pad.right();

    switch (this.state) {
      case 'idle':
      case 'walk': {
        if (pad.down() && this.onGround) { this.setState('crouch'); break; }
        if (pad.up() && this.onGround) {
          this.vy = this.def.jumpVel;
          this.onGround = false;
          this.setState('jump');
          game.sfx.jump();
          break;
        }
        if (pad.special() && this.meter >= 50 && this.specialCooldown <= 0) {
          this.meter -= 50;
          this.specialCooldown = this.def.special.cooldown;
          this.startSpecial();
          game.sfx.special();
          break;
        }
        if (pad.punch()) { this.startAttack('punch'); break; }
        if (pad.kick()) { this.startAttack('kick'); break; }
        if (away) { this.setState('block'); this.vx = 0; break; }
        if (pad.dashed('right') || pad.dashed('left')) {
          const dir = pad.dashed('right') ? 1 : -1;
          this.setState('dash');
          this.dashDir = dir;
          this.vx = dir * this.def.dashSpeed;
          game.particles.dust(this.x, this.y, 5);
          break;
        }
        if (toward) {
          this.vx = this.facing * this.def.walkSpeed;
          this.setState('walk');
          this.walkPhase += 0.22;
        } else {
          this.vx = 0;
          this.setState('idle');
        }
        break;
      }
      case 'crouch': {
        this.vx = 0;
        if (!pad.down()) {
          if (away) this.setState('block');
          else this.setState('idle');
          break;
        }
        if (pad.punch()) { this.startAttack('punch'); break; }
        if (pad.kick()) { this.startAttack('sweep'); break; }
        if (pad.up() && this.onGround) {
          this.vy = this.def.jumpVel;
          this.onGround = false;
          this.setState('jump');
          break;
        }
        break;
      }
      case 'block': {
        this.vx = 0;
        if (!away || !this.onGround) this.setState('idle');
        break;
      }
      case 'dash': {
        this.vx = this.dashDir * this.def.dashSpeed;
        if (this.stateFrame >= 11) { this.setState('idle'); this.vx = 0; }
        break;
      }
      case 'jump': {
        // Air control, weaker than on the ground.
        if (pad.left()) this.vx = Math.max(this.vx - 0.5, -this.def.walkSpeed);
        if (pad.right()) this.vx = Math.min(this.vx + 0.5, this.def.walkSpeed);
        if (pad.kick() || pad.punch()) { this.startAttack('airKick'); break; }
        if (this.onGround) this.setState('idle');
        break;
      }
      case 'attack': {
        const m = this.moveData;
        const total = m.startup + m.active + m.recovery;
        if (this.move === 'special' && !this.specialSpawned && this.stateFrame >= m.startup) {
          this.specialSpawned = true;
          game.spawnProjectile(this);
        }
        if (this.stateFrame >= total) {
          this.setState(this.onGround ? 'idle' : 'jump');
          this.move = null;
          this.moveData = null;
        }
        break;
      }
      case 'hitstun':
      case 'blockstun': {
        if (this.stateFrame >= (this.stunFrames || 10)) {
          this.setState(this.onGround ? 'idle' : 'jump');
        }
        break;
      }
    }

    this.stateFrame++;
    this.applyPhysics(game);
  }

  applyPhysics(game) {
    // Gravity and landing.
    if (!this.onGround) {
      this.vy += GRAVITY;
      if (this.vy > 18) this.vy = 18;
    }
    this.x += this.vx;
    this.y += this.vy;
    // Friction on the ground when not actively moving.
    if (this.onGround && this.state !== 'walk' && this.state !== 'dash') {
      this.vx *= 0.82;
      if (Math.abs(this.vx) < 0.15) this.vx = 0;
    }
    if (this.y >= GROUND_Y) {
      if (!this.onGround && this.vy > 6) game.particles.dust(this.x, GROUND_Y, 6);
      this.y = GROUND_Y;
      this.vy = 0;
      this.onGround = true;
    }
    // Arena walls.
    const half = this.width / 2;
    if (this.x < ARENA_LEFT + half) { this.x = ARENA_LEFT + half; this.vx = 0; }
    if (this.x > ARENA_RIGHT - half) { this.x = ARENA_RIGHT - half; this.vx = 0; }
  }
}
