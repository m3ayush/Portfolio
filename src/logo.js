// The title: every cell is a block you can knock out.
import { tile, tileColors } from './tiles.js';
import { sfx } from './audio.js';
import { $, fx, advance } from './util.js';
const F = { A: ['01110', '11011', '11011', '11111', '11011', '11011', '11011'], Y: ['11011', '11011', '11011', '01110', '01110', '01110', '01110'], U: ['11011', '11011', '11011', '11011', '11011', '11011', '01110'], S: ['01111', '11000', '11000', '01110', '00011', '00011', '11110'], H: ['11011', '11011', '11011', '11111', '11011', '11011', '11011'], M: ['1100011', '1110111', '1111111', '1101011', '1100011', '1100011', '1100011'], N: ['110011', '111011', '111111', '110111', '110011', '110011', '110011'] };
export function initLogo() {
  const cv = $('#logo'), g = cv.getContext('2d'), cells = []; let W = 0;
  for (const ch of 'AYUSHMAN') { F[ch].forEach((r, y) => [...r].forEach((b, x) => b === '1' && cells.push({ x: W + x, y, off: 0 }))); W += F[ch][0].length + 1; } W -= 1;
  let s = 16, d = 8, pad = 4; const has = (x, y) => cells.some((c) => c.x === x && c.y === y && !c.off);
  function size() { s = Math.max(6, Math.min(20, Math.floor(Math.min(innerWidth * .92, innerHeight * 1.25) / W))); d = Math.round(s * .62); pad = 3; const r = Math.min(3, devicePixelRatio || 1); cv.width = (W * s + pad * 2) * r; cv.height = (7 * s + d + pad * 2) * r; cv.style.width = cv.width / r + 'px'; cv.style.height = cv.height / r + 'px'; g.setTransform(r, 0, 0, r, 0, 0); g.imageSmoothingEnabled = false; draw(); }
  function draw() {
    g.clearRect(0, 0, cv.width, cv.height); const live = cells.filter((c) => !c.off), st = tile('cobble'), X = (c) => pad + c.x * s, Y = (c) => pad + c.y * s;
    g.fillStyle = '#0c0c0c'; live.forEach((c) => g.fillRect(X(c) - 3, Y(c) - 3, s + 6, s + d + 6));
    live.forEach((c) => { if (has(c.x, c.y + 1)) return; g.drawImage(st, (c.x * 5) % 8, 0, 8, 8, X(c), Y(c) + s, s, d); g.fillStyle = '#000a'; g.fillRect(X(c), Y(c) + s, s, d); });
    live.forEach((c) => { g.drawImage(tile('stone'), (c.x * 8) % 16, (c.y * 8) % 16, 8, 8, X(c), Y(c), s, s); g.fillStyle = `rgba(255,255,255,${.5 - c.y * .035})`; g.fillRect(X(c), Y(c), s, s); const e = Math.max(1, Math.round(s / 8)); g.fillStyle = '#fff9'; if (!has(c.x, c.y - 1)) g.fillRect(X(c), Y(c), s, e); if (!has(c.x - 1, c.y)) g.fillRect(X(c), Y(c), e, s); g.fillStyle = '#0005'; if (!has(c.x, c.y + 1)) g.fillRect(X(c), Y(c) + s - e, s, e); if (!has(c.x + 1, c.y)) g.fillRect(X(c) + s - e, Y(c), e, s); });
  }
  let heal; cv.addEventListener('pointerdown', (e) => {
    const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left - pad) / s), y = Math.floor((e.clientY - r.top - pad) / s), hit = cells.filter((c) => !c.off && Math.hypot(c.x - x, c.y - y) < 1.2); if (!hit.length) return;
    hit.forEach((c) => { c.off = 1; fx(r.left + pad + (c.x + .5) * s, r.top + pad + (c.y + .5) * s, tileColors('stone'), 6); }); sfx('stone'); draw(); advance('logo', 'Identity crisis', 'pickaxe');
    clearInterval(heal); heal = setTimeout(() => { heal = setInterval(() => { const c = cells.find((q) => q.off); if (!c) return clearInterval(heal); c.off = 0; sfx('slot', 60); draw(); }, 70); }, 3500);
  });
  addEventListener('resize', size); size();
}
