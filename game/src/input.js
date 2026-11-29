// Keyboard and mouse input: raw key state plus per-player pads with edge
// detection (pressed-this-frame) so attacks fire exactly when you mean them.

const held = new Set();
const pressed = new Set(); // codes pressed since the last frame was consumed
const lastPressFrame = new Map(); // code -> frame number of its last press
let currentFrame = 0;
let mouse = { x: 0, y: 0, clicked: false, down: false };

export function initInput(canvas) {
  window.addEventListener('keydown', (e) => {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
      e.preventDefault();
    }
    if (!e.repeat) {
      held.add(e.code);
      pressed.add(e.code);
      lastPressFrame.set(e.code, currentFrame);
    }
  });
  window.addEventListener('keyup', (e) => held.delete(e.code));
  window.addEventListener('blur', () => { held.clear(); pressed.clear(); });
  const track = (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  };
  canvas.addEventListener('mousemove', track);
  canvas.addEventListener('mousedown', (e) => {
    mouse.down = true;
    mouse.clicked = true;
    track(e);
  });
  window.addEventListener('mouseup', () => { mouse.down = false; });
}

export function setFrame(frame) {
  currentFrame = frame;
}

// A pad is what a fighter reads: held directions plus edge-triggered attacks.
// The AI builds pads with the same shape, so human and CPU play by the same rules.
export function makePad(map) {
  return {
    left: () => held.has(map.left),
    right: () => held.has(map.right),
    up: () => held.has(map.up),
    down: () => held.has(map.down),
    punch: () => pressed.has(map.punch),
    kick: () => pressed.has(map.kick),
    special: () => pressed.has(map.special),
    anyAttack: () => pressed.has(map.punch) || pressed.has(map.kick) || pressed.has(map.special),
    // Double-tap: true when this direction key was pressed this frame and
    // also pressed a few frames ago (a dash input).
    dashed: (dir) => {
      const code = dir === 'left' ? map.left : map.right;
      if (!pressed.has(code)) return false;
      const prev = lastPressFrame.get(code + ':prev') ?? -999;
      return currentFrame - prev > 2 && currentFrame - prev <= 14;
    },
    map,
  };
}

// Call once per frame, after the game has read the pads: records this frame's
// presses as "previous" for double-tap detection, then clears the edge set.
export function endFrame() {
  for (const code of pressed) {
    lastPressFrame.set(code + ':prev', lastPressFrame.get(code) ?? currentFrame);
  }
  pressed.clear();
  mouse.clicked = false;
}

export function anyKeyPressed() {
  return pressed.size > 0;
}

export function keyPressed(code) {
  return pressed.has(code);
}

export function getMouse() {
  return mouse;
}
