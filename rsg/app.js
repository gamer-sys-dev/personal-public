// RSG: make squishes and keep them on your shelf.
// Everything is saved on this device only (localStorage). Nothing is ever sent anywhere.
(function () {
'use strict';
const A = window.RSGArt, P = A.PARTS;
const KEY = 'rsg.v1';
const app = document.getElementById('app');

// ---------- words ----------
const NAMES = ['Marshmallow', 'Biscuit', 'Pudding', 'Sprinkles', 'Bubbles', 'Peaches', 'Cocoa', 'Twinkle', 'Jellybean',
  'Snowdrop', 'Pickle', 'Waffles', 'Mochi', 'Pumpkin', 'Clementine', 'Toffee', 'Blossom', 'Noodle', 'Glitter', 'Bonbon',
  'Cupcake', 'Jingle', 'Tinsel', 'Pip', 'Luna', 'Ziggy', 'Fudge', 'Honey', 'Pebble', 'Snowball', 'Custard', 'Bramble',
  'Sugarplum', 'Maple', 'Kiwi', 'Nugget', 'Doodle', 'Gumdrop', 'Coco', 'Pixie', 'Dumpling', 'Velvet', 'Sherbet', 'Nova',
  'Teacake', 'Willow', 'Puffin', 'Lolly', 'Stardust', 'Fizz'];
const LIKES = ['hot chocolate with far too many marshmallows', 'sleepovers that go on way past bedtime', 'glitter (all of it, everywhere)',
  'dancing in the kitchen', 'birthday cake for breakfast', 'fluffy socks', 'matching outfits with their best friend', 'snow days',
  'trying on every lip gloss in the shop', 'pancakes stacked taller than they are', 'fairy lights', 'karaoke, very loudly',
  'giving everyone makeovers', 'making friendship bracelets', 'Christmas jumpers', 'building pillow forts', 'bubble baths',
  'secret clubs with secret passwords', 'a rainy day and a good book', 'pizza parties', 'wrapping presents', 'dressing up for no reason',
  'sparkly nail varnish', 'midnight feasts', 'reading under the covers with a torch'];
const TRAITS = ['a bit dramatic, honestly', 'the best secret keeper in the world', 'always first on the dance floor',
  'shy until you get to know them', 'full of brilliant plans', 'a total chatterbox', 'calm and cosy', 'mischievous (but always sorry after)',
  'the funny one', 'kind to absolutely everyone', 'a fashion expert, apparently', 'sleepy nearly all the time',
  'brave when it really counts', 'a tiny bit bossy', 'an amazing listener', 'convinced they can sing', 'very good at sulking',
  'the one who remembers everyone\'s birthday'];
const DREAMS = ['to be famous for something (anything)', 'to own a pony with a pink mane', 'to open a cupcake shop', 'to go to the moon',
  'to design clothes', 'to throw the biggest birthday party ever', 'to win a talent show', 'to live in a treehouse',
  'to meet a real reindeer', 'to be a pop star', 'to have a sleepover every single night', 'to write a best-selling book',
  'to be a makeup artist', 'to travel the whole world', 'to have a pet dragon', 'to be a teacher (a fun one)',
  'to have a wardrobe as big as a house', 'to never go to bed'];
const BIO = [LIKES, TRAITS, DREAMS];
const BIO_LABEL = ['Loves', 'Is', 'Dreams'];

const TABS = [
  ['body', 'Shape'], ['ears', 'Ears'], ['color', 'Colour'], ['belly', 'Tummy'], ['pattern', 'Pattern'],
  ['eyes', 'Eyes'], ['mouth', 'Mouth'], ['cheeks', 'Cheeks'], ['extra', 'Extras'], ['name', 'Name']
];

// ---------- data ----------
function fresh() { return { player: '', asked: false, sound: true, made: 0, seen: 0, squishes: [] }; }
const pick = a => a[Math.floor(Math.random() * a.length)];
const rint = n => Math.floor(Math.random() * n);
function clean(sq) {
  if (!sq || typeof sq !== 'object') return null;
  const o = { id: String(sq.id || newId()).slice(0, 40) };
  for (const k of Object.keys(A.DEFAULT)) {
    const v = sq[k], list = (k === 'belly' || k === 'pcolor' || k === 'xcolor') ? P.color : P[k];
    o[k] = (k === 'belly' && v === 'none') || (list && list.some(it => it.id === v)) ? v : A.DEFAULT[k];
  }
  o.name = String(sq.name || '').slice(0, 20);
  o.bio = BIO.map((l, i) => { const n = Array.isArray(sq.bio) ? +sq.bio[i] : NaN; return n >= 0 && n < l.length ? n : rint(l.length); });
  o.fav = !!sq.fav;
  o.at = +sq.at || Date.now();
  return o;
}
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY));
    if (d && typeof d === 'object') {
      const s = Object.assign(fresh(), d);
      s.squishes = (Array.isArray(d.squishes) ? d.squishes : []).map(clean).filter(Boolean);
      s.made = Math.max(+s.made || 0, s.squishes.length);
      s.player = String(s.player || '').slice(0, 20);
      return s;
    }
  } catch (e) { /* start fresh */ }
  return fresh();
}
let S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save on this device'); } }
function newId() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});

function freeName(not) {
  const used = new Set(S.squishes.map(s => s.name.toLowerCase()).concat(not ? [not.toLowerCase()] : []));
  const free = NAMES.filter(n => !used.has(n.toLowerCase()));
  return pick(free.length ? free : NAMES);
}
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const unlocked = it => !it || (it.at || 0) <= S.made;
const LEVELS = [...new Set(Object.values(P).flat().map(it => it.at).filter(n => n > 0))].sort((a, b) => a - b);
const nextLevel = () => LEVELS.find(n => n > S.made);

// ---------- sound (made on the device, no files) ----------
let ac = null;
function ctx() {
  if (!S.sound) return null;
  if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); }
  if (ac.state === 'suspended') ac.resume();
  return ac;
}
function tone(from, to, dur, type, vol, delay) {
  const c = ctx(); if (!c) return;
  const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(from, t); o.frequency.exponentialRampToValueAtTime(to, t + dur);
  g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol || 0.2, t + 0.015); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
}
const sfx = {
  tap: () => tone(700, 900, 0.07, 'sine', 0.08),
  squish: () => { tone(520, 170, 0.22, 'sine', 0.25); tone(260, 120, 0.2, 'triangle', 0.12, 0.02); },
  boing: () => tone(300, 700, 0.25, 'sine', 0.18),
  chime: () => [660, 880, 1046, 1320].forEach((n, i) => tone(n, n * 1.01, 0.35, 'triangle', 0.13, i * 0.09)),
  no: () => tone(330, 300, 0.12, 'triangle', 0.1)
};

// ---------- little helpers ----------
let toastT;
function toast(msg) {
  const t = document.getElementById('toast');
  t.textContent = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
}
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols = ['#ff6f9f', '#ffd54f', '#6fd3a8', '#6fb6ff', '#b68cff', '#ff9a5c'];
  for (let i = 0; i < 50; i++) {
    const d = document.createElement('div');
    d.className = 'confetti';
    d.style.left = Math.random() * 100 + 'vw';
    d.style.background = pick(cols);
    d.style.animationDuration = (1.6 + Math.random() * 1.6) + 's';
    d.style.animationDelay = Math.random() * 0.4 + 's';
    document.body.appendChild(d);
    setTimeout(() => d.remove(), 3800);
  }
}
function floaters(el, chars) {
  const r = el.getBoundingClientRect(), host = el.closest('.stage') || document.body, hr = host.getBoundingClientRect();
  for (let i = 0; i < 4; i++) {
    const s = document.createElement('span');
    s.className = 'float'; s.textContent = pick(chars);
    s.style.left = (r.left - hr.left + r.width * (0.25 + Math.random() * 0.5)) + 'px';
    s.style.top = (r.top - hr.top + r.height * 0.3) + 'px';
    s.style.animationDelay = i * 0.08 + 's';
    host.appendChild(s); setTimeout(() => s.remove(), 1400);
  }
}
function poke(el) {
  const svg = el.querySelector('svg'); if (!svg) return;
  svg.classList.remove('squash'); void svg.getBoundingClientRect(); svg.classList.add('squash');
  sfx.squish(); floaters(el, ['💗', '✨', '💖', '⭐', '💕']);
}
function modal(html, onclick) {
  const m = document.createElement('div');
  m.className = 'modal';
  m.innerHTML = `<div class="box">${html}</div>`;
  m.addEventListener('click', e => {
    const b = e.target.closest('[data-m]');
    if (b) { sfx.tap(); if (onclick) onclick(b.dataset.m, m); if (!b.dataset.stay) m.remove(); }
  });
  document.body.appendChild(m);
  return m;
}
function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 'es'); }

// ---------- December sparkle ----------
function seasonal() {
  const sky = document.getElementById('sky');
  if (new Date().getMonth() !== 11 || sky.childElementCount) return;
  for (let i = 0; i < 22; i++) {
    const f = document.createElement('span');
    f.className = 'flake'; f.textContent = pick(['❄', '❅', '•']);
    f.style.left = Math.random() * 100 + 'vw';
    f.style.fontSize = (8 + Math.random() * 14) + 'px';
    f.style.opacity = 0.5 + Math.random() * 0.5;
    f.style.animationDuration = (8 + Math.random() * 10) + 's';
    f.style.animationDelay = -Math.random() * 18 + 's';
    sky.appendChild(f);
  }
}
const isDecember = () => new Date().getMonth() === 11;

// ---------- screens ----------
let view = { name: 'shelf' };
function go(v) { view = v; render(); window.scrollTo(0, 0); }
function render() {
  if (!S.asked) return welcome();
  if (view.name === 'maker') return maker();
  if (view.name === 'detail') return detail();
  if (view.name === 'settings') return settings();
  return shelf();
}

function welcome() {
  app.innerHTML = `<div class="welcome">
    ${A.draw({ id: 'hello', color: 'pink', ears: 'bunny', eyes: 'sparkle', mouth: 'open', cheeks: 'blush', extra: isDecember() ? 'santa' : 'bow' }, {})}
    <h1>Hello!</h1>
    <p>Make your own squishes, give them names and fill up your shelf.</p>
    <p><b>What should we call you?</b></p>
    <input class="field" id="pname" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="Your name">
    <div class="row"><button class="btn pink big" data-act="start">Let's go!</button></div>
    <p class="small">Your name stays on this device. You can skip it.</p>
  </div>`;
}

function shelfTitle() { return S.player ? esc(S.player) + '’s squishes' : 'My squishes'; }
function shelf() {
  const nl = nextLevel(), prev = [0, ...LEVELS].filter(n => n <= S.made).pop() || 0;
  const pct = nl ? Math.round((S.made - prev) / (nl - prev) * 100) : 100;
  const left = nl ? nl - S.made : 0;
  const prog = nl
    ? `<span>🎁 New things in ${plural(left, 'squish')}</span><div class="bar"><i style="width:${pct}%"></i></div>`
    : `<span>🎉 You've unlocked everything!</span>`;
  const list = S.squishes.slice().sort((a, b) => (b.fav - a.fav) || (a.at - b.at));
  const tiles = list.map(sq => `<button class="tile${sq.id === view.fresh ? ' new' : ''}" data-act="open" data-id="${sq.id}" aria-label="${esc(sq.name)}">
      ${sq.fav ? '<span class="fav">💖</span>' : ''}${A.draw(sq)}<span class="nm">${esc(sq.name)}</span></button>`).join('');
  app.innerHTML = `<header class="top"><h1>${shelfTitle()}</h1><button class="btn round ghost" data-act="settings" aria-label="Settings">⚙️</button></header>
    ${S.squishes.length ? `<div class="progress">${prog}</div>` : ''}
    ${S.squishes.length
      ? `<div class="cupboard">${isDecember() ? '<div class="lights">' + '<i></i>'.repeat(12) + '</div>' : ''}<div class="shelf">${tiles}</div></div>`
      : `<div class="empty">${A.draw({ id: 'e', color: 'lilac', ears: 'cat', eyes: 'happy', mouth: 'open', cheeks: 'blush' })}<p>Your shelf is empty.<br>Let's make your first squish!</p></div>`}
    <button class="btn pink big fab" data-act="new">✨ Make a squish</button>`;
  view.fresh = null;
}

// maker state lives in view: { name:'maker', draft, editId, tab }
function randomDraft(keep) {
  const d = Object.assign({}, keep || {});
  const ok = list => list.filter(unlocked);
  for (const k of ['body', 'ears', 'pattern', 'eyes', 'mouth', 'cheeks', 'extra']) d[k] = pick(ok(P[k])).id;
  const cols = ok(P.color);
  d.color = pick(cols).id;
  d.pcolor = pick(cols.filter(c => c.id !== d.color)).id;
  d.xcolor = pick(cols).id;
  d.belly = Math.random() < 0.4 ? pick(cols.filter(c => c.id !== d.color)).id : 'none';
  if (Math.random() < 0.35) d.pattern = 'none';
  if (Math.random() < 0.3) d.extra = 'none';
  return d;
}
function newDraft() {
  const d = Object.assign({}, A.DEFAULT, { id: newId(), name: '', bio: BIO.map(l => rint(l.length)) });
  d.color = pick(P.color.filter(c => unlocked(c) && c.at === 0)).id;
  return d;
}
function maker() {
  const v = view, d = v.draft;
  app.innerHTML = `<header class="top"><button class="btn ghost" data-act="back">‹ Back</button><h1 class="c">${v.editId ? 'Change ' + esc(d.name || 'squish') : 'New squish'}</h1><button class="btn pink" data-act="savesq">Save</button></header>
    <div class="maker-body">
      <div class="stage"><div class="big" data-act="poke">${A.draw(d)}</div>
        <div class="sbtns"><button class="btn" data-act="surprise">🎲 Surprise me</button></div></div>
      <div class="panel"><nav class="tabs">${TABS.map(([k, l]) => `<button class="tab${v.tab === k ? ' on' : ''}" data-act="tab" data-k="${k}">${l}</button>`).join('')}</nav>
        <div id="opts">${optsHtml()}</div></div>
    </div>`;
}
function swatches(key, withNone) {
  const d = view.draft;
  const sw = c => {
    const sp = A.SPECIAL[c.hex];
    const bg = sp ? `linear-gradient(135deg, ${sp.stops.join(', ')})` : c.hex;
    const lock = !unlocked(c);
    return `<button class="sw${d[key] === c.id ? ' on' : ''}${lock ? ' locked' : ''}" style="background:${bg}" data-act="set" data-k="${key}" data-v="${c.id}" aria-label="${esc(c.name)}"></button>`;
  };
  return `<div class="swatches">${withNone ? `<button class="sw none${d[key] === 'none' ? ' on' : ''}" data-act="set" data-k="${key}" data-v="none" aria-label="No tummy patch"></button>` : ''}${P.color.map(sw).join('')}</div>`;
}
function tiles(key) {
  const d = view.draft;
  return `<div class="opts">${P[key].map(it => {
    const lock = !unlocked(it);
    return `<button class="opt${d[key] === it.id ? ' on' : ''}${lock ? ' locked' : ''}" data-act="set" data-k="${key}" data-v="${it.id}">
      ${A.draw(Object.assign({}, d, { [key]: it.id }))}${lock ? `<span class="lock">🔒<b>${it.at - S.made} more</b></span>` : ''}<span>${esc(it.name)}</span></button>`;
  }).join('')}</div>`;
}
function optsHtml() {
  const k = view.tab, d = view.draft;
  if (k === 'color') return swatches('color');
  if (k === 'belly') return swatches('belly', true);
  if (k === 'pattern') return tiles('pattern') + `<div class="sub">Pattern colour</div>` + swatches('pcolor');
  if (k === 'extra') return tiles('extra') + `<div class="sub">Colour for bows, hats and glasses</div>` + swatches('xcolor');
  if (k === 'name') return `<div class="sub">Name</div>
    <div class="namebox"><input id="sqname" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="Name your squish" value="${esc(d.name)}"><button class="btn round" data-act="rname" aria-label="Pick a name for me">🎲</button></div>
    <div class="sub">About me</div>
    <div class="about">${BIO.map((l, i) => `<div class="aline"><p><b>${BIO_LABEL[i]}</b> ${esc(l[d.bio[i]])}</p><button class="btn round" data-act="rbio" data-i="${i}" aria-label="Change this">🎲</button></div>`).join('')}</div>`;
  return tiles(k);
}
function refreshMaker() {
  const big = app.querySelector('.stage .big');
  if (big) big.innerHTML = A.draw(view.draft);
  const o = document.getElementById('opts');
  if (o) o.innerHTML = optsHtml();
}

function detail() {
  const sq = S.squishes.find(s => s.id === view.id);
  if (!sq) return go({ name: 'shelf' });
  app.innerHTML = `<header class="top"><button class="btn ghost" data-act="home">‹ Shelf</button><h1 class="c">${esc(sq.name)}</h1><button class="btn round ghost" data-act="fav" aria-label="Favourite">${sq.fav ? '💖' : '🤍'}</button></header>
    <div class="detail">
      <div class="stage"><div class="big" data-act="poke">${A.draw(sq)}</div><p class="small">Tap me!</p></div>
      <div class="card"><h2>All about ${esc(sq.name)}</h2>${BIO.map((l, i) => `<p><b>${BIO_LABEL[i]}</b> ${esc(l[sq.bio[i]])}</p>`).join('')}</div>
      <div class="acts"><button class="btn pink" data-act="edit">✏️ Change</button><button class="btn" data-act="twin">👯 Make a twin</button><button class="btn ghost" data-act="bye">👋 Say goodbye</button></div>
    </div>`;
}

function settings() {
  app.innerHTML = `<header class="top"><button class="btn ghost" data-act="home">‹ Shelf</button><h1 class="c">Settings</h1><span style="width:80px"></span></header>
    <div class="settings">
      <div class="card"><h2>Your name</h2><div class="row"><input class="field" id="pname" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="Your name" value="${esc(S.player)}"><button class="btn pink" data-act="setname">Save</button></div></div>
      <div class="card"><h2>Sounds</h2><div class="row"><button class="btn${S.sound ? ' pink' : ''}" data-act="sound">${S.sound ? '🔊 On' : '🔇 Off'}</button></div></div>
      <div class="card"><h2>Your shelf</h2><p>${plural(S.squishes.length, 'squish')} on the shelf, ${S.made} made altogether.</p>
        <p class="small">Everything is kept on this device only. Nothing is sent anywhere.</p></div>
      <div class="card"><h2>For grown-ups</h2>
        <p class="small">A backup file keeps the squishes safe if the browser is cleared, or moves them to another device. Loading a backup adds its squishes to this shelf.</p>
        <div class="row"><button class="btn" data-act="backup">💾 Save a backup</button><button class="btn" data-act="restore">📂 Load a backup</button></div>
        <input type="file" id="file" accept=".txt,.json,text/plain,application/json" hidden></div>
    </div>`;
  document.getElementById('file').addEventListener('change', restore);
}

// ---------- actions ----------
function setName(v) { S.player = String(v || '').trim().slice(0, 20); }
function saveSquish() {
  const v = view, d = v.draft;
  const sq = clean(Object.assign({}, d, { name: (d.name || '').trim() || freeName() }));
  if (v.editId) {
    const i = S.squishes.findIndex(s => s.id === v.editId);
    if (i >= 0) { sq.fav = S.squishes[i].fav; sq.at = S.squishes[i].at; S.squishes[i] = sq; }
    save(); sfx.boing(); toast(sq.name + ' looks amazing!');
    return go({ name: 'detail', id: sq.id });
  }
  sq.at = Date.now();
  S.squishes.push(sq); S.made++;
  const fresh = Object.values(P).flat().filter(it => it.at > S.seen && it.at <= S.made);
  S.seen = Math.max(S.seen, S.made);
  save();
  confetti(); sfx.chime();
  go({ name: 'shelf', fresh: sq.id });
  if (fresh.length) setTimeout(() => {
    sfx.chime(); confetti();
    modal(`<h2>🎁 New things unlocked!</h2><p>Making ${esc(sq.name)} unlocked:</p><div class="chips">${fresh.map(it => `<span>${esc(it.name)}</span>`).join('')}</div><div class="row"><button class="btn pink" data-m="ok">Yay!</button></div>`);
  }, 900);
  else toast('Welcome to the shelf, ' + sq.name + '!');
}
function backup() {
  const text = JSON.stringify({ app: 'RSG', v: 1, saved: new Date().toISOString(), data: S });
  const name = 'squishes-backup-' + new Date().toISOString().slice(0, 10) + '.txt';
  const file = new File([text], name, { type: 'text/plain' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    navigator.share({ files: [file] }).catch(() => {});
  } else {
    const a = document.createElement('a');
    a.href = URL.createObjectURL(file); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  }
}
function restore(e) {
  const f = e.target.files && e.target.files[0];
  if (!f) return;
  f.text().then(t => {
    const j = JSON.parse(t.slice(t.indexOf('{'), t.lastIndexOf('}') + 1));
    const d = j && j.data;
    if (!d || !Array.isArray(d.squishes)) throw new Error('bad');
    const have = new Set(S.squishes.map(s => s.id));
    const add = d.squishes.map(clean).filter(s => s && !have.has(s.id));
    S.squishes.push(...add);
    S.made = Math.max(S.made, +d.made || 0, S.squishes.length);
    S.seen = Math.max(S.seen, S.made);
    if (!S.player && d.player) setName(d.player);
    save(); toast(add.length ? 'Added ' + plural(add.length, 'squish') : 'Those squishes are already here');
    render();
  }).catch(() => toast('That file is not a squish backup'));
  e.target.value = '';
}

app.addEventListener('input', e => {
  if (e.target.id === 'sqname' && view.name === 'maker') view.draft.name = e.target.value.slice(0, 20);
});
app.addEventListener('keydown', e => {
  if (e.key === 'Enter' && e.target.id === 'pname') { e.preventDefault(); app.querySelector('[data-act="start"],[data-act="setname"]').click(); }
  if (e.key === 'Enter' && e.target.id === 'sqname') e.target.blur();
});
app.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act;
  if (act !== 'poke') sfx.tap();
  switch (act) {
    case 'start': setName(document.getElementById('pname').value); S.asked = true; save(); seasonal(); go({ name: 'shelf' }); break;
    case 'settings': go({ name: 'settings' }); break;
    case 'home': go({ name: 'shelf' }); break;
    case 'new': go({ name: 'maker', draft: newDraft(), tab: 'body' }); break;
    case 'open': go({ name: 'detail', id: b.dataset.id }); break;
    case 'poke': poke(b); break;
    case 'tab': view.tab = b.dataset.k; app.querySelectorAll('.tab').forEach(t => t.classList.toggle('on', t === b)); document.getElementById('opts').innerHTML = optsHtml(); break;
    case 'set': {
      const k = b.dataset.k, val = b.dataset.v;
      const list = (k === 'belly' || k === 'pcolor' || k === 'xcolor') ? P.color : P[k];
      const it = list.find(x => x.id === val);
      if (it && !unlocked(it)) { sfx.no(); toast('🔒 Make ' + plural(it.at - S.made, 'more squish') + ' to unlock ' + it.name); return; }
      view.draft[k] = val;
      if (k === 'pattern' && val !== 'none' && view.draft.pcolor === view.draft.color) view.draft.pcolor = 'white';
      const y = window.scrollY; refreshMaker(); window.scrollTo(0, y);
      poke(app.querySelector('.stage .big'));
      break;
    }
    case 'surprise': view.draft = Object.assign(view.draft, randomDraft()); refreshMaker(); poke(app.querySelector('.stage .big')); break;
    case 'rname': view.draft.name = freeName(view.draft.name); refreshMaker(); break;
    case 'rbio': { const i = +b.dataset.i; let n; do { n = rint(BIO[i].length); } while (n === view.draft.bio[i]); view.draft.bio[i] = n; refreshMaker(); break; }
    case 'savesq': saveSquish(); break;
    case 'back':
      if (view.editId) go({ name: 'detail', id: view.editId });
      else modal(`<h2>Leave without saving?</h2><p>This squish won't go on your shelf.</p><div class="row"><button class="btn" data-m="stay">Keep making</button><button class="btn pink" data-m="leave">Leave</button></div>`,
        a => { if (a === 'leave') go({ name: 'shelf' }); });
      break;
    case 'fav': { const sq = S.squishes.find(s => s.id === view.id); sq.fav = !sq.fav; save(); if (sq.fav) sfx.chime(); render(); break; }
    case 'edit': { const sq = S.squishes.find(s => s.id === view.id); go({ name: 'maker', draft: Object.assign({}, sq, { bio: sq.bio.slice() }), editId: sq.id, tab: 'body' }); break; }
    case 'twin': { const sq = S.squishes.find(s => s.id === view.id); go({ name: 'maker', draft: Object.assign({}, sq, { id: newId(), name: '', fav: false, bio: BIO.map(l => rint(l.length)) }), tab: 'name' }); toast('Give the twin a name!'); break; }
    case 'bye': {
      const sq = S.squishes.find(s => s.id === view.id);
      modal(`${A.draw(Object.assign({}, sq, { eyes: 'sleepy', mouth: 'o' }), { cls: 'byeimg' })}<h2>Say goodbye to ${esc(sq.name)}?</h2><p>${esc(sq.name)} will leave your shelf for good.</p><div class="row"><button class="btn pink" data-m="keep">Keep ${esc(sq.name)}</button><button class="btn" data-m="bye">Goodbye</button></div>`,
        a => { if (a === 'bye') { S.squishes = S.squishes.filter(s => s.id !== sq.id); save(); go({ name: 'shelf' }); toast('Bye bye, ' + sq.name + '!'); } });
      break;
    }
    case 'setname': setName(document.getElementById('pname').value); save(); toast('Saved'); break;
    case 'sound': S.sound = !S.sound; save(); render(); if (S.sound) sfx.chime(); break;
    case 'backup': backup(); break;
    case 'restore': document.getElementById('file').click(); break;
  }
});

if (S.asked) seasonal();
render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
