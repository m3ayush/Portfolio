// A cat that follows you and a dog that has its own plans.
import { sfx } from './audio.js';
import { $, el, fx, hearts, reduced, advance } from './util.js';
import { iconEl } from './items.js';
const CAT = { body: '#e9dcc6', shade: '#d3c2a6', dark: '#4b3a30', eye: '#5fb7ff', collar: '#d23a2e' }, DOG = { body: '#dcd8d2', shade: '#c0bab2', dark: '#8f8880', eye: '#2a1c12', collar: '#d23a2e' };
const CW = 28, CH = 22; // sprite grid
function drawPet(g, kind, pose, f, mouth) {
  const c = kind === 'cat' ? CAT : DOG, r = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); }; g.clearRect(0, 0, CW, CH); const cat = kind === 'cat';
  if (pose === 'sleep') { const b = f % 2; r(c.shade, 5, 17, 17, 5); r(c.body, 6, 15 - b, 14, 6 + b); r(c.dark, 3, 19, 6, 2); r(c.body, 17, 14, 8, 7); if (cat) { r(c.dark, 21, 17, 4, 3); r(c.dark, 17, 12, 2, 2); r(c.dark, 22, 12, 2, 2); } else { r(c.dark, 17, 13, 2, 4); r('#2a1c12', 24, 17, 2, 2); r(c.shade, 22, 18, 3, 2); } r('#2a1c12', 20, 16, 2, 1); return; }
  if (pose === 'sit') { const w = [0, 1, 2, 1][f % 4]; if (cat) { r(c.dark, 5 - (w > 1), 14, 2, 7); r(c.dark, 5 - w, 12, 2, 3); } else { r(c.body, 4, 15 - w, 4, 2); r(c.dark, 3, 13 - w, 2, 3); } r(c.shade, 7, 14, 10, 8); r(c.body, 9, 11, 9, 10); r(c.body, 15, 13, 4, 9); r(cat ? c.dark : c.shade, 15, 20, 4, 2); r(cat ? c.dark : c.shade, 8, 20, 5, 2); r(c.collar, 13, 11, 6, 2); head(13, 3, 0); return; }
  const run = pose === 'run', k = f % 4, L = [[0, 2, 0, -2], [2, 0, -2, 0], [0, -2, 0, 2], [-2, 0, 2, 0]][k], bob = pose === 'stand' ? 0 : k % 2;
  if (cat) { r(c.dark, 2, 5 - bob, 2, 7); r(c.dark, 3, 11 - bob, 4, 2); } else { r(c.body, 1, 8 - bob + (k % 2), 5, 3); r(c.dark, 0, 6 - bob + (k % 2) * 2, 3, 3); }
  const m = pose === 'stand' ? 0 : run ? 1.5 : 1; [[6, 0], [9, 1], [15, 2], [18, 3]].forEach(([x, i]) => { const X = Math.round(x + L[i] * m); r(i % 2 ? c.body : c.shade, X, 15, 2, 5); r(cat ? c.dark : c.shade, X, 20, 2, 2); });
  r(c.body, 5, 10 - bob, 16, 6); r(c.shade, 5, 14 - bob, 16, 2); if (!cat) r(c.body, 13, 9 - bob, 8, 7); r(c.collar, 18, 9 - bob, 3, 4); head(17, 4 - bob, 1);
  function head(x, y, side) { r(c.body, x, y, 8, 7); if (cat) { r(c.dark, x, y - 2, 2, 3); r(c.dark, x + 5, y - 2, 2, 3); r(c.dark, x + 3, y + 3, 5, 4); r(c.eye, x + 2, y + 2, 1, 2); r(c.eye, x + 6, y + 2, 1, 2); r('#e59a9a', x + 5, y + 4); } else { r(c.dark, x, y - 2, 2, 4); r(c.dark, x + 5, y - 2, 2, 3); r(c.shade, x + 6, y + 3, 4, 3); r('#2a1c12', x + 9, y + 3, 2, 1); r(c.eye, x + 4, y + 2, 1, 2); if (mouth) r('#fff', x + 7, y + 5, 5, 2); else if (f % 8 < 4 && side === 0) r('#e8747a', x + 7, y + 6, 2, 2); } }
}
const K = () => (innerWidth < 760 ? 0.72 : 1);
class Pet {
  constructor(kind, x) { this.kind = kind; this.x = x; this.y = innerHeight - 70; this.dir = 1; this.pose = 'sit'; this.f = 0; this.ft = 0; this.idle = 0; this.tx = null; this.cv = el('canvas', { width: CW, height: CH }); this.b = el('button', { ariaLabel: kind === 'cat' ? 'Pet the cat' : 'Pet the dog' }); this.bub = el('span', { className: 'say', hidden: true }); this.el = el('div', { className: 'pet' }, this.cv, this.b, this.bub); document.body.append(this.el); this.g = this.cv.getContext('2d');
    this.b.addEventListener('click', () => { this.pat(); }); this.b.addEventListener('pointerenter', () => { if (kind === 'cat') sfx('purr', 1500); }); }
  say(t, ms = 1900) { this.bub.textContent = t; this.bub.hidden = false; clearTimeout(this.st); this.st = setTimeout(() => (this.bub.hidden = true), ms); }
  pat() { sfx(this.kind === 'cat' ? 'meow' : 'bark'); hearts(this.x, this.y - 50); this.say(this.kind === 'cat' ? ['Meow.', 'Purrr', 'Mrrp?', 'Fine. One more.'][(Math.random() * 4) | 0] : ['Woof!', 'Best day ever!', 'Again! Again!', 'Got a bone?'][(Math.random() * 4) | 0]); this.idle = 0; this.pose = 'sit'; this.hold = 1.6; advance('pet-' + this.kind, this.kind === 'cat' ? 'A complete catalogue' : 'Best friends forever', this.kind === 'cat' ? 'fish' : 'bone'); }
  move(dt, speed) { const dx = this.tx - this.x, dy = this.ty - this.y, d = Math.hypot(dx, dy); if (d < 5) return true; const s = Math.min(d, speed * dt); this.x += (dx / d) * s; this.y += (dy / d) * s; if (Math.abs(dx) > 3) this.dir = Math.sign(dx); this.pose = speed > 200 ? 'run' : 'walk'; this.ft += dt * (speed > 200 ? 13 : 8); return false; }
  draw() { this.f = this.ft | 0; const key = this.pose + (this.f % 8) + !!this.mouth; if (key !== this.key) { drawPet(this.g, this.kind, this.pose, this.f, this.mouth); this.key = key; } this.cv.style.transform = this.dir < 0 ? 'scaleX(-1)' : ''; this.el.style.transform = `translate(${Math.round(this.x - 42 * K())}px,${Math.round(this.y - 66 * K())}px) scale(${K()})`; }
}
export function initPets() {
  const fine = matchMedia('(pointer: fine)').matches, base = (x) => innerHeight - (innerWidth < 900 ? 78 : Math.abs(x - innerWidth / 2) < 268 ? 72 : 8), cat = new Pet('cat', innerWidth * .2), dog = new Pet('dog', innerWidth * .78); const P = { x: -1, y: 0, moved: 0 }; let follow = fine && !reduced, parked = 0, bone = null, last = performance.now();
  addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { P.x = e.clientX; P.y = e.clientY; P.moved = performance.now(); } }, { passive: true });
  const lines = ['I am helping.', 'Is that a bug? I’ll eat it.', 'You scroll, I supervise.', '9.48. I checked.', 'Try the fish slot.'];
  cat.wander = dog.wander = 2;
  function roam(p, dt) { // stroll along the bottom edge
    p.wander -= dt; if (p.tx == null && p.wander < 0) { p.tx = 40 + Math.random() * (innerWidth - 80); }
    if (p.tx != null) { p.ty = p.y; const there = p.move(dt, p.kind === 'cat' ? 75 : 95); p.y += (base(p.x + p.dir * 14) - p.y) * Math.min(1, dt * 14); if (there) { p.tx = null; p.wander = 4 + Math.random() * 7; p.idle = 0; } } else { rest(p, dt, 9); p.y += (base(p.x) - p.y) * Math.min(1, dt * 6); }
  }
  function rest(p, dt, nap) { p.idle += dt; p.pose = p.idle > nap ? 'sleep' : p.idle > .5 ? 'sit' : 'stand'; p.ft += dt * (p.pose === 'sleep' ? 1.1 : 5); if (p.pose === 'sleep' && Math.random() < dt * .35) fx(p.x + p.dir * 25, p.y - 34, ['#fff'], 1, { up: 40, spread: 10, grav: -20, life: 1.4, text: 'z' }); }
  function tick(now) {
    requestAnimationFrame(tick); const dt = Math.min(.05, (now - last) / 1000); last = now; if (document.hidden) return;
    if (cat.hold > 0) { cat.hold -= dt; cat.pose = 'sit'; cat.ft += dt * 6; }
    else if (cat.fish) { cat.tx = cat.fish.x; cat.ty = cat.fish.y; if (cat.move(dt, 330)) { cat.fish.el.remove(); cat.fish = null; sfx('purr'); hearts(cat.x, cat.y - 50); cat.say('Nom.'); cat.hold = 2; } }
    else if (follow && parked && P.moved <= parked + 60) { // sit in the margin, off the text
      if (cat.tx != null && !cat.move(dt, 120)) cat.idle = 0; else { cat.tx = null; rest(cat, dt, 10); } }
    else if (follow && P.x >= 0) { parked = 0; const tx = P.x + (cat.x < P.x ? -52 : 52), ty = Math.min(innerHeight - 4, P.y + 46), d = Math.hypot(tx - cat.x, ty - cat.y); if (d > (cat.chase ? 8 : 110)) { cat.chase = true; cat.tx = tx; cat.ty = ty; cat.idle = 0; cat.move(dt, d > 260 ? 340 : 170); } else { cat.chase = false; rest(cat, dt, 10); const half = Math.min(816, innerWidth - 28) / 2, side = cat.x < innerWidth / 2 ? -1 : 1; if (cat.idle > 2.2 && scrollY > innerHeight * .6 && innerWidth / 2 - half > 110 && Math.abs(cat.x - innerWidth / 2) < half + 30) { parked = now; cat.tx = innerWidth / 2 + side * (half + 62); cat.ty = cat.y; } if (Math.random() < dt * .035) cat.say(lines[(Math.random() * lines.length) | 0]); } }
    else if (reduced) rest(cat, 0, 9); else roam(cat, dt);
    if (dog.hold > 0) { dog.hold -= dt; dog.pose = 'sit'; dog.ft += dt * 14; }
    else if (bone) { if (bone.fly < 1) { bone.fly = Math.min(1, bone.fly + dt * 1.6); const k = bone.fly; bone.el.style.transform = `translate(${bone.x0 + (bone.x - bone.x0) * k - 18}px,${bone.y0 + (bone.y - bone.y0) * k - Math.sin(k * Math.PI) * 170 - 18}px) rotate(${k * 720}deg)`; if (k === 1) sfx('wood'); }
      if (!bone.got) { dog.tx = bone.x; dog.ty = bone.y + 12; if (bone.fly > .4 && dog.move(dt, 390) && bone.fly === 1) { bone.got = 1; bone.el.remove(); dog.mouth = 1; sfx('pop'); } }
      else { dog.tx = innerWidth / 2 + (innerWidth < 900 ? 0 : 310); dog.ty = base(dog.tx); if (dog.move(dt, 300)) { dog.mouth = 0; bone = null; dog.hold = 2; sfx('bark'); hearts(dog.x, dog.y - 50); dog.say('Again! Again!'); advance('fetch', 'Good dog', 'bone'); } } }
    else if (reduced) rest(dog, 0, 9); else roam(dog, dt);
    cat.draw(); dog.draw();
  }
  requestAnimationFrame(tick);
  const drop = (ic, x, y) => { const e = iconEl(ic); e.className = 'fx'; e.style.cssText = `width:36px;height:36px;transform:translate(${x - 18}px,${y - 18}px)`; document.body.append(e); return e; };
  return {
    bone(x = Math.random() * innerWidth * .8 + innerWidth * .1, y = innerHeight * (.35 + Math.random() * .4)) { if (bone) return dog.say('One at a time!'); const x0 = innerWidth / 2, y0 = innerHeight - 40; bone = { x, y, x0, y0, fly: 0, el: drop('bone', x0, y0) }; dog.idle = 0; sfx('pop'); dog.say('!', 700); },
    fish() { if (cat.fish) return; const x = innerWidth * (.15 + Math.random() * .7), y = innerHeight * (.4 + Math.random() * .4); cat.fish = { x, y, el: drop('fish', x, y) }; cat.idle = 0; cat.hold = 0; sfx('pop'); cat.say('Fish?!', 900); },
    cat, dog, toggleFollow() { follow = !follow; return follow; },
  };
}
