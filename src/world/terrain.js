// The voxel grid: generation, light, meshing.
import * as THREE from 'three';
import { LAYER as L, hash2 } from '../tiles.js';

export const W = 128, D = 64, H = 32, G = 8; // G = y of the grass block at village level
export const idx = (x, y, z) => x + z * W + y * W * D;

const cube = (top, side = top, bottom = top, o = {}) => ({ k: 'cube', top: L[top], side: L[side], bottom: L[bottom], tex: side, solid: 1, opaque: 1, snd: 'stone', ...o });
const cross = (t, o = {}) => ({ k: 'cross', top: L[t], side: L[t], bottom: L[t], tex: t, solid: 0, opaque: 0, snd: 'grass', ...o });
export const B = [
  null,
  cube('grass_top', 'grass_side', 'dirt', { snd: 'grass' }), // 1
  cube('dirt', 'dirt', 'dirt', { snd: 'dirt' }),
  cube('stone'),
  cube('cobble'),
  cube('planks', 'planks', 'planks', { snd: 'wood' }), // 5
  cube('log_top', 'log_side', 'log_top', { snd: 'wood' }),
  cube('leaves', 'leaves', 'leaves', { opaque: 0, leaf: 1, snd: 'grass' }),
  cube('window', 'window', 'window', { light: 12, snd: 'glass' }),
  { k: 'water', top: L.water, side: L.water, bottom: L.water, tex: 'water', solid: 0, opaque: 0, snd: 'splash' },
  cube('sand', 'sand', 'sand', { snd: 'dirt' }), // 10
  cube('path', 'grass_side', 'dirt', { snd: 'dirt' }),
  cube('farmland', 'dirt', 'dirt', { snd: 'dirt' }),
  cross('wheat'),
  cross('tallgrass'),
  cross('poppy'), // 15
  cross('dandelion'),
  cross('cornflower'),
  { k: 'torch', top: L.torch, side: L.torch, bottom: L.torch, tex: 'torch', solid: 0, opaque: 0, light: 14, snd: 'wood' },
  { k: 'fence', top: L.planks, side: L.planks, bottom: L.planks, tex: 'planks', solid: 1, opaque: 0, tall: 1, snd: 'wood' },
  cube('spruce', 'spruce', 'spruce', { snd: 'wood' }), // 20
  cube('door_top', 'door_top', 'door_top', { snd: 'wood' }),
  cube('door_bottom', 'door_bottom', 'door_bottom', { snd: 'wood' }),
  cube('birch_side', 'birch_side', 'birch_side', { snd: 'wood' }),
  cube('birch_leaves', 'birch_leaves', 'birch_leaves', { opaque: 0, leaf: 1, snd: 'grass' }),
  cube('cherry_leaves', 'cherry_leaves', 'cherry_leaves', { opaque: 0, leaf: 1, snd: 'grass' }), // 25
  cube('tnt_top', 'tnt_side', 'tnt_top', { snd: 'grass' }),
  cube('hay_top', 'hay_side', 'hay_top', { snd: 'grass' }),
  cube('glowstone', 'glowstone', 'glowstone', { light: 15, snd: 'glass' }),
  cube('coal_ore'), cube('iron_ore'), // 29 30
  cube('bricks'),
  cube('pumpkin', 'pumpkin', 'pumpkin', { snd: 'wood' }),
  cube('bookshelf', 'bookshelf', 'planks', { snd: 'wood' }),
  cube('crafting_top', 'planks', 'planks', { snd: 'wood' }),
];
export const ID = { AIR: 0, GRASS: 1, DIRT: 2, STONE: 3, COBBLE: 4, PLANKS: 5, LOG: 6, LEAVES: 7, WINDOW: 8, WATER: 9, SAND: 10, PATH: 11, FARM: 12, WHEAT: 13, TALL: 14, POPPY: 15, DANDE: 16, CORN: 17, TORCH: 18, FENCE: 19, SPRUCE: 20, DOORT: 21, DOORB: 22, BIRCH: 23, BLEAF: 24, CLEAF: 25, TNT: 26, HAY: 27, GLOW: 28, COAL: 29, IRON: 30, BRICK: 31, PUMP: 32, BOOK: 33, CRAFT: 34 };

const smooth = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const vnoise = (x, z, s) => {
  const xi = Math.floor(x), zi = Math.floor(z), u = smooth(0, 1, x - xi), v = smooth(0, 1, z - zi);
  const a = hash2(xi, zi, s), b = hash2(xi + 1, zi, s), c = hash2(xi, zi + 1, s), d = hash2(xi + 1, zi + 1, s);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};

export class Terrain {
  constructor() {
    this.v = new Uint8Array(W * H * D); this.sky = new Uint8Array(W * H * D); this.blk = new Uint8Array(W * H * D);
    this.doors = []; this.chimneys = [];
    this.generate(); this.light();
  }
  get(x, y, z) { return x < 0 || z < 0 || y < 0 || x >= W || z >= D || y >= H ? 0 : this.v[idx(x, y, z)]; }
  set(x, y, z, b) { if (x >= 0 && z >= 0 && y >= 0 && x < W && z < D && y < H) this.v[idx(x, y, z)] = b; }
  solid(x, y, z) { const b = this.get(x, y, z); return b ? B[b].solid : 0; }

  generate() {
    const set = (x, y, z, b) => this.set(x, y, z, b), C = W / 2;
    // hills rise behind the village and off to the sides
    this.hgt = (x, z) => {
      const back = D - z, side = Math.abs(x - C);
      const r = smooth(27, 58, back) * (5 + vnoise(x / 9, z / 9, 2) * 9) + smooth(26, 56, side) * smooth(6, 18, back) * (vnoise(x / 8, z / 8, 5) * 6);
      return G + Math.round(r + (back > 26 ? (vnoise(x / 4, z / 4, 7) - .5) * 1.6 : 0) * smooth(26, 36, back));
    };
    const pond = (x, z) => ((x - C - 12) / 6.2) ** 2 + ((z - (D - 7)) / 2.9) ** 2 + (vnoise(x / 2, z / 2, 4) - .5) * .5;
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
      const h = Math.max(G, this.hgt(x, z)), p = pond(x, z);
      for (let y = 0; y <= h; y++) {
        let b = y === h ? ID.GRASS : y > h - 3 - (hash2(x, z, 1) > .6 ? 1 : 0) ? ID.DIRT : ID.STONE;
        if (b === ID.STONE) { const r = hash2(x * 3 + y, z * 7 + y * 11, 8); if (r > .95) b = r > .975 ? ID.IRON : ID.COAL; }
        if (h > G + 9 && y > h - 2) b = hash2(x, z, 6) > .5 ? ID.STONE : b;
        set(x, y, z, b);
      }
      if (p < 1.35 && z < D - 1) set(x, h, z, ID.SAND);
      if (p < 1) { set(x, G, z, ID.WATER); set(x, G - 1, z, ID.SAND); }
      this.v[idx(x, G, z)] === ID.GRASS && (() => {
        const r = hash2(x, z, 21), m = vnoise(x / 5, z / 5, 12);
        if (h > G + 9) return;
        if (r < .17 + m * .16) set(x, h + 1, z, ID.TALL);
        else if (r > .985) set(x, h + 1, z, ID.POPPY); else if (r > .965) set(x, h + 1, z, ID.DANDE); else if (r > .955) set(x, h + 1, z, ID.CORN);
      })();
    }
    const Z = (k) => D - k; // k blocks behind the front edge
    const clear = (x0, x1, z0, z1, y1 = G + 9) => { for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { for (let y = G + 1; y <= y1; y++) set(x, y, z, 0); if (this.get(x, G, z) !== ID.WATER) set(x, G, z, ID.GRASS); } };

    // paths: a main street and a lane to the front
    const pathAt = (x, z) => { if (this.get(x, G, z) === ID.GRASS && hash2(x, z, 31) > .1) { set(x, G, z, ID.PATH); set(x, G + 1, z, 0); } };
    for (let x = C - 34; x <= C + 34; x++) for (let k = 13; k <= 15; k++) pathAt(x, Z(k) + Math.round(Math.sin(x / 7)));
    for (let k = 1; k <= 13; k++) for (let i = -1; i <= 1; i++) pathAt(C + i + Math.round(Math.sin(k / 3)), Z(k));

    const house = (x, k, w, d, h, o = {}) => {
      const z1 = Z(k), z0 = z1 - d + 1, x1 = x + w - 1, wall = o.wall || ID.PLANKS, roof = o.roof || ID.SPRUCE, post = o.post || ID.LOG;
      clear(x - 1, x1 + 1, z0 - 1, z1 + 1, G + 14);
      for (let X = x; X <= x1; X++) for (let q = z0; q <= z1; q++) {
        set(X, G, q, ID.COBBLE);
        const edge = X === x || X === x1 || q === z0 || q === z1, corner = (X === x || X === x1) && (q === z0 || q === z1);
        for (let y = 1; y <= h; y++) set(X, G + y, q, corner ? post : edge ? (y === 1 ? ID.COBBLE : wall) : 0);
      }
      const dx = o.door ?? x + (w >> 1);
      set(dx, G + 1, z1, ID.DOORB); set(dx, G + 2, z1, ID.DOORT); set(dx, G, z1 + 1, ID.PATH);
      for (let q = z1 + 1; q <= Z(13); q++) set(dx, G, q, ID.PATH);
      for (let X = x + 1; X < x1; X++) if (Math.abs(X - dx) > 1 || (h > 4 && X !== dx)) { if ((X - x) % 2 === 0 || w < 7) { if (Math.abs(X - dx) > 1) set(X, G + 2, z1, ID.WINDOW); if (h > 4) set(X, G + 5, z1, ID.WINDOW); } }
      set(x, G + 2, z0 + (d >> 1), ID.WINDOW); set(x1, G + 2, z0 + (d >> 1), ID.WINDOW);
      set(dx + 1, G + 2, z1 + 1, ID.TORCH);
      // gable roof, ridge along x
      const half = Math.ceil((d + 2) / 2);
      for (let i = 0; i < half; i++) for (let X = x - 1; X <= x1 + 1; X++) {
        set(X, G + h + i, z0 - 1 + i, roof); set(X, G + h + i, z1 + 1 - i, roof);
        if (X === x || X === x1) for (let q = z0 + i; q <= z1 - i; q++) if (q > z0 - 1 + i && q < z1 + 1 - i) set(X, G + h + i, q, wall);
      }
      if (o.chimney) { const cx = x1 - 1, cz = z0 + 1; for (let y = h; y < h + half + 2; y++) set(cx, G + y, cz, ID.BRICK); this.chimneys.push([cx + .5, G + h + half + 2.2, cz + .5]); }
      this.doors.push({ x: dx + .5, z: z1 + 1.5 });
    };
    house(C - 17, 17, 9, 6, 4, { chimney: 1, door: C - 14 });
    house(C - 4, 18, 7, 6, 6, { roof: ID.BRICK, chimney: 1 });
    house(C + 8, 16, 6, 5, 4, { wall: ID.BIRCH, roof: ID.SPRUCE });
    house(C + 18, 18, 9, 6, 4, { chimney: 1 });
    house(C - 31, 18, 7, 6, 4, { wall: ID.BIRCH });

    // well
    { const x = C - 8, z = Z(11); clear(x - 1, x + 2, z - 1, z + 2);
      for (let a = -1; a <= 2; a++) for (let b = -1; b <= 2; b++) { const e = a === -1 || a === 2 || b === -1 || b === 2; set(x + a, G, z + b, e ? ID.COBBLE : ID.WATER); if (e) set(x + a, G + 1, z + b, ID.COBBLE); if ((a === -1 || a === 2) && (b === -1 || b === 2)) for (let y = 2; y <= 3; y++) set(x + a, G + y, z + b, ID.FENCE); set(x + a, G + 4, z + b, ID.COBBLE); } }
    // farm
    for (let x = C + 14; x <= C + 24; x++) for (let k = 11; k >= 11; k--) { }
    { const x0 = C - 29, x1 = C - 19; clear(x0 - 1, x1 + 1, Z(12), Z(8));
      for (let x = x0; x <= x1; x++) for (let k = 8; k <= 12; k++) { const e = x === x0 || x === x1 || k === 8 || k === 12; set(x, G, Z(k), e ? ID.LOG : k === 10 ? ID.WATER : ID.FARM); if (!e && k !== 10) set(x, G + 1, Z(k), ID.WHEAT); }
      set(x1 + 1, G + 1, Z(9), ID.HAY); set(x1 + 1, G + 1, Z(10), ID.HAY); set(x1 + 1, G + 2, Z(10), ID.HAY); set(x0 - 1, G + 1, Z(9), ID.PUMP); }
    // paddock on the left of the meadow
    { const x0 = C - 15, x1 = C - 4; for (let x = x0; x <= x1; x++) { set(x, G + 1, Z(8), ID.FENCE); } for (let k = 3; k <= 8; k++) set(x0, G + 1, Z(k), ID.FENCE); }
    set(C + 5, G + 1, Z(12), ID.CRAFT); set(C + 6, G + 1, Z(12), ID.BOOK);
    // lamp posts
    [[C - 21, 12], [C + 4, 11], [C + 17, 12], [C + 28, 12], [C - 2, 4], [C - 35, 13]].forEach(([x, k]) => { for (let y = 1; y <= 3; y++) set(x, G + y, Z(k), ID.FENCE); set(x, G + 4, Z(k), ID.GLOW); });

    // trees
    const tree = (x, k, kind = 0, h = 4) => {
      const z = Z(k), y0 = Math.max(G, this.hgt(x, z)); if (![ID.GRASS, ID.DIRT, ID.STONE].includes(this.get(x, y0, z))) return;
      const lf = [ID.LEAVES, ID.BLEAF, ID.CLEAF][kind], lg = kind === 1 ? ID.BIRCH : ID.LOG, R = kind === 2 ? 3 : 2;
      for (let y = h - 2; y <= h + 1; y++) { const r = y > h - 1 ? R - 1 : R; for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) { if (Math.abs(a) === r && Math.abs(b) === r && (y === h + 1 || hash2(x + a, z + b, y) > .5)) continue; if (!this.get(x + a, y0 + y, z + b)) set(x + a, y0 + y, z + b, lf); } }
      for (let y = 1; y <= h; y++) set(x, y0 + y, z, lg);
    };
    tree(C + 16, 11, 2, 5); tree(C - 21, 19, 0, 5); tree(C + 15, 21, 1, 6); tree(C - 7, 25, 0, 6); tree(C + 5, 25, 1, 6); tree(C + 29, 9, 0, 5); tree(C - 33, 9, 2, 5); tree(C - 18, 6, 1, 5); tree(C + 22, 5, 0, 4);
    for (let i = 0; i < 95; i++) {
      const x = 4 + ((hash2(i, 1, 40) * (W - 8)) | 0), k = 27 + ((hash2(i, 2, 40) * 33) | 0);
      tree(x, k, hash2(i, 3, 40) > .72 ? 1 : hash2(i, 5, 40) > .94 ? 2 : 0, 4 + ((hash2(i, 4, 40) * 3) | 0));
    }
  }

  light() {
    const { v, sky, blk } = this; sky.fill(0); blk.fill(0);
    const LY = W * D, q = [];
    for (let x = 0; x < W; x++) for (let z = 0; z < D; z++) {
      let l = 15;
      for (let y = H - 1; y >= 0; y--) { const i = idx(x, y, z), b = v[i] && B[v[i]]; if (b && b.opaque) break; if (b && b.leaf) l = Math.max(l - 3, 5); sky[i] = l; }
    }
    const spread = (arr, queue) => {
      for (let h = 0; h < queue.length; h++) {
        const i = queue[h], l = arr[i] - 1; if (l <= 0) continue;
        const x = i % W, z = ((i / W) | 0) % D, y = (i / LY) | 0;
        const go = (j) => { if (arr[j] < l && !(v[j] && B[v[j]].opaque)) { arr[j] = l; queue.push(j); } };
        if (x) go(i - 1); if (x < W - 1) go(i + 1); if (z) go(i - W); if (z < D - 1) go(i + W); if (y) go(i - LY); if (y < H - 1) go(i + LY);
      }
    };
    for (let i = 0; i < v.length; i++) if (sky[i] > 1) { const x = i % W, z = ((i / W) | 0) % D; if ((x && sky[i - 1] < sky[i] - 1) || (x < W - 1 && sky[i + 1] < sky[i] - 1) || (z && sky[i - W] < sky[i] - 1) || (z < D - 1 && sky[i + W] < sky[i] - 1)) q.push(i); }
    spread(sky, q);
    const q2 = []; for (let i = 0; i < v.length; i++) if (v[i] && B[v[i]].light) { blk[i] = B[v[i]].light; q2.push(i); }
    spread(blk, q2);
  }
  lightAt(x, y, z) { x |= 0; y |= 0; z |= 0; if (x < 0 || z < 0 || x >= W || z >= D || y >= H || y < 0) return [15, 0]; const i = idx(x, y, z); return [this.sky[i], this.blk[i]]; }
}

// ---------- meshing ----------
const FACES = [ // normal, u axis, v axis, shade
  { n: [1, 0, 0], u: [0, 0, -1], v: [0, 1, 0], s: .7 }, { n: [-1, 0, 0], u: [0, 0, 1], v: [0, 1, 0], s: .7 },
  { n: [0, 1, 0], u: [1, 0, 0], v: [0, 0, -1], s: 1 }, { n: [0, -1, 0], u: [1, 0, 0], v: [0, 0, 1], s: .5 },
  { n: [0, 0, 1], u: [1, 0, 0], v: [0, 1, 0], s: .86 }, { n: [0, 0, -1], u: [-1, 0, 0], v: [0, 1, 0], s: .8 },
];
const AO = [.48, .68, .84, 1];
class Buf {
  constructor() { this.p = []; this.uv = []; this.a = []; this.b = []; this.i = []; }
  // a = layer, shade, sway, top ; b = sky, block, emissive
  vert(x, y, z, u, v, layer, shade, sway, top, sky, blk, em) { this.p.push(x, y, z); this.uv.push(u, v); this.a.push(layer, shade, sway, top); this.b.push(sky / 15, blk / 15, em); }
  quad(flip) { const n = this.p.length / 3 - 4; flip ? this.i.push(n + 1, n + 2, n + 3, n + 1, n + 3, n) : this.i.push(n, n + 1, n + 2, n, n + 2, n + 3); }
  geo() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('a', new THREE.Float32BufferAttribute(this.a, 4)); g.setAttribute('b', new THREE.Float32BufferAttribute(this.b, 3)); g.setIndex(this.i);
    return g;
  }
}
export function meshChunk(t, cx, cz, S = 16) {
  const s = new Buf(), w = new Buf(), { v, sky, blk } = t;
  const occ = (x, y, z) => { const b = t.get(x, y, z); return b && B[b].opaque ? 1 : 0; };
  const lit = (x, y, z) => { if (x < 0 || z < 0 || x >= W || z >= D || y >= H) return [15, 0]; if (y < 0) return [0, 0]; const i = idx(x, y, z); return [sky[i], blk[i]]; };
  const box = (x, y, z, x0, y0, z0, x1, y1, z1, layer, l) => {
    for (const f of FACES) {
      for (const [cu, cv] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const c = [0, 1, 2].map((k) => { const m = f.n[k] + (f.u[k] * (cu * 2 - 1)) + (f.v[k] * (cv * 2 - 1)); return m > 0 ? 1 : 0; });
        const X = c[0] ? x1 : x0, Y = c[1] ? y1 : y0, Q = c[2] ? z1 : z0;
        const uu = f.n[0] ? Q : X, vv = f.n[1] ? Q : Y;
        s.vert(x + X, y + Y, z + Q, uu, vv, layer, f.s, 0, 0, l[0], l[1], 0);
      }
      s.quad();
    }
  };
  for (let y = 0; y < H; y++) for (let z = cz * S; z < cz * S + S; z++) for (let x = cx * S; x < cx * S + S; x++) {
    const id = v[idx(x, y, z)]; if (!id) continue; const b = B[id], here = lit(x, y, z);
    if (b.k === 'cross') {
      const j = id === ID.WHEAT ? 0 : (hash2(x, z, 3) - .5) * .35, e = .07;
      for (const [ax, az, bx, bz] of [[e, e, 1 - e, 1 - e], [e, 1 - e, 1 - e, e]]) {
        [[ax, az, 0, 0], [bx, bz, 1, 0], [bx, bz, 1, 1], [ax, az, 0, 1]].forEach(([X, Q, uu, vv]) => s.vert(x + X + j, y + vv * .95, z + Q, uu, vv, b.top, 1, vv, 0, here[0], here[1], 0)); s.quad();
      }
    } else if (b.k === 'torch') box(x, y, z, 7 / 16, 0, 7 / 16, 9 / 16, 10 / 16, 9 / 16, b.top, [15, 15]);
    else if (b.k === 'fence') {
      box(x, y, z, 6 / 16, 0, 6 / 16, 10 / 16, 1, 10 / 16, b.top, here);
      const con = (X, Q) => t.get(X, y, Q) === id;
      for (const yy of [6 / 16, 12 / 16]) { if (con(x + 1, z)) box(x, y, z, 10 / 16, yy, 7 / 16, 1 + 6 / 16, yy + 3 / 16, 9 / 16, b.top, here); if (con(x, z + 1)) box(x, y, z, 7 / 16, yy, 10 / 16, 9 / 16, yy + 3 / 16, 1 + 6 / 16, b.top, here); }
    } else if (b.k === 'water') {
      if (t.get(x, y + 1, z)) continue; const l = lit(x, y + 1, z);
      [[0, 1], [1, 1], [1, 0], [0, 0]].forEach(([X, Q]) => w.vert(x + X, y + .86, z + Q, X, 1 - Q, b.top, 1, 0, 1, l[0], l[1], 0)); w.quad();
    } else for (let fi = 0; fi < 6; fi++) {
      const f = FACES[fi], nx = x + f.n[0], ny = y + f.n[1], nz = z + f.n[2];
      if (ny < 0 || nz < 0 || nx < 0 || nx >= W) continue;
      const nb = t.get(nx, ny, nz); if (nb && (B[nb].opaque || (b.leaf && nb === id && hash2(x, y, z) > .35))) continue;
      const layer = fi === 2 ? b.top : fi === 3 ? b.bottom : b.side, sh = [];
      for (const [cu, cv] of [[0, 0], [1, 0], [1, 1], [0, 1]]) {
        const su = cu * 2 - 1, sv = cv * 2 - 1;
        const P = (i, j) => [nx + f.u[0] * i + f.v[0] * j, ny + f.u[1] * i + f.v[1] * j, nz + f.u[2] * i + f.v[2] * j];
        const p1 = P(su, 0), p2 = P(0, sv), p3 = P(su, sv), o1 = occ(...p1), o2 = occ(...p2), o3 = occ(...p3);
        const ao = o1 && o2 ? 0 : 3 - o1 - o2 - o3; let n = 1, l = lit(nx, ny, nz), a = l[0], c = l[1];
        [[p1, o1], [p2, o2], [p3, o3]].forEach(([p, o]) => { if (!o) { const q = lit(...p); a += q[0]; c += q[1]; n++; } });
        const c3 = [0, 1, 2].map((k) => (f.n[k] + f.u[k] * su + f.v[k] * sv > 0 ? 1 : 0)); sh.push(ao);
        s.vert(x + c3[0], y + c3[1], z + c3[2], cu, cv, layer, f.s * AO[ao], 0, fi === 2 ? 1 : 0, a / n, c / n, b.light ? 1 : 0);
      }
      s.quad(sh[0] + sh[2] < sh[1] + sh[3]);
    }
  }
  return { solid: s.geo(), water: w.p.length ? w.geo() : null };
}
