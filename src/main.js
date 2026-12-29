import { audio, onAudio, setSound, sfx, note, playMusic, toggleMusic, DISCS } from './audio.js';
import { splashes } from './content.js';
import { icon, iconEl, disc } from './items.js';
import { tileColors } from './tiles.js';
import { $, $$, el, fx, store, scramble, toast, advance, reduced } from './util.js';
import { initLogo } from './logo.js';
import { initGround } from './ground.js';
import { initPets } from './pets.js';
import { initMeadow } from './meadow.js';
import { initInventory } from './inventory.js';
import { initContrib } from './contrib.js';
import { initDoodle } from './doodle.js';

const root = document.documentElement; const tileSize = (w) => Math.max(36, Math.min(72, Math.round(w / 32 / 4) * 4));
const go = (id) => $('#' + id)?.scrollIntoView();
let world = null, night = false;

// ---------- page furniture
initLogo(); initGround(tileSize, (n) => { if (n === 1) advance('dig', 'Never dig sideways', 'pickaxe'); });
const meadow = initMeadow(tileSize), contrib = initContrib(); initInventory(); initDoodle(); const pets = initPets();
const touch = matchMedia('(hover: none)').matches, sp = splashes.filter((s) => !touch || !s.startsWith('Press')); $('#splash').textContent = sp[(Math.random() * sp.length) | 0];
if (touch) { $('#contrib-msg').textContent = 'Tap a block to mine it.'; $('#hint').textContent = 'Tap blocks to mine. Tap animals to pet them. Wait for sunset.'; $('#craft-msg').textContent = 'Combine skills to craft one of my projects. Tap an item to add it.'; }
const roles = JSON.parse($('#role').dataset.roles); let ri = 0; if (!reduced) setInterval(() => { if (scrollY < innerHeight) scramble($('#role'), roles[++ri % roles.length], 520); }, 3600);
const clock = () => ($('#clock').textContent = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' })); clock(); setInterval(clock, 15000);

// headings decode as they arrive; project shots resolve out of pixels
const seen = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { seen.unobserve(e.target); scramble(e.target); } }), { rootMargin: '0px 0px -12% 0px' }); $$('[data-scramble]').forEach((h) => seen.observe(h));
function pixels(img, cv, n) { const w = Math.max(6, Math.round(n)), h = Math.max(4, Math.round(w * cv.clientHeight / cv.clientWidth)), s = Math.max(img.naturalWidth / w, 1), sh = Math.min(img.naturalHeight, h * s); cv.width = w; cv.height = h; const g = cv.getContext('2d'); g.drawImage(img, 0, 0, img.naturalWidth, sh, 0, 0, w, h); }
$$('.frame').forEach((f) => { const img = $('img', f), cv = $('canvas', f); if (reduced) return cv.remove(); let run; const resolve = () => { clearInterval(run); const steps = [10, 16, 26, 44, 76, 130]; let i = 0; cv.hidden = false; pixels(img, cv, steps[0]); run = setInterval(() => { if (++i >= steps.length) { clearInterval(run); cv.hidden = true; } else pixels(img, cv, steps[i]); }, 85); }; const io = new IntersectionObserver(([e]) => { if (!e.isIntersecting) return; io.disconnect(); const ok = () => resolve(); img.complete && img.naturalWidth ? ok() : (cv.hidden = true, img.addEventListener('load', ok, { once: true })); }, { threshold: .25 }); io.observe(f); f.closest('.project').addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse' && img.naturalWidth && cv.hidden) resolve(); }); });
{ const p = $('#portrait'), cv = $('canvas', p), img = $('img', p); cv.hidden = true; let pix = false; p.addEventListener('click', () => { if (!img.naturalWidth) return; pix = !pix; sfx(pix ? 'stone' : 'xp'); const st = pix ? [96, 56, 34, 22] : [34, 56, 96]; cv.hidden = false; st.forEach((n, i) => setTimeout(() => { pixels(img, cv, n); if (!pix && i === st.length - 1) setTimeout(() => (cv.hidden = !pix), 80); }, i * 90)); const r = p.getBoundingClientRect(); fx(r.left + r.width / 2, r.top + r.height / 2, tileColors('planks'), 14); if (pix) advance('pixel', 'Reduced to blocks', 'tile:planks'); }); }

// ---------- jukebox
onAudio((a) => { const d = DISCS[a.disc], j = $('#jukebox'), c = $('#disc canvas'); j.classList.toggle('playing', a.music); $('#track').textContent = d.name; $('#track-by').textContent = d.by; $('#juke-play').textContent = a.music ? 'Pause' : 'Play'; const g = c.getContext('2d'); g.clearRect(0, 0, 32, 32); g.drawImage(disc(d.color), 0, 0); $('[data-act=music]')?.classList.toggle('off', !a.music); $('[data-act=sound]')?.classList.toggle('off', !a.on); });
$('#disc').onclick = $('#juke-play').onclick = toggleMusic; $('#juke-next').onclick = () => playMusic(audio.disc + 1);

// ---------- hotbar
const BAR = [['pickaxe', 'Pickaxe: click blocks to mine', 'tool'], ['tile:planks', 'Planks: click to build', 'tool', 'planks'], ['tile:torch', 'Torch: light up the village', 'tool', 'torch'], ['tile:tnt_side', 'TNT: you know what this does', 'tool', 'tnt'], ['bone', 'Bone: throw it for the dog', 'bone'], ['fish', 'Fish: treat for the cat', 'fish'], ['clock', 'Clock: day or night', 'time'], ['bucket', 'Bucket: rain, snow, clear', 'weather'], ['note', 'Sound', 'sound'], ['disc', 'Music', 'music']];
let nameT; const itemName = (t) => { const n = $('#item-name'); n.textContent = t; n.classList.add('on'); clearTimeout(nameT); nameT = setTimeout(() => n.classList.remove('on'), 1500); };
const setTool = (i) => { const [, n, , t] = BAR[i]; world?.setTool(t || 'pickaxe'); $$('#hotbar button').forEach((b, k) => k < 4 && b.setAttribute('aria-pressed', k === i)); if (i && scrollY > innerHeight * .6) itemName(n + ' (use it in the village up top)'); };
const WX = ['clear', 'rain', 'snow'];
const setTime = (n) => { if (!world) return setNight(n); world.goto(n ? .58 : .1); };
const act = (i) => {
  const [, n, a] = BAR[i]; sfx('click'); let label = n;
  if (a === 'tool') setTool(i); else if (a === 'bone') pets.bone(); else if (a === 'fish') pets.fish();
  else if (a === 'time') { setTime(!night); label = night ? 'Skipping to sunrise' : 'Skipping to nightfall'; }
  else if (a === 'weather') { if (world) { const w = WX[(WX.indexOf(world.weather) + 1) % 3]; world.setWeather(w); label = { clear: 'Clear skies', rain: 'Rain', snow: 'Snow' }[w]; } }
  else if (a === 'sound') { setSound(!audio.on); label = audio.on ? 'Sound on' : 'Sound off'; sfx('xp'); } else { toggleMusic(); label = audio.music ? 'Now playing: ' + DISCS[audio.disc].name : 'Music stopped'; }
  if (a !== 'tool' || scrollY <= innerHeight * .6) itemName(label);
};
BAR.forEach(([ic, n, a], i) => { const b = el('button', { type: 'button', ariaLabel: n }, iconEl(ic), el('small', { textContent: (i + 1) % 10 })); b.dataset.act = a; if (a === 'tool') b.setAttribute('aria-pressed', i === 0); if (a === 'music' || a === 'sound') b.classList.add('off'); b.onclick = () => act(i); b.onpointerenter = (e) => { if (e.pointerType === 'mouse') { itemName(n); sfx('hover', 50); } }; $('#hotbar').append(b); });

// ---------- night and day on the page
function setNight(n) { night = n; root.dataset.time = n ? 'night' : 'day'; meadow.setNight(n); contrib.redraw(); $('meta[name=theme-color]').content = n ? '#0b1030' : '#6fa8f5'; root.style.setProperty('--shade', n ? .52 : .1); }

// ---------- scroll: xp bar, index, section pings
const secs = $$('main section'), idx = $('#index'); secs.forEach((s) => idx.append(el('a', { href: '#' + s.id, textContent: s.dataset.name }))); let best = 0, ticking = false;
const onScroll = () => { ticking = false; const max = root.scrollHeight - innerHeight, k = Math.min(1, scrollY / max); $('.xp i').style.width = k * 100 + '%'; let cur = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < innerHeight * .45) cur = i; }); $$('a', idx).forEach((a, i) => (i === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'))); const lv = k > .985 ? secs.length + 1 : cur + 1; $('#level').textContent = lv; if (lv > best) { best = lv; if (scrollY) sfx('xp', 300); if (lv === secs.length + 1) advance('bottom', 'The other side', 'tile:grass_side'); } idx.classList.toggle('on', scrollY > innerHeight * .7); };
addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }, { passive: true }); onScroll();

// ---------- sounds for ordinary clicks, links and typing
document.addEventListener('pointerover', (e) => { const b = e.pointerType === 'mouse' && e.target.closest?.('.btn, #index a, .feat[data-cert]'); if (b && !b.contains(e.relatedTarget)) sfx('hover', 40); });
document.addEventListener('click', (e) => { if (e.target.closest('.btn, #index a, .feat, .dyes button')) sfx('click'); });
const NOTES = 'zxcvbnmasdfghjklqweryuiop';
addEventListener('keydown', (e) => {
  const typing = e.target.matches?.('input, textarea'); if (typing) { if (e.target.id !== 'chat-in' || e.key.length === 1) sfx('key'); if (e.key === 'Escape') closeChat(); return; }
  if (e.metaKey && e.key === 'k') { e.preventDefault(); return openChat('/'); } if (e.ctrlKey || e.metaKey || e.altKey || !$('#gate').hidden || $('#cert').open) return;
  if (e.key === '/') { e.preventDefault(); return openChat('/'); } if (e.key === 't') { e.preventDefault(); return openChat(''); } if (e.key === 'F3') { e.preventDefault(); return f3(); } if (e.key === 'Escape') return closeChat();
  if (/^\d$/.test(e.key)) return act((+e.key + 9) % 10);
  const n = NOTES.indexOf(e.key.toLowerCase()); if (n >= 0 && !e.repeat) { const s = [0, 2, 4, 7, 9][n % 5] + 12 * ((n / 5) | 0) - 12; note(s); if (audio.on) fx(innerWidth / 2 + (n - 12) * 16, innerHeight - 110, [`hsl(${n * 15} 90% 60%)`], 1, { up: 130, spread: 20, grav: -40, life: 1.1, text: '♪' }); }
});

// ---------- certificates, letter
$$('[data-cert]').forEach((b) => b.addEventListener('click', () => { const d = $('#cert'); $('img', d).src = b.dataset.cert; $('img', d).alt = 'Certificate: ' + b.dataset.title; $('b', d).textContent = b.dataset.title; d.showModal(); sfx('page'); })); $('#cert-close').onclick = () => $('#cert').close(); $('#cert').addEventListener('click', (e) => e.target.id === 'cert' && e.target.close());
const mail = $('#copy-mail').dataset.mail; $('#copy-mail').onclick = async () => { try { await navigator.clipboard.writeText(mail); toast('Copied', mail, 'prompt', 'xp'); } catch { location.href = 'mailto:' + mail; } };
$('#book').addEventListener('submit', (e) => { e.preventDefault(); const m = $('#msg').value.trim(), f = $('#from').value.trim(); if (!m) { $('#msg').focus(); $('#msg').placeholder = 'The page is still blank. Write something first.'; return; } sfx('level'); location.href = `mailto:${mail}?subject=${encodeURIComponent('Hello from ' + (f || 'your portfolio'))}&body=${encodeURIComponent(m + (f ? '\n\n' + f : ''))}`; });

// ---------- chat and commands
const log = (t, c) => { const li = el('li', { textContent: t }); if (c) li.style.color = c; $('#chat-log').append(li); while ($('#chat-log').children.length > 9) $('#chat-log').firstChild.remove(); };
const MOBS = ['cow', 'pig', 'sheep', 'chicken', 'villager', 'golem', 'zombie', 'creeper', 'enderman'];
const CMD = {
  help: ['', () => log('/tp <section>, /time day|night, /weather rain|snow|clear, /summon <mob> [count], /music, /fetch, /f3')],
  tp: [secs.map((s) => s.id).concat('top', 'bottom'), (a) => { const id = { top: 'hero', bottom: 'meadow' }[a] || a; if (!$('#' + id)) return log('No such place: ' + (a || '?'), '#ff7a7a'); go(id); sfx('warp'); log('Teleported to ' + a); closeChat(); }],
  time: [['day', 'night'], (a) => { if (!['day', 'night'].includes(a)) return log('Try /time day or /time night', '#ff7a7a'); setTime(a === 'night'); log('Set the time to ' + a); }],
  weather: [WX, (a) => { if (!WX.includes(a)) return log('Try rain, snow or clear', '#ff7a7a'); world?.setWeather(a); log('Changing to ' + a); }],
  summon: [MOBS, (a, n) => { if (!MOBS.includes(a)) return log('Unknown creature: ' + (a || '?'), '#ff7a7a'); const k = world?.summon(a, Math.max(1, Math.min(12, +n || 1))) || 0; log(k ? `Summoned ${k} ${a}${k > 1 ? 's' : ''}` : 'The village is full.'); if (k) { go('hero'); if (['zombie', 'creeper', 'enderman'].includes(a) && !night) log('It’s daytime. This won’t end well for them.'); } }],
  music: ['', () => { toggleMusic(); log(audio.music ? 'Now playing: ' + DISCS[audio.disc].name : 'Music stopped'); }], fetch: ['', () => { pets.bone(); closeChat(); }], f3: ['', () => { f3(); closeChat(); }],
};
const inp = $('#chat-in'), sug = $('#chat-sug'); let back = null;
function openChat(v) { back = document.activeElement; $('#chat').hidden = false; inp.value = v; inp.focus(); if (!$('#chat-log').children.length) log('Type a command, or just say hello. Esc to close.', '#b5b5b5'); suggest(); } function closeChat() { if ($('#chat').hidden) return; inp.blur(); $('#chat').hidden = true; back?.focus?.({ preventScroll: true }); }
function suggest() { const v = inp.value, [c, a] = v.slice(1).split(' '); let o = []; if (v[0] === '/') o = a === undefined ? Object.keys(CMD).filter((k) => k.startsWith(c)).map((k) => '/' + k) : Array.isArray(CMD[c]?.[0]) ? CMD[c][0].filter((k) => k.startsWith(a)).map((k) => `/${c} ${k}`) : []; sug.textContent = ''; o.slice(0, 9).forEach((s) => sug.append(el('button', { textContent: s, onclick() { const more = Array.isArray(CMD[s.slice(1)]?.[0]); inp.value = s + (more ? ' ' : ''); inp.focus(); more ? suggest() : send(); } }))); sug.hidden = !o.length; }
function send() { const v = inp.value.trim(); inp.value = ''; if (!v) return closeChat(); if (v[0] !== '/') { log('<You> ' + v); setTimeout(() => { log(`<Villager> ${['Hrm.', 'Hmm. Hrrm.', 'Have you met the dog?', 'Ayushman built my house. Hrm.', 'Two emeralds for that opinion.'][(Math.random() * 5) | 0]}`); sfx('hrm'); }, 700); } else { const [c, ...a] = v.slice(1).toLowerCase().split(/\s+/); CMD[c] ? CMD[c][1](...a) : log(`Unknown command: /${c}. Try /help`, '#ff7a7a'); } suggest(); }
inp.addEventListener('input', suggest); inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') send(); if (e.key === 'Tab' && sug.firstChild && !sug.hidden) { e.preventDefault(); inp.value = sug.firstChild.textContent + ' '; suggest(); } });
let f3t; function f3() { const p = $('#f3'); p.hidden = !p.hidden; clearInterval(f3t); if (p.hidden) return; const up = () => { const s = world?.state, h = s ? ((s.time * 24 + 6) % 24) : 0; p.textContent = `Portfolio 1.0 (${s?.fps ?? '?'} fps)\nY: ${Math.round(64 - (scrollY / (root.scrollHeight - innerHeight)) * 128)}\nTime: ${String(h | 0).padStart(2, '0')}:${String(((h % 1) * 60) | 0).padStart(2, '0')}\nMobs: ${s?.mobs ?? 0}\nWeather: ${s?.weather ?? 'none'}\nBiome: ${secs.filter((x) => x.getBoundingClientRect().top < innerHeight / 2).at(-1)?.dataset.name ?? 'Village'}`; }; up(); f3t = setInterval(up, 300); }

// ---------- world and entry gate
const gate = $('#gate'), bar = (n, t) => { $('.loadbar i').style.width = n + '%'; if (t) $('#gate-msg').textContent = t; }, visited = store.get('visited', false);
document.body.classList.add('locked'); let entered = false;
function enter(sound) { if (entered) return; entered = true; if (sound !== null) setSound(sound); store.set('visited', true); document.body.classList.remove('locked'); gate.classList.add('out'); if (sound) { sfx('level'); playMusic(0); } setTimeout(() => (gate.hidden = true), 560); if (location.hash) go(location.hash.slice(1)); setTimeout(() => $('#hint').classList.add('gone'), 14000); }
$('#enter-sound').onclick = () => enter(true); $('#enter-quiet').onclick = () => enter(false);
async function boot() {
  bar(20); await new Promise((r) => setTimeout(r, 30));
  try {
    const { createWorld } = await import('./world/index.js'); bar(60, 'Teaching villagers to say hrm…'); await new Promise((r) => setTimeout(r, 30));
    const cv = $('#world'); world = createWorld(cv, { sfx, reduced });
    world.on('night', (n) => setNight(n)); setNight(world.isNight); world.on('night', (n) => n && scrollY < innerHeight && advance('night', 'Here they come', 'clock'));
    world.on('mine', () => { $('#hint').classList.add('gone'); advance('mine', 'Getting wood, or whatever that was', 'pickaxe'); }); world.on('pet', (t) => advance('animal', t === 'villager' ? 'What a deal' : 'Friend of the herd', 'heart')); world.on('kill', () => world.isNight && advance('kill', 'Monster hunter', 'pickaxe')); world.on('creeper', () => advance('creeper', 'Aw man', 'tile:tnt_side')); world.on('place', (t) => t === 'torch' && advance('torch', 'Let there be light', 'tile:torch'));
    cv.addEventListener('pointermove', (e) => { if (e.pointerType !== 'mouse') return; const r = cv.getBoundingClientRect(); cv.dataset.over = world.hover(e.clientX - r.left, e.clientY - r.top) || ''; }); $('#hero').addEventListener('pointerleave', () => world.leave()); cv.addEventListener('click', (e) => world.click(e.clientX, e.clientY));
    addEventListener('resize', () => world.resize()); new IntersectionObserver(([e]) => world.setActive(e.isIntersecting)).observe($('#hero'));
    if (import.meta.env.DEV || location.hash === '#debug') window.__world = world;
  } catch (err) { console.warn('3D world unavailable:', err); $('#hero').style.background = 'linear-gradient(#5c94fa, #bddeff 70%, #6aa84a 70%, #5f9c41 80%, #7d5639 80%)'; $('#hint').hidden = true; }
  bar(100, 'Ready');
  if (visited) { enter(null); const pref = store.get('sound', 0); if (pref) { const f = () => { setSound(true); removeEventListener('pointerdown', f); removeEventListener('keydown', f); }; addEventListener('pointerdown', f); addEventListener('keydown', f); } }
  else { $('#gate-title').textContent = 'World ready'; $('#gate-msg').textContent = 'It has birdsong, cows and a jukebox.'; $('.gate-btns').hidden = false; $('#enter-sound').focus(); }
}
boot();
