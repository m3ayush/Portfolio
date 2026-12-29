import { audio, sfx } from './audio.js';
import { iconEl } from './items.js';
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const store = { get(k, d) { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } } };
export const el = (t, p = {}, ...kids) => { const e = Object.assign(document.createElement(t), p); e.append(...kids); return e; };

// ---- screen-space particles
let cv, g, ps = [], run = false, last = 0;
export function fx(x, y, cols, n = 12, { up = 220, spread = 160, size = 7, grav = 900, life = .7, text } = {}) {
  if (reduced) return;
  if (!cv) { cv = el('canvas', { className: 'fx' }); document.body.append(cv); g = cv.getContext('2d'); const f = () => { cv.width = innerWidth; cv.height = innerHeight; }; f(); addEventListener('resize', f); }
  for (let i = 0; i < n && ps.length < 400; i++) ps.push({ x: x + (Math.random() - .5) * 22, y: y + (Math.random() - .5) * 22, vx: (Math.random() - .5) * 2 * spread, vy: -Math.random() * up, g: grav, t: life * (.6 + Math.random() * .6), s: size * (.6 + Math.random() * .7), c: cols[(Math.random() * cols.length) | 0], text });
  if (!run) { run = true; last = performance.now(); requestAnimationFrame(tick); }
}
function tick(n) {
  const dt = Math.min(.05, (n - last) / 1000); last = n; g.clearRect(0, 0, cv.width, cv.height);
  ps = ps.filter((p) => (p.t -= dt) > 0);
  for (const p of ps) { p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.globalAlpha = Math.min(1, p.t * 4); g.fillStyle = Array.isArray(p.c) ? `rgb(${p.c})` : p.c; if (p.text) { g.font = '20px Monocraft, monospace'; g.fillText(p.text, p.x, p.y); } else g.fillRect(p.x | 0, p.y | 0, p.s | 0, p.s | 0); }
  g.globalAlpha = 1; if (ps.length) requestAnimationFrame(tick); else run = false;
}
export const hearts = (x, y) => { for (let i = 0; i < 5; i++) fx(x, y, ['#ff4d5a', '#ff8a94'], 1, { up: 110, spread: 40, grav: -60, life: 1, text: '♥' }); };

// ---- toasts and one-time advancements
export function toast(title, body, ic = 'genai', snd = 'toast') {
  const t = el('div', { className: 'toast' }, iconEl(ic), el('div', {}, el('b', { textContent: title }), document.createTextNode(body))); $('#toasts').append(t); while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
  sfx(snd); setTimeout(() => { t.classList.add('bye'); setTimeout(() => t.remove(), 380); }, 4200);
}
const got = new Set(store.get('adv', []));
export function advance(id, title, ic) { if (got.has(id)) return; got.add(id); store.set('adv', [...got]); toast('Advancement made!', title, ic, 'level'); }

// ---- scrambled text (the "enchanted" effect)
const GL = 'ABCDEFGHJKLMNPQRSTUVWXYZ0123456789#%&?/=+';
export function scramble(node, text = node.textContent, ms = 650) {
  if (reduced) { node.textContent = text; return; }
  clearInterval(node._s); node.setAttribute('aria-label', text); const t0 = performance.now();
  node._s = setInterval(() => { const k = (performance.now() - t0) / ms, n = Math.floor(k * text.length); node.textContent = [...text].map((c, i) => (i < n || c === ' ' ? c : GL[(Math.random() * GL.length) | 0])).join(''); if (k >= 1) { clearInterval(node._s); node.textContent = text; } }, 34);
}
export const soundOn = () => audio.on;
