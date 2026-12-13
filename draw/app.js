// Learn to Draw Your Imagination
// Everything stays on this device: settings in localStorage, pictures in IndexedDB. Nothing is sent anywhere.
(function () {
'use strict';
const { LESSONS, CATS } = window.LTD;
const app = document.getElementById('app');
const KEY = 'ltd.v1';
const INK = '#2b2230', NEW = '#ff3d85';

// ---------- saved settings ----------
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d === 'object') return Object.assign(fresh(), d); } catch (e) {}
  return fresh();
}
function fresh() { return { done: {}, wish: [], mode: 'paper', guide: 1, cat: 'All', m2: 1 }; }
let S = load();
if (!S.m2) { S.mode = 'paper'; S.m2 = 1; save(); }
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

// ---------- pictures (IndexedDB, on this device) ----------
let dbp = null;
function db() {
  if (!dbp) dbp = new Promise((res, rej) => {
    const r = indexedDB.open('ltd', 1);
    r.onupgradeneeded = () => r.result.createObjectStore('art', { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
  return dbp;
}
function tx(mode, fn) {
  return db().then(d => new Promise((res, rej) => {
    const t = d.transaction('art', mode), st = t.objectStore('art');
    const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error);
  }));
}
const art = {
  all: () => tx('readonly', st => st.getAll()).then(a => (a || []).sort((x, y) => y.at - x.at)),
  get: id => tx('readonly', st => st.get(id)),
  put: o => tx('readwrite', st => st.put(o)),
  del: id => tx('readwrite', st => st.delete(id))
};

// ---------- helpers ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const byId = id => LESSONS.find(l => l.id === id);
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
let toastT;
function toast(m) { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
function modal(html, on) {
  const m = document.createElement('div'); m.className = 'modal';
  m.innerHTML = `<div class="box">${html}</div>`;
  m.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (b) { m.remove(); on && on(b.dataset.m); } else if (e.target === m) m.remove(); });
  document.body.appendChild(m); return m;
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols = ['#ff6f9f', '#ffd54f', '#6fd3a8', '#6fb6ff', '#b68cff', '#ff9a5c'];
  for (let i = 0; i < 46; i++) {
    const d = document.createElement('div'); d.className = 'confetti';
    d.style.left = Math.random() * 100 + 'vw'; d.style.background = cols[i % cols.length];
    d.style.animationDuration = 1.6 + Math.random() * 1.6 + 's'; d.style.animationDelay = Math.random() * 0.4 + 's';
    document.body.appendChild(d); setTimeout(() => d.remove(), 3800);
  }
}

// ---------- drawing lessons as SVG ----------
function pathEl(d, cls, colour, guide) {
  if (d[0] === '~') return guide ? `<path class="${cls}" d="${d.slice(1)}" fill="none" stroke="#7aa7ff" stroke-width="2.5" stroke-dasharray="9 7"/>` : '';
  if (d[0] === '*') return `<path class="${cls} f" d="${d.slice(1)}" fill="${colour}"/>`;
  if (d[0] === '!') return `<path class="${cls} f" d="${d.slice(1)}" fill="#fff"/>`;
  return `<path class="${cls}" d="${d}" fill="none" stroke="${colour}" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/>`;
}
// upto: show steps 0..upto. upto = -1 means finished picture with no guides.
function lessonSvg(l, upto, oldColour) {
  const last = l.steps.length - 1, fin = upto < 0;
  let o = '';
  l.steps.forEach((s, i) => {
    if (!fin && i > upto) return;
    const isNew = !fin && i === upto;
    const guides = !fin && upto < last;
    o += s.p.map(d => pathEl(d, isNew ? 'new' : 'old', isNew ? NEW : (oldColour || INK), guides)).join('');
  });
  return `<svg viewBox="0 0 400 400" aria-hidden="true">${o}</svg>`;
}
function animate(svg) {
  if (!svg || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  let delay = 0;
  svg.querySelectorAll('path.new').forEach(p => {
    if (p.classList.contains('f')) {
      p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: delay, fill: 'backwards' });
      delay += 120; return;
    }
    let len = 300; try { len = p.getTotalLength(); } catch (e) {}
    const dur = Math.min(1400, 350 + len * 1.4);
    p.style.strokeDasharray = len;
    p.animate([{ strokeDashoffset: len }, { strokeDashoffset: 0 }], { duration: dur, delay: delay, easing: 'ease-in-out', fill: 'backwards' });
    delay += dur * 0.85;
  });
}

// ---------- search ----------
const norm = s => String(s).toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
const sing = w => w.length > 3 && w.endsWith('s') ? w.slice(0, -1) : w;
function lev(a, b) {
  if (Math.abs(a.length - b.length) > 3) return 9;
  const m = []; for (let i = 0; i <= a.length; i++) m[i] = [i];
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++)
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return m[a.length][b.length];
}
function words(l) { return [...new Set(norm([l.name, l.cat, ...l.tags].join(' ')).split(' ').map(sing))]; }
const WORDS = Object.fromEntries(LESSONS.map(l => [l.id, words(l)]));
const PHRASES = Object.fromEntries(LESSONS.map(l => [l.id, [l.name, ...l.tags].map(norm)]));
const SKIP = new Set(['a', 'an', 'the', 'how', 'to', 'draw', 'drawing', 'i', 'want', 'my', 'of', 'and', 'cute', 'easy', 'some', 'please']);
function search(q) {
  const qn = norm(q); if (!qn) return [];
  const qs = qn.split(' ').filter(w => !SKIP.has(w)).map(sing);
  if (!qs.length) return [];
  return LESSONS.map(l => {
    let score = 0;
    if (PHRASES[l.id].includes(qn)) score += 10;
    for (const w of qs) {
      let best = 0;
      for (const t of WORDS[l.id]) {
        if (t === w) best = Math.max(best, 4);
        else if (w.length >= 3 && t.startsWith(w)) best = Math.max(best, 3);
        else if (w.length >= 4 && (t.includes(w) || w.includes(t) && t.length >= 4)) best = Math.max(best, 2);
        else if (w.length >= 4 && lev(w, t) <= (w.length >= 7 ? 2 : 1)) best = Math.max(best, 2);
      }
      score += best;
    }
    return { l, score };
  }).filter(x => x.score > 0).sort((a, b) => b.score - a.score).map(x => x.l);
}
function closest(q) {
  const qs = norm(q).split(' ').filter(w => !SKIP.has(w)).map(sing);
  return LESSONS.map(l => ({ l, d: Math.min(...qs.flatMap(w => WORDS[l.id].map(t => lev(w, t)))) }))
    .sort((a, b) => a.d - b.d).slice(0, 6).map(x => x.l);
}
function addWish(q) {
  const w = norm(q); if (w.length < 3) return false;
  if (S.wish.includes(w)) return false;
  S.wish = S.wish.filter(x => !w.startsWith(x)); S.wish.push(w); save(); return true;
}

// ---------- screens ----------
let view = { name: 'home' }, pad = null, saveT = null;
function go(v) { leaveStudio(); view = v; pad = null; render(); window.scrollTo(0, 0); }
function render() {
  ({ home, lesson, studio, gallery, pick, settings })[view.name]();
}

function card(l) {
  return `<button class="lcard" data-act="lesson" data-id="${l.id}">${S.done[l.id] ? '<span class="tick">✓</span>' : ''}
    <div class="thumb">${lessonSvg(l, -1)}</div><b>${esc(l.name)}</b><span class="lvl">${'★'.repeat(l.level)}<i>${'★'.repeat(3 - l.level)}</i></span></button>`;
}
function home() {
  const q = view.q || '';
  app.innerHTML = `<header class="hero">
      <div class="title"><h1>Learn to Draw</h1><p>✨ your imagination ✨</p></div>
      <div class="hbtns"><button class="btn" data-act="gallery">🖼️ <span>My pictures</span></button><button class="btn round" data-act="settings" aria-label="Settings">⚙️</button></div>
    </header>
    <div class="bigacts">
      <button class="big pinkg" data-act="photo"><span>📷</span>Colour my paper drawing</button>
      <button class="big blueg" data-act="pick"><span>🎨</span>Colouring pages</button>
      <button class="big purpg" data-act="freedraw"><span>✏️</span>Draw on screen</button>
    </div>
    <div class="search"><span>🔍</span><input id="q" type="search" enterkeyhint="search" autocomplete="off" placeholder="What do you want to draw?" value="${esc(q)}"></div>
    <div id="results"></div>`;
  results();
}
let wishT;
function results() {
  const el = document.getElementById('results'); if (!el) return;
  const q = view.q || '';
  clearTimeout(wishT);
  if (q.trim()) {
    const found = search(q);
    if (found.length) { el.innerHTML = `<div class="grid">${found.map(card).join('')}</div>`; return; }
    el.innerHTML = `<div class="none"><p>We don't have <b>${esc(q)}</b> yet.</p><p class="small" id="wishmsg">Keep typing, or press search to add it to the wish list.</p></div>
      <h2 class="sub">Try one of these</h2><div class="grid">${closest(q).map(card).join('')}</div>`;
    wishT = setTimeout(() => wish(q), 2200);
    return;
  }
  const cats = ['All', ...CATS];
  const list = S.cat === 'All' ? LESSONS : LESSONS.filter(l => l.cat === S.cat);
  el.innerHTML = `<nav class="chips">${cats.map(c => `<button class="chip${S.cat === c ? ' on' : ''}" data-act="cat" data-c="${c}">${c === 'Fashion' ? 'Fashion and beauty' : c === 'Faces' ? 'Faces and eyes' : c === 'Tips' ? 'Artist tips' : c}</button>`).join('')}</nav>
    <div class="grid">${list.map(card).join('')}</div>`;
}
function wish(q) {
  if (!q.trim() || search(q).length) return;
  const added = addWish(q);
  const m = document.getElementById('wishmsg');
  if (m) m.innerHTML = added || S.wish.includes(norm(q)) ? '⭐ Added to the wish list. New lessons get made from it!' : '';
}

// ----- lesson -----
function lesson() {
  const l = byId(view.id); if (!l) return go({ name: 'home' });
  const paper = S.mode === 'paper';
  app.innerHTML = `<header class="top"><button class="btn" data-act="home">‹ Lessons</button><h1>${esc(l.name)}</h1>
      <button class="btn" data-act="mode">${paper ? '📱 Draw on screen' : '📄 Draw on paper'}</button></header>
    <div class="lwrap${paper ? ' paper' : ''}">
      <section class="lpanel">
        <div class="lsvg" data-act="replay"></div>
        <div class="dots"></div>
        <p class="tip"></p>
        <div class="lnav"><button class="btn" data-act="prev">◀ Back</button><button class="btn round" data-act="replay" aria-label="Watch again">↻</button><button class="btn pink" data-act="next"></button></div>
        <button class="link" data-act="allsteps">🧩 See all the steps</button>
      </section>
      ${paper ? '' : `<section class="practice">
        <div class="ptools">
          <div class="seg">${['Trace', 'Faint', 'Off'].map((t, i) => `<button class="${S.guide === i ? 'on' : ''}" data-act="guide" data-g="${i}">${t}</button>`).join('')}</div>
          <div class="seg">${[['pen', '✏️'], ['rubber', '🧽']].map(([t, e]) => `<button class="${t === 'pen' ? 'on' : ''}" data-act="ptool" data-t="${t}" aria-label="${t}">${e}</button>`).join('')}</div>
          <div class="seg">${[0, 1, 2].map(i => `<button class="${i === 1 ? 'on' : ''}" data-act="psize" data-s="${i}" aria-label="size"><i class="sz s${i}"></i></button>`).join('')}</div>
          <button class="btn round" data-act="undo" aria-label="Undo">↩️</button><button class="btn round" data-act="wipe" aria-label="Start again">🗑️</button>
        </div>
        <div id="padhost" class="padhost"></div>
      </section>`}
    </div>`;
  if (!paper) { pad = new Pad(document.getElementById('padhost'), { tool: 'pen', size: 1 }); }
  showStep(true);
}
function showStep(anim) {
  const l = byId(view.id), i = view.step, last = l.steps.length - 1;
  const box = app.querySelector('.lsvg');
  box.innerHTML = lessonSvg(l, i, '#a79aae');
  if (anim) animate(box.querySelector('svg'));
  app.querySelector('.tip').innerHTML = `<b>Step ${i + 1} of ${l.steps.length}.</b> ${esc(l.steps[i].t)}`;
  app.querySelector('.dots').innerHTML = l.steps.map((_, k) => `<i class="${k < i ? 'd' : k === i ? 'c' : ''}"></i>`).join('');
  app.querySelector('[data-act=prev]').disabled = i === 0;
  app.querySelector('[data-act=next]').textContent = i === last ? 'I\'ve finished! 🎉' : 'Next ▶';
  if (pad) {
    pad.guide.innerHTML = lessonSvg(l, i);
    pad.guide.style.opacity = [0.4, 0.13, 0][S.guide];
  }
}
function finished() {
  const l = byId(view.id);
  S.done[l.id] = (S.done[l.id] || 0) + 1; save();
  confetti();
  const mine = pad && !pad.isBlank();
  modal(`<div class="finpic">${lessonSvg(l, -1)}</div><h2>Brilliant drawing!</h2><p>What next?</p>
    <div class="col">${mine ? '<button class="btn pink" data-m="mine">🎨 Colour my drawing</button>' : ''}
    ${S.mode === 'paper' ? '<button class="btn pink" data-m="photo">📷 Colour my paper drawing</button>' : ''}
    <button class="btn ${mine || S.mode === 'paper' ? '' : 'pink'}" data-m="lesson">🎨 Colour this picture</button>
    <button class="btn" data-m="again">🔁 Draw it again</button>
    <button class="btn" data-m="home">📚 More lessons</button></div>`, a => {
    if (a === 'mine') { const lines = pad.lines.toDataURL('image/png'); go({ name: 'studio', lesson: l.id, lines }); }
    else if (a === 'lesson') go({ name: 'studio', lesson: l.id, outline: true });
    else if (a === 'photo') takePhoto(l.id);
    else if (a === 'again') go({ name: 'lesson', id: l.id, step: 0 });
    else go({ name: 'home' });
  });
}

// ----- colouring studio -----
const PALETTE = ['#2b2230', '#ffffff', '#9a96a0', '#ff4f6d', '#ff8fab', '#ffc6d9', '#f15bb5', '#ff9f43', '#ffd23f', '#fff3a3',
  '#7bd389', '#2e9e5b', '#b8f2d0', '#4cc9f0', '#4361ee', '#a8c8ff', '#3d2c8d', '#9b5de5', '#d7b8f3', '#00b4a6',
  '#8d5524', '#c68b59', '#e8b58f', '#fbe0cc'];
const STICKERS = ['⭐', '💖', '✨', '🌸', '🎀', '🦄', '🌈', '🍭', '🧁', '🎄', '❄️', '🎁', '👑', '💄', '🐱', '🐰', '🌙', '☁️', '🦋', '💎'];
const TOOLS = [['pen', '✏️', 'Pen'], ['paint', '🖌️', 'Paint'], ['fill', '🪣', 'Fill'], ['glitter', '✨', 'Glitter'], ['rainbow', '🌈', 'Rainbow'], ['rubber', '🧽', 'Rubber'], ['sticker', '⭐', 'Stickers']];
function studio() {
  const v = view;
  v.id = v.id || newId();
  const l = v.lesson ? byId(v.lesson) : null;
  app.innerHTML = `<header class="top"><button class="btn" data-act="studiodone">‹ Done</button><h1>${l ? esc(l.name) : 'My drawing'}</h1><button class="btn round" data-act="undo" aria-label="Undo">↩️</button></header>
    <div class="swrap"><div id="padhost" class="padhost big"></div>
      <section class="toolbox">
        <div class="tools">${TOOLS.map(([t, e, n]) => `<button class="tool" data-act="tool" data-t="${t}"><span>${e}</span>${n}</button>`).join('')}</div>
        <div class="sizes">${[0, 1, 2, 3].map(i => `<button data-act="size" data-s="${i}" aria-label="size"><i class="sz s${i}"></i></button>`).join('')}</div>
        <div id="swatches"></div>
      </section></div>`;
  pad = new Pad(document.getElementById('padhost'), { onchange: () => { clearTimeout(saveT); saveT = setTimeout(saveArt, 1200); } });
  if (v.photo) {
    app.querySelector('.toolbox').insertAdjacentHTML('afterbegin', `<div class="photobar"><span>Lines:</span><div class="seg">${['Fewer', 'Normal', 'More'].map((t, i) => `<button class="${(v.strength ?? 1) === i ? 'on' : ''}" data-act="strength" data-s="${i}">${t}</button>`).join('')}</div><button class="btn" data-act="photo">📷 New photo</button></div>`);
  }
  const ready = v.photo ? Promise.resolve(pad.fromPhoto(v.photo, v.strength ?? 1)) : v.reopen ? Promise.all([pad.loadImage('l', v.reopen.lines), pad.loadImage('p', v.reopen.paint)])
    : v.lines ? pad.loadImage('l', v.lines) : Promise.resolve(v.outline && l ? pad.drawPaths(l.steps.flatMap(s => s.p)) : null);
  ready.then(() => { v.lines = null; v.reopen = null; });
  const colouring = v.outline || v.lines || v.reopen || v.photo;
  pad.color = colouring ? '#ff8fab' : INK;
  setTool(colouring ? 'fill' : 'pen');
  setSize(1);
}
function setTool(t) {
  pad.tool = t;
  app.querySelectorAll('.tool').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  const sw = document.getElementById('swatches');
  if (!sw) return;
  if (t === 'sticker') sw.innerHTML = `<div class="stickers">${STICKERS.map(s => `<button class="${pad.sticker === s ? 'on' : ''}" data-act="sticker" data-s="${s}">${s}</button>`).join('')}</div>`;
  else if (t === 'rubber' || t === 'rainbow') sw.innerHTML = `<p class="small">${t === 'rubber' ? 'Rub out anything, lines and colours.' : 'Rainbow paint changes colour as you go!'}</p>`;
  else sw.innerHTML = `<div class="pal">${PALETTE.map(c => `<button class="sw${pad.color === c ? ' on' : ''}" style="background:${c}" data-act="colour" data-c="${c}" aria-label="colour"></button>`).join('')}
    <label class="sw any" aria-label="Any colour"><input type="color" id="anycol" value="${pad.color}"></label></div>`;
  const any = document.getElementById('anycol');
  if (any) any.addEventListener('input', e => { pad.color = e.target.value; app.querySelectorAll('.pal .sw').forEach(b => b.classList.remove('on')); });
}
function setSize(i) {
  if (!pad) return; pad.size = i;
  app.querySelectorAll('[data-act=size],[data-act=psize]').forEach(b => b.classList.toggle('on', +b.dataset.s === i));
}
function saveArt() {
  if (!pad || view.name !== 'studio' || pad.isBlank()) return Promise.resolve();
  const d = pad.data();
  return art.put({ id: view.id, at: Date.now(), lesson: view.lesson || null, lines: d.lines, paint: d.paint, thumb: pad.flat(320, 'image/jpeg') }).catch(() => toast('Could not save on this device'));
}
function leaveStudio() { if (view.name === 'studio' && pad) { clearTimeout(saveT); saveArt(); } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') leaveStudio(); });

// ----- photo of a paper drawing (stays on this device) -----
const fileIn = document.createElement('input');
fileIn.type = 'file'; fileIn.accept = 'image/*'; fileIn.hidden = true;
document.body.appendChild(fileIn);
let photoFor = null;
function takePhoto(lessonId) { photoFor = lessonId || null; fileIn.value = ''; fileIn.click(); }
fileIn.addEventListener('change', () => {
  const f = fileIn.files && fileIn.files[0]; if (!f) return;
  const url = URL.createObjectURL(f), im = new Image();
  im.onload = () => {
    if (view.name === 'studio' && view.photo) { view.photo = im; view.strength = 1; pad.fromPhoto(im, 1); setStrength(1); }
    else go({ name: 'studio', lesson: photoFor, photo: im, strength: 1 });
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    toast('Tap a space to fill it with colour 🎨');
  };
  im.onerror = () => toast('That photo could not be opened');
  im.src = url;
});
function setStrength(i) { view.strength = i; app.querySelectorAll('[data-act=strength]').forEach(b => b.classList.toggle('on', +b.dataset.s === i)); }

function allSteps() {
  const l = byId(view.id);
  modal(`<h2>${esc(l.name)}: all the steps</h2><div class="allsteps">${l.steps.map((s, i) => `<div><b>${i + 1}</b>${lessonSvg(l, i, '#a79aae')}</div>`).join('')}<div><b>✓</b>${lessonSvg(l, -1)}</div></div><div class="row"><button class="btn pink" data-m="x">Close</button></div>`).classList.add('wide');
}

// ----- pick something to colour -----
function pick() {
  app.innerHTML = `<header class="top"><button class="btn" data-act="home">‹ Back</button><h1>Colouring</h1><span class="spacer"></span></header>
    <p class="lead">Pick a picture to colour in, take a photo of your own drawing, or start with a blank page.</p>
    <div class="grid"><button class="lcard blank" data-act="photo"><div class="thumb"><span>📷</span></div><b>My paper drawing</b></button><button class="lcard blank" data-act="freedraw"><div class="thumb"><span>✏️</span></div><b>Blank page</b></button>
    ${LESSONS.filter(l => l.cat !== 'Tips').map(l => `<button class="lcard" data-act="colourthis" data-id="${l.id}"><div class="thumb">${lessonSvg(l, -1)}</div><b>${esc(l.name)}</b></button>`).join('')}</div>`;
}

// ----- gallery -----
function gallery() {
  app.innerHTML = `<header class="top"><button class="btn" data-act="home">‹ Back</button><h1>My pictures</h1><span class="spacer"></span></header><div id="gal" class="grid"></div>`;
  art.all().then(list => {
    const g = document.getElementById('gal'); if (!g) return;
    g.innerHTML = list.length ? list.map(a => `<button class="pic" data-act="openpic" data-id="${a.id}"><img src="${a.thumb}" alt=""></button>`).join('')
      : `<p class="lead">No pictures yet. Everything you colour or draw is saved here by itself.</p>`;
  }).catch(() => toast('Pictures could not be opened'));
}
function flatten(a) {
  return new Promise(res => {
    const c = document.createElement('canvas'); c.width = c.height = PAD_SIZE;
    const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height);
    const add = (src, next) => { if (!src) return next(); const im = new Image(); im.onload = () => { x.drawImage(im, 0, 0, c.width, c.height); next(); }; im.onerror = next; im.src = src; };
    add(a.paint, () => add(a.lines, () => res(c.toDataURL('image/png'))));
  });
}
function openPic(id) {
  art.get(id).then(a => {
    if (!a) return;
    flatten(a).then(url => {
      modal(`<img class="bigpic" src="${url}" alt="My picture"><p class="small">Press and hold the picture to save it to Photos.</p>
        <div class="row"><button class="btn pink" data-m="more">🎨 Keep colouring</button><button class="btn" data-m="del">🗑️ Delete</button><button class="btn" data-m="x">Close</button></div>`, m => {
        if (m === 'more') go({ name: 'studio', id: a.id, lesson: a.lesson, reopen: { lines: a.lines, paint: a.paint } });
        if (m === 'del') modal(`<h2>Delete this picture?</h2><p>It will be gone for good.</p><div class="row"><button class="btn pink" data-m="keep">Keep it</button><button class="btn" data-m="yes">Delete</button></div>`,
          r => { if (r === 'yes') art.del(a.id).then(() => { toast('Deleted'); render(); }); });
      });
    });
  });
}

// ----- settings -----
function settings() {
  const done = Object.keys(S.done).length;
  app.innerHTML = `<header class="top"><button class="btn" data-act="home">‹ Back</button><h1>Settings</h1><span class="spacer"></span></header>
    <div class="card"><h2>Lessons finished</h2><p>${done} of ${LESSONS.length} lessons done.</p></div>
    <div class="card"><h2>Wish list</h2><p class="small">Things searched for that don't have a lesson yet. Pass these on and they can be added.</p>
      ${S.wish.length ? `<div class="wl">${S.wish.map((w, i) => `<span>${esc(w)} <button data-act="unwish" data-i="${i}" aria-label="Remove">✕</button></span>`).join('')}</div>` : '<p>Nothing yet.</p>'}</div>
    <div class="card"><h2>Privacy</h2><p class="small">Everything stays on this device. There are no accounts, no ads and nothing is ever sent anywhere.</p></div>`;
}

// ---------- events ----------
app.addEventListener('input', e => {
  if (e.target.id === 'q') { view.q = e.target.value; results(); }
});
app.addEventListener('keydown', e => {
  if (e.target.id === 'q' && e.key === 'Enter') { e.preventDefault(); e.target.blur(); clearTimeout(wishT); wish(view.q || ''); }
});
app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  switch (a) {
    case 'home': go({ name: 'home', q: '' }); break;
    case 'gallery': go({ name: 'gallery' }); break;
    case 'settings': go({ name: 'settings' }); break;
    case 'pick': go({ name: 'pick' }); break;
    case 'photo': takePhoto(view.name === 'studio' ? view.lesson : null); break;
    case 'strength': if (pad && view.photo) { const i = +b.dataset.s; setStrength(i); pad.fromPhoto(view.photo, i); } break;
    case 'allsteps': allSteps(); break;
    case 'freedraw': go({ name: 'studio' }); break;
    case 'cat': S.cat = b.dataset.c; save(); results(); break;
    case 'lesson': go({ name: 'lesson', id: b.dataset.id, step: 0 }); break;
    case 'colourthis': go({ name: 'studio', lesson: b.dataset.id, outline: true }); break;
    case 'mode': S.mode = S.mode === 'paper' ? 'screen' : 'paper'; save(); { const st = view.step; render(); view.step = st; showStep(false); } break;
    case 'prev': if (view.step > 0) { view.step--; showStep(true); } break;
    case 'next': { const l = byId(view.id); if (view.step < l.steps.length - 1) { view.step++; showStep(true); } else finished(); break; }
    case 'replay': showStep(true); break;
    case 'guide': S.guide = +b.dataset.g; save(); b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); showStep(false); break;
    case 'ptool': pad.tool = b.dataset.t; b.parentNode.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); break;
    case 'psize': setSize(+b.dataset.s); break;
    case 'undo': if (pad && !pad.undo()) toast('Nothing to undo'); break;
    case 'wipe': modal(`<h2>Start your drawing again?</h2><div class="row"><button class="btn" data-m="no">Keep it</button><button class="btn pink" data-m="yes">Start again</button></div>`, r => { if (r === 'yes' && pad) pad.clear(); }); break;
    case 'tool': setTool(b.dataset.t); break;
    case 'size': setSize(+b.dataset.s); break;
    case 'colour': pad.color = b.dataset.c; app.querySelectorAll('.pal .sw').forEach(x => x.classList.toggle('on', x === b)); if (pad.tool === 'rubber' || pad.tool === 'rainbow' || pad.tool === 'sticker') setTool('paint'); break;
    case 'sticker': pad.sticker = b.dataset.s; app.querySelectorAll('.stickers button').forEach(x => x.classList.toggle('on', x === b)); break;
    case 'studiodone': {
      const blank = !pad || pad.isBlank(); clearTimeout(saveT);
      saveArt().then(() => { view = { name: 'home' }; pad = null; if (blank) go({ name: 'home' }); else { toast('Saved in My pictures 🖼️'); go({ name: 'gallery' }); } });
      break;
    }
    case 'openpic': openPic(b.dataset.id); break;
    case 'unwish': S.wish.splice(+b.dataset.i, 1); save(); render(); break;
  }
});

render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
