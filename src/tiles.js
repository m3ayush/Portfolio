// Every texture on the site is painted here, in code, at 16x16.
// No game assets are used anywhere.

export function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export const hash2 = (x, y, s = 0) => {
  let h = Math.imul(x, 374761393) + Math.imul(y, 668265263) + Math.imul(s, 1274126177);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const px = (g, c, x, y, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const noise = (g, r, cols, x0 = 0, y0 = 0, w = 16, h = 16) => {
  for (let y = y0; y < y0 + h; y++) for (let x = x0; x < x0 + w; x++) px(g, cols[(r() * cols.length) | 0], x, y);
};
const blobs = (g, r, cols, n, max = 3) => {
  for (let i = 0; i < n; i++) px(g, cols[(r() * cols.length) | 0], (r() * 16) | 0, (r() * 16) | 0, 1 + ((r() * max) | 0), 1);
};

const DIRT = ['#8a6141', '#7d5639', '#946a48', '#6f4b31', '#866043'];
const GRASS = ['#6aa84a', '#5f9c41', '#77b554', '#548d39', '#6fae4e'];
const STONE = ['#7f7f7f', '#787878', '#868686', '#727272', '#7c7c7c'];
const DEEP = ['#4a4a50', '#44444a', '#515158', '#3d3d43', '#48484e'];
const PLANK = ['#b38d56', '#a9844f', '#bb965e', '#b08a53'];
const SPRUCE = ['#6e4f2d', '#664828', '#765634', '#6a4c2b'];

const dirt = (g, r) => { noise(g, r, DIRT); blobs(g, r, ['#5e3f29', '#a0775a', '#6f4b31'], 12, 2); };
const stone = (g, r) => { noise(g, r, STONE); blobs(g, r, ['#6b6b6b', '#8f8f8f', '#747474'], 20, 4); };
const deep = (g, r) => { noise(g, r, DEEP); blobs(g, r, ['#36363c', '#5a5a62'], 22, 5); };
const planks = (g, r, c, dark) => {
  noise(g, r, c);
  for (let y = 3; y < 16; y += 4) px(g, dark, 0, y, 16, 1);
  [[5, 0], [12, 4], [3, 8], [10, 12]].forEach(([x, y]) => px(g, dark, x, y, 1, 3));
};
const ore = (base, a, b, c) => (g, r) => {
  base(g, r);
  [[2, 2], [9, 1], [5, 6], [11, 7], [1, 10], [7, 12], [12, 12]].forEach(([x, y]) => {
    px(g, '#00000055', x, y + 1, 4, 2); px(g, a, x, y, 3, 2); px(g, b, x + 1, y, 1, 1); px(g, c, x + 2, y + 1, 1, 1);
  });
};
const cobble = (g, r) => {
  g.fillStyle = '#5c5c5c'; g.fillRect(0, 0, 16, 16);
  [[0, 0, 5, 4], [6, 0, 5, 3], [12, 1, 4, 4], [1, 5, 4, 4], [6, 4, 5, 5], [12, 6, 4, 4], [0, 10, 6, 3], [7, 10, 4, 5], [12, 11, 4, 4], [1, 14, 5, 2]]
    .forEach(([x, y, w, h]) => { noise(g, r, ['#8a8a8a', '#828282', '#929292', '#7a7a7a'], x, y, w, h); px(g, '#a2a2a2', x, y, w - 1, 1); px(g, '#6c6c6c', x, y + h - 1, w, 1); });
};
const leaves = (cols) => (g, r) => {
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (r() > 0.13) px(g, cols[(r() * cols.length) | 0], x, y);
};
const wool = (c) => (g, r) => { noise(g, r, c); };

export const PAINT = {
  grass_top: (g, r) => { noise(g, r, GRASS); blobs(g, r, ['#4b8232', '#82c15e'], 16, 2); },
  grass_side: (g, r) => {
    dirt(g, r);
    for (let x = 0; x < 16; x++) { const h = 3 + ((r() * 3) | 0); for (let y = 0; y < h; y++) px(g, GRASS[(r() * 5) | 0], x, y); px(g, '#4b8232', x, h - 1); }
  },
  dirt, stone, cobble, deepslate: deep,
  planks: (g, r) => planks(g, r, PLANK, '#7f6138'),
  spruce: (g, r) => planks(g, r, SPRUCE, '#452f18'),
  log_side: (g, r) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) px(g, ['#6b5433', '#5c472a', '#745c39', '#4d3b22'][((hash2(x, (y / 5) | 0, 3) * 4) | 0)], x, y); blobs(g, r, ['#3e2f1b'], 8, 1); },
  log_top: (g, r) => { noise(g, r, ['#b0905a', '#a88852', '#ba9a64']); g.strokeStyle = '#8a6d40'; for (const i of [3, 5, 7]) g.strokeRect(i + .5, i + .5, 15 - 2 * i, 15 - 2 * i); g.strokeStyle = '#5c472a'; g.strokeRect(.5, .5, 15, 15); },
  birch_side: (g, r) => { noise(g, r, ['#d8d8d2', '#cfcfc8', '#e2e2dc']); blobs(g, r, ['#3b3b38', '#55554f'], 9, 4); },
  leaves: leaves(['#3f7a2a', '#356b23', '#4a8a32', '#2c5a1c']),
  birch_leaves: leaves(['#7ba24a', '#6c9340', '#8ab356', '#5d8235']),
  cherry_leaves: leaves(['#e8a6c4', '#dd93b5', '#f3bdd5', '#cf7fa4']),
  window: (g, r) => { px(g, '#ffd778', 0, 0, 16, 16); noise(g, r, ['#ffdc86', '#ffcf66', '#ffe39a'], 1, 1, 14, 14); px(g, '#5b4022', 0, 0, 16, 1); px(g, '#5b4022', 0, 15, 16, 1); px(g, '#5b4022', 0, 0, 1, 16); px(g, '#5b4022', 15, 0, 1, 16); px(g, '#6e4f2d', 7, 1, 2, 14); px(g, '#6e4f2d', 1, 7, 14, 2); px(g, '#fff6d0', 3, 3, 2, 1); px(g, '#fff6d0', 11, 10, 2, 1); },
  water: (g, r) => { noise(g, r, ['#3f6fd8', '#3a68cf', '#4678e0']); for (let i = 0; i < 9; i++) px(g, '#6f9bf0', (r() * 13) | 0, (r() * 16) | 0, 2 + ((r() * 4) | 0), 1); },
  sand: (g, r) => { noise(g, r, ['#dccf9f', '#d5c795', '#e3d7a9', '#cfc08c']); },
  path: (g, r) => { noise(g, r, ['#9b7f4a', '#a5894f', '#8f7442', '#ad925a']); blobs(g, r, ['#7c6336', '#bba16a'], 12, 2); },
  farmland: (g, r) => { noise(g, r, ['#52341f', '#5b3b24', '#4a2e1b']); for (let y = 1; y < 16; y += 4) px(g, '#3b2414', 0, y, 16, 1); },
  wheat: (g, r) => { for (let x = 1; x < 16; x += 2) { const h = 9 + ((r() * 5) | 0); px(g, '#a8923a', x, 16 - h, 1, h); px(g, '#dcc05a', x, 16 - h, 1, 5); px(g, '#e8d27a', x + (r() > .5 ? 1 : -1), 17 - h, 1, 2); } },
  tallgrass: (g, r) => { for (let i = 0; i < 13; i++) { const x = 1 + ((r() * 14) | 0), h = 5 + ((r() * 10) | 0), l = r() > .5 ? 1 : -1; for (let k = 0; k < h; k++) px(g, k > h - 3 ? '#8ccb63' : ['#5f9c41', '#548d39', '#6aa84a'][i % 3], x + (k > h * .65 ? l : 0), 15 - k); } },
  poppy: (g) => { px(g, '#4b8232', 7, 9, 1, 7); px(g, '#5f9c41', 8, 12, 2, 1); px(g, '#d8322a', 5, 5, 5, 4); px(g, '#f0574a', 6, 4, 3, 2); px(g, '#2a1512', 7, 6, 1, 2); },
  dandelion: (g) => { px(g, '#4b8232', 7, 10, 1, 6); px(g, '#5f9c41', 5, 13, 2, 1); px(g, '#ffd83a', 5, 7, 5, 3); px(g, '#fff07a', 6, 6, 3, 2); },
  cornflower: (g) => { px(g, '#4b8232', 7, 9, 1, 7); px(g, '#4a72d8', 5, 5, 5, 4); px(g, '#86a6f5', 6, 4, 2, 2); px(g, '#283f8a', 7, 7, 1, 1); },
  torch: (g) => { px(g, '#6e4f2d', 7, 8, 2, 8); px(g, '#8a673d', 7, 8, 1, 8); px(g, '#ffd23e', 7, 6, 2, 2); px(g, '#fff6c0', 7, 6, 1, 1); },
  door_top: (g, r) => { planks(g, r, ['#8a6636', '#815e31', '#926d3b'], '#5a401f'); px(g, '#bfe0ee', 3, 3, 4, 4); px(g, '#bfe0ee', 9, 3, 4, 4); px(g, '#5a401f', 0, 0, 1, 16); px(g, '#5a401f', 15, 0, 1, 16); },
  door_bottom: (g, r) => { planks(g, r, ['#8a6636', '#815e31', '#926d3b'], '#5a401f'); px(g, '#5a401f', 0, 0, 1, 16); px(g, '#5a401f', 15, 0, 1, 16); px(g, '#2f2f2f', 12, 1, 2, 2); },
  coal_ore: ore(stone, '#2c2c2c', '#444', '#1a1a1a'),
  iron_ore: ore(stone, '#d8af93', '#f0d2bd', '#a87f63'),
  gold_ore: ore(stone, '#fcd843', '#fff6a0', '#c99a1c'),
  redstone_ore: ore(stone, '#d11a10', '#ff5a4a', '#8a0a05'),
  diamond_ore: ore(deep, '#5cebe0', '#d2fffb', '#2aa8a4'),
  emerald_ore: ore(deep, '#2fd968', '#b0ffc8', '#138a3a'),
  lapis_ore: ore(stone, '#2450b8', '#5f88e8', '#15306f'),
  bedrock: (g, r) => { noise(g, r, ['#555', '#333', '#777', '#222', '#444']); },
  tnt_side: (g, r) => { noise(g, r, ['#d63a26', '#c93220', '#e04532']); for (let x = 3; x < 16; x += 4) px(g, '#a02414', x, 0, 1, 16); px(g, '#eee', 0, 5, 16, 6); [[1, 'T'], [6, 'N'], [11, 'T']].forEach(([x, c]) => { if (c === 'T') { px(g, '#222', x, 6, 4, 1); px(g, '#222', x + 1, 6, 1, 4); } else { px(g, '#222', x, 6, 1, 4); px(g, '#222', x + 3, 6, 1, 4); px(g, '#222', x + 1, 7, 1, 1); px(g, '#222', x + 2, 8, 1, 1); } }); },
  tnt_top: (g, r) => { noise(g, r, ['#d63a26', '#c93220']); px(g, '#ddd', 4, 4, 8, 8); px(g, '#333', 7, 7, 2, 2); },
  hay_side: (g, r) => { for (let x = 0; x < 16; x++) for (let y = 0; y < 16; y++) px(g, ['#c9a227', '#b8921c', '#d8b53a'][(hash2(x, (y / 4) | 0, 9) * 3) | 0], x, y); px(g, '#a02c1c', 0, 4, 16, 1); px(g, '#a02c1c', 0, 11, 16, 1); },
  hay_top: (g, r) => { noise(g, r, ['#c9a227', '#b8921c', '#d8b53a']); },
  glowstone: (g, r) => { noise(g, r, ['#d8a850', '#ffdf86', '#b8843a', '#fff0b0']); },
  snow: (g, r) => { noise(g, r, ['#f4fbfb', '#eaf4f6', '#fff']); },
  bricks: (g, r) => { g.fillStyle = '#a89484'; g.fillRect(0, 0, 16, 16); for (let y = 0; y < 4; y++) for (let x = -1; x < 2; x++) { const X = x * 8 + (y % 2) * 4; noise(g, r, ['#96513f', '#8a4837', '#a05a47'], Math.max(0, X), y * 4, Math.max(0, Math.min(7, X + 7, 16 - Math.max(0, X))), 3); } },
  bookshelf: (g, r) => { planks(g, r, PLANK, '#7f6138'); for (const y of [2, 9]) { px(g, '#3b2a14', 1, y, 14, 6); for (let x = 1; x < 15; x += 2) { const c = ['#a33', '#36a', '#3a6', '#b83', '#637', '#ccc'][(r() * 6) | 0]; px(g, c, x, y + 1, 2, 5); px(g, '#0003', x + 1, y + 1, 1, 5); } } },
  crafting_top: (g, r) => { planks(g, r, PLANK, '#7f6138'); g.strokeStyle = '#5a3f1f'; g.strokeRect(.5, .5, 15, 15); px(g, '#6e4f2d', 5, 2, 1, 12); px(g, '#6e4f2d', 10, 2, 1, 12); px(g, '#6e4f2d', 2, 5, 12, 1); px(g, '#6e4f2d', 2, 10, 12, 1); },
  pumpkin: (g, r) => { noise(g, r, ['#d8801c', '#cf7614', '#e28c28']); for (let x = 2; x < 16; x += 4) px(g, '#a85a0c', x, 0, 1, 16); },
  wool_red: wool(['#b02e26', '#a02820', '#bd3a32']),
  wool_white: wool(['#e9ecec', '#dfe3e3', '#f4f6f6']),
  dark_back: (g, r) => { deep(g, r); px(g, '#00000088', 0, 0, 16, 16); },
};

export const TILES = Object.keys(PAINT);
export const LAYER = Object.fromEntries(TILES.map((n, i) => [n, i]));
const cache = {};
export function tile(name) {
  if (cache[name]) return cache[name];
  const c = document.createElement('canvas'); c.width = c.height = 16;
  const g = c.getContext('2d', { willReadFrequently: true });
  PAINT[name](g, rng(LAYER[name] * 7919 + 17));
  return (cache[name] = c);
}
const urls = {};
export const tileURL = (name) => urls[name] || (urls[name] = tile(name).toDataURL());

/** All tiles as one RGBA byte array for a WebGL texture array. */
export function tileArray() {
  const out = new Uint8Array(TILES.length * 16 * 16 * 4);
  TILES.forEach((n, i) => {
    const d = tile(n).getContext('2d').getImageData(0, 0, 16, 16).data;
    for (let y = 0; y < 16; y++) out.set(d.subarray((15 - y) * 64, (16 - y) * 64), i * 1024 + y * 64); // flip Y
  });
  return out;
}
/** A few representative colours from a tile, for break particles. */
const pal = {};
export function tileColors(name) {
  if (pal[name]) return pal[name];
  const d = tile(name).getContext('2d').getImageData(0, 0, 16, 16).data, out = [];
  for (let i = 0; i < 1024; i += 52) if (d[i + 3] > 200) out.push([d[i], d[i + 1], d[i + 2]]);
  return (pal[name] = out);
}
