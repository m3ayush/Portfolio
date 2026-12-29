// Pixel item icons: brand marks are rasterised to 20px; the rest are drawn by hand.
import icons from './icons.json';
import { tile } from './tiles.js';
const PAL = { k: '#17130f', w: '#ffffff', g: '#a9a9b2', b: '#8a5a2b', c: '#5cebe0', C: '#2aa8a4', r: '#e8574a', o: '#d8602a', y: '#ffe14a', d: '#23306b', s: '#fff27a', p: '#7a3fb0', P: '#9a5fd0', t: '#2f7fd8', l: '#5fc048', G: '#2c8f6a' };
const ART = {
  pickaxe: ['....kkkk....', '...kcccck...', '....kkccck..', '......kwcck.', '.....kybkck.', '....kybk.kck', '...kybk..kck', '..kybk...kck', '.kybk....kk.', 'kybk........', 'kbk.........', 'kk..........'],
  bone: ['........kk..', '.......kwwk.', '.......kwwwk', '......kwwwwk', '.....kwwgkk.', '....kwwgk...', '...kwwgk....', '.kkwwgk.....', 'kwwwwk......', 'kwwwk.......', '.kwwk.......', '..kk........'],
  fish: ['............', '.....kkk....', '...kkrrrkk..', 'kk.krrrrrrk.', 'krkrrrrrwkk.', 'krrrrorrrrrk', 'krrroorrrrk.', 'krkrrrrrrk..', 'kk.kkrrkk...', '.....kk.....', '............', '............'],
  clock: ['....kkkk....', '..kkyyyykk..', '.kyyttttyyk.', '.kyttsttyyk.', 'kyttsssttsyk'.replace('tsyk', 'ttyk'), 'kytttsttttyk', 'kyddddddddyk', 'kyddddwdddyk', '.kyddwwddyk.', '.kyyddddyyk.', '..kkyyyykk..', '....kkkk....'],
  bucket: ['............', '..kkkkkkkk..', '.kwwwwwwwwk.', 'kwttttttttwk', 'kgwwwwwwwwgk', '.kgggggggwk.', '.kgggggggwk.', '.kkgggggwkk.', '..kgggggwk..', '..kggggwwk..', '...kkkkkk...', '............'],
  genai: ['.....kk.....', '....kwwk....', '....kwwk....', '...kwyywk...', 'kkkwyyyywkkk', 'kwwyyyyyywwk', 'kkwwyyyywwkk', '..kwyyyywk..', '..kwyywwwk..', '.kwwwkkwwwk.', '.kwwk..kwwk.', '..kk....kk..'],
  rag: ['............', '..kkkkkkkkk.', '.kppppppppk.', '.kpPPPPPPpk.', '.kpPyyyyPpk.', '.kpPPyyPPpk.', '.kpPyyyyPpk.', '.kpPPPPPPpk.', '.kppppppppk.', '.kwwwwwwwwk.', '.kppppppppk.', '..kkkkkkkkk.'],
  semantic: ['............', '...kkkkkk...', '..kllllllk..', '.klGGGGGGlk.', 'klGGyyyyGGlk', 'klGyykkyyGlk', 'klGyykkyyGlk', 'klGGyyyyGGlk', '.klGGGGGGlk.', '..kllllllk..', '...kkkkkk...', '............'],
  vector: ['..kk........', '.kttk.......', 'kttttk......', '.kttk...kk..', '.kttk..kwwk.', '.kttk.kwwk..', '.kttkkwwk...', '.kttkwwk.kk.', '.kttwwkkkrrk', '.krrrrrrrrrr', '..kkkkkkkrrk', '.........kk.'],
  prompt: ['..........kk', '.........kwk', '........kwwk', '.......kwwgk', '......kwwgk.', '.....kwwgk..', '....kwwgk...', '...kwwgk....', '...kwgk.....', '..kbkk......', '.kbk........', 'kkk.........'],
  llm: ['............', '.kkkkkkkkkk.', 'kttttttttttk', 'ktwwtwwtwwtk', 'ktwwtwwtwwtk', 'kttttttttttk', 'ktwwwwwwtttk', 'kttttttttttk', '.kkkttkkkkk.', '...ktk......', '...kk.......', '............'],
  rest: ['............', '....g..g....', '....w..w....', '....w..w....', '..kkkkkkkk..', '..kooooook..', '..koyyyyok..', '..kkooookk..', '....kook....', '.....kg.....', '.....kg.....', '...kggg.....'],
  cicd: ['............', '...kkkkkk.k.', '..kllllllklk', '.kllkkkkllk.', '.klk...kllk.', '.klk...kkkk.', '.kkkk...klk.', '.kllk...klk.', '.kllkkkkllk.', 'klkllllllk..', '.k.kkkkkk...', '............'],
  heart: ['.kk...kk....', 'krrk.krrk...', 'krwrkrrrk...', 'krrrrrrrk...', '.krrrrrk....', '..krrrk.....', '...krk......', '....k.......'],
};
const LIGHT = new Set(['express', 'next', 'vercel', 'github']);
const cache = {};
export function disc(color, S = 32) {
  const c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), m = (S - 1) / 2;
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const d = Math.hypot(x - m, y - m) / m; if (d > 1) continue; g.fillStyle = d > .93 ? '#000' : d < .09 ? '#fff' : d < .36 ? color : ((x - m) * (y - m) > 0 && Math.abs(Math.abs(x - m) - Math.abs(y - m)) < S * .13) ? '#5a5a66' : Math.floor(d * 14) % 2 ? '#26262c' : '#33333b'; g.fillRect(x, y, 1, 1); }
  return c;
}
export function icon(id) {
  if (cache[id]) return cache[id];
  const c = document.createElement('canvas'); c.width = c.height = 24; const g = c.getContext('2d', { willReadFrequently: true });
  if (id === 'disc') g.drawImage(disc('#5fae4e', 24), 0, 0);
  else if (id === 'note') { g.imageSmoothingEnabled = false; g.drawImage(tile('spruce'), 1, 1, 22, 22); g.fillStyle = '#000'; g.fillRect(1, 1, 22, 1); g.fillRect(1, 22, 22, 1); g.fillRect(1, 1, 1, 22); g.fillRect(22, 1, 1, 22); g.fillStyle = PAL.l; g.fillRect(9, 6, 8, 3); g.fillRect(9, 6, 2, 10); g.fillRect(15, 6, 2, 9); g.fillRect(6, 14, 5, 4); g.fillRect(12, 13, 5, 4); }
  else if (id.startsWith('tile:')) { g.imageSmoothingEnabled = false; const t = tile(id.slice(5)); // little isometric block
    const face = (a, b, cc, d, e, f, sh) => { g.setTransform(a / 16, b / 16, cc / 16, d / 16, e, f); g.drawImage(t, 0, 0); g.fillStyle = `rgba(0,0,0,${sh})`; g.fillRect(0, 0, 16, 16); g.setTransform(1, 0, 0, 1, 0, 0); };
    if (id === 'tile:torch') g.drawImage(t, 0, 0, 24, 24); else { const top = id === 'tile:tnt_side' ? tile('tnt_top') : t; face(11, 5.5, 0, 12, 1, 6.5, .2); face(11, -5.5, 0, 12, 12, 12, .42); g.setTransform(11 / 16, 5.5 / 16, 11 / 16, -5.5 / 16, 1, 6.5); g.drawImage(top, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); } }
  else if (ART[id]) ART[id].forEach((r, y) => [...r].forEach((ch, x) => { if (PAL[ch]) { g.fillStyle = PAL[ch]; g.fillRect(x * 2, y * 2, 2, 2); } }));
  else if (icons[id]) {
    const s = document.createElement('canvas'); s.width = s.height = 24; const q = s.getContext('2d', { willReadFrequently: true }); q.translate(2, 2); q.scale(20 / 24, 20 / 24); q.fill(new Path2D(icons[id].path));
    const a = q.getImageData(0, 0, 24, 24).data, on = (x, y) => x >= 0 && y >= 0 && x < 24 && y < 24 && a[(y * 24 + x) * 4 + 3] > 110; let hex = LIGHT.has(id) ? '#f2f2f2' : icons[id].hex; if (id === 'mysql') hex = '#5f9fd0'; if (id === 'cpp') hex = '#4d8fd6'; if (id === 'java') hex = '#f08b2c'; if (id === 'html') hex = '#f0602f';
    for (let y = 0; y < 24; y++) for (let x = 0; x < 24; x++) { if (on(x, y)) { g.fillStyle = hex; g.fillRect(x, y, 1, 1); if (!on(x, y - 1)) { g.fillStyle = '#fff6'; g.fillRect(x, y, 1, 1); } else if (!on(x, y + 1)) { g.fillStyle = '#0005'; g.fillRect(x, y, 1, 1); } } else if (on(x - 1, y) || on(x + 1, y) || on(x, y - 1) || on(x, y + 1)) { g.fillStyle = '#17130f'; g.fillRect(x, y, 1, 1); } }
  }
  return (cache[id] = c);
}
export function paintIcon(canvas, id) { const s = icon(id); canvas.width = s.width; canvas.height = s.height; canvas.getContext('2d').drawImage(s, 0, 0); return canvas; }
export function iconEl(id) { return paintIcon(document.createElement('canvas'), id); }
