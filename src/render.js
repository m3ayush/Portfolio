// Runs at build time (see vite.config.js) so the page ships as real HTML.
import { me, projects, skills, quests, advancements } from './content.js';
import icons from './icons.json' with { type: 'json' };

const e = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const LINKEDIN = 'M3 3h18v18H3zM7 10v7M7 7v.5M11 17v-7M11 13c0-3 6-4 6 0v4';
const social = (id) => (icons[id] ? `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="${icons[id].path}"/></svg>` : `<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="${LINKEDIN}"/></svg>`);

export const parts = {
  name: e(me.name), tagline: e(me.tagline), email: me.email, resume: me.resume, github: me.github,
  roles: e(JSON.stringify(me.roles)), role0: e(me.roles[0]),
  bio: me.bio.map((p) => `<p>${e(p)}</p>`).join(''),
  socials: me.socials.map(([id, n, u]) => `<a class="btn small" href="${u}" target="_blank" rel="noopener">${social(id)}<span>${n}</span></a>`).join(''),
  projects: projects.map((p, i) => `
    <article class="project panel" id="p-${p.id}">
      <div class="frame"><img src="/img/${p.img}" alt="Screenshot of ${e(p.title)}" loading="lazy" width="1200" height="685"><canvas aria-hidden="true"></canvas></div>
      <div class="project-body">
        <header><h3>${e(p.title)}</h3><span class="muted">${e(p.when)}</span></header>
        <p>${e(p.desc)}</p>
        <ul class="tags">${p.tags.map((t) => `<li>${e(t)}</li>`).join('')}</ul>
        <div class="row">${p.live ? `<a class="btn green" href="${p.live}" target="_blank" rel="noopener">Play it live</a>` : ''}${p.repo ? `<a class="btn" href="${p.repo}" target="_blank" rel="noopener">Source code</a>` : ''}<button class="btn ghost" data-recipe="${p.id}">See recipe</button></div>
      </div>
    </article>`).join(''),
  slots: skills.map(([id, n, kind, ench]) => `<button class="slot${ench ? ' ench' : ''}" data-skill="${id}" aria-label="${e(n)}, ${e(kind)}. Add to crafting grid"><canvas width="32" height="32"></canvas></button>`).join(''),
  skillnames: skills.map(([, n]) => `<li>${e(n)}</li>`).join(''),
  quests: quests.map((q) => `
    <li class="quest"><span class="node" data-tile="${q.block}"></span><div>
      <header><h3>${e(q.title)}</h3><span class="muted">${e(q.when)}</span></header>
      <p class="place">${e(q.place)}, ${e(q.where)}</p>${q.points.map((p) => `<p>${e(p)}</p>`).join('')}</div></li>`).join(''),
  advancements: advancements.map((a) => {
    const inner = `<span class="feat-icon${a.rare ? ' rare' : ''}"><i data-tile="${a.block}"></i></span><span class="feat-text"><b>${e(a.title)}</b><span>${e(a.sub)}</span><small>${e(a.when)}${a.img ? ' · view certificate' : ''}</small></span>`;
    return `<li>${a.img ? `<button class="feat" data-cert="/cert/${a.img}" data-title="${e(a.sub)}">${inner}</button>` : `<div class="feat">${inner}</div>`}</li>`;
  }).join(''),
};
export const fill = (html) => html.replace(/<!--%(\w+)%-->|%%(\w+)%%/g, (_, a, b) => { const k = a || b; if (!(k in parts)) throw new Error('Unknown template part: ' + k); return parts[k]; });
