// The rock behind the page. Rows continue the 3D world's front face, block for block.
import { tile, tileColors, hash2, tileURL } from './tiles.js';
import { sfx } from './audio.js';
import { $, $$, el, fx, advance } from './util.js';
export function initGround(tileSize, onMine) {
  const cv = $('#strata'), g = cv.getContext('2d'), root = $('#ground'); let T = 48, cols = 0, rows = 0, map = [], count = 0;
  const pick = (x, y) => { // x measured from page centre so it matches the world
    const p = y / rows, r = hash2(x, y, 5), v = hash2(x >> 1, y >> 1, 9), cave = hash2(Math.floor(x / 3), Math.floor(y / 2), 14);
    if (y >= rows - 1) return 'dirt'; if (y > rows - 4) return r > .3 ? 'dirt' : 'stone';
    if (y < 3 && r > .85) return 'dirt'; if (y > 4 && cave > .93) return 'dark_back';
    const deep = p + (r - .5) * .16 > .5; if (v > .8 && r > .35) { const q = hash2(x >> 1, y >> 1, 77); if (!deep) return q < .45 ? 'coal_ore' : q < .75 ? 'iron_ore' : q < .88 ? 'lapis_ore' : 'gold_ore'; return q < .35 ? 'diamond_ore' : q < .5 ? 'emerald_ore' : q < .75 ? 'gold_ore' : 'deepslate'; }
    return deep ? 'deepslate' : 'stone';
  };
  const at = (x, y) => (x < 0 || y < 0 || x >= cols || y >= rows ? 'stone' : map[y * cols + x]);
  function cell(x, y) {
    const n = map[y * cols + x]; g.drawImage(tile(n), x * 16, y * 16); const sh = hash2(x - cols / 2, y, 3) * .1 + (n === 'dark_back' ? 0 : .14); g.fillStyle = `rgba(0,0,0,${sh})`; g.fillRect(x * 16, y * 16, 16, 16);
    if (n === 'dark_back') { g.fillStyle = '#0007'; if (at(x, y - 1) !== n) g.fillRect(x * 16, y * 16, 16, 5); if (at(x - 1, y) !== n) g.fillRect(x * 16, y * 16, 3, 16); if (at(x + 1, y) !== n) g.fillRect(x * 16 + 13, y * 16, 3, 16); }
  }
  function build() {
    T = tileSize(innerWidth); document.documentElement.style.setProperty('--tile', T + 'px');
    const c = Math.ceil(innerWidth / T / 2) * 2 + 2, r = Math.ceil(root.offsetHeight / T); if (c === cols && r === rows && cv.style.width === c * T + 'px') return; cols = c; rows = r; cv.width = cols * 16; cv.height = rows * 16; cv.style.width = cols * T + 'px'; cv.style.height = rows * T + 'px';
    map = Array.from({ length: cols * rows }, (_, i) => pick((i % cols) - cols / 2, (i / cols) | 0)); for (let y = 0; y < rows; y++) for (let x = 0; x < cols; x++) cell(x, y); torches();
  }
  function torches() {
    const box = $('#torches'); box.textContent = ''; const top = root.getBoundingClientRect().top, W = root.clientWidth, col = Math.min(816, W - 28), gap = (W - col) / 2;
    $$('section', root).forEach((s, i) => { const y = s.getBoundingClientRect().top - top + 130, side = i % 2 ? 1 : -1, off = gap > T * 1.6 ? col / 2 + Math.min(gap / 2, T * 1.6) : col / 2 - T * .2; const t = el('i'); t.style.left = W / 2 + side * off + 'px'; t.style.top = y + 'px'; if (gap <= T * 1.6) t.style.top = y - 72 + 'px'; box.append(t); });
  }
  cv.addEventListener('click', (e) => {
    const r = cv.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / T), y = Math.floor((e.clientY - r.top) / T), n = at(x, y); if (n === 'dark_back') return;
    map[y * cols + x] = 'dark_back'; for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) if (x + i >= 0 && y + j >= 0 && x + i < cols && y + j < rows) cell(x + i, y + j);
    fx(e.clientX, e.clientY, tileColors(n), 16); const ore = n.endsWith('_ore'); sfx(n === 'dirt' ? 'dirt' : 'stone'); if (ore) { sfx('xp'); if (n === 'diamond_ore') advance('diamond', 'Diamonds!', 'tile:diamond_ore'); } onMine?.(++count, n);
  });
  const s = document.documentElement.style; s.setProperty('--t-dirt', `url(${tileURL('dirt')})`); s.setProperty('--t-planks', `url(${tileURL('planks')})`); s.setProperty('--t-torch', `url(${tileURL('torch')})`);
  $$('[data-tile]').forEach((n) => (n.style.backgroundImage = `url(${tileURL(n.dataset.tile)})`));
  let t; const later = () => { clearTimeout(t); t = setTimeout(build, 120); }; new ResizeObserver(later).observe(root); addEventListener('resize', later); build();
}
