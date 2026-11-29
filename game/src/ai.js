// CPU opponent: a readable, beatable brain. It closes distance, picks a move
// by range, sometimes blocks when the opponent winds up, sometimes jumps in,
// and gets impatient when it is losing. It fills the same pad shape a human
// keyboard does, so human and CPU play by identical rules.

export class AIController {
  constructor(difficulty = 0.6) {
    this.difficulty = difficulty; // 0..1: reaction speed and mistake rate
    this.plan = null; // { kind, until }
    this.thinkAt = 0;
    this.nextAttackAt = 0;
  }

  // Returns a pad for `me` against `opp` at `frame`. The pad is rebuilt every
  // frame; held directions persist because the plan persists across frames.
  padFor(me, opp, frame) {
    const dist = Math.abs(opp.x - me.x);
    const toward = opp.x > me.x;
    const oppAttacking = opp.state === 'attack' && opp.moveData
      && opp.stateFrame < opp.moveData.startup + 2;
    const oppClose = dist < 130;

    // Reconsider the plan every few frames (reaction time scales with skill).
    const reaction = Math.round(14 - this.difficulty * 9);
    if (frame >= this.thinkAt) {
      this.thinkAt = frame + reaction;
      this.plan = this.choose(me, opp, dist, oppAttacking, oppClose, frame);
    }

    const plan = this.plan || { kind: 'approach' };
    const held = { left: false, right: false, up: false, down: false };
    const edge = { punch: false, kick: false, special: false };

    switch (plan.kind) {
      case 'approach':
        if (toward) held.right = true; else held.left = true;
        break;
      case 'retreat':
        if (toward) held.left = true; else held.right = true;
        break;
      case 'block':
        // Block = hold away from the opponent.
        if (toward) held.left = true; else held.right = true;
        break;
      case 'jumpIn':
        if (toward) held.right = true; else held.left = true;
        if (frame === plan.started) held.up = true;
        if (frame > plan.started + 8 && dist < 150) edge.kick = true;
        break;
      case 'crouch':
        held.down = true;
        if (frame >= plan.until - 2) edge.kick = true; // sweep as it stands up
        break;
      case 'attack': {
        if (frame === plan.started) {
          if (plan.move === 'punch') edge.punch = true;
          if (plan.move === 'kick') edge.kick = true;
          if (plan.move === 'special') edge.special = true;
        }
        break;
      }
      case 'idle':
        break;
    }

    return {
      left: () => held.left,
      right: () => held.right,
      up: () => held.up,
      down: () => held.down,
      punch: () => edge.punch,
      kick: () => edge.kick,
      special: () => edge.special,
      anyAttack: () => edge.punch || edge.kick || edge.special,
      dashed: () => false,
      map: null,
    };
  }

  choose(me, opp, dist, oppAttacking, oppClose, frame) {
    const d = this.difficulty;
    const r = Math.random;
    const losing = me.hp < opp.hp - 20;
    const winning = me.hp > opp.hp + 25;

    // Defence first: a winding-up opponent up close is worth blocking.
    if (oppAttacking && oppClose && r() < 0.45 + d * 0.3) {
      return { kind: 'block', until: frame + 12 + Math.floor(r() * 14), started: frame };
    }
    // In range: attack. The move depends on the gap — jab up close, kick at
    // mid range, sweep when crouched low, special when the meter is full.
    if (dist < 200 && frame >= this.nextAttackAt) {
      this.nextAttackAt = frame + 26 + Math.floor(r() * 30 * (1.2 - d));
      if (me.meter >= 50 && r() < 0.3) {
        return { kind: 'attack', move: 'special', started: frame, until: frame + 4 };
      }
      if (dist < 95) {
        return { kind: 'attack', move: r() < 0.6 ? 'punch' : 'kick', started: frame, until: frame + 4 };
      }
      if (r() < 0.25) {
        return { kind: 'crouch', until: frame + 18, started: frame };
      }
      return { kind: 'attack', move: 'kick', started: frame, until: frame + 4 };
    }
    // Out of range: close in, sometimes with a jump-in, sometimes patiently.
    if (dist > 320 && r() < 0.18) {
      return { kind: 'jumpIn', until: frame + 40, started: frame };
    }
    if (losing && r() < 0.3) {
      return { kind: 'jumpIn', until: frame + 40, started: frame };
    }
    if (winning && dist < 260 && r() < 0.35) {
      return { kind: 'retreat', until: frame + 26, started: frame };
    }
    if (r() < 0.12) {
      return { kind: 'idle', until: frame + 14, started: frame };
    }
    return { kind: 'approach', until: frame + 10, started: frame };
  }
}

// A demo brain is just a slightly sloppier AI, so attract mode looks alive.
export function makeDemoAI() {
  return new AIController(0.55);
}
