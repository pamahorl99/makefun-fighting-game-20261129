// Ember Clash — configuration, fighter definitions and move data.
// All original work: two fighters, Kael the Ember Blade and Orin the Stone Anvil.

export const VIEW_W = 1280;
export const VIEW_H = 720;
export const GROUND_Y = 604;
export const GRAVITY = 0.75;
export const ARENA_LEFT = 70;
export const ARENA_RIGHT = 1210;
export const ROUND_TIME = 60;
export const ROUNDS_TO_WIN = 2;
export const FPS = 60;

// A move is data, not code: startup/active/recovery frames, reach, damage and
// the stun it causes. Distinct reach and recovery per move is the depth of the
// game: jab is safe and short, kick reaches further but recovers slowly, the
// sweep is long and low but very punishable, the special is a projectile.
export const MOVES = {
  punch: { damage: 5, range: 78, startup: 4, active: 3, recovery: 8, hitstun: 12, blockstun: 7, knockback: 3, height: 'mid', lunge: 6, meter: 6 },
  kick: { damage: 9, range: 112, startup: 8, active: 4, recovery: 15, hitstun: 17, blockstun: 10, knockback: 6, height: 'mid', lunge: 10, meter: 10 },
  sweep: { damage: 8, range: 104, startup: 11, active: 4, recovery: 20, hitstun: 20, blockstun: 11, knockback: 7, height: 'low', lunge: 8, meter: 10 },
  airKick: { damage: 8, range: 96, startup: 6, active: 6, recovery: 10, hitstun: 15, blockstun: 9, knockback: 5, height: 'mid', lunge: 4, meter: 8 },
};

export const FIGHTERS = {
  kael: {
    id: 'kael',
    name: 'KAEL',
    title: 'the Ember Blade',
    tagline: 'Fast steel, faster temper.',
    hp: 100,
    walkSpeed: 3.6,
    jumpVel: -14.5,
    dashSpeed: 11,
    weight: 1.0,
    // Per-fighter tuning of the shared move set.
    moveScale: { punch: 1.0, kick: 0.95, sweep: 0.9, airKick: 1.0, special: 1.0 },
    special: {
      name: 'Ember Slash',
      damage: 12, speed: 9, cooldown: 170, startup: 10, recovery: 18,
      color: '#ff7a2a', size: 26, height: 'mid',
    },
    colors: {
      skin: '#e8b48c', cloth: '#c22e2e', dark: '#7d1616', accent: '#ffb347',
      hair: '#ff5a1f', pants: '#2b2b3a', boots: '#1c1c26', trim: '#ffd166',
    },
    // Silhouette: slim, tall, scarf that trails behind.
    build: { height: 168, shoulder: 46, hip: 84, headR: 17, slim: true },
  },
  orin: {
    id: 'orin',
    name: 'ORIN',
    title: 'the Stone Anvil',
    tagline: 'He does not hurry. He arrives.',
    hp: 115,
    walkSpeed: 2.7,
    jumpVel: -13,
    dashSpeed: 9,
    weight: 1.35,
    moveScale: { punch: 1.25, kick: 1.25, sweep: 1.15, airKick: 1.1, special: 1.0 },
    special: {
      name: 'Boulder Toss',
      damage: 15, speed: 6.5, cooldown: 210, startup: 14, recovery: 24,
      color: '#b08954', size: 30, height: 'mid',
    },
    colors: {
      skin: '#c99a6b', cloth: '#3f6d8e', dark: '#24455c', accent: '#e8a33d',
      hair: '#5a4632', pants: '#3a3f4a', boots: '#22242c', trim: '#9fb4c7',
    },
    // Silhouette: broad, heavy, stone pauldrons.
    build: { height: 158, shoulder: 62, hip: 96, headR: 18, slim: false },
  },
};

// Keyboard maps. Player 1 on the left hand, Player 2 on arrows + punctuation.
export const KEYS = {
  p1: {
    left: 'KeyA', right: 'KeyD', up: 'KeyW', down: 'KeyS',
    punch: 'KeyF', kick: 'KeyG', special: 'KeyH',
  },
  p2: {
    left: 'ArrowLeft', right: 'ArrowRight', up: 'ArrowUp', down: 'ArrowDown',
    punch: 'Comma', kick: 'Period', special: 'Slash',
  },
};

export const MENU_ITEMS = [
  { id: 'cpu', label: 'PLAYER vs CPU', hint: 'You are Kael. Beat Orin.' },
  { id: 'versus', label: '2 PLAYERS', hint: 'Same keyboard. Settle it.' },
  { id: 'demo', label: 'CPU vs CPU', hint: 'Watch the machine fight itself.' },
];
