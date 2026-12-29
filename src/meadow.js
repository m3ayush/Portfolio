// The other side of the world: a meadow you can run your hand through.
// When it is day up top it is night down here, and the other way round.
import { tile, hash2 } from './tiles.js';
import { sfx } from './audio.js';
import { $, reduced, advance } from './util.js';
const mix = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t)), css = (c) => `rgb(${c})`;
export function initMeadow(tileSize) {
  const cv = $('#grass'), g = cv.getContext('2d'); let S = 3, w = 0, h = 0, blades = [], stars = [], bugs = [], on = false, last = 0, t = 0, dark = 1, target = 1, touched = 0; const m = { x: -99, y: -99, vx: 0, px: 0 };
  function size() {
    const T = tileSize(innerWidth); S = T / 16; w = cv.width = Math.ceil(cv.clientWidth / S); h = cv.height = Math.ceil(cv.clientHeight / S); g.imageSmoothingEnabled = false; blades = [];
    for (let layer = 0; layer < 3; layer++) for (let x = -2; x < w + 2; x += layer === 2 ? 1.7 : 1.4) { const r = hash2(x * 10 | 0, layer, 1), clump = .7 + .5 * Math.sin(x * .09 + layer * 2) * Math.sin(x * .031); const fl = layer === 2 && r > .955 ? 1 + ((r * 7000) | 0) % 4 : 0; blades.push({ x: x + r * 1.5, h: (16 + r * 24) * clump * (1 - layer * .12) + (fl ? 12 : 4), l: layer, c: (r * 97 | 0) % 3, b: 0, v: 0, p: r * 6, lean: (hash2(x * 10 | 0, layer, 2) - .5) * 9, fl }); }
    stars = Array.from({ length: 90 }, (_, i) => [hash2(i, 1) * w | 0, hash2(i, 2) * h * .7 | 0, hash2(i, 3) * 6]); bugs = Array.from({ length: 22 }, (_, i) => ({ x: hash2(i, 5) * w, y: h * (.5 + hash2(i, 6) * .35), p: hash2(i, 7) * 9 }));
  }
  const PAL = [[[38, 84, 42], [44, 96, 46], [34, 76, 40]], [[56, 122, 52], [66, 138, 56], [50, 110, 48]], [[86, 160, 66], [104, 182, 78], [76, 146, 60]]], FL = [0, '#e84a3f', '#ffd83a', '#7d9dff', '#ffffff'];
  function draw(dt) {
    dark += (target - dark) * Math.min(1, dt * 2); const N = dark, bands = 26;
    for (let i = 0; i < bands; i++) { const k = i / (bands - 1); g.fillStyle = css(mix(mix([92, 158, 246], [205, 230, 255], k), mix([7, 10, 34], [40, 52, 104], k), N)); g.fillRect(0, Math.floor((i * h) / bands), w, Math.ceil(h / bands) + 1); }
    if (N > .1) for (const [x, y, p] of stars) { g.fillStyle = `rgba(255,255,255,${N * (.45 + .4 * Math.sin(t * 1.6 + p))})`; g.fillRect(x, y, 1, 1); }
    const mx = w * .82 | 0, my = h * (w < 200 ? .12 : .24) | 0; if (N > .5) { g.fillStyle = '#c9d4ff18'; g.fillRect(mx - 6, my - 6, 32, 32); g.fillStyle = '#e4e9f7'; g.fillRect(mx, my, 20, 20); g.fillStyle = '#b8c1d9'; g.fillRect(mx + 3, my + 4, 5, 4); g.fillRect(mx + 11, my + 9, 5, 5); g.fillRect(mx + 5, my + 13, 3, 3); } else { g.fillStyle = '#fff1a855'; g.fillRect(mx - 5, my - 5, 30, 30); g.fillStyle = '#fffbe0'; g.fillRect(mx, my, 20, 20); }
    for (const [sc, base, col] of [[8, 62, mix([150, 186, 216], [28, 38, 80], N)], [6, 42, mix([112, 160, 142], [22, 44, 62], N)]]) { g.fillStyle = css(col); for (let x = 0; x < w; x += sc) { const y = base + Math.round((Math.sin(x * .021 + base) * 14 + Math.sin(x * .057) * 7) / sc) * sc; g.fillRect(x, h - y - 14, sc, y + 14); } }
    for (let x = ((w / 2) % 16) - 16; x < w; x += 16) { g.drawImage(tile('dirt'), x, 0); const i = Math.round(x / 16), r = hash2(i, 4); g.fillStyle = '#6b4a30'; g.fillRect(x + 3 + r * 8, 16, 1, 4 + r * 11); g.fillRect(x + 9 - r * 6, 16, 1, 2 + r * 6); if (r > .6) { g.drawImage(tile('dirt'), x, 16); g.fillStyle = `rgba(5,7,24,${.1 + N * .35})`; g.fillRect(x, 16, 16, 16); } } // the hole you fell through
    g.fillStyle = `rgba(5,7,24,${.15 + N * .4})`; g.fillRect(0, 0, w, 16);
    const gy = h - 12; for (let x = ((w / 2) % 16) - 16; x < w; x += 16) g.drawImage(tile('grass_side'), x, gy); g.fillStyle = `rgba(5,8,28,${N * .5})`; g.fillRect(0, gy, w, 12);
    const wind = reduced ? 0 : 1; m.vx *= 1 - Math.min(1, dt * 7);
    for (const b of blades) {
      const dx = b.x - m.x, near = Math.abs(dx) < 16 && m.y > gy - b.h - 12 ? 1 - Math.abs(dx) / 16 : 0; const f = near * ((dx < 0 ? -1 : 1) * 130 + m.vx * 5); b.v += (f - b.b * 46 - b.v * 5) * dt; b.b += b.v * dt; b.b = Math.max(-26, Math.min(26, b.b));
      const bend = b.b + b.lean + Math.sin(t * 1.5 + b.x * .06 + b.p * .3) * 2.4 * wind, len = b.h - Math.abs(b.b) * .35, c = PAL[b.l][b.c], n1 = mix(c, [14, 34, 52], N * .62), n2 = mix(mix(c, [190, 226, 120], .25), [40, 84, 88], N * .6), seg = 4; g.fillStyle = css(n1);
      for (let k = 0; k < seg; k++) { if (k === seg - 1) g.fillStyle = css(n2); const u = (k + 1) / seg, X = b.x + bend * u * u, y0 = gy + 2 - len * u; g.fillRect(X | 0, y0 | 0, k < 2 ? 2 : 1, Math.ceil(len / seg) + 1); }
      if (b.fl) { const X = (b.x + bend) | 0, Y = (gy - len) | 0; g.fillStyle = b.cut ? '#0000' : FL[b.fl]; g.fillRect(X - 1, Y - 2, 4, 4); g.fillStyle = b.cut ? '#0000' : b.fl === 4 ? '#ffd83a' : '#0004'; g.fillRect(X, Y - 1, 2, 2); }
    }
    for (const b of bugs) { b.x += Math.sin(t * .7 + b.p * 3) * 9 * dt; b.y += Math.cos(t * .9 + b.p * 5) * 7 * dt; const d = Math.hypot(b.x - m.x, b.y - m.y); if (d < 22) { b.x += (b.x - m.x) / d * 40 * dt; b.y += (b.y - m.y) / d * 40 * dt; } b.x = (b.x + w) % w; b.y = Math.max(h * .4, Math.min(h - 16, b.y)); const a = Math.max(0, Math.sin(t * 1.4 + b.p * 2)); if (N > .5) { g.fillStyle = `rgba(190,255,110,${a * .18})`; g.fillRect(b.x - 2 | 0, b.y - 2 | 0, 5, 5); g.fillStyle = `rgba(230,255,150,${a})`; g.fillRect(b.x | 0, b.y | 0, 1, 1); } else if (b.p > 5) { const f = Math.sin(t * 16 + b.p) > 0; g.fillStyle = b.p > 7 ? '#fff' : '#ffb13b'; g.fillRect((b.x | 0) - (f ? 2 : 1), b.y | 0, f ? 2 : 1, 2); g.fillRect((b.x | 0) + 1, b.y | 0, f ? 2 : 1, 2); g.fillStyle = '#222'; g.fillRect(b.x | 0, b.y | 0, 1, 2); } }
  }
  const root = $('#meadow'); root.addEventListener('pointermove', (e) => { const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / S, y = (e.clientY - r.top) / S; const dx = x - m.x; m.vx = Math.max(-40, Math.min(40, m.vx + dx * 2.2)); if (y > h - 60 && Math.abs(dx) > .6) { sfx('rustle', 45); if (++touched > 90) advance('grass', 'Touched grass', 'tile:grass_top'); } m.x = x; m.y = y; }, { passive: true });
  root.addEventListener('pointerleave', () => (m.x = m.y = -999)); root.addEventListener('click', (e) => { if (e.target.closest('a,button')) return; blades.forEach((b) => { if (Math.abs(b.x - m.x) < 26) { b.v += (b.x - m.x) * 12; if (b.fl && Math.abs(b.x - m.x) < 5) b.cut = !b.cut; } }); sfx('grass'); });
  const loop = (n) => { if (!on) return; const dt = Math.min(.04, (n - last) / 1000); last = n; t += dt; draw(dt); requestAnimationFrame(loop); };
  new IntersectionObserver(([e]) => { const was = on; on = e.isIntersecting; if (on && !was) { last = performance.now(); requestAnimationFrame(loop); } }).observe(cv); addEventListener('resize', size); size(); draw(1);
  return { setNight(n) { target = n ? 0 : 1; } };
}
