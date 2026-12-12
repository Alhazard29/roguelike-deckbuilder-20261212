// Tiny synthesized sound effects with WebAudio — no audio files, and
// everything is optional: if the browser refuses, the game stays silent.

let ctx = null;
let muted = false;

export function setMuted(value) { muted = value; }
export function isMuted() { return muted; }

function ensureCtx() {
  if (ctx) return ctx;
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch { return null; }
  return ctx;
}

function tone(freq, dur, type, gain, slideTo) {
  if (muted) return;
  const ac = ensureCtx();
  if (!ac) return;
  if (ac.state === 'suspended') ac.resume();
  const osc = ac.createOscillator();
  const amp = ac.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, ac.currentTime);
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, ac.currentTime + dur);
  amp.gain.setValueAtTime(gain, ac.currentTime);
  amp.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
  osc.connect(amp).connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export function sfx(name) {
  if (name === 'play') tone(520, 0.09, 'triangle', 0.08, 760);
  else if (name === 'hit') tone(180, 0.14, 'sawtooth', 0.1, 70);
  else if (name === 'block') tone(300, 0.1, 'square', 0.05, 240);
  else if (name === 'hurt') tone(140, 0.2, 'sawtooth', 0.11, 60);
  else if (name === 'poison') tone(880, 0.16, 'sine', 0.06, 420);
  else if (name === 'gold') { tone(990, 0.08, 'sine', 0.07); setTimeout(() => tone(1320, 0.1, 'sine', 0.07), 60); }
  else if (name === 'win') { [523, 659, 784].forEach((f, i) => setTimeout(() => tone(f, 0.22, 'triangle', 0.09), i * 110)); }
  else if (name === 'lose') { [392, 311, 233].forEach((f, i) => setTimeout(() => tone(f, 0.3, 'triangle', 0.09), i * 160)); }
  else if (name === 'click') tone(660, 0.05, 'sine', 0.05);
}
