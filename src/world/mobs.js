// Box-model mobs with procedurally painted skins, plus their behaviour.
import * as THREE from 'three';
import { rng } from '../tiles.js';
import { ID, W, D, G } from './terrain.js';

const mix = (cols) => (g, r, x, y, w, h) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { g.fillStyle = cols[(r() * cols.length) | 0]; g.fillRect(x + i, y + j, 1, 1); } };
const SHADE = [.72, .72, 1, .5, .92, .8]; // +x -x +y -y +z -z
const FN = ['R', 'L', 'T', 'B', 'F', 'K'];

class Skin {
  constructor(seed) { this.c = document.createElement('canvas'); this.c.width = this.c.height = 128; this.g = this.c.getContext('2d'); this.r = rng(seed); this.x = 0; this.y = 0; this.rh = 0; this.parts = []; }
  rect(w, h) { if (this.x + w > 128) { this.x = 0; this.y += this.rh; this.rh = 0; } const o = [this.x, this.y]; this.x += w; this.rh = Math.max(this.rh, h); return o; }
  // size in px; at = centre offset in px relative to pivot
  box([w, h, d], at, base, detail) {
    const geo = new THREE.BoxGeometry(w / 16, h / 16, d / 16), uv = geo.attributes.uv, col = new Float32Array(72);
    const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
    dims.forEach(([fw, fh], f) => {
      fw = Math.max(1, Math.round(fw)); fh = Math.max(1, Math.round(fh));
      const [x, y] = this.rect(fw, fh); mix(base)(this.g, this.r, x, y, fw, fh);
      if (detail) { this.g.save(); this.g.beginPath(); this.g.rect(x, y, fw, fh); this.g.clip(); detail((c, a, b, ww = 1, hh = 1) => { this.g.fillStyle = c; this.g.fillRect(x + a, y + b, ww, hh); }, FN[f], fw, fh, this.r); this.g.restore(); }
      for (let i = 0; i < 4; i++) {
        const k = f * 4 + i; uv.setXY(k, (x + uv.getX(k) * fw) / 128, 1 - (y + (1 - uv.getY(k)) * fh) / 128);
        col[k * 3] = col[k * 3 + 1] = col[k * 3 + 2] = SHADE[f];
      }
    });
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.translate(at[0] / 16, at[1] / 16, at[2] / 16);
    return geo;
  }
  tex() { const t = new THREE.CanvasTexture(this.c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; t.colorSpace = THREE.NoColorSpace; return t; }
}
const eyes = (d, y, a, b, white, pupil, w = 1) => { d(white, a, y, w + 1, 1); d(white, b, y, w + 1, 1); d(pupil, a + w, y, 1, 1); d(pupil, b, y, 1, 1); };

// Each def: parts = [name, pivot(px), geometry]
const DEFS = {
  cow(s) {
    const c = ['#443626', '#3d3021', '#4b3c2b'], patch = (d, f, w, h, r) => { for (let i = 0; i < 5; i++) d('#dcdcdc', (r() * w) | 0, (r() * h) | 0, 3 + ((r() * 3) | 0), 2 + ((r() * 3) | 0)); };
    return { h: 1.4, r: .55, parts: [['body', [0, 17, 0], s.box([12, 10, 18], [0, 0, 0], c, (d, f, w, h, r) => { patch(d, f, w, h, r); if (f === 'B') d('#e8a9a0', 4, 1, 4, 5); })],
      ['head', [0, 20, 9], s.box([8, 8, 6], [0, 0, 3], c, (d, f) => { if (f === 'F') { eyes(d, 3, 0, 6, '#fff', '#111'); d('#dcdcdc', 3, 0, 2, 4); d('#cfcfcf', 2, 5, 4, 3); d('#8b8b8b', 2, 6, 1, 1); d('#8b8b8b', 5, 6, 1, 1); } }), s.box([1, 3, 1], [4.5, 4, 2], ['#d8d8d0', '#c4c4bc']), s.box([1, 3, 1], [-4.5, 4, 2], ['#d8d8d0', '#c4c4bc'])],
      ...legs(s, [4, 12, 4], 4, 6, c, (d, f, w, h) => d('#2a2118', 0, h - 2, w, 2))] };
  },
  pig(s) {
    const c = ['#f0a5a2', '#ea9a97', '#f4b0ad'];
    return { h: .9, r: .45, parts: [['body', [0, 10, 0], s.box([10, 8, 16], [0, 0, 0], c)],
      ['head', [0, 12, 8], s.box([8, 8, 8], [0, 0, 2], c, (d, f) => { if (f === 'F') eyes(d, 3, 0, 6, '#fff', '#111'); }), s.box([4, 3, 1], [0, -1.5, 6.5], ['#e88b88'], (d, f) => { if (f === 'F') { d('#8c3d3a', 0, 1); d('#8c3d3a', 3, 1); } })],
      ...legs(s, [4, 6, 4], 3, 6, c)] };
  },
  sheep(s) {
    const w = ['#eceae6', '#e2e0db', '#f5f3f0'], k = ['#c8a891', '#bf9e87'];
    return { h: 1.3, r: .5, parts: [['body', [0, 15, 0], s.box([12, 12, 17], [0, 0, 0], w)],
      ['head', [0, 19, 8], s.box([6, 6, 7], [0, 0, 2.5], k, (d, f) => { if (f === 'F') { eyes(d, 2, 0, 4, '#fff', '#111'); d('#e8b0a8', 2, 4, 2, 1); } }), s.box([7.2, 7.2, 5], [0, .6, 1.2], w)],
      ...legs(s, [4, 12, 4], 3, 5.5, k, (d, f, ww) => d('#e9e7e2', 0, 0, ww, 5))] };
  },
  chicken(s) {
    const w = ['#f2f2f2', '#e6e6e6'];
    return { h: .75, r: .3, parts: [['body', [0, 8, 0], s.box([6, 6, 8], [0, 0, 0], w)],
      ['head', [0, 11, 4], s.box([4, 6, 3], [0, 2, 0], w, (d, f) => { if (f === 'R' || f === 'L') d('#111', 1, 1); if (f === 'F') { d('#111', 0, 1); d('#111', 3, 1); } }), s.box([4, 2, 2], [0, 2, 2.5], ['#e0a32c']), s.box([2, 2, 1], [0, 0, 2], ['#c9271c'])],
      ['wl', [3.5, 11, 0], s.box([1, 4, 6], [0, -2, 0], ['#dcdcdc', '#eee'])], ['wr', [-3.5, 11, 0], s.box([1, 4, 6], [0, -2, 0], ['#dcdcdc', '#eee'])],
      ['l0', [1.5, 5, 0], s.box([1, 5, 1], [0, -2.5, 0], ['#e0a32c'])], ['l1', [-1.5, 5, 0], s.box([1, 5, 1], [0, -2.5, 0], ['#e0a32c'])]] };
  },
  villager(s) {
    const k = ['#bd8b72', '#b5836a', '#c4927a'], robe = ['#5a3d28', '#523723', '#62432d'];
    return { h: 1.95, r: .35, parts: [['body', [0, 17, 0], s.box([8, 19, 6], [0, -1.5, 0], robe, (d, f, w) => { if (f === 'F') { d('#3e2919', 3, 0, 2, 19); d('#c9a34a', 3, 7, 2, 1); } if (f === 'T') d('#3e2919', 0, 0, w, 6); })],
      ['head', [0, 24, 0], s.box([8, 10, 8], [0, 5, 0], k, (d, f) => { if (f === 'F') { d('#4a2f1f', 1, 3, 6, 1); d('#fff', 1, 4); d('#2f7a3c', 2, 4); d('#2f7a3c', 5, 4); d('#fff', 6, 4); d('#8f6350', 2, 8, 4, 1); } }), s.box([2, 4, 2], [0, 2, 5], ['#a8765e'])],
      ['arms', [0, 20, 2], s.box([12, 4, 4], [0, -3, 2], robe, (d, f) => { if (f === 'F') d('#bd8b72', 4, 0, 4, 4); })],
      ['l0', [2, 7, 0], s.box([4, 7, 4], [0, -3.5, 0], ['#4b4b4b', '#434343'])], ['l1', [-2, 7, 0], s.box([4, 7, 4], [0, -3.5, 0], ['#4b4b4b', '#434343'])]] };
  },
  golem(s) {
    const c = ['#d8d0c6', '#cdc4b9', '#e0d9d0'], vine = (d, f, w, h, r) => { if (f === 'F' || f === 'R') { let x = (r() * w) | 0; for (let y = 0; y < h; y++) { d('#6d8a3c', x, y); if (r() > .6) x += r() > .5 ? 1 : -1; if (r() > .8) d('#86a84c', x + 1, y); } } };
    return { h: 2.7, r: .7, parts: [['body', [0, 26, 0], s.box([18, 12, 11], [0, 1, 0], c, vine), s.box([9, 5, 6], [0, -7.5, 0], c)],
      ['head', [0, 33, 3], s.box([8, 10, 8], [0, 5, 0], c, (d, f) => { if (f === 'F') { d('#6b5f54', 1, 3, 6, 1); d('#b3261c', 1, 4, 2, 1); d('#b3261c', 5, 4, 2, 1); } }), s.box([2, 4, 2], [0, 3, 5], ['#b5a598'])],
      ['a0', [11, 32, 0], s.box([4, 28, 6], [0, -13, 0], c, vine)], ['a1', [-11, 32, 0], s.box([4, 28, 6], [0, -13, 0], c, vine)],
      ['l0', [4, 16, 0], s.box([6, 16, 5], [0, -8, 0], c)], ['l1', [-4, 16, 0], s.box([6, 16, 5], [0, -8, 0], c)]] };
  },
  zombie(s) {
    const k = ['#4f7a3e', '#476f37', '#588546'], sh = ['#1f8a8a', '#1b7d7d', '#249595'], pt = ['#3f3a86', '#39347a', '#463f92'];
    return { h: 1.95, r: .35, parts: [['body', [0, 18, 0], s.box([8, 12, 4], [0, 0, 0], sh, (d, f, w, h) => { if (f === 'F') { d('#4f7a3e', 3, 0, 2, 1); d('#17696a', 5, 8, 3, 3); } })],
      ['head', [0, 24, 0], s.box([8, 8, 8], [0, 4, 0], k, (d, f) => { if (f === 'F') { d('#101a0c', 1, 3, 2, 1); d('#101a0c', 5, 3, 2, 1); d('#36592a', 3, 4, 2, 2); d('#2c4a22', 2, 6, 4, 1); } })],
      ['a0', [6, 22, 0], s.box([4, 12, 4], [0, -4, 0], k, (d, f, w) => { if (f !== 'B') d('#1f8a8a', 0, 0, w, 5); })], ['a1', [-6, 22, 0], s.box([4, 12, 4], [0, -4, 0], k, (d, f, w) => { if (f !== 'B') d('#1f8a8a', 0, 0, w, 5); })],
      ['l0', [2, 12, 0], s.box([4, 12, 4], [0, -6, 0], pt, (d, f, w, h) => d('#4b4b4b', 0, h - 3, w, 3))], ['l1', [-2, 12, 0], s.box([4, 12, 4], [0, -6, 0], pt, (d, f, w, h) => d('#4b4b4b', 0, h - 3, w, 3))]] };
  },
  creeper(s) {
    const c = ['#4fae44', '#6cc25f', '#3f9437', '#88d47c', '#57b84b', '#a9dfa0'];
    return { h: 1.7, r: .4, parts: [['body', [0, 12, 0], s.box([8, 12, 4], [0, 0, 0], c)],
      ['head', [0, 18, 0], s.box([8, 8, 8], [0, 4, 0], c, (d, f) => { if (f === 'F') { d('#0c0f0b', 1, 2, 2, 2); d('#0c0f0b', 5, 2, 2, 2); d('#0c0f0b', 3, 4, 2, 3); d('#0c0f0b', 2, 5, 1, 3); d('#0c0f0b', 5, 5, 1, 3); } })],
      ...legs(s, [4, 6, 4], 2, 4, c, (d, f, w, h) => d('#2d2d2d', 0, h - 1, w, 1))] };
  },
  enderman(s) {
    const c = ['#141414', '#0e0e0e', '#1b1b1b'];
    return { h: 2.9, r: .35, parts: [['body', [0, 36, 0], s.box([8, 12, 4], [0, 0, 0], c)],
      ['head', [0, 42, 0], s.box([8, 8, 8], [0, 4, 0], c, (d, f) => { if (f === 'F') { d('#e079fa', 0, 4, 3, 1); d('#e079fa', 5, 4, 3, 1); d('#cc00fa', 1, 4); d('#cc00fa', 6, 4); } })],
      ['a0', [5, 41, 0], s.box([2, 30, 2], [0, -14, 0], c)], ['a1', [-5, 41, 0], s.box([2, 30, 2], [0, -14, 0], c)],
      ['l0', [2, 30, 0], s.box([2, 30, 2], [0, -15, 0], c)], ['l1', [-2, 30, 0], s.box([2, 30, 2], [0, -15, 0], c)]] };
  },
};
function legs(s, [w, h, d], dx, dz, cols, det) {
  return [[dx, dz], [-dx, dz], [dx, -dz], [-dx, -dz]].map(([x, z], i) => [['l0', 'l1', 'l1', 'l0'][i] + (i > 1 ? 'b' : ''), [x, h, z], s.box([w, h, d], [0, -h / 2, 0], cols, det)]);
}
const VOICE = { cow: 'moo', pig: 'oink', sheep: 'baa', chicken: 'cluck', villager: 'hrm', golem: 'clang', zombie: 'groan', creeper: 'fuse', enderman: 'warp' };
const SPEED = { cow: .7, pig: .8, sheep: .7, chicken: .9, villager: 1, golem: .8, zombie: .85, creeper: .9, enderman: 1.6 };
export const HOSTILE = new Set(['zombie', 'creeper', 'enderman']);
const lib = {};
const shadowGeo = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2);
const shadowMat = new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: .28, depthWrite: false });
const R = (a, b) => a + Math.random() * (b - a);
const turn = (a, b, k) => { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; };

export class Mob {
  constructor(world, type, x, z, box) {
    const def = lib[type] || (() => { const s = new Skin(type.length * 97 + type.charCodeAt(0)); const d = DEFS[type](s); d.tex = s.tex(); return (lib[type] = d); })();
    Object.assign(this, { world, type, x, z, h: def.h, r: def.r, box, yaw: R(0, 6), t: R(0, 9), walk: 0, state: 'idle', timer: R(0, 3), hp: type === 'golem' ? 99 : 3, hurt: 0, vy: 0, kx: 0, kz: 0, fuse: 0, graze: 0, born: 0, dead: 0 });
    this.y = this.ground(x, z, 30);
    this.root = new THREE.Group(); this.mat = new THREE.MeshBasicMaterial({ map: def.tex, vertexColors: true });
    this.p = {};
    for (const [name, piv, ...geos] of def.parts) {
      const grp = new THREE.Group(); grp.position.set(piv[0] / 16, piv[1] / 16, piv[2] / 16);
      geos.forEach((g) => grp.add(new THREE.Mesh(g, this.mat))); this.root.add(grp); this.p[name] = grp;
    }
    if (type === 'zombie') { this.p.a0.rotation.x = this.p.a1.rotation.x = -1.45; }
    this.sh = new THREE.Mesh(shadowGeo, shadowMat); this.sh.scale.set(def.r * 2.4, 1, def.r * 2.6);
    world.mobRoot.add(this.root, this.sh);
  }
  get hostile() { return HOSTILE.has(this.type); }
  ground(x, z, from) { const t = this.world.terrain; let y = Math.min(30, Math.floor(from) + 1); while (y > 1 && !t.solid(x | 0, y - 1, z | 0)) y--; return y; }
  canStep(nx, nz) {
    const t = this.world.terrain, X = Math.floor(nx), Z = Math.floor(nz), y = Math.round(this.y);
    if (nx < 3 || nx > W - 3 || nz < 4 || nz > D - .7) return false;
    if (this.box && (nx < this.box[0] || nx > this.box[1] || nz < this.box[2] || nz > this.box[3])) return false;
    if (t.get(X, y - 1, Z) === ID.WATER || t.get(X, y - 1, Z) === ID.FARM) return false;
    const b = t.get(X, y, Z); if (b === ID.FENCE) return false;
    if (t.solid(X, y, Z)) return !t.solid(X, y + 1, Z) && !t.solid(X, y + 2, Z) && y <= G + 3;
    return !t.solid(X, y + 1, Z);
  }
  say(g = 0) { this.world.sfx(VOICE[this.type], g); }
  hit(dx, dz) {
    const w = this.world; this.hurt = .35; this.kx = dx * 4; this.kz = dz * 4; this.vy = 4.2;
    if (this.type === 'enderman') { this.teleport(); return; }
    w.sfx('hurt'); this.hp--;
    if (this.hp <= 0) { this.dead = .01; this.say(); }
  }
  pet() {
    this.say(); this.world.burst(this.x, this.y + this.h + .2, this.z, [[230, 40, 50], [255, 110, 120]], 7, { up: 1.6, spread: .5, size: .11, grav: -.6 });
    this.vy = 3.6; this.timer = 2; this.state = 'idle'; this.look = 1.6; this.world.emit('pet', this.type);
  }
  teleport() {
    const w = this.world; w.sfx('warp'); w.burst(this.x, this.y + 1.4, this.z, [[204, 0, 250], [120, 30, 180]], 26, { up: 1, spread: .9 });
    for (let i = 0; i < 20; i++) { const nx = this.x + R(-9, 9), nz = Math.min(D - 1.5, Math.max(D - 24, this.z + R(-6, 6))); if (this.canStep(nx, nz) && this.ground(nx, nz, this.y) === this.y) { this.x = nx; this.z = nz; break; } }
    w.burst(this.x, this.y + 1.4, this.z, [[204, 0, 250], [120, 30, 180]], 26, { up: 1, spread: .9 });
  }
  go(x, z, s = 'walk') { this.tx = x; this.tz = z; this.state = s; this.timer = R(5, 9); }
  update(dt, night) {
    const w = this.world, T = w.terrain, P = this.p; this.t += dt; this.born += dt; this.timer -= dt;
    if (this.dead) {
      this.dead += dt; this.root.rotation.z = Math.min(1, this.dead * 3) * Math.PI / 2; this.mat.color.setRGB(1, .35, .35);
      if (this.dead > .8) { w.burst(this.x, this.y + .5, this.z, [[230, 230, 230], [190, 190, 190]], 18, { up: 1, spread: .8, grav: -.4 }); w.sfx('xp'); w.emit('kill', this.type); return false; }
      return true;
    }
    // --- decide
    const ptr = w.pointer, near = ptr.on && Math.hypot(ptr.x - this.x, ptr.z - this.z);
    if (this.type === 'villager') {
      if (night > .5 && this.state !== 'home' && this.state !== 'in') { const d = T.doors.reduce((a, b) => (Math.hypot(b.x - this.x, b.z - this.z) < Math.hypot(a.x - this.x, a.z - this.z) ? b : a)); this.home = d; this.go(d.x, d.z, 'home'); this.timer = 30; }
      if (this.state === 'home' && (Math.hypot(this.tx - this.x, this.tz - this.z) < .5 || this.timer < 0)) { this.state = 'in'; this.root.visible = this.sh.visible = false; w.sfx('wood', 200); }
      if (this.state === 'in') { if (night < .3) { this.state = 'idle'; this.timer = R(0, 2); this.x = this.home.x; this.z = this.home.z; this.y = this.ground(this.x, this.z, G + 2); this.root.visible = this.sh.visible = true; } return true; }
    }
    if (this.hostile && night < .35) { this.burn = (this.burn || 0) + dt; if (this.type === 'enderman') { if (this.burn > 1) { this.teleport(); return false; } } else { if (Math.random() < dt * 14) w.burst(this.x + R(-.3, .3), this.y + R(.3, this.h), this.z + .3, [[255, 160, 30], [255, 90, 20], [255, 230, 90]], 2, { up: 1.4, spread: .2, grav: -1 }); if (this.burn > 2.4 + (this.r * this.t) % 2) { this.hurt = .3; this.hp = 0; this.dead = .01; this.say(); } } }
    if (this.type === 'creeper') {
      if (near && near < 2.6) { if (!this.fuse) w.sfx('fuse', 900); this.fuse += dt; this.state = 'idle'; this.timer = 1; } else { this.fuse = Math.max(0, this.fuse - dt * 1.5); if (near && near < 11 && this.state !== 'walk') this.go(ptr.x, ptr.z); }
      if (this.fuse > 1.5) { w.explode(this.x, this.y + .5, this.z, 2.6); w.emit('creeper'); return false; }
    }
    if (this.type === 'golem') { const z = w.mobs.find((m) => m.type === 'zombie' && !m.dead && Math.hypot(m.x - this.x, m.z - this.z) < 9); if (z) { this.go(z.x, z.z); if (Math.hypot(z.x - this.x, z.z - this.z) < 1.6 && !(this.swing > 0)) { this.swing = .6; const a = Math.atan2(z.x - this.x, z.z - this.z); z.hp = 1; z.hit(Math.sin(a), Math.cos(a)); z.vy = 8; w.sfx('clang'); } } }
    if (this.timer < 0) {
      if (this.state === 'idle' || this.graze) { this.graze = 0; for (let i = 0; i < 6; i++) { const a = R(0, 6.28), d = R(2, 6), nx = this.x + Math.sin(a) * d, nz = this.z + Math.cos(a) * d; if (this.hostile && i < 3 && ptr.on) { this.go(ptr.x + R(-2, 2), ptr.z + R(-2, 2)); break; } if (this.canStep(nx, nz)) { this.go(nx, nz); break; } } this.timer = R(3, 6); }
      else { this.state = 'idle'; this.timer = R(1.5, 5); const under = T.get(this.x | 0, Math.round(this.y) - 1, this.z | 0); if ((this.type === 'cow' || this.type === 'sheep') && under === ID.GRASS && Math.random() < .7) { this.graze = .01; this.timer = 3; } }
      if (Math.random() < .16) this.say(2500);
    }
    // --- move
    let moving = false;
    if ((this.state === 'walk' || this.state === 'home') && !this.fuse) {
      const dx = this.tx - this.x, dz = this.tz - this.z, d = Math.hypot(dx, dz);
      if (d < .25) { if (this.state === 'walk') { this.state = 'idle'; this.timer = R(1, 4); } }
      else {
        const want = Math.atan2(dx, dz) + (this.avoid || 0); this.yaw = turn(this.yaw, want, Math.min(1, dt * 6));
        const s = SPEED[this.type] * dt * (this.state === 'home' ? 1.7 : 1), nx = this.x + Math.sin(this.yaw) * s, nz = this.z + Math.cos(this.yaw) * s;
        if (this.canStep(nx + Math.sin(this.yaw) * this.r, nz + Math.cos(this.yaw) * this.r)) { this.x = nx; this.z = nz; moving = true; this.avoid = (this.avoid || 0) * (1 - dt); if (Math.random() < dt * .04) this.avoid = 0; }
        else { this.avoid = (this.avoid || 0) + dt * (this.side ||= Math.random() < .5 ? 4 : -4); if (Math.abs(this.avoid) > 5) { this.avoid = 0; this.side = 0; this.state = this.state === 'home' ? 'home' : 'idle'; if (this.state === 'home') this.timer = Math.min(this.timer, 1); } }
      }
    } else if (near && near < 7 && !this.graze) this.yaw = turn(this.yaw, Math.atan2(ptr.x - this.x, ptr.z - this.z), Math.min(1, dt * 1.6));
    if (this.kx || this.kz) { const nx = this.x + this.kx * dt, nz = this.z + this.kz * dt; if (this.canStep(nx, nz)) { this.x = nx; this.z = nz; } this.kx *= 1 - dt * 5; this.kz *= 1 - dt * 5; if (Math.abs(this.kx) + Math.abs(this.kz) < .1) this.kx = this.kz = 0; }
    const gy = this.ground(this.x, this.z, Math.max(this.y, Math.floor(this.y) + (T.solid(this.x | 0, Math.floor(this.y), this.z | 0) ? 1 : 0)));
    this.vy -= 22 * dt; this.y += this.vy * dt; if (this.y <= gy) { this.y = Math.min(gy, this.y + dt * 9); if (this.y >= gy - .02) this.y = gy; this.vy = Math.max(0, this.vy); }
    // --- animate
    this.walk += dt * (moving ? 9 * SPEED[this.type] + 2 : 0); const amp = (this.amp = (this.amp || 0) + ((moving ? .65 : 0) - (this.amp || 0)) * Math.min(1, dt * 9)), sw = Math.sin(this.walk) * amp;
    if (P.l0) P.l0.rotation.x = sw; if (P.l1) P.l1.rotation.x = -sw; if (P.l0b) P.l0b.rotation.x = -sw; if (P.l1b) P.l1b.rotation.x = sw;
    if (this.type === 'enderman') { P.a0.rotation.x = -sw * .5; P.a1.rotation.x = sw * .5; }
    if (this.type === 'zombie') { P.a0.rotation.z = Math.sin(this.t * 1.3) * .06; P.a1.rotation.z = -P.a0.rotation.z; }
    if (this.type === 'golem') { this.swing = Math.max(0, (this.swing || 0) - dt); const k = this.swing > 0 ? -2.4 * Math.sin((this.swing / .6) * Math.PI) : 0; P.a0.rotation.x = k - sw * .4; P.a1.rotation.x = k + sw * .4; }
    if (P.wl) { const f = this.y > gy + .05 || Math.sin(this.t * .7) > .96 ? Math.abs(Math.sin(this.t * 22)) * 1.2 : 0; P.wl.rotation.z = f; P.wr.rotation.z = -f; }
    let hx = 0, hy = Math.sin(this.t * .5) * .25;
    if (this.graze) {
      this.graze += dt; hx = .95 + Math.sin(this.graze * 11) * .16; hy = 0;
      if (this.graze > 2 && this.graze < 90) { const X = (this.x + Math.sin(this.yaw)) | 0, Z = (this.z + Math.cos(this.yaw)) | 0, y = Math.round(this.y) - 1; if (T.get(X, y, Z) === ID.GRASS && Z < D - 1) w.eat(X, y, Z); this.graze = 100; } else if (this.graze > 100.6) { this.graze = 0; }
    }
    P.head.rotation.x += (hx - P.head.rotation.x) * Math.min(1, dt * 7); P.head.rotation.y += (hy - P.head.rotation.y) * Math.min(1, dt * 4);
    if (this.hurt > 0) this.hurt -= dt;
    const [r, g, b] = w.lightRGB(this.x, this.y + .6, this.z), fl = this.fuse && Math.sin(this.fuse * 22) > 0 ? 2.4 : 1, hu = this.hurt > 0 ? .4 : 1;
    this.mat.color.setRGB(Math.min(3, r * fl + (this.hurt > 0 ? .3 : 0)), g * fl * hu, b * fl * hu);
    const sc = Math.min(1, this.born * 3) * (1 + this.fuse * .16); this.root.scale.setScalar(sc);
    this.root.position.set(this.x - W / 2, this.y, this.z - D); this.root.rotation.set(0, this.yaw, 0);
    this.sh.position.set(this.x - W / 2, gy + .02, this.z - D); this.sh.rotation.y = this.yaw;
    return true;
  }
  dispose() { this.world.mobRoot.remove(this.root, this.sh); this.mat.dispose(); }
}
