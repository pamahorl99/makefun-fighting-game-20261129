// Sound: everything is synthesized with WebAudio, no audio files. A short
// noise burst plus a pitched thump reads as a hit; a filtered sweep reads as
// a whoosh. Music is a small dark step sequencer (bass + hats + a lead stab)
// that starts on the first user gesture, as browsers require.

let ctx = null;
let master = null;
let musicGain = null;
let noiseBuf = null;
let musicTimer = null;
let musicStep = 0;
let muted = false;

export function ensureAudio() {
  if (ctx) {
    if (ctx.state === 'suspended') ctx.resume();
    return;
  }
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain();
    master.gain.value = 0.5;
    master.connect(ctx.destination);
    musicGain = ctx.createGain();
    musicGain.gain.value = 0.16;
    musicGain.connect(master);
    // 1s of white noise, reused by every percussive sound.
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const data = noiseBuf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  } catch {
    ctx = null;
  }
}

export function toggleMute() {
  muted = !muted;
  if (master) master.gain.value = muted ? 0 : 0.5;
  return muted;
}

function noise(dur, filterFreq, type, gainVal, when = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const src = ctx.createBufferSource();
  src.buffer = noiseBuf;
  src.loop = true;
  const filt = ctx.createBiquadFilter();
  filt.type = type;
  filt.frequency.value = filterFreq;
  const g = ctx.createGain();
  g.gain.setValueAtTime(gainVal, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  src.connect(filt);
  filt.connect(g);
  g.connect(master);
  src.start(t);
  src.stop(t + dur + 0.02);
}

function tone(freq, dur, type, gainVal, slideTo = null, when = 0) {
  if (!ctx || muted) return;
  const t = ctx.currentTime + when;
  const o = ctx.createOscillator();
  o.type = type;
  o.frequency.setValueAtTime(freq, t);
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
  const g = ctx.createGain();
  g.gain.setValueAtTime(gainVal, t);
  g.gain.exponentialRampToValueAtTime(0.001, t + dur);
  o.connect(g);
  g.connect(master);
  o.start(t);
  o.stop(t + dur + 0.02);
}

export const sfx = {
  punch() { noise(0.09, 900, 'lowpass', 0.7); tone(160, 0.1, 'sine', 0.6, 70); },
  kick() { noise(0.14, 500, 'lowpass', 0.9); tone(110, 0.16, 'sine', 0.8, 45); },
  block() { tone(1400, 0.06, 'square', 0.18, 900); noise(0.05, 4000, 'highpass', 0.25); },
  whoosh() { noise(0.18, 1800, 'bandpass', 0.35); },
  special() { tone(220, 0.3, 'sawtooth', 0.25, 880); noise(0.25, 2400, 'bandpass', 0.3); },
  jump() { tone(300, 0.12, 'sine', 0.2, 520); },
  ko() {
    noise(0.5, 300, 'lowpass', 1.0);
    tone(90, 0.5, 'sine', 0.9, 30);
    tone(55, 0.7, 'sine', 0.7, 28, 0.08);
  },
  bell() { tone(1180, 0.5, 'sine', 0.35); tone(1180, 0.4, 'sine', 0.25, null, 0.02); tone(1760, 0.6, 'sine', 0.15); },
  click() { tone(800, 0.05, 'square', 0.15); },
  roundWin() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.22, 'triangle', 0.3, null, i * 0.11)); },
};

// A 16-step loop at 132 BPM: driving bass, off-beat hats, a sparse lead stab.
const BASS = [55, 0, 55, 0, 65.4, 0, 55, 0, 49, 0, 49, 0, 58.3, 0, 73.4, 0];
const LEAD = [0, 0, 220, 0, 0, 0, 261.6, 0, 0, 0, 0, 0, 196, 0, 246.9, 0];

export function startMusic() {
  ensureAudio();
  if (!ctx || musicTimer) return;
  const stepDur = 60 / 132 / 4;
  musicTimer = setInterval(() => {
    if (muted || !ctx) return;
    const i = musicStep % 16;
    const bass = BASS[i];
    if (bass) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.value = bass;
      const f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = 320;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.5, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + stepDur * 0.95);
      o.connect(f); f.connect(g); g.connect(musicGain);
      o.start(); o.stop(ctx.currentTime + stepDur);
    }
    if (i % 4 === 2) {
      const src = ctx.createBufferSource();
      src.buffer = noiseBuf;
      const f = ctx.createBiquadFilter();
      f.type = 'highpass'; f.frequency.value = 7000;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.12, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.04);
      src.connect(f); f.connect(g); g.connect(musicGain);
      src.start(); src.stop(ctx.currentTime + 0.05);
    }
    const lead = LEAD[i];
    if (lead) {
      const o = ctx.createOscillator();
      o.type = 'square';
      o.frequency.value = lead;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.08, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + stepDur * 1.8);
      o.connect(g); g.connect(musicGain);
      o.start(); o.stop(ctx.currentTime + stepDur * 2);
    }
    musicStep++;
  }, stepDur * 1000);
}

export function stopMusic() {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
}
