// The living hero: renderer, sky, time of day, weather, particles, interaction.
import * as THREE from 'three';
import { Terrain, meshChunk, B, ID, W, D, H, G, idx } from './terrain.js';
import { Mob, HOSTILE } from './mobs.js';
import { tileArray, TILES, tileColors } from '../tiles.js';

const S = 16, CUT = 4; // CUT = rows of earth visible under the grass at the front
const EYE = 27; // camera distance from the front plane, in blocks
const R = (a, b) => a + Math.random() * (b - a);
const ss = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

const VERT = /* glsl */`
in vec4 a; in vec3 b; out vec2 vUv; flat out float vLayer; out float vShade; out vec3 vL; out float vTop; out vec3 vW; out float vDist;
uniform float uTime; uniform vec3 uPtr; uniform float uWind;
void main(){
  vec3 p = position; float s = a.z;
  if(s > 0.){
    p.x += (sin(uTime*1.7 + p.x*.7 + p.z*.9) * .07 + sin(uTime*4.1 + p.x*2.) * .025) * uWind * s;
    vec2 d = p.xz - uPtr.xz; float l = length(d), f = (1. - smoothstep(0., 1.9, l)) * uPtr.y;
    p.xz += (d/(l+.001)) * f * .62 * s; p.y -= f * .34 * s;
  }
  vUv = uv; vLayer = a.x; vShade = a.y; vTop = a.w; vL = b; vW = p;
  vec4 mv = modelViewMatrix * vec4(p,1.); vDist = -mv.z; gl_Position = projectionMatrix * mv;
}`;
const FRAG = /* glsl */`
precision highp float; precision highp sampler2DArray;
in vec2 vUv; flat in float vLayer; in float vShade; in vec3 vL; in float vTop; in vec3 vW; in float vDist; out vec4 col;
uniform sampler2DArray uTex; uniform vec3 uSky; uniform vec3 uFog; uniform float uTime, uSnow, uWater, uFlick;
float h(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
void main(){
  vec2 u = vUv; if(uWater > .5) u = fract(u + vec2(floor(uTime*3.)/16., floor(uTime*1.6)/16.));
  vec4 t = texture(uTex, vec3(u, vLayer)); if(t.a < .45) discard;
  if(vTop > .5 && uSnow > 0. && vL.x > .78 && uWater < .5){ float n = h(floor(vW.xz*16.)+.5); if(n < uSnow*1.15) t.rgb = vec3(.93,.97,1.) - .06*h(floor(vW.zx*16.)+9.); }
  float sk = pow(vL.x, 1.5), bl = pow(vL.y, 1.7) * uFlick;
  vec3 lit = max(uSky * sk, vec3(1., .74, .43) * bl * 1.08) + .035;
  if(vL.z > .5) lit = max(lit, vec3(1.05, .95, .8));
  vec3 c = t.rgb * lit * vShade; c = mix(c, uFog, smoothstep(52., 98., vDist) * .85);
  col = vec4(c, uWater > .5 ? .78 : 1.);
}`;
const SKYF = /* glsl */`
precision highp float; in vec2 vUv; out vec4 col; uniform vec3 uTop, uBot, uGlow; uniform float uHor, uStars, uTime, uAsp, uSunX, uG;
float h(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(.1031,.1030,.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
void main(){
  float y = (vUv.y - uHor) / (1. - uHor); vec2 px = floor(vUv * vec2(uAsp,1.) * 230.);
  vec3 c = mix(uBot, uTop, smoothstep(-.02, .85, floor(y*40.)/40.));
  float g = exp(-max(y,0.)*4.2) * exp(-pow((vUv.x-uSunX)*1.5,2.)); c = mix(c, uGlow, clamp(g*uG,0.,.9));
  float s = h(px); if(s > .9972 && y > .02) c += uStars * (.55 + .45*sin(uTime*2. + s*90000.)) * vec3(.9,.95,1.);
  col = vec4(c, 1.);
}`;

export function createWorld(canvas, { sfx, reduced }) {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace; renderer.autoClear = false;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(); scene.matrixWorldAutoUpdate = true;
  const terrain = new Terrain(), original = terrain.v.slice();
  const listeners = {}; const emit = (k, v) => (listeners[k] || []).forEach((f) => f(v));

  // --- texture array
  const tex = new THREE.DataArrayTexture(tileArray(), 16, 16, TILES.length);
  tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.NearestMipmapLinearFilter; tex.generateMipmaps = true; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping; tex.needsUpdate = true;
  const U = { uTex: { value: tex }, uSky: { value: new THREE.Vector3(1, 1, 1) }, uFog: { value: new THREE.Vector3() }, uTime: { value: 0 }, uSnow: { value: 0 }, uFlick: { value: 1 }, uPtr: { value: new THREE.Vector3(0, 0, 0) }, uWind: { value: 1 } };
  const mk = (water) => new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: VERT, fragmentShader: FRAG, uniforms: { ...U, uWater: { value: water } }, transparent: !!water, side: water ? THREE.FrontSide : THREE.DoubleSide });
  const solidM = mk(0), waterM = mk(1);

  // --- chunks
  const world = new THREE.Group(); world.position.set(-W / 2, 0, -D); scene.add(world);
  const chunks = {};
  const build = (cx, cz) => {
    if (cx < 0 || cz < 0 || cx >= W / S || cz >= D / S) return; const k = cx + ',' + cz, o = chunks[k];
    const { solid, water } = meshChunk(terrain, cx, cz, S);
    if (o) { o.s.geometry.dispose(); o.s.geometry = solid; if (o.w) { world.remove(o.w); o.w.geometry.dispose(); o.w = null; } } else { chunks[k] = { s: new THREE.Mesh(solid, solidM) }; world.add(chunks[k].s); }
    if (water) { chunks[k].w = new THREE.Mesh(water, waterM); chunks[k].w.renderOrder = 2; world.add(chunks[k].w); }
  };
  for (let x = 0; x < W / S; x++) for (let z = 0; z < D / S; z++) build(x, z);
  const dirty = new Set(); let relight = false;
  const touch = (x, z, light = true) => { const cx = (x / S) | 0, cz = (z / S) | 0; const r = light ? 1 : 0; for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) dirty.add(cx + i + ',' + (cz + j)); if (light) relight = true; };
  const flush = () => { if (relight) { terrain.light(); relight = false; } if (dirty.size) { dirty.forEach((k) => build(...k.split(',').map(Number))); dirty.clear(); } };

  // --- sky
  const skyScene = new THREE.Scene(), skyCam = new THREE.Camera();
  const SU = { uTop: { value: new THREE.Vector3() }, uBot: { value: new THREE.Vector3() }, uGlow: { value: new THREE.Vector3(1, .55, .25) }, uHor: { value: .5 }, uStars: { value: 0 }, uTime: U.uTime, uAsp: { value: 1 }, uSunX: { value: .5 }, uG: { value: 0 } };
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ glslVersion: THREE.GLSL3, vertexShader: 'out vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 1., 1.); }', fragmentShader: SKYF, uniforms: SU, depthTest: false, depthWrite: false })); quad.frustumCulled = false; skyScene.add(quad);
  const body = (draw) => { const c = document.createElement('canvas'); c.width = c.height = 32; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.magFilter = t.minFilter = THREE.NearestFilter; t.generateMipmaps = false; return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); };
  const sun = body((g) => { [['#ffe58a33', 0, 32], ['#ffe58a77', 4, 24], ['#fff1a8', 8, 16], ['#fffbe0', 10, 12]].forEach(([c, o, s]) => { g.fillStyle = c; g.fillRect(o, o, s, s); }); });
  const moon = body((g) => { g.fillStyle = '#c9d4ff22'; g.fillRect(3, 3, 26, 26); g.fillStyle = '#dfe6f5'; g.fillRect(8, 8, 16, 16); g.fillStyle = '#b4bed6'; [[10, 10, 4, 3], [17, 13, 4, 4], [12, 18, 3, 3], [19, 20, 2, 2]].forEach((r) => g.fillRect(...r)); });
  sun.renderOrder = moon.renderOrder = -5; scene.add(sun, moon);

  // --- clouds
  const clouds = new THREE.Group(); scene.add(clouds); const cloudM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .86, vertexColors: true });
  { const cg = new THREE.BoxGeometry(1, 1, 1); const c = new Float32Array(72); for (let f = 0; f < 6; f++) for (let i = 0; i < 12; i++) c[f * 12 + i] = [.92, .92, 1, .86, .95, .95][f]; cg.setAttribute('color', new THREE.BufferAttribute(c, 3));
    for (let i = 0; i < 15; i++) { const gr = new THREE.Group(); const n = 2 + ((Math.random() * 3) | 0); for (let k = 0; k < n; k++) { const m = new THREE.Mesh(cg, cloudM); m.scale.set(4 + ((Math.random() * 8) | 0), 1.2, 3 + ((Math.random() * 5) | 0)); m.position.set(k * 4 - n * 2, 0, (Math.random() * 6 - 3) | 0); gr.add(m); } gr.position.set(R(-80, 80), R(26, 34), R(-70, -28)); clouds.add(gr); } }

  // --- particles
  const PN = 420, pGeo = new THREE.BoxGeometry(1, 1, 1), pMesh = new THREE.InstancedMesh(pGeo, new THREE.MeshBasicMaterial(), PN); pMesh.frustumCulled = false; pMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(pMesh);
  const parts = Array.from({ length: PN }, () => ({ life: 0 })); let pi = 0; const m4 = new THREE.Matrix4(), col = new THREE.Color();
  for (let i = 0; i < PN; i++) { m4.makeScale(0, 0, 0); pMesh.setMatrixAt(i, m4); pMesh.setColorAt(i, col); }
  const burst = (x, y, z, cols, n = 14, { up = 3, spread = 1, size = .13, grav = 12, life = .9 } = {}) => {
    const l = lightRGB(x, y, z);
    for (let i = 0; i < n; i++) { const p = parts[pi], c = cols[(Math.random() * cols.length) | 0]; Object.assign(p, { x: x - W / 2 + R(-.4, .4) * spread, y: y + R(-.3, .4), z: z - D + R(-.4, .4) * spread, vx: R(-2, 2) * spread, vy: R(.3, 1) * up, vz: R(-2, 2) * spread, g: grav, life: life * R(.6, 1.2), s: size * R(.6, 1.3) }); col.setRGB(c[0] / 255 * Math.max(l[0], .35), c[1] / 255 * Math.max(l[1], .35), c[2] / 255 * Math.max(l[2], .35)); pMesh.setColorAt(pi, col); pi = (pi + 1) % PN; }
    pMesh.instanceColor.needsUpdate = true;
  };

  // --- weather
  const RN = 700, rain = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: .6 }), RN); rain.frustumCulled = false; rain.visible = false; rain.renderOrder = 3; scene.add(rain);
  const drops = Array.from({ length: RN }, () => ({ x: R(-34, 34), y: R(8, 36), z: R(-34, -.2), s: R(.8, 1.2) }));
  let weather = 'clear', wet = 0, snow = 0, flash = 0;

  // --- light + time.  t: 0 sunrise, .25 noon, .5 sunset, .75 midnight
  const hr = new Date().getHours();
  let time = hr >= 6 && hr < 18 ? .3 : .62, warp = null, night = 0, sunH = 1, isNight = null; const sky = [1, 1, 1];
  const lightRGB = (x, y, z) => { const [s, b] = terrain.lightAt(x, y, z), sk = Math.pow(s / 15, 1.5), bl = Math.pow(b / 15, 1.7); return [Math.max(sky[0] * sk, bl) + .04, Math.max(sky[1] * sk, .76 * bl) + .04, Math.max(sky[2] * sk, .46 * bl) + .04]; };
  function setTime() {
    sunH = Math.sin(time * Math.PI * 2); const day = ss(-.22, .22, sunH), dusk = Math.max(0, 1 - Math.abs(sunH + .02) / .32); night = 1 - day;
    const gloom = 1 - wet * .35; let c = lerp3([.17, .21, .4], [1, 1, 1], day); c = lerp3(c, [1.02, .7, .55], dusk * .55 * day + dusk * .12); for (let i = 0; i < 3; i++) sky[i] = c[i] * gloom + flash;
    U.uSky.value.set(...sky);
    let top = lerp3([.02, .03, .09], [.36, .58, .98], day), bot = lerp3([.07, .1, .21], [.74, .87, 1], day); top = lerp3(top, [.25, .24, .5], dusk * .6); bot = lerp3(bot, [.96, .56, .36], dusk * .8);
    const g = (top[0] + top[1] + top[2]) / 3; top = lerp3(top, [g, g, g * 1.08], wet * .75).map((v) => v * (1 - wet * .3) + flash); const g2 = (bot[0] + bot[1] + bot[2]) / 3; bot = lerp3(bot, [g2, g2, g2 * 1.05], wet * .75).map((v) => v * (1 - wet * .25) + flash);
    SU.uTop.value.set(...top); SU.uBot.value.set(...bot); U.uFog.value.set(...bot); SU.uStars.value = night * (1 - wet); SU.uG.value = dusk * 1.1 * (1 - wet * .7);
    const lum = .2 + .8 * day; cloudM.color.setRGB(lum * gloom * (1 + dusk * .05), lum * gloom * (1 - dusk * .16), lum * gloom * (1 - dusk * .22)); cloudM.opacity = .55 + .32 * day;
    const n = sunH < -.02; if (n !== isNight) { isNight = n; emit('night', n); }
    emit('time', { time, night, sky });
  }

  // --- camera: an off-axis "window" so the front face of the world never moves,
  //     and its blocks land exactly on the page's pixel grid below.
  let vw = 1, vh = 1, tilePx = 48, ex = 0, ey = 0, tx = 0, ty = 0, dpr = 1;
  const project = () => {
    const w = vw / tilePx, hh = vh / tilePx, y0 = G + 1 - CUT, eyeY = G + 7 + ey, n = .5, k = n / EYE;
    cam.position.set(ex, eyeY, EYE); cam.updateMatrixWorld();
    cam.projectionMatrix.makePerspective((-w / 2 - ex) * k, (w / 2 - ex) * k, (y0 + hh - eyeY) * k, (y0 - eyeY) * k, n, 170);
    cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); SU.uHor.value = (eyeY - y0) / hh; SU.uAsp.value = vw / vh;
    // sun and moon ride an arc across the visible sky
    const z = -100, s = (EYE - z) / EYE, a = time * Math.PI * 2, top = hh - (eyeY - y0);
    const put = (m, ang) => { const px = -Math.cos(ang) * w * .4, py = Math.sin(ang) * top * .84; m.position.set(ex + (px - ex) * s, eyeY + py * s, z); m.scale.setScalar(Math.min(w * .22, 4.6) * s); m.visible = py > -3; if (m === sun) SU.uSunX.value = px / w + .5; };
    put(sun, a); put(moon, a + Math.PI); sun.material.opacity = moon.material.opacity = 1 - wet * .8;
  };
  function resize() {
    vw = canvas.clientWidth || 1; vh = canvas.clientHeight || 1; tilePx = tileSize(vw); dpr = Math.min(devicePixelRatio || 1, vw > 1700 ? 1.5 : 2) * quality;
    renderer.setPixelRatio(dpr); renderer.setSize(vw, vh, false); project();
  }
  let quality = 1;

  // --- mobs
  const mobRoot = new THREE.Group(); scene.add(mobRoot); const mobs = []; const C = W / 2, Zf = (k) => D - k;
  const pointer = { x: 0, z: 0, on: false };
  const ctx = { terrain, mobRoot, mobs, pointer, sfx: (n, g) => active && sfx(n, g), burst, lightRGB, emit, explode, eat };
  const spawn = (type, x, z, box) => { if (mobs.length > 44) return null; const m = new Mob(ctx, type, x, z, box); mobs.push(m); return m; };
  const pad = [C - 14, C - 3.2, Zf(7), Zf(1.2)];
  spawn('cow', C - 11, Zf(4), pad); spawn('cow', C - 7, Zf(5.6), pad); spawn('sheep', C - 9, Zf(2.6), pad); spawn('pig', C - 5, Zf(3), pad);
  spawn('cow', C + 5, Zf(6)); spawn('sheep', C + 23, Zf(6)); spawn('chicken', C + 4, Zf(4)); spawn('chicken', C + 6, Zf(3)); spawn('pig', C + 20, Zf(9)); spawn('cow', C - 25, Zf(4)); spawn('sheep', C - 22, Zf(5));
  [[-12, 13], [2, 14], [9, 14], [20, 14], [-24, 14]].forEach(([x, k]) => spawn('villager', C + x, Zf(k))); spawn('golem', C - 3, Zf(12));
  let spawnT = 2;
  const spawnHostile = (type) => { for (let i = 0; i < 30; i++) { const w = Math.min(vw / tilePx, 40), x = C + R(-w * .7, w * .7), z = Zf(R(3, 25)); const y = G + 1; if (!terrain.solid(x | 0, y, z | 0) && terrain.get(x | 0, G, z | 0) !== ID.WATER && terrain.lightAt(x, y, z)[1] < 9 && terrain.solid(x | 0, G, z | 0) && terrain.lightAt(x, y, z)[0] > 10) { const m = spawn(type || (Math.random() < .55 ? 'zombie' : Math.random() < .75 ? 'creeper' : 'enderman'), x, z); if (m) burst(x, y + 1, z, [[90, 90, 90], [60, 60, 60]], 10, { up: 1, grav: -.3 }); return m; } } };

  // --- editing the world
  const healing = [];
  function change(x, y, z, b, light = true) { terrain.set(x, y, z, b); touch(x, z, light); const i = idx(x, y, z); const h = healing.find((e) => e.i === i); if (h) h.t = 22; else healing.push({ i, x, y, z, t: 22 }); }
  function breakBlock(x, y, z, quiet) {
    const id = terrain.get(x, y, z), b = B[id]; if (!b || id === ID.WATER) return false; if (y <= G - CUT) { sfx('clang'); return false; }
    burst(x + .5, y + .5, z + .5, tileColors(b.tex), quiet ? 4 : 16); if (!quiet) sfx(b.snd);
    change(x, y, z, 0); const up = terrain.get(x, y + 1, z); if (up && B[up].k !== 'cube' && B[up].k !== 'water' && B[up].k !== 'fence') change(x, y + 1, z, 0);
    emit('mine', b.tex); return true;
  }
  function eat(x, y, z) { burst(x + .5, y + 1.1, z + .5, tileColors('grass_top'), 9, { up: 1.6 }); if (active) sfx('grass', 400); if (terrain.get(x, y + 1, z) && !terrain.solid(x, y + 1, z)) change(x, y + 1, z, 0); change(x, y, z, ID.DIRT, false); }
  function explode(x, y, z, r) {
    if (active) sfx('boom'); burst(x, y, z, [[240, 240, 240], [150, 150, 150], [255, 200, 110]], 60, { up: 5, spread: 2.6, size: .3, grav: 1.5 }); shake = reduced ? 0 : .5;
    for (let X = Math.floor(x - r); X <= x + r; X++) for (let Y = Math.max(G - 1, Math.floor(y - r)); Y <= y + r; Y++) for (let Z = Math.floor(z - r); Z <= z + r; Z++) {
      if (Math.hypot(X + .5 - x, Y + .5 - y, Z + .5 - z) > r * R(.75, 1.05)) continue; const id = terrain.get(X, Y, Z); if (!id || id === ID.WATER || Z >= D) continue;
      if (id === ID.TNT) { fuse(X, Y, Z, .25); continue; } breakBlock(X, Y, Z, true);
    }
    mobs.forEach((m) => { const d = Math.hypot(m.x - x, m.z - z); if (d < r * 1.8 && !m.dead) { const a = Math.atan2(m.x - x, m.z - z); m.kx = Math.sin(a) * 6; m.kz = Math.cos(a) * 6; m.vy = 6; m.hurt = .4; if (m.hostile) { m.hp = 0; m.dead = .01; } } });
  }
  const tnts = []; let shake = 0;
  const tntGeo = new THREE.BoxGeometry(1, 1, 1);
  function fuse(x, y, z, t = 1.7) { if (terrain.get(x, y, z)) change(x, y, z, 0); const c = document.createElement('canvas'); c.width = c.height = 16; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; const cols = tileColors('tnt_side'); g.fillStyle = `rgb(${cols[0]})`; g.fillRect(0, 0, 16, 16); g.fillStyle = '#eee'; g.fillRect(0, 5, 16, 6); g.fillStyle = '#222'; [1, 6, 11].forEach((X) => { g.fillRect(X, 6, 4, 1); g.fillRect(X + 1, 6, 1, 4); }); const tx = new THREE.CanvasTexture(c); tx.magFilter = tx.minFilter = THREE.NearestFilter; const m = new THREE.Mesh(tntGeo, new THREE.MeshBasicMaterial({ map: tx })); m.position.set(x + .5 - W / 2, y + .5, z + .5 - D); scene.add(m); tnts.push({ m, t, x: x + .5, y: y + .5, z: z + .5 }); if (t > 1) sfx('fuse'); }

  // --- picking
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), bx = new THREE.Box3(), hitv = new THREE.Vector3();
  const outline = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.005, 1.005, 1.005)), new THREE.LineBasicMaterial({ color: 0x0a0a0a, transparent: true, opacity: .75 })); outline.visible = false; scene.add(outline);
  function pick(cx, cy) {
    const r = canvas.getBoundingClientRect(); ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.ray.origin.copy(cam.position); ray.ray.direction.set(ndc.x, ndc.y, .5).applyMatrix4(cam.projectionMatrixInverse).applyMatrix4(cam.matrixWorld).sub(cam.position).normalize();
    const o = ray.ray.origin, d = ray.ray.direction; let best = null, bd = 1e9;
    for (const m of mobs) { if (m.dead || !m.root.visible) continue; bx.min.set(m.x - W / 2 - m.r, m.y, m.z - D - m.r); bx.max.set(m.x - W / 2 + m.r, m.y + m.h, m.z - D + m.r); if (ray.ray.intersectBox(bx, hitv)) { const q = hitv.distanceTo(o); if (q < bd) { bd = q; best = m; } } }
    // voxel walk (grid space)
    let t0 = Math.max(0, (0 - o.z) / d.z); const p = [o.x + d.x * t0 + W / 2, o.y + d.y * t0, o.z + d.z * t0 + D], dir = [d.x, d.y, d.z];
    if (o.z + d.z * t0 > -.001) p[2] = D - 1e-4;
    const c = p.map(Math.floor), st = dir.map(Math.sign), td = dir.map((v) => Math.abs(1 / v)), tm = p.map((v, i) => (dir[i] > 0 ? c[i] + 1 - v : v - c[i]) * td[i]); let ax = 2, blk = null;
    for (let i = 0; i < 260; i++) {
      const id = terrain.get(c[0], c[1], c[2]); if (id && (id !== ID.WATER)) { const n = [0, 0, 0]; n[ax] = -st[ax]; const dist = t0 + (i ? tm[ax] - td[ax] : 0); blk = { x: c[0], y: c[1], z: c[2], n, id, dist, w: [p[0] + dir[0] * (dist - t0), p[1] + dir[1] * (dist - t0), p[2] + dir[2] * (dist - t0)] }; break; }
      if (id === ID.WATER) { blk = { x: c[0], y: c[1], z: c[2], id, dist: t0 + tm[ax] - td[ax], water: 1, w: [c[0] + .5, c[1] + 1, c[2] + .5] }; break; }
      ax = tm[0] < tm[1] ? (tm[0] < tm[2] ? 0 : 2) : tm[1] < tm[2] ? 1 : 2; c[ax] += st[ax]; tm[ax] += td[ax];
      if (c[1] < 0 || c[2] < 0 || c[0] < 0 || c[0] >= W || (c[1] >= H && st[1] >= 0)) break;
    }
    if (best && (!blk || bd < blk.dist + .3)) return { mob: best, dir: d }; return blk ? { block: blk, dir: d } : null;
  }
  let tool = 'pickaxe', lastTuft = '';
  function hover(cx, cy) {
    tx = (cx / vw - .5) * 2; ty = (cy / vh - .5) * 2; const h = pick(cx, cy); outline.visible = false; pointer.on = false;
    if (h?.block) {
      const b = h.block; pointer.on = true; pointer.x = b.w[0]; pointer.z = b.w[2];
      if (!b.water && B[b.id].k !== 'cross') { outline.visible = true; outline.position.set(b.x + .5 - W / 2, b.y + .5, b.z + .5 - D); }
      const above = terrain.get(b.x, b.y + 1, b.z), tuft = [b.id, above].some((i) => i >= ID.WHEAT && i <= ID.CORN); const k = b.x + ',' + b.z; if (tuft && k !== lastTuft) { sfx('rustle', 40); } lastTuft = k;
    } else if (h?.mob) { pointer.on = true; pointer.x = h.mob.x; pointer.z = h.mob.z + .8; }
    return h?.mob ? (h.mob.hostile ? 'attack' : 'pet') : h?.block ? 'block' : 'sky';
  }
  function click(cx, cy) {
    const h = pick(cx, cy); if (!h) return;
    if (h.mob) { const m = h.mob; if (m.hostile) m.hit(h.dir.x, h.dir.z); else m.pet(); return; }
    const b = h.block; if (b.water) { sfx('splash'); burst(b.w[0], b.w[1], b.w[2], [[90, 140, 240], [190, 215, 255]], 16, { up: 4, size: .1 }); return; }
    if (b.id === ID.TNT) return fuse(b.x, b.y, b.z);
    if (tool === 'pickaxe') return void breakBlock(b.x, b.y, b.z);
    let [x, y, z] = B[b.id].k === 'cross' ? [b.x, b.y, b.z] : [b.x + b.n[0], b.y + b.n[1], b.z + b.n[2]]; if (z >= D || y >= H - 1) { sfx('clang'); return; }
    if (terrain.solid(x, y, z)) return; change(x, y, z, tool === 'tnt' ? ID.TNT : tool === 'torch' ? ID.TORCH : ID.PLANKS); sfx(tool === 'torch' ? 'wood' : 'place'); emit('place', tool); if (tool === 'tnt') { flush(); setTimeout(() => fuse(x, y, z), 250); }
  }

  // --- loop
  let active = true, last = performance.now(), tAcc = 0, slow = 0, frames = 0, fps = 60, smokeT = 0, ambT = 3, raf = 0;
  function step(dt) {
    U.uTime.value += dt; const T = U.uTime.value;
    if (warp) { warp.k = Math.min(1, warp.k + dt / 1.8); const e = ss(0, 1, warp.k); time = (warp.from + (warp.to - warp.from) * e) % 1; if (warp.k >= 1) warp = null; } else if (!reduced) time = (time + dt / (sunH < 0 ? 95 : 130)) % 1;
    wet += ((weather === 'clear' ? 0 : 1) - wet) * Math.min(1, dt * 1.2); snow = Math.max(0, Math.min(1, snow + (weather === 'snow' ? dt / 7 : -dt / 5))); U.uSnow.value = snow; flash = Math.max(0, flash - dt * 3); U.uWind.value = 1 + wet * 1.4;
    if (weather === 'rain' && !reduced && Math.random() < dt * .07) { flash = .55; if (active) setTimeout(() => sfx('boom'), 500); }
    setTime(); U.uFlick.value = .96 + Math.sin(T * 9) * .02 + Math.sin(T * 23.7) * .02;
    ex += ((reduced ? 0 : tx * 2.6) - ex) * Math.min(1, dt * 2.5); ey += ((reduced ? 0 : -ty * .9) - ey) * Math.min(1, dt * 2.5);
    const k = pointer.on ? 1 : 0; const P = U.uPtr.value; P.x += (pointer.x - P.x) * Math.min(1, dt * 14); P.z += (pointer.z - P.z) * Math.min(1, dt * 14); P.y += (k - P.y) * Math.min(1, dt * 6);
    clouds.children.forEach((c, i) => { c.position.x += dt * (.5 + (i % 4) * .14); if (c.position.x > 90) c.position.x = -90; });
    for (let i = mobs.length - 1; i >= 0; i--) if (!mobs[i].update(dt, night)) { mobs[i].dispose(); mobs.splice(i, 1); }
    spawnT -= dt; if (night > .6 && spawnT < 0) { spawnT = R(1.2, 3.5); if (mobs.filter((m) => HOSTILE.has(m.type)).length < (vw < 700 ? 6 : 11)) spawnHostile(); }
    for (let i = tnts.length - 1; i >= 0; i--) { const t = tnts[i]; t.t -= dt; const f = Math.sin(t.t * 16) > 0 ? 2.6 : 1; t.m.material.color.setScalar(f); t.m.scale.setScalar(1 + Math.max(0, .3 - t.t) * .5); if (t.t < 0) { scene.remove(t.m); t.m.material.map.dispose(); t.m.material.dispose(); tnts.splice(i, 1); explode(t.x, t.y, t.z, 3); } }
    let healed = 0; for (let i = healing.length - 1; i >= 0; i--) { const h = healing[i]; h.t -= dt; if (h.t < 0 && healed < 3 && !mobs.some((m) => Math.floor(m.x) === h.x && Math.floor(m.z) === h.z && B[original[h.i]]?.solid && m.y < h.y + 1 && m.y + m.h > h.y)) { terrain.set(h.x, h.y, h.z, original[h.i]); touch(h.x, h.z); healing.splice(i, 1); healed++; h.i && original[h.i] && burst(h.x + .5, h.y + .6, h.z + .5, tileColors(B[original[h.i]].tex), 3, { up: 1 }); for (const o of healing) if (o.t < .25) o.t = Math.max(o.t, .12); } }
    flush();
    smokeT -= dt; if (smokeT < 0) { smokeT = .35; terrain.chimneys.forEach((c) => burst(c[0], c[1], c[2], [[200, 200, 200], [160, 160, 160]], 1, { up: 1, spread: .25, size: .3, grav: -.5, life: 3 })); }
    ambT -= dt; if (ambT < 0) { ambT = R(1.2, 5); if (active && weather === 'clear') sfx(night > .6 ? 'cricket' : 'bird'); }
    for (let i = 0; i < PN; i++) { const p = parts[i]; if (p.life <= 0 && !p.live) continue; p.life -= dt; p.live = p.life > 0; p.vy -= p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.g > 5) { const gy = p.y - p.s / 2; if (terrain.solid((p.x + W / 2) | 0, Math.floor(gy), (p.z + D) | 0) && p.vy < 0) { p.vy = 0; p.vx *= .8; p.vz *= .8; p.y = Math.floor(gy) + 1 + p.s / 2; } } const s = p.live ? p.s * Math.min(1, p.life * 3) : 0; m4.makeScale(s, s, s).setPosition(p.x, p.y, p.z); pMesh.setMatrixAt(i, m4); } pMesh.instanceMatrix.needsUpdate = true;
    rain.visible = wet > .05; if (rain.visible) { const sn = weather === 'snow' || (weather === 'clear' && snow > 0), n = (RN * wet) | 0; rain.count = n; rain.material.color.set(sn ? 0xffffff : 0x8fb2f0).multiplyScalar(.45 + .55 * (1 - night)); for (let i = 0; i < n; i++) { const d = drops[i]; d.y -= dt * (sn ? 3.2 : 26) * d.s; if (sn) d.x += Math.sin(T + i) * dt * .8; if (d.y < G) { d.y += 28; d.x = R(-34, 34); } sn ? m4.makeScale(.11, .11, .11) : m4.makeScale(.035, .9, .035); m4.setPosition(d.x, d.y, d.z); rain.setMatrixAt(i, m4); } rain.instanceMatrix.needsUpdate = true; }
  }
  function render() { project(); if (shake > 0) { cam.position.x += R(-shake, shake) * .4; cam.position.y += R(-shake, shake) * .4; cam.updateMatrixWorld(); } renderer.clear(); renderer.render(skyScene, skyCam); renderer.render(scene, cam); }
  function loop(now) {
    raf = requestAnimationFrame(loop); const raw = (now - last) / 1000; last = now; if (!active && !warp) return; const dt = Math.min(.05, raw); shake = Math.max(0, shake - dt);
    step(dt); if (!active) return; render(); frames++; tAcc += raw; if (tAcc > 1) { fps = Math.round(frames / tAcc); if (fps < 38) slow++; else slow = 0; if (slow >= 3 && quality > .5) { quality -= .2; slow = 0; resize(); } frames = 0; tAcc = 0; }
  }
  resize(); setTime(); render(); raf = requestAnimationFrame(loop);

  return {
    on: (k, f) => (listeners[k] ||= []).push(f), resize, hover, click, spawnHostile,
    leave() { pointer.on = false; outline.visible = false; tx = ty = 0; },
    setActive(v) { active = v; last = performance.now(); }, setTool(t) { tool = t; },
    /** Jump forward to a time of day with a visible time-lapse. */
    goto(t) { let to = t; while (to <= time + .02) to += 1; warp = { from: time, to, k: reduced ? .99 : 0 }; },
    toggleNight() { this.goto(isNight ? .1 : .58); }, get isNight() { return isNight; }, get state() { return { time, sky: [...sky], fps, mobs: mobs.length, weather, pos: [ex, G + 7 + ey] }; },
    setWeather(w) { weather = w; emit('weather', w); }, get weather() { return weather; },
    summon(type, n = 1) { let ok = 0; for (let i = 0; i < n; i++) { const m = spawn(type, C + R(-6, 6), Zf(R(2, 6))); if (m) { ok++; burst(m.x, m.y + 1, m.z, [[255, 255, 255], [200, 200, 200]], 12, { up: 2, grav: 0 }); } } return ok; },
    tileSize: () => tilePx, dispose() { cancelAnimationFrame(raf); renderer.dispose(); },
  };
}
export const tileSize = (w) => Math.max(36, Math.min(72, Math.round(w / 32 / 4) * 4));
export const CUT_ROWS = CUT;
