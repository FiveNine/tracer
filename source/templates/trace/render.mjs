/*
 * trace: a multi-page site drawn by one line of light. render() writes every page as its own HTML file; each page's
 * sections are typed blocks (hero, tokenize, factory, portal, timelock, coin, dots, ledger, lens, pillars, steps, facts, safes, cards, timeline, team, faq, params, prose,
 * contact, cta) and each section names the world's tone (blue | paper) and where the line sits (stage).
 * The line's shapes and scroll keys per page live in experience.pages[page].
 */
import { page, esc } from '../_shared/render-utils.mjs';

const PAGES = ['index', 'token', 'governance', 'base', 'ecosystem', 'roadmap', 'about', 'faq', 'contact', 'impressum', 'privacy', 'disclaimer'];
const fileOf = id => id === 'index' ? 'index.html' : id + '.html';

export function validate(site) {
  const p = [], c = site.content || {}, X = site.experience || {};
  if (!c.pages || !c.pages.index) p.push('content.pages.index is required');
  for (const id of Object.keys(c.pages || {})) {
    if (!PAGES.includes(id)) p.push(`content.pages.${id}: unknown page (known: ${PAGES.join(', ')})`);
    const pg = c.pages[id];
    if (!Array.isArray(pg.sections) || !pg.sections.length) p.push(`content.pages.${id}.sections is empty`);
    (pg.sections || []).forEach((s, i) => { if (!s.id) p.push(`content.pages.${id}.sections[${i}].id is required`); });
    const xp = (X.pages || {})[id];
    if (!xp || !Array.isArray(xp.shapes) || !xp.shapes.length) p.push(`experience.pages.${id}.shapes is required`);
  }
  if (!c.token) p.push('content.token is required');
  return p;
}

/* ---------- small pieces ---------- */
const md = s => esc(s).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\[(.+?)\]\((.+?)\)/g, (m, t, h) => `<a href="${h}"${/^https?:/.test(h) ? ' target="_blank" rel="noopener"' : ''}>${t}</a>`).replace(/\{tbc\}/g, '<span class="tbc">to be confirmed</span>');
const paras = (t, cls = '') => [].concat(t || []).map(p => `<p${cls ? ` class="${cls}"` : ''}>${md(p)}</p>`).join('');
const href = (h, c) => {
  if (!h) return '#';
  if (h.startsWith('@')) { const k = h.slice(1); return (c.links[k] && c.links[k].href) || '#'; }
  if (PAGES.includes(h.split('#')[0])) { const [p, a] = h.split('#'); return fileOf(p) + (a ? '#' + a : ''); }
  return h;
};
const ext = h => /^https?:/.test(h) ? ' target="_blank" rel="noopener"' : '';
const btn = (b, c, cls = 'btn') => { const h = href(b.href, c); return `<a class="${cls}${b.ghost ? ' ghost' : ''}" href="${esc(h)}"${ext(h)} data-magnetic>${esc(b.label)}${/^https?:/.test(h) ? '<i aria-hidden="true">↗</i>' : '<i aria-hidden="true">→</i>'}</a>`; };
const ctas = (list, c) => list && list.length ? `<div class="ctas" data-reveal="fade" data-delay="200">${list.map(b => btn(b, c)).join('')}</div>` : '';
const svgOf = (m, cls, label) => m ? `<svg class="${cls}" viewBox="${esc(m.viewBox)}" role="img" aria-label="${esc(label)}"><path fill="currentColor" fill-rule="evenodd" d="${esc(m.d)}"/></svg>` : esc(label);

/* social glyphs — simple monochrome marks, 24-grid, currentColor */
const SOCIAL_ICONS = {
  x: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M18.9 2.5h3.3l-7.2 8.2L23.5 21.5h-6.6l-5.2-6.8-6 6.8H2.4l7.7-8.8L1.5 2.5h6.8l4.7 6.2 5.9-6.2Zm-1.2 17h1.8L7.4 4.4H5.5l12.2 15.1Z"/></svg>',
  telegram: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M21.9 4.3 18.6 20c-.2 1.1-.9 1.4-1.8.9l-5-3.7-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.2-8.3c.4-.4-.1-.6-.6-.2L5.9 13.6l-4.9-1.5c-1.1-.3-1.1-1 .2-1.5L20.5 3c.9-.3 1.7.2 1.4 1.3Z"/></svg>',
  linkedin: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm6 0h3.8v1.6h.05c.53-1 1.82-2.06 3.75-2.06C20.6 8.54 22 10.1 22 13.3V21h-4v-6.9c0-1.64-.03-3.75-2.28-3.75-2.28 0-2.63 1.78-2.63 3.63V21H9V9Z"/></svg>',
};
function social(f, c) {
  if (!Array.isArray(f.social) || !f.social.length) return '';
  return `<ul class="foot-social">${f.social.map(s => {
    const h = href(s.href, c);
    return `<li><a href="${esc(h)}"${ext(h)} aria-label="${esc(s.label)}">${SOCIAL_ICONS[s.icon] || esc(s.label)}</a></li>`;
  }).join('')}</ul>`;
}

function contractChip(c, cls = '') {
  const t = c.token, a = t.address;
  return `<div class="chip ${cls}" data-contract>
    <span class="chip-k">${esc(t.symbol)} on ${esc(t.network)}</span>
    <code class="chip-v" data-addr="${esc(a || '')}">${a ? esc(a.slice(0, 6) + '…' + a.slice(-4)) : esc(t.addressPending || 'Contract published at launch')}</code>
    <button type="button" class="chip-b" data-copy="${esc(a || '')}" ${a ? '' : 'disabled'} aria-label="Copy the contract address">Copy</button>
  </div>`;
}

function head(s, tag = 'h2') {
  return `${s.eyebrow ? `<p class="eyebrow" data-reveal="fade">${esc(s.eyebrow)}</p>` : ''}
    ${s.title ? `<${tag} data-split="words" data-reveal="rise">${esc(s.title)}</${tag}>` : ''}
    ${s.lede ? `<div class="lede" data-reveal="fade" data-delay="120">${paras(s.lede)}</div>` : ''}`;
}

/* ---------- section kinds ---------- */
const KINDS = {
  hero(s, c, pid) {
    return `${s.stageBox ? '<div class="hero-stage" data-stage aria-hidden="true"></div>' : ''}${head(s, 'h1')}
      ${ctas(s.ctas, c)}
      ${s.chip ? contractChip(c, 'hero-chip') : ''}
`;
  },
  // a pinned chapter: a photo the line sweeps across, turning it into dots (scene/tokenize.js); the steps light up in turn
  tokenize(s, c) {
    return `<div class="tok" data-tok>
      <div class="tok-stage" data-tok-stage aria-hidden="true"></div>
      <div class="tok-copy">${head(s)}
        <ol class="tok-steps">${s.items.map((it, i) => `<li data-tok-step${i ? '' : ' class="is-on"'}><span class="n">${String(i + 1).padStart(2, '0')}</span><div><b>${esc(it.title)}</b>${paras(it.body)}</div></li>`).join('')}</ol>
      </div>
      ${s.counter ? `<div class="tok-count" aria-hidden="true"><b data-tok-n>0</b><span>${esc(s.counter)}</span></div>` : ''}
    </div>`;
  },
  // the places as full round photos: one large, the next peeking in from the right edge. A ring round the large one
  // fills; when it closes the next slides in and takes its place (no extra scroll). app.js: portal()
  portal(s, c) {
    const it = s.items, n = it.length, img = i => `url(assets/${esc(it[(i + n) % n].img)})`;
    return `<div class="pt" data-pt data-items="${esc(JSON.stringify(it.map(x => ({ t: x.title, b: x.body, img: 'assets/' + x.img, credit: x.credit }))))}">
      <div class="pt-copy">${head(s, s.h1 ? 'h1' : 'h2')}
        <div class="pt-now" aria-live="polite"><span class="pt-n"><b data-pt-n>01</b><small> / ${String(n).padStart(2, '0')}</small></span>
          <b class="pt-t" data-pt-t>${esc(it[0].title)}</b><p data-pt-b>${md(it[0].body)}</p></div>
  <div class="pt-strip">${it.map((x, i) => `<button type="button" data-pt-to="${i}" style="background-image:${img(i)}"${i ? '' : ' aria-current="true"'} aria-label="${esc(x.title)}"></button>`).join('')}</div>
        ${ctas(s.ctas, c)}${s.note ? `<p class="note">${md(s.note)}</p>` : ''}
      </div>
      <div class="pt-stage" data-pt-stage>
        ${it.map((x, i) => `<button type="button" class="pt-c" data-pt-c="${i}" tabindex="-1" aria-label="${esc(x.title)}"><span style="background-image:${img(i)}"></span></button>`).join('')}
        <svg class="pt-ring" data-pt-ring viewBox="0 0 100 100" aria-hidden="true"><circle class="pt-track" cx="50" cy="50" r="49"/><circle class="pt-fill" data-pt-fill cx="50" cy="50" r="49" pathLength="100"/></svg>
      </div>
    </div>`;
  },
  // the token as an object: a coin drawn as a dot screen that turns to the pointer (app.js coin()), what you can do
  // with it as rows of links, and the key facts under the coin
  coin(s, c) {
    return `<div class="cn">
      <div class="cn-copy">${head(s, s.h1 ? 'h1' : 'h2')}
        <nav class="cn-uses" aria-label="What you can do with ${esc(c.token.symbol)}">${s.items.map((it, i) => { const h = href(it.href, c); return `<a href="${esc(h)}"${ext(h)} data-reveal="fade" data-delay="${100 + i * 80}"><span>${esc(it.title)}</span><em>${esc(it.tag || '')} ${/^https?:/.test(h) ? '↗' : '→'}</em></a>`; }).join('')}</nav>
        ${s.chip ? contractChip(c, 'cn-chip') : ''}</div>
      <div class="cn-art">
        <canvas class="cn-coin" data-coin data-mark="assets/${esc(s.mark || 'mark-blue.svg')}" aria-hidden="true"></canvas>
        <dl class="cn-facts">${(s.facts || []).map(f => `<div><dt>${esc(f.k)}</dt><dd>${md(f.v)}</dd></div>`).join('')}</dl>
      </div>
    </div>`;
  },
  // a page's opening: the copy, and a glyph or the mark drawn as a dot screen that the pointer parts (app.js dotsHero())
  dots(s, c) {
    return `<div class="dh${s.compact ? ' compact' : ''}">
      <div class="dh-copy">${head(s, 'h1')}${ctas(s.ctas, c)}${s.chip ? contractChip(c, 'hero-chip') : ''}</div>
      <canvas class="dh-art" data-dots${s.glyph ? ` data-glyph="${esc(s.glyph)}"` : ''}${s.img ? ` data-img="assets/${esc(s.img)}"` : ''} aria-hidden="true"></canvas>
    </div>`;
  },
  // the supply in the open: the headline numbers, then every Safe with its address (or when it will be published)
  ledger(s, c) {
    const ex = (c.links.explorer && c.links.explorer.href) || 'https://basescan.org';
    return `${head(s)}
      <div class="lg-m">${(s.metrics || []).map((m, i) => `<div data-reveal="fade" data-delay="${80 + i * 70}"><span>${esc(m.k)}</span><b${m.accent ? ' class="z"' : ''}>${md(m.v)}</b><p>${md(m.note || '')}</p></div>`).join('')}</div>
      <div class="lg-panel" data-reveal="fade" data-delay="200">${s.items.map((it, i) => `<div class="lg-r"><span class="n">${String(i + 1).padStart(2, '0')}</span><b>${esc(it.name)}</b><span class="lg-p">${md(it.purpose)}</span>${it.amount ? `<span class="lg-a">${esc(it.amount)}</span>` : ''}
        ${it.address ? `<a href="${esc(ex + '/address/' + it.address)}" target="_blank" rel="noopener"><code>${esc(it.address.slice(0, 6) + '…' + it.address.slice(-4))}</code> Basescan ↗</a>` : '<code>Address published at launch</code>'}</div>`).join('')}</div>
      ${s.note ? `<p class="note">${md(s.note)}</p>` : ''}`;
  },
  // the CART machine: a pinned production line in 3D (scene/factory.js); scrolling walks it station by station
  factory(s, c) {
    const items = s.items.map(it => ({ title: it.title, sign: it.sign, body: it.body }));
    return `<div class="fx" data-fx data-model="assets/${esc(s.model || '')}" data-items="${esc(JSON.stringify(items))}">
      <div class="fx-stage" data-fx-stage aria-hidden="true"></div>
      <div class="fx-signs" data-fx-signs aria-hidden="true"></div>
      <div class="fx-copy">${head(s)}
        <div class="fx-card" data-fx-card aria-live="polite"><span class="n" data-fx-n></span><b data-fx-t></b><p data-fx-b></p></div>
        <ol class="sr">${s.items.map(it => `<li><b>${esc(it.title)}</b> ${md(it.body)}</li>`).join('')}</ol>
      </div>
      <ol class="fx-steps" aria-hidden="true">${s.items.map(() => '<li></li>').join('')}</ol>
    </div>`;
  },
  // governance as one sentence with its pause marked ("_Wait._"), the steps, and the Timelock as a live dial (app.js timelock())
  timelock(s, c) {
    const title = esc(s.title).replace(/_(.+?)_/g, '<em>$1</em>');
    const d = s.dial || {};
    return `<div class="tl">
      <div class="tl-copy">${s.eyebrow ? `<p class="eyebrow" data-reveal="fade">${esc(s.eyebrow)}</p>` : ''}<${s.h1 ? 'h1' : 'h2'} data-reveal="rise">${title}</${s.h1 ? 'h1' : 'h2'}>
        ${s.lede ? `<div class="lede" data-reveal="fade" data-delay="120">${paras(s.lede)}</div>` : ''}
        <ol class="tl-steps">${s.items.map((it, i) => `<li data-reveal="fade" data-delay="${120 + i * 110}"${i === s.items.length - 1 ? ' class="is-key"' : ''}><span class="n">${String(i + 1).padStart(2, '0')}</span><div><b>${esc(it.title)}</b><p>${md(it.body)}</p></div></li>`).join('')}</ol>
        ${ctas(s.ctas, c)}</div>
      <div class="tl-dial" data-tl data-secs="${+d.secs || 101520}" data-total="${+d.total || 172800}" data-reveal="fade" data-delay="200">
        <div class="tl-face" aria-hidden="true"></div><div class="tl-ticks" aria-hidden="true"></div>
        <svg viewBox="0 0 100 100" aria-hidden="true"><circle class="tl-track" cx="50" cy="50" r="46.5"/><circle class="tl-arc" data-tl-arc cx="50" cy="50" r="46.5" pathLength="100"/><circle class="tl-head" data-tl-head cx="50" cy="3.5" r="1.5"/></svg>
        <div class="tl-mid"><span class="mono">${esc(d.label || 'Timelock')}</span><b data-tl-t>–</b><span>${esc(d.caption || '')}</span></div>
      </div>
    </div>`;
  },
  // round windows onto removal projects, threaded on the line (scene/discs.js); their captions are tags
  lens(s, c) {
    return `${head(s)}${ctas(s.ctas, c)}${s.note ? `<p class="note" data-reveal="fade">${md(s.note)}</p>` : ''}${s.credit ? `<p class="credit">${md(s.credit)}</p>` : ''}`;
  },
  pillars(s, c) {
    return `${head(s)}<ol class="pillars">${s.items.map((it, i) => `
      <li data-reveal="rise" data-delay="${120 + i * 90}"><a href="${esc(href(it.href, c))}">
        <span class="n">0${i + 1}</span><b>${esc(it.title)}</b><span>${md(it.body)}</span><i aria-hidden="true">→</i></a></li>`).join('')}</ol>`;
  },
  steps(s, c) {
    return `${head(s)}<ol class="steps">${s.items.map((it, i) => `
      <li data-reveal="fade" data-delay="${100 + i * 80}"><span class="n">${String(i + 1).padStart(2, '0')}</span>
        <div><b>${esc(it.title)}</b>${paras(it.body)}</div></li>`).join('')}</ol>${ctas(s.ctas, c)}`;
  },
  facts(s, c) {
    return `${head(s)}<dl class="facts">${s.items.map((it, i) => `
      <div data-reveal="fade" data-delay="${80 + i * 60}"><dt>${esc(it.k)}</dt><dd>${it.contract ? contractChip(c, 'inline') : md(it.v)}${it.note ? `<small>${md(it.note)}</small>` : ''}</dd></div>`).join('')}</dl>
      ${s.wallet ? `<div class="ctas" data-reveal="fade"><button type="button" class="btn ghost" data-add-wallet ${c.token.address ? '' : 'disabled'}>Add ${esc(c.token.symbol)} to your wallet</button></div>` : ''}${ctas(s.ctas, c)}`;
  },
  safes(s, c) {
    return `${head(s)}<ul class="safes">${s.items.map((it, i) => `
      <li data-reveal="fade" data-delay="${80 + i * 60}"><span class="n">0${i + 1}</span><b>${esc(it.name)}</b><span>${md(it.purpose)}</span>
        <span class="safe-meta"><em>${it.share ? esc(it.share) : 'Allocation <span class="tbc">to be confirmed</span>'}</em>
        ${it.address ? `<a href="${esc((c.links.explorer && c.links.explorer.href || 'https://basescan.org') + '/address/' + it.address)}" target="_blank" rel="noopener"><code>${esc(it.address.slice(0, 6) + '…' + it.address.slice(-4))}</code> ↗</a>` : '<code>Safe address published at launch</code>'}</span></li>`).join('')}</ul>`;
  },
  cards(s, c) {
    return `${head(s)}<ul class="cards">${s.items.map((it, i) => { const h = href(it.href, c); return `
      <li data-reveal="rise" data-delay="${100 + i * 80}"><a href="${esc(h)}"${ext(h)}>
        <span class="status ${it.status === 'Live' ? 'live' : ''}">${esc(it.status || '')}</span>
        <b>${esc(it.title)}</b><span>${md(it.body)}</span><i aria-hidden="true">${/^https?:/.test(h) ? '↗' : '→'}</i></a></li>`; }).join('')}</ul>${s.note ? `<p class="note" data-reveal="fade">${md(s.note)}</p>` : ''}`;
  },
  timeline(s, c) {
    return `${head(s)}<ol class="timeline">${s.items.map((it, i) => `
      <li class="is-${esc(it.state || 'next')}" data-reveal="fade" data-delay="${80 + i * 60}">
        <span class="when">${esc(it.when || '')}</span><span class="dot" aria-hidden="true"></span>
        <div><b>${esc(it.title)}</b>${paras(it.body)}<span class="state">${esc({ done: 'Done', now: 'Now', next: 'Next', later: 'Later' }[it.state || 'next'])}</span></div></li>`).join('')}</ol>${ctas(s.ctas, c)}`;
  },
  team(s, c) {
    return `${head(s)}<ul class="team">${s.items.map((it, i) => `
      <li data-reveal="fade" data-delay="${80 + i * 60}"><span class="avatar" aria-hidden="true">${esc((it.name || '?').split(' ').map(w => w[0]).join('').slice(0, 2))}</span>
        <b>${esc(it.name)}</b><span>${md(it.role)}</span></li>`).join('')}</ul>${s.note ? `<p class="note" data-reveal="fade">${md(s.note)}</p>` : ''}${ctas(s.ctas, c)}`;
  },
  faq(s, c) {
    let items = c.faq;
    if (s.groups) items = items.filter(f => s.groups.includes(f.group));
    if (s.limit) items = items.slice(0, s.limit);
    const groups = s.grouped ? [...new Set(items.map(f => f.group))] : [null];
    return `${head(s)}${s.search ? `<label class="faq-search" data-reveal="fade"><span>Search the FAQ</span><input type="search" placeholder="Try “airdrop” or “delegate”" data-faq-search></label>` : ''}
      ${groups.map(g => `${g ? `<h3 class="faq-g" id="faq-${esc(g.toLowerCase())}">${esc(g)}</h3>` : ''}
      <div class="faq">${items.filter(f => !g || f.group === g).map(f => `
        <details data-reveal="fade" data-q="${esc((f.q + ' ' + [].concat(f.a).join(' ')).toLowerCase())}"><summary>${esc(f.q)}<i aria-hidden="true"></i></summary><div>${paras(f.a)}</div></details>`).join('')}</div>`).join('')}
      ${s.askTracy ? `<p class="ask" data-reveal="fade">Still stuck? <button type="button" data-tracy-open>Ask ${esc(c.tracy.name)}</button></p>` : ''}${ctas(s.ctas, c)}`;
  },
  params(s, c) {
    return `${head(s)}<table class="params" data-reveal="fade"><tbody>${s.rows.map(r => `<tr><th scope="row">${esc(r[0])}</th><td>${md(r[1])}</td></tr>`).join('')}</tbody></table>${s.note ? `<p class="note">${md(s.note)}</p>` : ''}${ctas(s.ctas, c)}`;
  },
  prose(s, c) {
    return `${head(s)}<div class="prose" data-reveal="fade">${[].concat(s.body || []).map(b => typeof b === 'string' ? `<p>${md(b)}</p>` : b.h ? `<h3>${esc(b.h)}</h3>` : b.list ? `<ul>${b.list.map(x => `<li>${md(x)}</li>`).join('')}</ul>` : '').join('')}</div>${ctas(s.ctas, c)}`;
  },
  contact(s, c) {
    return `${head(s)}<div class="contact-grid">
      <form class="form" data-form novalidate>
        <label><span>Name</span><input name="name" autocomplete="name" required></label>
        <label><span>Email</span><input name="email" type="email" autocomplete="email" required></label>
        <label><span>Topic</span><select name="topic">${(s.topics || ['General']).map(t => `<option>${esc(t)}</option>`).join('')}</select></label>
        <label class="wide"><span>Message</span><textarea name="message" rows="5" required></textarea></label>
        <button class="btn" type="submit">Send message<i aria-hidden="true">→</i></button>
        <p class="form-msg" role="status" aria-live="polite"></p>
      </form>
      <ul class="channels">${(s.channels || []).map(ch => { const h = href(ch.href, c); return `<li><span>${esc(ch.k)}</span><a href="${esc(h)}"${ext(h)}>${esc(ch.v)}</a></li>`; }).join('')}</ul>
    </div>`;
  },
  cta(s, c) {
    return `${head(s)}${ctas(s.ctas, c)}${s.chip ? contractChip(c) : ''}`;
  }
};

function section(s, c, pid) {
  const f = KINDS[s.kind] || KINDS.prose;
  const stage = s.stage || 'none';
  return `<section class="sec k-${esc(s.kind)} stage-${esc(stage)}${s.full ? ' full' : ''}" id="${esc(s.id)}" data-section="${esc(s.id)}" data-tone="${esc(s.tone || 'paper')}">
    <div class="sec-in">${f(s, c, pid)}</div>
  </section>`;
}

function header(site, c, pid) {
  const b = site.brand || {};
  const nav = c.nav.map(n => `<a href="${esc(href(n.href, c))}"${n.href === pid ? ' aria-current="page"' : ''}>${esc(n.label)}</a>`).join('');
  const buy = c.links.buy;
  const an = c.announce;
  return `${an ? `<a class="announce" href="${esc(href(an.href, c))}"><b>${esc(an.label)}</b><span>${esc(an.text)}</span><i aria-hidden="true">→</i></a>` : ''}<header class="top${an ? ' has-announce' : ''}" data-top>
    <a class="brand" href="index.html" aria-label="${esc(b.name)} home">${svgOf(b.wordmark, 'wordmark', b.name)}</a>
    <nav class="nav" aria-label="Main">${nav}</nav>
    <a class="btn small buy" href="${esc(buy.href)}"${ext(buy.href)} data-magnetic>${esc(buy.label)}<i aria-hidden="true">↗</i></a>
    <button type="button" class="menu-b" aria-expanded="false" aria-controls="menu" data-menu><span></span><span></span><span class="sr">Menu</span></button>
  </header>
  <div class="menu" id="menu" hidden><nav aria-label="Menu">${nav}<a href="faq.html">FAQ</a><a href="contact.html">Contact</a></nav>
    <a class="btn" href="${esc(buy.href)}"${ext(buy.href)}>${esc(buy.label)}<i aria-hidden="true">↗</i></a></div>`;
}

function footer(site, c) {
  const b = site.brand || {}, f = c.footer;
  return `<footer class="foot" id="footer" data-section="footer" data-tone="blue">
    <div class="foot-top">
      <div class="foot-brand">
        <a class="foot-mark" href="index.html" aria-label="${esc(b.name)} home">${svgOf(b.wordmark, 'wordmark', b.name)}</a>
        <p>${md(f.tagline)}</p>
        ${social(f, c)}
      </div>
      ${contractChip(c, 'foot-chip')}
    </div>
    <div class="foot-cols">${f.columns.map(col => `<div><h4>${esc(col.title)}</h4><ul>${col.links.map(l => { const h = href(l.href, c); return `<li><a href="${esc(h)}"${ext(h)}>${esc(l.label)}</a></li>`; }).join('')}</ul></div>`).join('')}</div>
    <div class="foot-small"><span>${md(f.small)}</span><span>${md(f.risk)}</span></div>
  </footer>`;
}

function tracy(c) {
  const t = c.tracy;
  return `<div class="tracy" data-tracy>
    <button type="button" class="tracy-b" aria-expanded="false" aria-controls="tracy-panel" data-tracy-toggle data-cursor="Ask">
      ${t.hello ? `<span class="tracy-hi" aria-hidden="true">${esc(t.hello)}</span>` : ''}<span class="tracy-face" aria-hidden="true">${t.avatar ? `<img src="assets/${esc(t.avatar)}" alt="">` : '<b>t</b>'}</span><span class="sr">Ask ${esc(t.name)}</span></button>
    <div class="tracy-panel" id="tracy-panel" role="dialog" aria-label="${esc(t.name)}" hidden>
      <div class="tracy-h"><b>${esc(t.name)}</b><span>${esc(t.role)}</span><button type="button" data-tracy-close aria-label="Close">×</button></div>
      <div class="tracy-log" data-tracy-log aria-live="polite"><p class="msg bot">${md(t.greeting)}</p></div>
      <div class="tracy-chips">${t.suggestions.map(q => `<button type="button" data-tracy-q>${esc(q)}</button>`).join('')}</div>
      <form class="tracy-f" data-tracy-form><input name="q" placeholder="${esc(t.placeholder)}" autocomplete="off" aria-label="Your question"><button type="submit" aria-label="Ask">→</button></form>
      <p class="tracy-note">${md(t.note)}</p>
    </div>
  </div>`;
}

export function render(site, ctx) {
  const c = site.content, b = site.brand || {}, out = {};
  for (const pid of Object.keys(c.pages)) {
    const pg = c.pages[pid];
    const tone0 = (pg.sections[0] && pg.sections[0].tone) || 'paper';
    const body = `
<div class="loader" aria-hidden="true"><div class="loader-in"><span>${esc(b.name)}</span><b data-loader-pct>00</b></div></div>
<canvas class="gl" aria-hidden="true"></canvas>
<div class="nogl-mark" aria-hidden="true">${svgOf(pid === 'index' ? b.wordmark : b.mark, 'nogl-svg', '')}</div>
<a class="skip" href="#main">Skip to content</a>
${header(site, c, pid)}
<div class="tags" data-tags aria-hidden="true">${(pg.art || []).map(a => a.fill
      ? `<div class="art fill" data-art data-fill data-k="${esc(a.k)}" style="background-image:url(assets/${esc(a.src)})"></div>`
      : `<div class="art" data-art data-k="${esc(a.k)}" style="-webkit-mask-image:url(assets/${esc(a.src)});mask-image:url(assets/${esc(a.src)})"></div>`).join('')}${(pg.tags || []).map(t => `<span class="tag${t.flip ? ' flip' : ''}${t.pos ? ' ' + esc(t.pos) : ''}" data-tag="${esc(t.id)}" data-k="${esc(t.k)}"><i></i><span class="tag-l">${esc(t.label)}</span></span>`).join('')}</div>
<main id="main" class="page-${esc(pid)}">${pg.sections.map(s => section(s, c, pid)).join('')}</main>
${footer(site, c)}
${tracy(c)}`;
    const html = page(site, Object.assign({}, ctx, { head: ctx.headTags({ title: pg.title, description: pg.description }) }), {
      body, htmlClass: ['tone-' + tone0], bodyAttrs: { 'data-page': pid }
    });
    out[fileOf(pid)] = html.replace('<html ', `<html style="--k:${tone0 === 'paper' ? 1 : 0}" `);
  }
  return out;
}
