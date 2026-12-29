// All sound is synthesised with the Web Audio API: no samples, no downloads.
let ctx, master, sfxBus, musicBus, verb, noiseBuf;
export const audio = { on: false, music: false, disc: 0 };
const listeners = new Set();
export const onAudio = (f) => (listeners.add(f), f(audio));
const emit = () => listeners.forEach((f) => f(audio));

function init() {
  if (ctx) return true;
  const AC = window.AudioContext || window.webkitAudioContext;
  if (!AC) return false;
  ctx = new AC();
  const comp = ctx.createDynamicsCompressor(); comp.connect(ctx.destination);
  master = ctx.createGain(); master.gain.value = 0; master.connect(comp);
  sfxBus = ctx.createGain(); sfxBus.gain.value = 0.55; sfxBus.connect(master);
  musicBus = ctx.createGain(); musicBus.gain.value = 0.42; musicBus.connect(master);
  const n = ctx.sampleRate;
  noiseBuf = ctx.createBuffer(1, n, n);
  const d = noiseBuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const ir = ctx.createBuffer(2, n * 3, n);
  for (let c = 0; c < 2; c++) { const k = ir.getChannelData(c); for (let i = 0; i < k.length; i++) k[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / k.length, 3.2); }
  verb = ctx.createConvolver(); verb.buffer = ir;
  const wet = ctx.createGain(); wet.gain.value = 0.5; verb.connect(wet); wet.connect(musicBus);
  return true;
}
export function setSound(on) {
  if (on && !init()) return;
  audio.on = on;
  if (ctx) { if (on) ctx.resume(); master.gain.setTargetAtTime(on ? 0.9 : 0, ctx.currentTime, 0.05); }
  if (!on && audio.music) stopMusic();
  try { localStorage.setItem('sound', on ? '1' : '0'); } catch {}
  emit();
}
document.addEventListener('visibilitychange', () => { if (ctx && audio.on) document.hidden ? ctx.suspend() : ctx.resume(); });

const T = () => ctx.currentTime;
const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
function osc(type, f0, f1, dur, vol, { at = 0, a = 0.004, lp, vib, bus } = {}) {
  const t = T() + at, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = type; o.frequency.setValueAtTime(f0, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, a, vol, dur);
  let n = o;
  if (lp) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.Q.value = 3; o.connect(f); n = f; }
  if (vib) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = vib[0]; lg.gain.value = vib[1]; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + dur + a); }
  n.connect(g); g.connect(bus || sfxBus); o.start(t); o.stop(t + a + dur + 0.05);
}
function hiss(type, f0, f1, dur, vol, { at = 0, a = 0.003, q = 1 } = {}) {
  const t = T() + at, s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  s.buffer = noiseBuf; s.loop = true; f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + dur);
  env(g, t, a, vol, dur); s.connect(f); f.connect(g); g.connect(sfxBus); s.start(t, Math.random() * 0.7); s.stop(t + a + dur + 0.05);
}
/** A throat: buzzy source through two formants. Used for every animal voice. */
function voice(freqs, dur, formants, vol, { type = 'sawtooth', at = 0, trem = 0, rough = 0 } = {}) {
  const t = T() + at, o = ctx.createOscillator(), out = ctx.createGain(); o.type = type;
  freqs.forEach((f, i) => { const k = t + (i / (freqs.length - 1)) * dur; i ? o.frequency.linearRampToValueAtTime(f, k) : o.frequency.setValueAtTime(f, k); });
  formants.forEach(([f, q, v]) => { const b = ctx.createBiquadFilter(), g = ctx.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; g.gain.value = v; o.connect(b); b.connect(g); g.connect(out); });
  out.gain.setValueAtTime(0.0001, t); out.gain.linearRampToValueAtTime(vol, t + dur * 0.15); out.gain.setValueAtTime(vol, t + dur * 0.6); out.gain.linearRampToValueAtTime(0.0001, t + dur);
  if (trem || rough) { const l = ctx.createOscillator(), lg = ctx.createGain(); l.frequency.value = trem || rough; lg.gain.value = trem ? vol * 0.5 : 40; l.connect(lg); lg.connect(trem ? out.gain : o.frequency); l.start(t); l.stop(t + dur); }
  out.connect(sfxBus); o.start(t); o.stop(t + dur + 0.02);
}
const R = (a, b) => a + Math.random() * (b - a);
const last = {};
const FX = {
  click() { osc('square', 1150, 620, 0.035, 0.16, { lp: 2600 }); hiss('bandpass', 2600, 1300, 0.03, 0.3, { q: 2 }); },
  hover() { osc('triangle', R(760, 820), null, 0.03, 0.09); },
  key() { hiss('bandpass', R(1900, 2700), 900, 0.028, 0.5, { q: 1.6 }); osc('square', R(170, 210), 90, 0.03, 0.08); },
  slot() { osc('triangle', 520, 700, 0.05, 0.16); },
  pop() { osc('sine', R(380, 480), R(900, 1100), 0.07, 0.35); },
  stone() { hiss('lowpass', R(1500, 1900), 300, 0.13, 0.9); osc('triangle', 130, 60, 0.08, 0.3); },
  dirt() { hiss('lowpass', R(700, 950), 180, 0.16, 1.3); },
  grass() { for (let i = 0; i < 3; i++) hiss('bandpass', R(2200, 3600), 1500, 0.06, 0.35, { at: i * 0.035, q: 0.8 }); },
  wood() { osc('triangle', R(210, 260), 110, 0.09, 0.6); hiss('bandpass', 900, 400, 0.06, 0.6, { q: 1.5 }); },
  glass() { for (let i = 0; i < 6; i++) osc('sine', R(2200, 5200), null, 0.1, 0.09, { at: i * 0.018 }); hiss('highpass', 4000, null, 0.12, 0.25); },
  place() { hiss('lowpass', 900, 250, 0.09, 0.9); osc('triangle', 170, 90, 0.07, 0.4); },
  rustle() { hiss('bandpass', R(2400, 4600), R(1600, 2600), R(0.06, 0.13), R(0.08, 0.2), { a: 0.02, q: 0.7 }); },
  snow() { hiss('bandpass', R(1500, 2300), 1000, 0.07, 0.3, { a: 0.01, q: 1.2 }); },
  scratch() { hiss('bandpass', R(3000, 4200), 2500, 0.05, 0.12, { a: 0.01, q: 2 }); },
  xp() { const n = [1318, 1568, 1760, 2093][(Math.random() * 4) | 0]; osc('sine', n, null, 0.16, 0.2); osc('sine', n * 2, null, 0.1, 0.06, { at: 0.02 }); },
  level() { [523, 659, 784, 1046, 1318].forEach((f, i) => { osc('triangle', f, null, 0.5, 0.16, { at: i * 0.07 }); osc('sine', f * 2, null, 0.4, 0.07, { at: i * 0.07 }); }); },
  toast() { osc('sine', 660, null, 0.2, 0.15); osc('sine', 990, null, 0.35, 0.15, { at: 0.1 }); },
  page() { hiss('bandpass', 1200, 4200, 0.16, 0.4, { a: 0.05, q: 0.8 }); },
  moo() { const b = R(100, 125); voice([b, b * 1.28, b * 1.2, b * 0.85], R(0.9, 1.3), [[320, 4, 1.3], [780, 6, 0.7]], 0.75); },
  oink() { [0, 0.16].forEach((at) => voice([R(190, 240), 300, 170], 0.13, [[700, 4, 1], [1500, 5, 0.8]], 0.7, { at, rough: 60 })); },
  baa() { voice([330, 350, 320, 290], 0.7, [[800, 5, 1], [1700, 6, 0.7]], 0.5, { trem: 9 }); },
  cluck() { [0, 0.11, 0.2].forEach((at, i) => voice([500 + i * 90, 760 + i * 120, 420], 0.07, [[1200, 4, 1], [2300, 6, 0.6]], 0.6, { at })); },
  meow() { const b = R(480, 600); voice([b, b * 1.65, b * 1.45, b * 0.9], R(0.45, 0.6), [[1000, 3, 1], [2300, 5, 0.7]], 0.4); },
  purr() { for (let i = 0; i < 14; i++) hiss('lowpass', 260, 120, 0.035, 0.7, { at: i * 0.05 }); },
  bark() { [0, 0.2].forEach((at) => { voice([300, 460, 210], 0.12, [[650, 3, 1.2], [1500, 4, 0.7]], 0.9, { at, rough: 45 }); hiss('bandpass', 900, 500, 0.08, 0.4, { at }); }); },
  hrm() { voice([165, 150, 190, 140], 0.42, [[420, 4, 1.2], [1000, 6, 0.6]], 0.6); },
  groan() { voice([92, 82, 98, 66], R(0.9, 1.4), [[380, 4, 1.2], [900, 5, 0.5]], 0.6, { rough: 24 }); },
  warp() { osc('sine', 900, 180, 0.35, 0.25, { vib: [28, 120] }); osc('sine', 300, 1200, 0.3, 0.1, { at: 0.05 }); },
  hurt() { osc('square', 220, 90, 0.12, 0.25, { lp: 1200 }); hiss('lowpass', 1200, 300, 0.08, 0.6); },
  clang() { [440, 1130, 1760].forEach((f, i) => osc('triangle', f, f * 0.97, 0.5 - i * 0.1, 0.18)); },
  fuse() { hiss('highpass', 3200, 6500, 1.3, 0.35, { a: 0.4 }); },
  boom() { hiss('lowpass', 900, 40, 1.3, 2.4); osc('sine', 110, 28, 0.8, 1); hiss('bandpass', 2200, 300, 0.25, 0.7); },
  splash() { hiss('bandpass', 1100, 2600, 0.3, 0.5, { a: 0.03, q: 0.8 }); [0.05, 0.12, 0.2].forEach((at) => osc('sine', R(500, 800), R(900, 1400), 0.05, 0.12, { at })); },
  cricket() { for (let i = 0; i < 4; i++) osc('sine', 4300, null, 0.03, 0.035, { at: i * 0.06 }); },
  bird() { const f = R(2300, 3200); for (let i = 0; i < 3; i++) osc('sine', f * R(0.9, 1.1), f * R(1.1, 1.35), 0.08, 0.05, { at: i * 0.13 }); },
  chest() { voice([170, 240, 200, 260], 0.35, [[600, 6, 1], [1400, 8, 0.5]], 0.25, { rough: 30 }); osc('triangle', 150, 80, 0.1, 0.4, { at: 0.3 }); },
};
export function sfx(name, minGap = 0) {
  if (!audio.on || !ctx || ctx.state !== 'running' || !FX[name]) return;
  const now = performance.now(); if (minGap && now - (last[name] || 0) < minGap) return;
  last[name] = now; FX[name]();
}
/** Note block: semitones above F#3. */
export function note(semi) {
  if (!audio.on || !ctx) return;
  const f = 185 * Math.pow(2, semi / 12);
  osc('triangle', f, null, 0.7, 0.3); osc('sine', f * 2, null, 0.35, 0.12); osc('sine', f * 4, null, 0.08, 0.06);
}

// ---------- Music: three original, generative discs ----------
export const DISCS = [
  { name: 'Moss', by: 'slow piano, long rain', color: '#5fae4e', bpm: 58, root: 53, chords: [[0, 7, 11, 16], [-4, 3, 7, 12], [-7, 0, 4, 9], [-5, 2, 7, 11]], scale: [0, 2, 4, 7, 9, 11, 14, 16], density: 0.42 },
  { name: 'Lantern', by: 'village after sundown', color: '#f0a63a', bpm: 72, root: 50, chords: [[0, 7, 10, 15], [-4, 3, 8, 12], [-2, 5, 10, 14], [-5, 2, 7, 10]], scale: [0, 2, 3, 7, 8, 10, 12, 15], density: 0.55 },
  { name: 'Y: -59', by: 'something shiny down here', color: '#5cebe0', bpm: 50, root: 48, chords: [[0, 7, 14, 16], [-3, 4, 9, 14], [2, 9, 14, 18], [-5, 2, 9, 14]], scale: [0, 2, 4, 6, 7, 9, 11, 14], density: 0.34 },
];
let timer, step = 0, nextT = 0, mel = 3;
function key(midi, t, dur, vol) {
  const f = 440 * Math.pow(2, (midi - 69) / 12);
  [[1, 'triangle', 1], [2, 'sine', 0.35], [3.01, 'sine', 0.1]].forEach(([m, type, v]) => {
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type; o.frequency.value = f * m; o.detune.value = R(-4, 4);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t + dur / Math.sqrt(m));
    o.connect(g); g.connect(musicBus); g.connect(verb); o.start(t); o.stop(t + dur + 0.05);
  });
}
function tick() {
  const d = DISCS[audio.disc], beat = 60 / d.bpm / 2;
  while (nextT < T() + 0.6) {
    const bar = Math.floor(step / 8), ch = d.chords[bar % 4], s = step % 8;
    if (s === 0) { key(d.root + ch[0] - 12, nextT, 5, 0.2); ch.slice(1).forEach((n, i) => key(d.root + n, nextT + 0.05 + i * 0.07, 4, 0.085)); }
    const rest = bar % 8 === 7;
    if (!rest && s !== 0 && Math.random() < d.density) {
      mel = Math.max(0, Math.min(d.scale.length - 1, mel + [-2, -1, -1, 1, 1, 2][(Math.random() * 6) | 0]));
      key(d.root + 12 + d.scale[mel], nextT + R(0, 0.03), 2.6, R(0.09, 0.17));
    }
    step++; nextT += beat;
  }
}
export function playMusic(i = audio.disc) {
  audio.disc = (i + DISCS.length) % DISCS.length;
  if (!audio.on) setSound(true);
  if (!ctx) return;
  clearInterval(timer); step = 0; nextT = T() + 0.15; audio.music = true;
  musicBus.gain.cancelScheduledValues(T()); musicBus.gain.setTargetAtTime(0.42, T(), 0.1);
  timer = setInterval(tick, 200); tick(); emit();
}
export function stopMusic() {
  audio.music = false; clearInterval(timer);
  if (ctx) musicBus.gain.setTargetAtTime(0, T(), 0.25);
  emit();
}
export const toggleMusic = () => (audio.music ? stopMusic() : playMusic());
