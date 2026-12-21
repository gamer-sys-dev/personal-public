// My Family: a five storey house, a car, a town, shops and jobs. Everything is saved on this device only.
(function () {
'use strict';
const P = window.People, D = window.Data, H = window.House;
const KEY = 'fam.v2', OLD = 'fam.v1';
const DAY = 86400000;
const app = document.getElementById('app');

const GIRLS = ['Lily', 'Ava', 'Isla', 'Olivia', 'Amelia', 'Mia', 'Ruby', 'Grace', 'Freya', 'Willow', 'Poppy', 'Daisy', 'Rosie', 'Evie', 'Luna', 'Sienna', 'Esme', 'Maya', 'Phoebe', 'Harper', 'Aria', 'Bella', 'Chloe', 'Holly', 'Matilda', 'Ivy', 'Nova', 'Elsie', 'Thea', 'Hallie'];
const BOYS = ['Oliver', 'Noah', 'Leo', 'Arthur', 'Theo', 'Jack', 'Harry', 'Finley', 'Archie', 'Freddie', 'Alfie', 'Max', 'Oscar', 'Charlie', 'George', 'Teddy', 'Louie', 'Reggie', 'Jude', 'Albie', 'Ezra', 'Rory', 'Sonny', 'Elliot', 'Milo', 'Arlo', 'Ronnie', 'Hugo', 'Kai', 'Otis'];
const NEEDS = [['food', '\ud83c\udf7d\ufe0f', 'Hungry', '#ff9f43'], ['sleep', '\ud83d\ude34', 'Sleepy', '#7a5cff'], ['clean', '\ud83e\udee7', 'Needs a bath', '#6fb6ff'], ['fun', '\ud83c\udf88', 'Bored', '#ff5c8a'], ['love', '\ud83d\udc97', 'Wants a cuddle', '#f15bb5']];
const DECAY = { food: 10, sleep: 6, clean: 6, fun: 8, love: 6 };     // per real hour

// ---------- saving ----------
function fresh() {
  return { v: 2, money: 30, people: [], food: 8, milk: 8, snack: 0, bubbles: 2, cake: 0, bag: [], placed: [], owned: D.STARTER.slice(), walls: {}, signs: {}, lastPay: '', lastSeen: Date.now(), lastAge: 0, carColour: '#ff4f8b', sound: true, zoom: 0, sel: null, uid: 1 };
}
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.people)) { d.people.forEach(p => { if (p.at === 'walk' || p.at === 'car') { p.at = 'home'; p.f = 0; } }); return Object.assign(fresh(), d); } } catch (e) {}
  return fresh();
}
let S = load();
function save() { try { S.lastSeen = Date.now(); localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save on this device'); } }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const byId = id => S.people.find(p => p.id === id);
const mum = () => S.people.find(p => p.mum);
const months = p => p.mum ? 360 : Math.max(0, Math.floor((Date.now() - p.born) / DAY));
const years = p => p.mum ? 30 : months(p) / 12;
const stage = p => P.stageOf(years(p), p.mum);
const isBaby = p => !p.mum && months(p) < 12;
const grown = p => p.mum || years(p) >= 18;
function ageText(p) {
  if (p.mum) return 'Mum';
  const m = months(p);
  if (m < 1) return 'newborn';
  if (m < 24) return m + (m === 1 ? ' month' : ' months') + ' old';
  return Math.floor(m / 12) + ' years old';
}
const money = n => '\u00a3' + n;
const BRAND = { id: 'brand', name: 'Designer', icon: '\u2728' };
const placeOf = id => id === 'brand' ? BRAND : D.PLACES.find(q => q.id === id);
const signName = id => (S.signs[id] || '').trim() || placeOf(id).name;
const night = () => { const h = new Date().getHours(); return h >= 19 || h < 7; };

// ---------- sound ----------
let ac = null;
function tone(a, b, d, type, v, delay) {
  if (!S.sound) return;
  try {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); }
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.15, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.05);
  } catch (e) {}
}
const sfx = {
  tap: () => tone(700, 900, 0.06, 'sine', 0.07), pop: () => tone(500, 900, 0.12, 'sine', 0.15),
  chime: () => [660, 880, 1046, 1320].forEach((n, i) => tone(n, n, 0.3, 'triangle', 0.12, i * 0.1)),
  ding: () => [988, 784].forEach((n, i) => tone(n, n, 0.35, 'sine', 0.12, i * 0.18)),
  coin: () => [988, 1318].forEach((n, i) => tone(n, n, 0.12, 'square', 0.05, i * 0.07)),
  beep: () => tone(1400, 1400, 0.08, 'square', 0.05), no: () => tone(300, 200, 0.2, 'sawtooth', 0.05),
  honk: () => [0, 0.2].forEach(d => tone(420, 400, 0.15, 'square', 0.06, d)),
  jump: () => tone(380, 760, 0.14, 'sine', 0.08), boing: () => tone(220, 900, 0.35, 'triangle', 0.12), land: () => tone(160, 90, 0.12, 'sine', 0.1),
};

// ---------- little helpers ----------
let toastT;
function toast(m) { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2800); }
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols = ['#ff6f9f', '#ffd54f', '#6fd3a8', '#6fb6ff', '#b68cff', '#ff9a5c'];
  for (let i = 0; i < 50; i++) {
    const d = document.createElement('div'); d.className = 'confetti';
    d.style.left = Math.random() * 100 + 'vw'; d.style.background = cols[i % cols.length];
    d.style.animationDuration = 1.6 + Math.random() * 1.6 + 's'; d.style.animationDelay = Math.random() * 0.4 + 's';
    document.body.appendChild(d); setTimeout(() => d.remove(), 3800);
  }
}
// a popup; resolves with the button pressed
function modal(html, cls) {
  closeModal();
  return new Promise(res => {
    const m = document.createElement('div'); m.className = 'modal' + (cls ? ' ' + cls : '');
    m.innerHTML = `<div class="box">${html}</div>`;
    m.addEventListener('click', e => {
      if (e.target === m) { m.remove(); res({ a: 'close' }); return; }
      const b = e.target.closest('[data-m]'); if (!b) return;
      sfx.tap();
      if (b.dataset.keep) { res({ a: b.dataset.m, v: b.dataset.v, el: b, m }); return; }
      const inp = m.querySelector('input[type=text]');
      m.remove(); res({ a: b.dataset.m, v: b.dataset.v, text: inp ? inp.value.trim() : '' });
    });
    document.body.appendChild(m);
    m._res = res;
  });
}
function closeModal() { document.querySelectorAll('.modal').forEach(m => { if (m._res) m._res({ a: 'close' }); m.remove(); }); }
function draw(p, mood) { return P.draw(Object.assign({ stage: stage(p), age: years(p) }, p), { mood: mood || moodOf(p) }); }
function moodOf(p) {
  const n = p.needs, vals = Object.values(n), min = Math.min(...vals), avg = vals.reduce((a, b) => a + b, 0) / vals.length;
  if (n.sleep < 20) return 'sleepy';
  if (min < 20) return 'grumpy';
  return avg < 55 ? 'ok' : 'happy';
}
function cakeSvg(n) {
  const c = Math.min(n, 10); let candles = '';
  for (let i = 0; i < c; i++) { const x = 60 + (i + 0.5) * (80 / c); candles += `<rect x="${x - 3}" y="34" width="6" height="22" rx="2" fill="${['#ff6f9f', '#6fb6ff', '#ffd23f', '#7bd389'][i % 4]}" stroke="#3a2442" stroke-width="1.5"/><path d="M${x} 22q5 6 0 12q-5 -6 0 -12z" fill="#ffb300"/>`; }
  return `<svg viewBox="0 0 200 150" class="cake"><rect x="40" y="56" width="120" height="70" rx="10" fill="#ffc6d9" stroke="#3a2442" stroke-width="3"/><path d="M40 76q15 14 30 0t30 0t30 0t30 0" fill="#fff" stroke="#3a2442" stroke-width="3"/><rect x="30" y="122" width="140" height="10" rx="5" fill="#fff" stroke="#3a2442" stroke-width="3"/>${candles}</svg>`;
}
const art = (id, c) => `<svg viewBox="0 0 100 100" class="art">${D.ART[id](c)}</svg>`;

// ---------- time passing: needs, growing up, payday ----------
function decay(hours) {
  for (const p of S.people) {
    const r = rt[p.id];
    for (const k in DECAY) {
      if (k === 'sleep' && r && r.pose === 'lie') continue;
      p.needs[k] = Math.max(5, p.needs[k] - DECAY[k] * hours);
    }
  }
}
function catchUp() {
  const now = Date.now(), gone = Math.min(12, Math.max(0, (now - (S.lastSeen || now)) / 3600000));
  if (gone > 0.01) decay(gone);
  const today = new Date().toDateString();
  const msgs = [];
  if (S.lastPay !== today && mum()) {
    const first = !S.lastPay;
    S.lastPay = today;
    if (!first) { S.money += 15; msgs.push('Payday! You got \u00a315 \ud83d\udcb7'); }
  }
  // a month older for every day that has passed
  const dayNo = Math.floor(now / DAY);
  if (S.lastAge && dayNo > S.lastAge && S.people.some(p => !p.mum)) msgs.push('Everyone is ' + (dayNo - S.lastAge > 1 ? (dayNo - S.lastAge) + ' months' : 'a month') + ' older today!');
  S.lastAge = dayNo;
  save();
  return msgs;
}
async function birthdays() {
  for (const p of S.people) {
    if (p.mum) continue;
    const y = Math.floor(years(p));
    if (p.bday === undefined) p.bday = y;
    if (y > p.bday) {
      p.bday = y; save();
      confetti(); sfx.chime();
      const was = stage(p);
      await modal(`<h2>Happy birthday, ${esc(p.name)}!</h2>${cakeSvg(y)}<div class="bdp">${draw(p, 'happy')}</div><p>${esc(p.name)} is ${y} today!${y === 4 ? ' Old enough for school now.' : y === 18 ? ' All grown up. Grown-ups can drive and work.' : ''}</p><div class="row"><button class="btn pink" data-m="ok">Hooray! \ud83c\udf89</button></div>`);
      if (was) {}
    }
  }
}

// ---------- the people on screen ----------
// rt holds where everyone is right now and what they are doing (not saved, apart from floor and x)
const rt = {};
function rtOf(p) {
  if (!rt[p.id]) rt[p.id] = { x: p.x ?? (D.HX0 + 60 + Math.random() * 200), f: p.f ?? 0, q: [], pose: 'stand', busy: null, dir: 1, ph: Math.random() * 6 };
  return rt[p.id];
}
const speedOf = p => p.mum || years(p) >= 13 ? 190 : years(p) >= 4 ? 170 : 95;

let view = { name: 'house' };
let houseEls = null, Z = 1, sel = null, placing = null, follow = null;

function render() {
  closeModal();
  stopTown();
  stopWalk();
  stopH3();
  stopS3();
  if (!mum() && view.name !== 'editor') return welcome();
  if (view.name === 'editor') return editorScreen();
  if (view.name === 'town') return townScreen();
  if (view.name === 'place') return placeScreen();
  if (view.name === 'job') return jobScreen();
  if (view.name === 'walk') return walkScreen();
  return houseScreen();
}
function go(v) { view = v; render(); }

// ---------- the house screen ----------
const hudHtml = () => `<header class="hud">
      <div class="money">${money(S.money)}</div>
      <div class="hbtns">
        <button class="btn pink" data-act="walk">\ud83d\udeb6 <span>Walk</span></button>
        <button class="btn" data-act="drive">\ud83d\ude97 <span>Go out</span></button>
        <button class="btn" data-act="bag">\ud83c\udf92 <span>Bag</span>${S.bag.length ? `<i class="dot">${S.bag.length}</i>` : ''}</button>
        <button class="btn" data-act="family">\ud83d\udc6a <span>Family</span></button>
        <button class="btn round" data-act="help" aria-label="Help">\u2753</button>
        <button class="btn round" data-act="settings" aria-label="Settings">\u2699\ufe0f</button>
      </div>
    </header>`;
let gl = null;
const use3D = () => { if (S.flat) return false; if (gl === null) { try { const c = document.createElement('canvas'); gl = !!(window.WebGLRenderingContext && (c.getContext('webgl') || c.getContext('experimental-webgl'))); } catch (e) { gl = false; } } return gl; };
function houseScreen() {
  const home = S.people.filter(p => p.at === 'home');
  if (!sel || !byId(sel) || byId(sel).at !== 'home') sel = (home.find(p => p.mum) || home[0] || {}).id || null;
  if (use3D()) return house3D();
  app.innerHTML = `<div class="hs">
    ${hudHtml()}
    <div class="hwrap"><div class="world"><div class="stage">
      <svg class="back" viewBox="0 0 ${D.WW} ${D.WH}" width="${D.WW}" height="${D.WH}"></svg>
      <div class="folk"></div>
      <svg class="front" viewBox="0 0 ${D.WW} ${D.WH}" width="${D.WW}" height="${D.WH}"></svg>
      <div class="fx"></div>
    </div></div>
      <div class="zoom"><button class="btn round" data-act="zin" aria-label="Zoom in">+</button><button class="btn round" data-act="zout" aria-label="Zoom out">\u2212</button></div>
    </div>
    <section class="card selcard"></section>
  </div>`;
  houseEls = { wrap: app.querySelector('.hwrap'), world: app.querySelector('.world'), stage: app.querySelector('.stage'), back: app.querySelector('.back'), front: app.querySelector('.front'), folk: app.querySelector('.folk'), fx: app.querySelector('.fx'), card: app.querySelector('.selcard'), people: {} };
  drawHouse();
  setZoom(S.zoom || defaultZoom(), true);
  houseEls.stage.addEventListener('click', stageClick);
  ['touchstart', 'wheel', 'mousedown'].forEach(ev => houseEls.wrap.addEventListener(ev, () => { follow = null; }, { passive: true }));
  houseEls.folk.addEventListener('click', e => { const el = e.target.closest('.pp'); if (!el) return; e.stopPropagation(); selectPerson(el.dataset.id); });
  syncFolk(); panel();
  const s = byId(sel); if (s) setTimeout(() => centreOn(rtOf(s)), 30);
}
// ---------- the house in 3D (house3d.js draws it, everything else here is the same game) ----------
let h3on = false;
function stopH3() { if (h3on && window.House3D) { S.zoom3 = window.House3D.stop(); h3on = false; } }
function house3D() {
  app.innerHTML = `<div class="hs">
    ${hudHtml()}
    <div class="hwrap h3">
      <div class="folk"></div>
      <div class="stick"><div class="knob"></div></div>
      <div class="liftbar" hidden></div>
      <div class="zoom3"><button class="btn round" data-act="zin" aria-label="Zoom in">+</button><button class="btn round" data-act="zout" aria-label="Zoom out">\u2212</button></div>
      <button class="btn round wjump" data-act="hop" aria-label="Jump">\u2b06\ufe0f</button>
      <div class="wload">Opening the house\u2026</div>
    </div>
    <section class="card selcard"></section>
  </div>`;
  const wrap = app.querySelector('.hwrap');
  houseEls = { three: true, wrap, folk: wrap.querySelector('.folk'), fx: wrap.querySelector('.folk'), card: app.querySelector('.selcard'), people: {} };
  syncFolk(); panel();
  const mine = houseEls;
  const start = () => {
    if (houseEls !== mine || view.name !== 'house') return;
    const l = wrap.querySelector('.wload'); if (l) l.remove();
    try {
      window.House3D.start({
        el: wrap, D, dist: S.zoom3,
        data: () => ({ D, H, night: night(), walls: S.walls, owners: owners(), placed: S.placed, carHome: !S.people.some(p => p.at !== 'home') || S.carAt === 'home', carColour: S.carColour, label: r => roomTitle(r), art: id => `<svg viewBox="0 0 100 100">${D.ART[id]()}</svg>` }),
        list: () => S.people.filter(p => p.at === 'home').map(p => ({ id: p.id, r: rtOf(p), baby: isBaby(p), key: [stage(p), p.top, p.topStyle, p.bottom, p.bottomStyle, p.hairStyle, p.hairColour, p.skin, p.shoes].join('|'), get look() { return look(p); } })),
        selected: () => { const p = byId(sel); return p && p.at === 'home' ? { id: p.id, r: rtOf(p) } : null; },
        following: () => { const p = follow && byId(follow); if (!p || p.at !== 'home' || !rtOf(p).q.length) { follow = null; return null; } return { id: p.id, r: rtOf(p) }; },
        speed: id => speedOf(byId(id)),
        manualStart: id => { const p = byId(id); stopTask(p); rtOf(p).seat = undefined; follow = null; panel(); },
        manualEnd: () => panel(),
        lift: f => liftBar(f),
        tapPerson: id => selectPerson(id),
        tapFloor: (f, x, z) => floorTap(f, x, z),
        tapThing: t => {
          if (placing) return;
          if (t.kind === 'car') tripStart();
          else if (t.kind === 'sign') roomMenu(ROOM(t.id));
          else if (t.kind === 'item') { const it = S.placed.find(q => q.u === t.u); if (it) itemMenu(it, ROOM(it.room)); }
        },
        after: () => {
          if (!houseEls || !houseEls.three) return;
          for (const id in houseEls.people) {
            const h = houseEls.people[id], s = window.House3D.screen(id);
            if (!s) { h.el.style.display = 'none'; continue; }
            h.el.style.display = ''; h.el.style.transform = `translate(${s.x - 50}px, ${s.y}px)`; h.tag.style.display = '';
          }
        },
      });
      h3on = true;
    } catch (e) { gl = false; render(); toast('The 3D house would not open here, so here is the flat one'); }
  };
  if (window.House3D && window.Walk && window.THREE) start();
  else loadScripts(['three.min.js', 'world.js', 'house3d.js']).then(start, () => { gl = false; render(); });
}
function roomTitle(r) {
  const o = owners()[r.id];
  if (o && D.KID_ROOMS.includes(r.id)) return o.map(q => byId(q.id).name).join(' & ') + "'s room";
  if (r.id === 'mum' && mum()) return (mum().name && mum().name !== 'Mum' ? mum().name + "'s" : 'My') + ' room';
  return r.name;
}
function floorTap(f, x, z) {
  const room = D.roomAt(f, x);
  if (placing) {
    if (!room) { toast('Tap the floor inside a room'); return; }
    const i = S.bag.indexOf(placing); if (i >= 0) S.bag.splice(i, 1);
    S.placed.push({ u: S.uid++, id: placing, room: room.id, x: Math.round(Math.max(room.x0 + 30, Math.min(room.x1 - 30, x))) });
    placing = null; document.body.classList.remove('placing'); save(); drawHouse(); sfx.pop();
    toast('Put in ' + roomLabel(room)); refreshHud(); return;
  }
  const p = byId(sel);
  if (!p || p.at !== 'home') return;
  if (f > 0 && (x < D.HX0 || x > D.HX1)) return;
  sfx.tap();
  if (bring(p, f, x, null)) rtOf(isBaby(p) && rtOf(p).carriedBy ? byId(rtOf(p).carriedBy) || p : p).tz = z;
}
const FLOORS = ['G \ud83c\udf7d\ufe0f', '1 \ud83e\uddf8', '2 \ud83d\udecf\ufe0f', '3 \ud83c\udfac', '4 \ud83d\udc51'];
function liftBar(f) {
  const b = app.querySelector('.liftbar'); if (!b) return;
  b.hidden = f == null;
  if (f != null) b.innerHTML = '<span>\ud83d\uded7</span>' + FLOORS.map((n, i) => `<button class="btn${i === f ? ' pink' : ''}" data-act="lift" data-v="${i}">${n}</button>`).join('');
}
function defaultZoom() { const w = app.clientWidth || innerWidth, h = innerHeight - 300; return Math.max(0.4, Math.min(1.1, Math.min(w / 1150, h / (2.3 * D.FH)))); }
function setZoom(z, quiet) {
  if (!houseEls || houseEls.three) return;
  const w = houseEls.wrap, cx = (w.scrollLeft + w.clientWidth / 2) / Z, cy = (w.scrollTop + w.clientHeight / 2) / Z;
  const fit = w.clientWidth ? w.clientWidth / D.WW : 0.3;
  Z = Math.max(Math.max(0.3, fit), Math.min(1.6, z)); S.zoom = Z;
  houseEls.world.style.width = D.WW * Z + 'px'; houseEls.world.style.height = D.WH * Z + 'px';
  houseEls.stage.style.transform = `scale(${Z})`;
  if (!quiet) { w.scrollLeft = cx * Z - w.clientWidth / 2; w.scrollTop = cy * Z - w.clientHeight / 2; save(); }
}
function centreOn(r) {
  if (!houseEls) return;
  if (houseEls.three) { window.House3D && window.House3D.focus(); return; }
  const w = houseEls.wrap;
  w.scrollTo({ left: r.x * Z - w.clientWidth / 2, top: (D.floorY(r.f) - 150) * Z - w.clientHeight / 2, behavior: 'smooth' });
}
function owners() {
  const o = {};
  for (const p of S.people) if (!p.mum && p.room) { (o[p.room] = o[p.room] || []).push({ top: p.top, baby: isBaby(p), id: p.id }); }
  return o;
}
let lastNight = null;
function drawHouse() {
  if (!houseEls) return;
  const labels = {};
  const o = owners();
  for (const id of D.KID_ROOMS) if (o[id]) labels[id] = o[id].map(q => byId(q.id).name).join(' & ') + "'s room";
  if (mum()) labels.mum = (mum().name && mum().name !== 'Mum' ? mum().name + "'s" : 'My') + ' room';
  if (houseEls.three) { if (h3on) window.House3D.rebuild(); return; }
  const st = { night: night(), walls: S.walls, owners: o, placed: S.placed, labels, carHome: !S.people.some(p => p.at !== 'home') || S.carAt === 'home', carColour: S.carColour };
  lastNight = st.night;
  houseEls.back.innerHTML = H.back(st);
  houseEls.front.innerHTML = H.front(st);
}
// which bed each person sleeps in
function bedOf(p) {
  if (p.mum || !p.room) { const r = D.ROOMS.find(q => q.id === 'mum'); return { r, x: r.x0 + 300 - 16 }; }
  const r = D.ROOMS.find(q => q.id === p.room), o = owners()[p.room] || [], i = Math.max(0, o.findIndex(q => q.id === p.id));
  const spots = H.bedSpots(r, o.length);
  return { r, x: (spots[i] || spots[0]) - 12 };
}
function assignRoom(p) {
  const o = owners();
  const free = D.KID_ROOMS.map(id => ({ id, n: (o[id] || []).length })).sort((a, b) => a.n - b.n)[0];
  p.room = free.id;
}

// people elements
function personKey(p) { const r = rtOf(p); return [stage(p), moodOf(p), p.top, p.topStyle, p.bottom, p.bottomStyle, p.hairStyle, p.hairColour, p.skin, p.extra, p.extraColour, p.shoes, p.dummy, r.pose === 'lie' ? 'z' : ''].join('|'); }
function syncFolk() {
  if (!houseEls) return;
  const home = S.people.filter(p => p.at === 'home');
  for (const id in houseEls.people) if (!home.find(p => p.id === id)) { houseEls.people[id].el.remove(); delete houseEls.people[id]; }
  for (const p of home) {
    let h = houseEls.people[p.id];
    if (!h) {
      const el = document.createElement('div'); el.className = 'pp'; el.dataset.id = p.id;
      el.innerHTML = `<div class="body"></div><span class="tag"></span><span class="need"></span>`;
      houseEls.folk.appendChild(el);
      h = houseEls.people[p.id] = { el, body: el.firstChild, tag: el.children[1], need: el.children[2], key: '' };
    }
    const k = personKey(p);
    if (k !== h.key) { h.key = k; if (!houseEls.three) h.body.innerHTML = draw(p); }
    h.tag.textContent = p.name;
    h.el.classList.toggle('on', p.id === sel);
    const low = NEEDS.filter(([n]) => p.needs[n] < 30).sort((a, b) => p.needs[a[0]] - p.needs[b[0]])[0];
    h.need.textContent = low && rtOf(p).pose !== 'lie' ? low[1] : '';
    h.need.style.display = h.need.textContent ? '' : 'none';
    h.need.style.top = ({ baby: 62, toddler: 42, child: 14 }[stage(p)] ?? -26) + 'px';
  }
  place();
}
// move the people elements to where they are
function place() {
  if (!houseEls) return;
  if (houseEls.three) { for (const p of S.people) { const r = rt[p.id]; if (r && r.carriedBy && rt[r.carriedBy]) { const c = rt[r.carriedBy]; r.f = c.f; r.x = c.x; } } return; }
  for (const p of S.people) {
    const h = houseEls.people[p.id]; if (!h) continue;
    const r = rtOf(p);
    let x = r.x, y = D.floorY(r.f) - 6, sc = 1, rot = 0, extra = '';
    if (r.carriedBy) { const c = rt[r.carriedBy]; if (c) { x = c.x + 22 * c.dir; y = D.floorY(c.f) - 70; r.f = c.f; r.x = c.x; sc = 0.95; } }
    if (r.pose === 'sit') { y += 22; }
    if (r.pose === 'chair') { y -= 40; }
    if (r.pose === 'lie') { rot = -90; y -= 60; extra = ''; }
    if (r.pose === 'bath') { rot = -90; y -= 58; }
    const hidden = r.inLift ? 0 : 1;
    h.el.style.transform = `translate(${x - 50}px, ${y - 150}px)`;
    h.el.style.opacity = hidden;
    h.el.style.zIndex = Math.round(y);
    const flip = r.dir < 0 && !rot ? ' scaleX(-1)' : '';
    const hop = r.hop ? ` translateY(${-Math.abs(Math.sin(r.hop * 9)) * 14}px)` : '';
    const walk = r.q.length && r.q[0].t === 'walk' && !r.carriedBy ? ` rotate(${Math.sin(performance.now() / 90 + r.ph) * 4}deg) translateY(${-Math.abs(Math.sin(performance.now() / 90 + r.ph)) * 5}px)` : '';
    h.body.style.transform = `rotate(${rot}deg) scale(${sc})${flip}${hop}${walk}` + extra;
    h.tag.style.display = p.id === sel && !rot ? '' : 'none';
  }
}

// ---------- moving about ----------
// a plan is a list of steps: walk to x, ride the lift to floor f, wait, or run a function
function route(p, f, x) { return routeFrom(rtOf(p).f, f, x); }
function routeFrom(from, f, x) {
  const q = [];
  x = Math.max(f === 0 ? 20 : D.HX0 + 20, Math.min(D.HX1 - 20, x));
  if (from !== f) { q.push({ t: 'walk', x: D.LIFTX }); q.push({ t: 'lift', f }); }
  q.push({ t: 'walk', x });
  return q;
}
function stopTask(p) { const r = rtOf(p); r.q = []; r.busy = null; r.tz = undefined; if (r.pose !== 'stand' && !r.carriedBy) r.pose = 'stand'; r.hop = 0; clearFx(p.id); }
function walkTo(p, f, x, then) {
  const r = rtOf(p); follow = p.id;
  stopTask(p);
  r.q = route(p, f, x);
  if (then) r.q.push({ t: 'do', fn: then });
}
// someone grown up at home who can carry a baby
function carrier(baby) {
  const home = S.people.filter(p => p.at === 'home' && grown(p) && p.id !== baby.id);
  const r = rtOf(baby);
  return home.sort((a, b) => (a.mum ? -1 : 0) - (b.mum ? -1 : 0) || Math.abs(rtOf(a).x - r.x) - Math.abs(rtOf(b).x - r.x))[0];
}
// get a person to a spot, then run then(). Babies get carried by a grown-up.
function bring(p, f, x, then) {
  if (!isBaby(p)) { walkTo(p, f, x, then); return true; }
  const b = rtOf(p);
  const c = (b.carriedBy && byId(b.carriedBy)) || carrier(p);
  if (!c) { toast('A grown-up needs to be home to carry the baby'); return false; }
  const cr = rtOf(c);
  stopTask(p); stopTask(c);
  cr.q = []; follow = c.id;
  if (b.carriedBy !== c.id) {
    b.carriedBy = null; b.pose = 'stand';
    cr.q.push(...route(c, b.f, b.x - 30));
    cr.q.push({ t: 'do', fn: () => { b.carriedBy = c.id; } });
    cr.q.push(...routeFrom(b.f, f, x + 30));
  } else cr.q.push(...route(c, f, x + 30));
  cr.q.push({ t: 'do', fn: () => { b.carriedBy = null; b.x = x; b.f = f; b.dir = cr.dir; then && then(); } });
  return true;
}
function step(dt) {
  for (const p of S.people) {
    if (p.at !== 'home') continue;
    const r = rtOf(p);
    if (r.hop) r.hop = Math.max(0, r.hop - dt);
    if (r.busy && r.busy.t > 0) { r.busy.t -= dt; if (r.busy.tick) r.busy.tick(dt); if (r.busy.t <= 0) { const b = r.busy; r.busy = null; b.end && b.end(); } }
    if (!r.q.length || r.carriedBy) continue;
    const s = r.q[0];
    if (s.t === 'walk') {
      if (r.pose !== 'stand') r.pose = 'stand';
      const d = s.x - r.x, v = speedOf(p) * dt;
      if (Math.abs(d) <= v) { r.x = s.x; r.q.shift(); }
      else { r.x += Math.sign(d) * v; r.dir = Math.sign(d); }
    } else if (s.t === 'lift') {
      if (!s.started) { s.started = 1; s.left = 0.6 + 0.35 * Math.abs(s.f - r.f); r.inLift = 1; sfx.ding(); }
      s.left -= dt;
      if (s.left <= 0) { r.f = s.f; r.inLift = 0; r.q.shift(); sfx.ding(); }
    } else if (s.t === 'wait') { s.s -= dt; if (s.s <= 0) r.q.shift(); }
    else if (s.t === 'do') { r.q.shift(); s.fn(); }
  }
}
// keep whoever is on the move in view
function followCam(dt) {
  const p = follow && byId(follow); if (!p || !houseEls || houseEls.three) return;
  const r = rtOf(p); if (!r.q.length) { follow = null; return; }
  const w = houseEls.wrap, x = r.x * Z, y = (D.floorY(r.f) - 120) * Z;
  const tx = x - w.clientWidth / 2, ty = y - w.clientHeight / 2;
  const k = Math.min(1, dt * 3);
  const inX = x > w.scrollLeft + 60 && x < w.scrollLeft + w.clientWidth - 60, inY = y > w.scrollTop + 40 && y < w.scrollTop + w.clientHeight - 120 * Z;
  if (!inX || r.inLift) w.scrollLeft += (tx - w.scrollLeft) * k;
  if (!inY || r.inLift) w.scrollTop += (ty - w.scrollTop) * k;
}
function savePositions() { for (const p of S.people) { const r = rt[p.id]; if (r && p.at === 'home') { p.f = r.f; p.x = Math.round(r.x); } } }

// ---------- tapping in the house ----------
function worldPoint(e) { const b = houseEls.stage.getBoundingClientRect(); return { x: (e.clientX - b.left) / Z, y: (e.clientY - b.top) / Z }; }
function floorAt(y) { for (let f = 0; f < 5; f++) { const fy = D.floorY(f); if (y <= fy + 40 && y > fy - D.FH + 16) return f; } return y > D.floorY(0) ? 0 : -1; }
function roomLabel(r) { const o = owners()[r.id]; return o ? o.map(q => byId(q.id).name).join(' & ') + "'s room" : r.id === 'mum' ? 'your room' : 'the ' + r.name.toLowerCase(); }
function stageClick(e) {
  const w = worldPoint(e), f = floorAt(w.y);
  if (f < 0) return;
  const room = D.roomAt(f, w.x);
  // put something down
  if (placing) {
    if (!room) { toast('Tap inside a room'); return; }
    const i = S.bag.indexOf(placing);
    if (i >= 0) S.bag.splice(i, 1);
    S.placed.push({ u: S.uid++, id: placing, room: room.id, x: Math.round(w.x) });
    placing = null; document.body.classList.remove('placing'); save(); drawHouse(); sfx.pop();
    toast('Put in ' + roomLabel(room)); refreshHud(); return;
  }
  // the car on the drive
  if (f === 0 && w.x < 290 && w.y > D.floorY(0) - 130) { tripStart(); return; }
  if (room) {
    const ty = H.top(f);
    if (w.y < ty + 30 && Math.abs(w.x - (room.x0 + room.x1) / 2) < 75) { roomMenu(room); return; }
    // a toy or something placed here
    const it = S.placed.filter(q => q.room === room.id).find(q => { const d = D.ALL_ITEMS[q.id]; if (!d) return false; const fy = D.floorY(f), y0 = d.top ? ty : d.wall ? fy - 220 : fy - 6 - d.size; return Math.abs(w.x - q.x) < d.size / 2 + 6 && w.y > y0 - 6 && w.y < y0 + d.size + 6; });
    if (it && !e.target.closest('.pp')) { itemMenu(it, room); return; }
  }
  const p = byId(sel);
  if (!p || p.at !== 'home') return;
  if (f > 0 && (w.x < D.HX0 || w.x > D.HX1)) return;
  sfx.tap();
  bring(p, f, w.x, null);
  markTap(w.x, D.floorY(f));
}
function markTap(x, y) { const m = document.createElement('div'); m.className = 'tapmark'; m.style.left = x + 'px'; m.style.top = y + 'px'; houseEls.fx.appendChild(m); setTimeout(() => m.remove(), 700); }
function selectPerson(id) {
  if (placing) return;
  const p = byId(id); if (!p) return;
  sfx.tap();
  if (sel === id) { const r = rtOf(p); r.hop = 0.5; say(p, pick(['Hi Mum!', '\ud83d\ude0a', 'Hello!', '\ud83d\udc96', 'Yes?'])); }
  sel = id; syncFolk(); panel();
}
function say(p, text) {
  const h = houseEls && houseEls.people[p.id]; if (!h) return;
  const s = document.createElement('span'); s.className = 'say'; s.textContent = text; h.el.appendChild(s); setTimeout(() => s.remove(), 2300);
}
function fx(p, cls, html, ms) {
  const h = houseEls && houseEls.people[p.id]; if (!h) return;
  const s = document.createElement('span'); s.className = 'pfx ' + cls; s.innerHTML = html || ''; s.dataset.fx = p.id; h.el.appendChild(s);
  if (ms) setTimeout(() => s.remove(), ms);
  return s;
}
function clearFx(id) { const h = houseEls && houseEls.people[id]; if (h) h.el.querySelectorAll('.pfx').forEach(n => n.remove()); }

// ---------- the panel for whoever is picked ----------
function panel() {
  if (!houseEls) return;
  const p = byId(sel), card = houseEls.card;
  if (!p) {
    const out = [...new Set(S.people.map(q => q.at).filter(a => a !== 'home' && placeOf(a)))];
    card.innerHTML = `<p>Nobody is home.</p><div class="row">${out.map(a => `<button class="btn pink big" data-act="goplace" data-v="${a}">${placeOf(a).icon} Go to ${esc(signName(a))}</button>`).join('')}</div>`; return;
  }
  const r = rtOf(p), room = D.roomAt(r.f, r.x);
  const acts = actionsFor(p, room);
  card.innerHTML = `<div class="who"><div class="mini">${draw(p)}</div><div class="wt"><h2>${esc(p.name)}</h2><p class="small">${esc(ageText(p))}${room ? ' \u00b7 ' + esc(room.name) : r.f === 0 && r.x < D.HX0 ? ' \u00b7 Garden' : ''}</p></div>
    <div class="needs">${NEEDS.map(([k, e, , c]) => `<div class="nd" title="${k}"><span>${e}</span><i><b style="width:${Math.round(p.needs[k])}%;background:${c}"></b></i></div>`).join('')}</div></div>
    <div class="acts">${acts.map(a => `<button class="act" data-act="do" data-a="${a.id}"${a.item ? ` data-u="${a.item}"` : ''}><span>${a.e}</span>${esc(a.label)}</button>`).join('')}</div>
    <p class="small tip">${houseEls.three ? `Left thumb walks ${esc(p.name)} about. Tap the floor to send them somewhere, or tap someone to pick them.` : `Tap a room to send ${esc(p.name)} there.`}${isBaby(p) ? ' A grown-up will carry the baby.' : ''}</p>`;
}
function updateBars() {
  if (!houseEls) return;
  const p = byId(sel); if (!p) return;
  houseEls.card.querySelectorAll('.nd b').forEach((b, i) => b.style.width = Math.round(p.needs[NEEDS[i][0]]) + '%');
}
function actionsFor(p, room) {
  const r = rtOf(p), out = [], baby = isBaby(p);
  if (r.pose === 'lie') return [{ id: 'wake', e: '\u2600\ufe0f', label: 'Wake up' }];
  if (r.busy || r.q.length) out.push({ id: 'stop', e: '\u270b', label: 'Stop' });
  out.push(baby ? { id: 'eat', e: '\ud83c\udf7c', label: 'Bottle' } : { id: 'eat', e: '\ud83c\udf7d\ufe0f', label: 'Eat' });
  if (S.snack && !baby) out.push({ id: 'snack', e: '\ud83c\udf4e', label: 'Snack' });
  out.push({ id: 'bath', e: '\ud83d\udec1', label: 'Bath' });
  out.push({ id: 'bed', e: '\ud83d\udecf\ufe0f', label: 'Bed' });
  if (!p.mum) out.push({ id: 'cuddle', e: '\ud83e\udd17', label: 'Cuddle' });
  if (!baby) out.push({ id: 'teeth', e: '\ud83e\udea5', label: 'Brush teeth' });
  out.push({ id: 'tv', e: '\ud83d\udcfa', label: 'Watch TV' });
  out.push({ id: 'play', e: '\ud83e\udde9', label: 'Playroom' });
  if (!baby) out.push({ id: 'film', e: '\ud83c\udfac', label: 'Film' });
  if (room) for (const it of S.placed.filter(q => q.room === room.id)) out.push({ id: 'toy', item: it.u, e: '\u2728', label: 'Play: ' + D.ALL_ITEMS[it.id].name });
  out.push({ id: 'dress', e: '\ud83d\udc57', label: 'Clothes' });
  if (S.cake) out.push({ id: 'party', e: '\ud83c\udf82', label: 'Party!' });
  return out;
}
const ROOM = id => D.ROOMS.find(r => r.id === id);
function seat(p) {
  const r = ROOM('dining'), taken = S.people.filter(q => q !== p && rt[q.id] && rt[q.id].seat !== undefined).map(q => rt[q.id].seat);
  let i = 0; while (taken.includes(i) && i < 7) i++;
  rtOf(p).seat = i;
  return { f: 0, x: r.x0 + 95 + (i % 4) * 46 };
}
function bathFor(p) {
  if (p.mum) return ROOM('ensuite');
  const r = rtOf(p);
  return r.f >= 2 ? ROOM('bath2') : ROOM('bath1');
}
function doAct(id, u) {
  const p = byId(sel); if (!p) return;
  const r = rtOf(p), baby = isBaby(p);
  const busy = (secs, tick, end, pose) => { r.pose = pose || r.pose; r.busy = { t: secs, tick, end }; panel(); };
  const done = () => { r.pose = 'stand'; r.seat = undefined; clearFx(p.id); syncFolk(); panel(); save(); };
  switch (id) {
    case 'stop': stopTask(p); r.seat = undefined; panel(); return;
    case 'wake': r.pose = 'stand'; r.busy = null; clearFx(p.id); r.x -= 40; say(p, '\ud83e\udd71 Morning!'); syncFolk(); panel(); return;
    case 'eat': {
      const stock = baby ? 'milk' : 'food';
      if (S[stock] <= 0) { sfx.no(); toast(baby ? 'No baby milk left! Buy some at the supermarket \ud83d\uded2' : 'The fridge is empty! Drive to the supermarket \ud83d\uded2 or the burger place \ud83c\udf54'); return; }
      const st = baby ? { f: 0, x: ROOM('dining').x1 - 50 } : seat(p);
      bring(p, st.f, st.x, () => {
        S[stock]--; fx(p, 'eat', baby ? '\ud83c\udf7c' : pick(['\ud83c\udf5d', '\ud83e\udd6a', '\ud83c\udf55', '\ud83c\udf5c', '\ud83e\udd5e']));
        busy(4, dt => p.needs.food = Math.min(100, p.needs.food + 25 * dt), () => { say(p, 'Yum! \ud83d\ude0b'); done(); }, baby ? 'chair' : 'sit');
      });
      break;
    }
    case 'snack': bring(p, r.f, r.x, () => { S.snack--; p.needs.food = Math.min(100, p.needs.food + 30); fx(p, 'eat', '\ud83c\udf4e', 1500); say(p, 'Crunch!'); save(); panel(); }); break;
    case 'bath': {
      const room = bathFor(p), x = H.bathSpot(room);
      bring(p, room.f, x, () => {
        const bub = S.bubbles > 0; if (bub) S.bubbles--;
        r.dir = 1; fx(p, 'bubbles' + (bub ? ' lots' : ''), '<i></i><i></i><i></i><i></i><i></i>');
        busy(5, dt => p.needs.clean = Math.min(100, p.needs.clean + 22 * dt), () => { if (bub) p.needs.fun = Math.min(100, p.needs.fun + 25); r.x += 30; say(p, 'All clean! \u2728'); done(); }, 'bath');
      });
      break;
    }
    case 'bed': {
      const b = bedOf(p);
      bring(p, b.r.f, b.x, () => {
        r.dir = 1; fx(p, 'zzz', 'z<b>z</b><i>z</i>');
        busy(9999, dt => { p.needs.sleep = Math.min(100, p.needs.sleep + 12 * dt); if (p.needs.sleep >= 100 && !night()) { r.busy.t = 0; } }, () => { r.x -= 40; say(p, '\ud83e\udd71 Morning!'); done(); }, 'lie');
        syncFolk();
      });
      break;
    }
    case 'cuddle': {
      const m = mum();
      if (!m || m.at !== 'home') { p.needs.love = 100; say(p, '\ud83d\udc97'); return; }
      const go2 = () => { const mr = rtOf(m); walkTo(m, rtOf(p).f, rtOf(p).x - 34, () => { mr.hop = 0.6; r.hop = 0.6; fx(p, 'hearts', '\ud83d\udc97\ud83d\udc96\ud83d\udc97', 1600); p.needs.love = 100; sfx.chime(); save(); panel(); }); };
      if (r.carriedBy === m.id) { p.needs.love = 100; fx(p, 'hearts', '\ud83d\udc97\ud83d\udc96\ud83d\udc97', 1600); sfx.chime(); panel(); return; }
      go2();
      break;
    }
    case 'teeth': {
      const room = bathFor(p); bring(p, room.f, room.x1 - (room.big ? 100 : 60), () => { fx(p, 'eat', '\ud83e\udea5'); busy(2.5, null, () => { p.needs.clean = Math.min(100, p.needs.clean + 25); say(p, '\ud83d\ude01 Sparkly!'); done(); }); });
      break;
    }
    case 'tv': {
      const room = ROOM('living'), i = S.people.filter(q => rt[q.id] && rt[q.id].pose === 'sit' && D.roomAt(rt[q.id].f, rt[q.id].x) === room).length;
      bring(p, 0, room.x0 + 210 + (i % 5) * 60, () => { r.dir = 1; fx(p, 'eat', '\ud83c\udf7f', 1500); busy(6, dt => p.needs.fun = Math.min(100, p.needs.fun + 14 * dt), () => { say(p, 'That was fun!'); done(); }, baby ? 'stand' : 'sit'); });
      break;
    }
    case 'play': {
      const room = ROOM('play');
      bring(p, room.f, room.x0 + 80 + Math.random() * 180, () => { busy(5, dt => { p.needs.fun = Math.min(100, p.needs.fun + 18 * dt); if (Math.random() < dt * 2) r.hop = 0.5; }, () => { say(p, 'Again! \ud83e\udd29'); done(); }); });
      break;
    }
    case 'film': {
      const room = ROOM('cinema'), i = S.people.filter(q => rt[q.id] && rt[q.id].pose === 'sit' && D.roomAt(rt[q.id].f, rt[q.id].x) === room).length;
      bring(p, room.f, room.x0 + 200 + (i % 6) * 45, () => { r.dir = 1; fx(p, 'eat', '\ud83c\udf7f', 2000); busy(7, dt => { p.needs.fun = Math.min(100, p.needs.fun + 13 * dt); p.needs.love = Math.min(100, p.needs.love + 3 * dt); }, () => { say(p, 'Best film ever!'); done(); }, 'sit'); });
      break;
    }
    case 'toy': {
      const it = S.placed.find(q => q.u === +u); if (!it) return;
      const room = ROOM(it.room), d = D.ALL_ITEMS[it.id];
      bring(p, room.f, it.x - d.size / 2 - 10, () => { r.dir = 1; busy(4, dt => { p.needs.fun = Math.min(100, p.needs.fun + 22 * dt); if (Math.random() < dt * 2.5) r.hop = 0.5; }, () => { say(p, 'I love my ' + d.name.toLowerCase() + '!'); done(); }); });
      break;
    }
    case 'dress': go({ name: 'editor', mode: 'wardrobe', id: p.id }); return;
    case 'party': party(); return;
  }
  sfx.tap(); panel();
}
function party() {
  S.cake--; save();
  const home = S.people.filter(q => q.at === 'home');
  home.forEach((q, i) => {
    const st = isBaby(q) ? { f: 0, x: ROOM('dining').x1 - 50 } : seat(q);
    const fn = () => { const r = rtOf(q); r.hop = 1; fx(q, 'hearts', '\ud83c\udf89\ud83c\udf82\ud83c\udf88', 2500); q.needs.fun = 100; q.needs.food = Math.min(100, q.needs.food + 40); q.needs.love = Math.min(100, q.needs.love + 30); };
    if (isBaby(q)) { if (!bring(q, st.f, st.x, fn)) fn(); } else walkTo(q, st.f, st.x, fn);
  });
  setTimeout(() => { confetti(); sfx.chime(); }, 2500);
  toast('Party in the dining room! \ud83c\udf89');
}

// ---------- menus ----------
function roomMenu(room) {
  const isKid = D.KID_ROOMS.includes(room.id);
  const kids = S.people.filter(p => !p.mum);
  modal(`<h2>${esc(room.name)}</h2>
    <p>Wall colour</p><div class="swatches">${D.WALLS.map(c => `<button class="sw" style="background:${c}" data-m="wall" data-v="${c}"></button>`).join('')}</div>
    ${isKid && kids.length ? `<p>Who sleeps here?</p><div class="choices">${kids.map(k => `<button class="btn${k.room === room.id ? ' pink' : ''}" data-m="who" data-v="${k.id}">${esc(k.name)}</button>`).join('')}</div>` : ''}
    <div class="row"><button class="btn" data-m="close">Done</button></div>`).then(res => {
    if (res.a === 'wall') { S.walls[room.id] = res.v; save(); drawHouse(); roomMenu(room); }
    else if (res.a === 'who') {
      const k = byId(res.v), o = owners()[room.id] || [];
      if (k.room !== room.id && o.length >= 2) { toast('Only two beds fit in here'); return roomMenu(room); }
      k.room = room.id; save(); drawHouse(); toast(k.name + ' sleeps in ' + room.name.toLowerCase() + ' now'); roomMenu(room);
    }
  });
}
function itemMenu(it, room) {
  const d = D.ALL_ITEMS[it.id];
  modal(`<div class="itemart">${art(d.art)}</div><h2>${esc(d.name)}</h2>
    <div class="row">${byId(sel) && byId(sel).at === 'home' ? `<button class="btn pink" data-m="play">Play with it</button>` : ''}<button class="btn" data-m="move">Move it</button><button class="btn" data-m="bag">Put in bag</button></div>`).then(res => {
    if (res.a === 'play') doAct('toy', it.u);
    else if (res.a === 'bag' || res.a === 'move') {
      S.placed = S.placed.filter(q => q !== it); S.bag.push(it.id); save(); drawHouse(); refreshHud();
      if (res.a === 'move') startPlacing(it.id);
    }
  });
}
function startPlacing(id) { placing = id; document.body.classList.add('placing'); toast((houseEls && houseEls.three ? 'Tap the floor where the ' : 'Tap the room to put the ') + D.ALL_ITEMS[id].name.toLowerCase() + (houseEls && houseEls.three ? ' should go' : ' in')); }
function bagMenu() {
  const counts = {}; S.bag.forEach(id => counts[id] = (counts[id] || 0) + 1);
  const stock = [['food', '\ud83c\udf71', 'meals'], ['milk', '\ud83c\udf7c', 'bottles'], ['snack', '\ud83c\udf4e', 'snacks'], ['bubbles', '\ud83e\udee7', 'bubble baths'], ['cake', '\ud83c\udf82', 'party cakes']];
  modal(`<h2>\ud83c\udf92 My bag</h2>
    <div class="stock">${stock.map(([k, e, n]) => `<span>${e} ${S[k]} ${n}</span>`).join('')}</div>
    ${Object.keys(counts).length ? `<p>Tap something to put it in a room</p><div class="shopgrid">${Object.keys(counts).map(id => `<button class="item" data-m="put" data-v="${id}">${art(D.ALL_ITEMS[id].art)}<b>${esc(D.ALL_ITEMS[id].name)}</b>${counts[id] > 1 ? `<i>\u00d7${counts[id]}</i>` : ''}</button>`).join('')}</div>` : '<p class="small">Toys and things for the house that you buy go in here.</p>'}
    <div class="row"><button class="btn" data-m="close">Close</button></div>`).then(res => { if (res.a === 'put') startPlacing(res.v); });
}
function familyMenu() {
  const where = p => p.at === 'home' ? 'At home' : p.at === 'car' ? 'In the car' : p.at === 'walk' ? 'Out for a walk' : 'At the ' + signName(p.at);
  modal(`<h2>\ud83d\udc6a My family</h2><div class="fam">${S.people.map(p => `<button class="fm" data-m="find" data-v="${p.id}"><span class="mini">${draw(p)}</span><b>${esc(p.name)}</b><small>${esc(ageText(p))}</small><small>${esc(where(p))}</small></button>`).join('')}</div>
    <div class="row"><button class="btn" data-m="close">Close</button></div>`).then(res => {
    if (res.a !== 'find') return;
    const p = byId(res.v);
    if (p.at !== 'home') { toast(p.name + ' is ' + where(p).toLowerCase() + '. Drive there to fetch them.'); return; }
    sel = p.id; syncFolk(); panel(); centreOn(rtOf(p));
  });
}
function settingsMenu() {
  modal(`<h2>\u2699\ufe0f Settings</h2>
    <div class="row"><button class="btn" data-m="sound">${S.sound ? '\ud83d\udd0a Sound on' : '\ud83d\udd07 Sound off'}</button><button class="btn" data-m="flat">${S.flat ? '\ud83d\uddbc\ufe0f Flat house' : '\ud83e\uddca 3D house'}</button></div>
    <p>Car colour</p><div class="swatches">${['#ff4f8b', '#b68cff', '#2f80ed', '#3ec4a0', '#ffd23f', '#ff5c5c', '#ffffff', '#3b3640'].map(c => `<button class="sw" style="background:${c}" data-m="car" data-v="${c}"></button>`).join('')}</div>
    <p>Name the shops</p><div class="choices">${D.PLACES.filter(q => q.id !== 'home').map(q => `<button class="btn" data-m="sign" data-v="${q.id}">${q.icon} ${esc(signName(q.id))}</button>`).join('')}</div>
    <div class="row"><button class="btn" data-m="reset">Start a new family</button><button class="btn pink" data-m="close">Done</button></div>`).then(async res => {
    if (res.a === 'sound') { S.sound = !S.sound; save(); settingsMenu(); }
    else if (res.a === 'flat') { S.flat = !S.flat; save(); if (view.name === 'house') render(); settingsMenu(); }
    else if (res.a === 'car') { S.carColour = res.v; save(); drawHouse(); settingsMenu(); }
    else if (res.a === 'sign') { await renameSign(res.v); settingsMenu(); }
    else if (res.a === 'reset') {
      const r = await modal(`<h2>Start a new family?</h2><p>Everyone in this family will be gone for good.</p><div class="row"><button class="btn pink" data-m="no">Keep my family</button><button class="btn" data-m="yes">Start again</button></div>`);
      if (r.a === 'yes') { const r2 = await modal(`<h2>Are you really sure?</h2><div class="row"><button class="btn pink" data-m="no">No, keep them</button><button class="btn" data-m="yes">Yes, start again</button></div>`); if (r2.a === 'yes') { S = fresh(); for (const k in rt) delete rt[k]; save(); go({ name: 'house' }); } }
    }
  });
}
async function renameSign(id) {
  const q = placeOf(id);
  const r = await modal(`<h2>${q.icon} ${id === 'brand' ? 'Name the designer' : 'Name this place'}</h2><p>Write whatever you want on the sign.</p><div class="row"><input type="text" class="field" maxlength="24" value="${esc(signName(id))}"></div><div class="row"><button class="btn" data-m="reset">Back to "${esc(q.name)}"</button><button class="btn pink" data-m="ok">Save</button></div>`);
  if (r.a === 'ok') S.signs[id] = r.text; else if (r.a === 'reset') delete S.signs[id];
  save();
}
function refreshHud() {
  const m = app.querySelector('.money'); if (m) m.textContent = money(S.money);
  const b = app.querySelector('[data-act=bag]'); if (b) b.innerHTML = '\ud83c\udf92 <span>Bag</span>' + (S.bag.length ? `<i class="dot">${S.bag.length}</i>` : '');
}

// ---------- making people ----------
function welcome() {
  let old = null; try { old = JSON.parse(localStorage.getItem(OLD)); } catch (e) {}
  const hasOld = old && Array.isArray(old.people) && old.people.some(p => p.mum);
  app.innerHTML = `<div class="welcome"><h1>My Family</h1>
    <p>Live in a giant five floor house. Look after your children, drive them anywhere, go shopping and earn money.</p>
    <div class="col"><button class="btn pink big" data-act="newmum">Make myself \u2728</button>${hasOld ? '<button class="btn big" data-act="import">Bring my family from the old game</button>' : ''}</div></div>`;
}
function importOld() {
  const old = JSON.parse(localStorage.getItem(OLD));
  const now = Date.now();
  S = fresh();
  for (const o of old.people) {
    const p = Object.assign({}, o);
    delete p.story; delete p.bdayIn; delete p.parent; delete p.partner;
    p.needs = { food: 80, sleep: 80, clean: 80, fun: 80, love: 80 };
    if (!p.mum) { p.born = now - Math.round((o.age || 0) * 12 * DAY) - DAY / 2; p.bday = Math.floor(o.age || 0); }
    p.at = 'home';
    delete p.age;
    S.people.push(p);
  }
  S.people.filter(p => !p.mum).forEach(assignRoom);
  S.lastPay = new Date().toDateString(); S.lastAge = Math.floor(now / DAY);
  save(); toast('Welcome to your new house! \ud83c\udfe0'); go({ name: 'house' });
}
function tilesHtml(p, key, list) {
  const own = S.owned;
  return `<div class="tiles">${list.map(([id, name]) => {
    const locked = (key === 'topStyle' || key === 'bottomStyle' || key === 'extra') && !own.includes(id);
    return `<button class="tile${p[key] === id ? ' on' : ''}${locked ? ' locked' : ''}" data-act="set" data-k="${key}" data-v="${id}"${locked ? ' data-locked="1"' : ''}>${P.draw(Object.assign({ stage: stage(p) }, p, { [key]: id }))}<span>${locked ? '\ud83d\udd12 ' : ''}${esc(name)}</span></button>`;
  }).join('')}</div>`;
}
function swatchHtml(p, key, list, isHair) {
  return `<div class="swatches">${list.map((c, i) => { const v = isHair ? c.id : key === 'skin' ? i : c; const hex = isHair ? c.hex : c; return `<button class="sw${p[key] === v ? ' on' : ''}" style="background:${hex}" data-act="set" data-k="${key}" data-v="${v}" aria-label="colour"></button>`; }).join('')}</div>`;
}
function editorTabs(p, tab, kinds) {
  const st = stage(p);
  const T = {
    skin: ['Skin', () => swatchHtml(p, 'skin', P.SKINS)],
    hair: ['Hair', () => (st === 'baby' ? '<p class="small">Babies just have a little curl for now!</p>' : tilesHtml(p, 'hairStyle', P.HAIR_STYLES)) + '<h3>Hair colour</h3>' + swatchHtml(p, 'hairColour', P.HAIRS, true)],
    top: ['Top', () => (st === 'baby' ? '<h3>Babygrow colour</h3>' : tilesHtml(p, 'topStyle', P.TOPS) + '<h3>Colour</h3>') + swatchHtml(p, 'top', P.CLOTHES)],
    bottom: ['Bottoms', () => st === 'baby' ? '<p class="small">Babies wear babygrows.</p>' : tilesHtml(p, 'bottomStyle', P.BOTTOMS) + '<h3>Colour</h3>' + swatchHtml(p, 'bottom', P.CLOTHES) + '<h3>Shoes</h3>' + swatchHtml(p, 'shoes', P.CLOTHES)],
    extra: ['Extras', () => tilesHtml(p, 'extra', P.EXTRAS) + '<h3>Colour</h3>' + swatchHtml(p, 'extraColour', P.CLOTHES) + (st === 'baby' ? `<h3>Dummy</h3><div class="row"><button class="btn${p.dummy ? ' pink' : ''}" data-act="dummy">${p.dummy ? 'Dummy in' : 'No dummy'}</button></div>` : '')]
  };
  return `<nav class="tabs">${kinds.map(k => `<button class="tab${tab === k ? ' on' : ''}" data-act="etab" data-k="${k}">${T[k][0]}</button>`).join('')}</nav><div class="opts">${T[tab][1]()}</div>${kinds.includes('top') && st !== 'baby' ? '<p class="small">\ud83d\udd12 More clothes at the Clothes Shop in town.</p>' : ''}`;
}
function editorScreen() {
  const v = view;
  if (!v.p) {
    if (v.mode === 'mum') v.p = { mum: true, skin: 1, hairColour: 'brown', hairStyle: 'long', top: '#b68cff', topStyle: 'dress', bottom: '#5b8def', bottomStyle: 'trousers', shoes: '#3b3640', extra: 'none', extraColour: '#ff4f8b', name: '', needs: {} };
    else if (v.mode === 'baby') {
      const m = mum(), boy = Math.random() < 0.5;
      v.p = { boy, born: Date.now(), skin: m.skin, hairColour: Math.random() < 0.7 ? m.hairColour : pick(P.HAIRS.slice(0, 7)).id, hairStyle: boy ? 'short' : 'long', top: boy ? '#6fd3ff' : '#ffb3cf', topStyle: 'tee', bottom: '#5b8def', bottomStyle: 'trousers', shoes: '#ffffff', extra: 'none', extraColour: '#ff4f8b', name: pick(boy ? BOYS : GIRLS), dummy: false, needs: {} };
    } else v.p = JSON.parse(JSON.stringify(byId(v.id)));
    v.kinds = v.mode === 'baby' ? ['skin', 'hair', 'top', 'extra'] : ['top', 'bottom', 'hair', 'extra', 'skin'];
    v.tab = v.mode === 'mum' ? 'skin' : 'top';
  }
  const p = v.p;
  const title = v.mode === 'mum' ? 'Make yourself. You are the mum!' : v.mode === 'baby' ? 'Your new baby!' : 'Dress up ' + esc(p.name);
  const top = v.mode === 'mum' ? `<div class="row"><input class="field" id="nm" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="Your name (or just Mum)" value="${esc(p.name)}"></div>`
    : v.mode === 'baby' ? `<div class="seg big2"><button class="${!p.boy ? 'on' : ''}" data-act="sex" data-v="0">\ud83d\udc67 Girl</button><button class="${p.boy ? 'on' : ''}" data-act="sex" data-v="1">\ud83d\udc66 Boy</button></div>
      <div class="row"><input class="field" id="nm" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="Baby's name" value="${esc(p.name)}"><button class="btn round" data-act="rname" aria-label="Pick a name">\ud83c\udfb2</button></div>` : '';
  app.innerHTML = `<header class="top"><button class="btn" data-act="ecancel">\u2039 Back</button><h1>${title}</h1><button class="btn pink" data-act="edone">${v.mode === 'baby' ? 'Welcome! \ud83d\udc95' : v.mode === 'mum' ? 'Next \u2728' : 'Done \u2728'}</button></header>
    <div class="editor"><div class="preview">${draw(p, 'happy')}</div><div class="panel">${top}${editorTabs(p, v.tab, v.kinds)}</div></div>`;
}
function refreshEditor() {
  const p = view.p, pv = app.querySelector('.preview'), panelEl = app.querySelector('.panel');
  if (pv) pv.innerHTML = draw(p, 'happy');
  const keep = panelEl.querySelector('.opts') ? panelEl.querySelector('.opts').scrollTop : 0;
  const wrap = document.createElement('div'); wrap.innerHTML = editorTabs(p, view.tab, view.kinds);
  panelEl.querySelector('nav.tabs').replaceWith(wrap.querySelector('nav.tabs'));
  panelEl.querySelector('.opts').replaceWith(wrap.querySelector('.opts'));
  panelEl.querySelector('.opts').scrollTop = keep;
}
function editorDone() {
  const v = view, p = v.p, inp = document.getElementById('nm');
  if (inp) p.name = inp.value.trim();
  if (v.mode === 'mum') {
    p.id = newId(); p.name = p.name || 'Mum'; p.at = 'home'; p.f = 4; p.x = 700; p.needs = { food: 90, sleep: 90, clean: 90, fun: 90, love: 100 };
    S.people = [p]; S.lastPay = new Date().toDateString(); S.lastAge = Math.floor(Date.now() / DAY); save();
    go({ name: 'editor', mode: 'baby', from: 'home' });
  } else if (v.mode === 'baby') {
    p.id = newId(); p.name = p.name || pick(p.boy ? BOYS : GIRLS); p.born = Date.now(); p.bday = 0;
    p.needs = { food: 80, sleep: 80, clean: 90, fun: 70, love: 100 };
    assignRoom(p);
    if (v.from === 'hospital') { p.at = 'hospital'; S.people.push(p); save(); confetti(); sfx.chime(); toast('Welcome, ' + p.name + '! \ud83d\udc95'); go({ name: 'place', id: 'hospital' }); return; }
    const m = mum(), mr = rtOf(m);
    p.at = 'home'; p.f = mr.f; p.x = mr.x + 30; S.people.push(p); sel = p.id; save();
    go({ name: 'house' }); confetti(); sfx.chime(); toast('Welcome, ' + p.name + '! \ud83d\udc95');
  } else {
    const src = byId(v.id);
    for (const k of ['skin', 'hairColour', 'hairStyle', 'top', 'topStyle', 'bottom', 'bottomStyle', 'shoes', 'extra', 'extraColour', 'dummy']) src[k] = p[k];
    save(); go(v.back || { name: 'house' });
  }
}

// ---------- going out: the car ----------
function tripStart(fromPlace, onFoot) {
  const here = fromPlace ? S.people.filter(p => p.at === fromPlace) : S.people.filter(p => p.at === 'home');
  if (!here.length) {
    const away = !fromPlace && S.people.find(p => placeOf(p.at) && p.at !== 'home');
    if (away) { toast('Everyone is at ' + signName(away.at)); go({ name: 'place', id: away.at }); return; }
    toast('Nobody here'); return;
  }
  const chosen = new Set(here.map(p => p.id));
  const body = () => `<h2>${onFoot ? '\ud83d\udeb6' : '\ud83d\ude97'} Who's coming?</h2><p>Tap to choose. Anyone not chosen stays ${fromPlace ? 'here' : 'at home'}.</p>
    <div class="fam">${here.map(p => `<button class="fm${chosen.has(p.id) ? ' on' : ''}" data-m="tog" data-v="${p.id}" data-keep="1"><span class="mini">${draw(p)}</span><b>${esc(p.name)}</b><small>${chosen.has(p.id) ? '\u2714 coming' : 'staying'}</small></button>`).join('')}</div>
    <div class="row"><button class="btn" data-m="close">Cancel</button><button class="btn pink big" data-m="go">Let's go! ${onFoot ? '\ud83d\udeb6' : '\ud83d\ude97'}</button></div>`;
  const handle = res => {
    if (res.a === 'tog') {
      if (chosen.has(res.v)) chosen.delete(res.v); else chosen.add(res.v);
      res.m.querySelector('.box').innerHTML = body(); sfx.tap();
      return new Promise(r2 => { res.m._res = r2; }).then(handle);
    }
    if (res.a !== 'go') return;
    if (!chosen.size) { toast('Choose who is coming'); return; }
    const goers = here.filter(p => chosen.has(p.id));
    if (!goers.some(grown)) { sfx.no(); toast(onFoot ? 'A grown-up needs to come too' : 'A grown-up needs to come to drive the car'); return; }
    savePositions();
    if (onFoot) {
      for (const p of goers) { p.at = 'walk'; const r = rtOf(p); r.q = []; r.busy = null; r.pose = 'stand'; r.carriedBy = null; r.inLift = 0; }
      save(); sfx.pop(); go({ name: 'walk', from: fromPlace || 'home' }); return;
    }
    for (const p of goers) { p.at = 'car'; const r = rtOf(p); r.q = []; r.busy = null; r.pose = 'stand'; r.carriedBy = null; r.inLift = 0; }
    S.carAt = 'out'; save(); sfx.honk();
    go({ name: 'town', from: fromPlace || 'home' });
  };
  modal(body()).then(handle);
}

// ---------- the town, from above ----------
let town = null;
function townScreen() {
  const from = D.PLACES.find(q => q.id === view.from) || D.PLACES[0];
  app.innerHTML = `<div class="ts">
    <header class="hud"><div class="money">${money(S.money)}</div><div class="carppl">${S.people.filter(p => p.at === 'car').map(p => `<span class="mini">${draw(p)}</span>`).join('')}</div></header>
    <div class="twrap"><canvas class="town"></canvas><button class="btn pink big goin" hidden data-act="goin"></button></div>
    <nav class="dests">${D.PLACES.map(q => `<button class="dest" data-act="dest" data-v="${q.id}"><span>${q.icon}</span>${esc(signName(q.id))}</button>`).join('')}</nav>
    <p class="small tip">Hold your finger on the map and the car drives towards it. Or tap a place below.</p>
  </div>`;
  const cv = app.querySelector('canvas.town');
  town = { cv, cx: cv.getContext('2d'), car: { x: from.park[0], y: from.park[1], a: from.id === 'home' ? 0 : -Math.PI / 2, v: 0 }, finger: null, path: null, near: null, last: performance.now(), dpr: 1, run: true };
  const resize = () => { const b = cv.parentElement.getBoundingClientRect(); town.dpr = Math.min(2, devicePixelRatio || 1); cv.width = b.width * town.dpr; cv.height = b.height * town.dpr; cv.style.width = b.width + 'px'; cv.style.height = b.height + 'px'; };
  resize(); town.resize = resize; addEventListener('resize', resize);
  const pt = e => { const b = cv.getBoundingClientRect(); return { x: e.clientX - b.left, y: e.clientY - b.top }; };
  cv.addEventListener('pointerdown', e => { town.finger = pt(e); town.path = null; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
  cv.addEventListener('pointermove', e => { if (town.finger) town.finger = pt(e); });
  const up = () => { town.finger = null; };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  requestAnimationFrame(townLoop);
}
function stopTown() { if (town) { town.run = false; removeEventListener('resize', town.resize); town = null; } }
const onRoad = (x, y) => D.TOWN.ROADS_X.some(r => Math.abs(x - r) < D.TOWN.RW) || D.TOWN.ROADS_Y.some(r => Math.abs(y - r) < D.TOWN.RW);
// a route along the roads: from the car to the nearest crossing, across the grid, then to the place
function roadPath(from, to) {
  const X = D.TOWN.ROADS_X, Y = D.TOWN.ROADS_Y, pts = [];
  const nearest = (a, v) => a.reduce((b, c) => Math.abs(c - v) < Math.abs(b - v) ? c : b);
  // get onto a road
  let x = from.x, y = from.y;
  const vx = nearest(X, x), hy = nearest(Y, y);
  if (Math.abs(vx - x) < Math.abs(hy - y)) x = vx; else y = hy;
  pts.push({ x, y });
  const tx = to[0], ty = to[1];
  const onV = X.includes(tx) ? tx : null, onH = Y.includes(ty) ? ty : null;
  // which road the car is on
  const carV = X.includes(x), carH = Y.includes(y);
  if (onV !== null) {
    // target sits on a vertical road
    if (carV && x === onV) { pts.push({ x: tx, y: ty }); return pts; }
    const yy = carH ? y : nearest(Y, y);
    if (!carH) pts.push({ x, y: yy });
    pts.push({ x: onV, y: yy }); pts.push({ x: tx, y: ty });
  } else {
    if (carH && y === onH) { pts.push({ x: tx, y: ty }); return pts; }
    const xx = carV ? x : nearest(X, x);
    if (!carV) pts.push({ x: xx, y });
    pts.push({ x: xx, y: onH }); pts.push({ x: tx, y: ty });
  }
  return pts;
}
function townLoop(now) {
  if (!town || !town.run) return;
  const t = town, dt = Math.min(0.05, (now - t.last) / 1000); t.last = now;
  const c = t.car, cv = t.cv, W = cv.width / t.dpr, Hh = cv.height / t.dpr;
  const sc = Math.min(1.1, Math.max(0.55, Math.min(W, Hh) / 700));
  const cam = { x: c.x - W / 2 / sc, y: c.y - Hh / 2 / sc };
  // steering
  let target = null;
  if (t.finger) target = { x: cam.x + t.finger.x / sc, y: cam.y + t.finger.y / sc };
  else if (t.path && t.path.length) { target = t.path[0]; if (Math.hypot(target.x - c.x, target.y - c.y) < 12) { t.path.shift(); target = t.path[0] || null; } }
  const road = onRoad(c.x, c.y), max = (road ? 330 : 140) * (t.path ? 1.1 : 1);
  if (target) {
    const want = Math.atan2(target.y - c.y, target.x - c.x);
    let da = want - c.a; while (da > Math.PI) da -= 2 * Math.PI; while (da < -Math.PI) da += 2 * Math.PI;
    c.a += Math.max(-1, Math.min(1, da)) * dt * (t.path ? 9 : 5);
    const dist = Math.hypot(target.x - c.x, target.y - c.y);
    const goal = Math.min(max, dist * 3) * (Math.abs(da) > 1.5 ? 0.3 : 1);
    c.v += (goal - c.v) * Math.min(1, dt * 3);
  } else c.v *= Math.max(0, 1 - dt * 4);
  c.x = Math.max(20, Math.min(D.TOWN.W - 20, c.x + Math.cos(c.a) * c.v * dt));
  c.y = Math.max(20, Math.min(D.TOWN.H - 20, c.y + Math.sin(c.a) * c.v * dt));
  // close to a place?
  const near = D.PLACES.find(q => Math.hypot(q.park[0] - c.x, q.park[1] - c.y) < 70);
  if (near !== t.near) {
    t.near = near;
    const b = app.querySelector('.goin');
    if (b) { b.hidden = !near; if (near) { b.textContent = (near.id === 'home' ? '\ud83c\udfe0 Go home' : '\ud83d\udeaa Go in to ' + signName(near.id)); b.dataset.v = near.id; sfx.pop(); } }
  }
  if (t.path && !t.path.length) { t.path = null; }
  drawTown(t, W, Hh, sc, cam);
  requestAnimationFrame(townLoop);
}
function drawTown(t, W, Hh, sc, cam) {
  const g = t.cx, T = D.TOWN, nt = night();
  g.setTransform(t.dpr, 0, 0, t.dpr, 0, 0);
  g.fillStyle = nt ? '#2f5a3a' : '#8fdc8f'; g.fillRect(0, 0, W, Hh);
  g.save(); g.scale(sc, sc); g.translate(-cam.x, -cam.y);
  // grass texture
  g.fillStyle = nt ? '#3a6a46' : '#a3e6a0';
  for (let i = 0; i < 160; i++) { const x = (i * 337) % T.W, y = (i * 571) % T.H; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); }
  // roads
  g.fillStyle = '#5b5866';
  for (const x of T.ROADS_X) g.fillRect(x - T.RW, 0, T.RW * 2, T.H);
  for (const y of T.ROADS_Y) g.fillRect(0, y - T.RW, T.W, T.RW * 2);
  g.strokeStyle = '#fff'; g.lineWidth = 4; g.setLineDash([22, 18]);
  for (const x of T.ROADS_X) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, T.H); g.stroke(); }
  for (const y of T.ROADS_Y) { g.beginPath(); g.moveTo(0, y); g.lineTo(T.W, y); g.stroke(); }
  g.setLineDash([]);
  // trees
  for (let i = 0; i < 50; i++) { const x = (i * 613 + 100) % T.W, y = (i * 389 + 60) % T.H; if (onRoad(x, y) || D.PLACES.some(q => Math.abs(q.x - x) < 190 && Math.abs(q.y - y) < 150)) continue; g.fillStyle = '#3ec47a'; g.beginPath(); g.arc(x, y, 26, 0, 7); g.fill(); g.fillStyle = '#2f9a5e'; g.beginPath(); g.arc(x + 8, y + 8, 14, 0, 7); g.fill(); }
  // places
  for (const q of D.PLACES) {
    const w = q.w || 280, h = 200;
    if (q.green) {
      g.fillStyle = '#6fcf6f'; roundRect(g, q.x - w / 2, q.y - h / 2, w, h, 30); g.fill();
      g.fillStyle = '#6fb6ff'; g.beginPath(); g.ellipse(q.x + 60, q.y + 10, 60, 34, 0, 0, 7); g.fill();
      g.fillStyle = '#ffd23f'; g.fillRect(q.x - 100, q.y - 40, 60, 10);
    } else {
      g.fillStyle = 'rgba(0,0,0,.18)'; roundRect(g, q.x - w / 2 + 8, q.y - h / 2 + 10, w, h, 18); g.fill();
      g.fillStyle = q.col; roundRect(g, q.x - w / 2, q.y - h / 2, w, h, 18); g.fill();
      g.fillStyle = q.roof; roundRect(g, q.x - w / 2 + 16, q.y - h / 2 + 16, w - 32, h - 32, 12); g.fill();
      if (q.id === 'hospital') { g.fillStyle = '#fff'; g.fillRect(q.x - 12, q.y - 40, 24, 80); g.fillRect(q.x - 40, q.y - 12, 80, 24); }
      if (q.id === 'pool') { g.fillStyle = '#9fe3ff'; roundRect(g, q.x - 90, q.y - 50, 180, 100, 20); g.fill(); }
    }
    // the sign
    const name = signName(q.id);
    g.font = '900 30px system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const tw = g.measureText(name).width + 70;
    g.fillStyle = '#fff'; roundRect(g, q.x - tw / 2, q.y - 24, tw, 48, 24); g.fill();
    g.strokeStyle = '#3a2442'; g.lineWidth = 3; g.stroke();
    g.fillStyle = '#3a2442'; g.fillText(q.icon + ' ' + name, q.x, q.y + 2);
    // parking spot
    g.strokeStyle = 'rgba(255,255,255,.9)'; g.lineWidth = 5; g.setLineDash([10, 8]); g.beginPath(); g.arc(q.park[0], q.park[1], 34, 0, 7); g.stroke(); g.setLineDash([]);
    // people waiting there
    const n = S.people.filter(p => p.at === q.id).length;
    if (n) { g.fillStyle = '#ff4f8b'; g.beginPath(); g.arc(q.x + tw / 2 - 6, q.y - 26, 20, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = '900 22px system-ui'; g.fillText(n, q.x + tw / 2 - 6, q.y - 25); }
  }
  // path
  if (t.path && t.path.length) { g.strokeStyle = 'rgba(255,79,139,.7)'; g.lineWidth = 10; g.setLineDash([2, 18]); g.lineCap = 'round'; g.beginPath(); g.moveTo(t.car.x, t.car.y); for (const p of t.path) g.lineTo(p.x, p.y); g.stroke(); g.setLineDash([]); }
  // the car
  const c = t.car;
  g.save(); g.translate(c.x, c.y); g.rotate(c.a);
  g.fillStyle = 'rgba(0,0,0,.25)'; roundRect(g, -34, -18, 72, 42, 12); g.fill();
  g.fillStyle = S.carColour; roundRect(g, -38, -22, 76, 44, 14); g.fill(); g.strokeStyle = '#3a2442'; g.lineWidth = 3; g.stroke();
  g.fillStyle = '#c7f0ff'; roundRect(g, 4, -17, 18, 34, 6); g.fill(); roundRect(g, -30, -15, 12, 30, 5); g.fill();
  g.fillStyle = '#fff3a6'; g.fillRect(34, -18, 5, 9); g.fillRect(34, 9, 5, 9);
  g.restore();
  g.restore();
  if (t.finger) { g.strokeStyle = 'rgba(255,255,255,.8)'; g.lineWidth = 4; g.beginPath(); g.arc(t.finger.x, t.finger.y, 26, 0, 7); g.stroke(); }
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function arrive(id, from) {
  const inCar = S.people.filter(p => p.at === (from || 'car'));
  for (const p of inCar) p.at = id;
  if (id === 'home') {
    if (!from) S.carAt = 'home';
    inCar.forEach((p, i) => { const r = rtOf(p); r.f = 0; r.x = D.HX0 + 40 + i * 36; r.q = []; r.pose = 'stand'; r.carriedBy = null; p.f = 0; p.x = r.x; });
    const b = inCar.find(isBaby); if (b) { const c = inCar.find(grown); if (c) rtOf(b).carriedBy = c.id; }
    save(); sfx.chime(); go({ name: 'house' }); toast('Home sweet home \ud83c\udfe0'); return;
  }
  save(); sfx.pop(); go({ name: 'place', id });
}

// ---------- walking round town in 3D (world.js) ----------
let walking = false, walkRun = false, walkNear = null, walkEnd = null;
function walkSpot(id) {
  const q = D.PLACES.find(x => x.id === id) || D.PLACES[0];
  // stand between the building and its car park, a few steps out of the door
  const dx = q.park[0] - q.x, dz = q.park[1] - q.y, k = Math.abs(dx) > Math.abs(dz);
  const s = 0.1, out = q.green ? 0 : (k ? (q.w || 280) : 200) * 0.85 / 2 * s + 4.5;
  return k ? [q.x * s + Math.sign(dx) * out, q.y * s] : [q.x * s, q.y * s + Math.sign(dz) * out];
}
function walkFace(id) { const q = D.PLACES.find(x => x.id === id) || D.PLACES[0]; const dx = q.park[0] - q.x, dz = q.park[1] - q.y; return Math.abs(dx) > Math.abs(dz) ? (dx > 0 ? Math.PI / 2 : -Math.PI / 2) : (dz > 0 ? 0 : Math.PI); }
function look(p) {
  return { stage: stage(p), skin: P.SKINS[p.skin ?? 1], hair: (P.HAIRS.find(h => h.id === p.hairColour) || P.HAIRS[2]).hex, hairStyle: p.hairStyle || 'short',
    top: p.top || '#ffb3cf', topStyle: p.topStyle || 'tee', bottom: p.bottom || '#2e4a8c', bottomStyle: p.bottomStyle || 'trousers', shoes: p.shoes || '#3b3640' };
}
function coinDay() { const d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
function walkScreen() {
  const group = S.people.filter(p => p.at === 'walk');
  if (!group.length) return go({ name: 'house' });
  if (!S.walkCoins || S.walkCoins.day !== coinDay()) S.walkCoins = { day: coinDay(), got: [] };
  app.innerHTML = `<div class="ws">
    <header class="hud"><div class="money">${money(S.money)}</div><div class="carppl">${group.map(p => `<span class="mini">${draw(p)}</span>`).join('')}</div>
      <div class="hbtns"><button class="btn round" data-act="whome" aria-label="Back to home's door">\ud83c\udfe0</button></div></header>
    <div class="wwrap">
      <div class="stick"><div class="knob"></div></div>
      <p class="wtip">Left thumb to walk, push far to run. Drag on the right to look round. Jump on the blue trampolines!</p>
      <button class="btn pink big goin" hidden data-act="wgoin"></button>
      <button class="btn round wrun${walkRun ? ' on' : ''}" data-act="wrun" aria-label="Run">\ud83c\udfc3</button>
      <button class="btn round wjump" data-act="wjump" aria-label="Jump">\u2b06\ufe0f</button>
      <div class="wload">Loading the town\u2026</div>
    </div>
  </div>`;
  const wrap = app.querySelector('.wwrap');
  // the jump button reacts on touch down, not on release
  const jb = wrap.querySelector('.wjump'); jb.addEventListener('pointerdown', e => { e.preventDefault(); window.Walk && window.Walk.jump(); });
  const lead = group.find(p => p.mum) || group.find(grown) || group[0];
  const ordered = [lead].concat(group.filter(p => p !== lead));
  const from = view.from || 'home';
  const startNow = () => {
    if (view.name !== 'walk' || !app.contains(wrap)) return;
    wrap.querySelector('.wload').remove();
    walking = true;
    window.Walk.start({
      el: wrap, town: D.TOWN, places: D.PLACES, signName, night: night(),
      people: ordered.map(p => ({ id: p.id, look: look(p) })),
      at: view.at || walkSpot(from), yaw: view.yaw != null ? view.yaw : walkFace(from),
      coinsGot: S.walkCoins.got, runOn: () => walkRun,
      sound: k => sfx[k] && sfx[k](),
      coin: i => { S.walkCoins.got.push(i); S.money += 1; sfx.coin(); const m = app.querySelector('.hud .money'); if (m) m.textContent = money(S.money); save(); },
      nearDoor: d => { walkNear = d; const b = app.querySelector('.goin'); if (!b) return; b.hidden = !d; if (d) { b.textContent = (d.id === 'home' ? '\ud83c\udfe0 Go home' : d.icon + ' Go in: ' + d.name); sfx.tap(); } },
    });
  };
  if (window.Walk && window.THREE) startNow();
  else loadScripts(['three.min.js', 'world.js']).then(startNow, () => { const l = wrap.querySelector('.wload'); if (l) l.textContent = 'Could not load the town. Try again with signal once.'; });
}
function loadScripts(list) {
  return list.reduce((p, src) => p.then(() => new Promise((ok, bad) => {
    if (document.querySelector(`script[src="${src}"]`)) return ok();
    const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = bad; document.body.appendChild(s);
  })), Promise.resolve());
}
function stopWalk() { if (walking && window.Walk) { walkEnd = window.Walk.stop(); walking = false; } walkNear = null; }
function walkIn() {
  const d = walkNear; if (!d) return;
  stopWalk();
  arrive(d.id, 'walk');
}

// ---------- places in town ----------
const PLACE_INFO = {
  toys: { bg: ['#ffe1e1', '#ffd23f'], hi: 'Toys for every room in the house. They go in your bag.' },
  homeshop: { bg: ['#d4f5ee', '#5ccfa4'], hi: 'Things to make the house lovely. They go in your bag.' },
  super: { bg: ['#d6ebff', '#2f80ed'], hi: 'Fill the fridge, and you can work on the tills.' },
  burger: { bg: ['#fff2c4', '#d93025'], hi: 'Eat here, everyone together. You can work here too.' },
  clothes: { bg: ['#f6d6ff', '#c56cf0'], hi: 'New clothes for the wardrobe. Everyone in the family can wear them.' },
  park: { bg: ['#d9f7d2', '#3ec47a'], hi: 'Swings, a slide and ducks. Free!' },
  pool: { bg: ['#d6f3ff', '#2a7fbf'], hi: 'Splash about. Comes out clean too!' },
  school: { bg: ['#ffe8cc', '#f2a65a'], hi: 'Children from 4 to 17 can stay here while you go somewhere else. Come back to pick them up.' },
  hospital: { bg: ['#f4f6fb', '#d93025'], hi: 'Have a new baby here.' },
  bargain: { bg: ['#fff3b0', '#e0392b'], hi: 'Everything cheap! Food, bits for the house, squishies and slime.' },
  pizza: { bg: ['#ffe0d6', '#2e7d32'], hi: 'Pizza for everyone here.' },
  sweets: { bg: ['#ffe3f1', '#c56cf0'], hi: 'Sweets for everyone here. Makes them happy!' },
  cafe: { bg: ['#f6e3c8', '#8a5a3b'], hi: 'Hot chocolate and cake for everyone here.' },
};
let cart = null;   // the basket survives trying clothes on
function placeScreen() {
  const id = view.id, q = D.PLACES.find(x => x.id === id), info = PLACE_INFO[id];
  if (!view.carrier && cart && cart.id === id) { view.carrier = cart.carrier; view.basket = cart.basket; }
  view.basket = view.basket || [];
  cart = view.carrier ? { id, carrier: view.carrier, basket: view.basket } : null;
  if (use3D()) return place3D(id, q, info);
  const here = S.people.filter(p => p.at === id);
  let body = '';
  const per = Math.max(1, here.length);
  if (RETAIL.includes(id)) body = retailBody(id, here);
  else if (D.SHOPS[id]) {
    body = `<div class="shopgrid">${D.SHOPS[id].map(it => `<button class="item" data-act="buy" data-v="${it.id}">${art(it.art)}<b>${esc(it.name)}</b>${it.desc ? `<small>${esc(it.desc)}</small>` : ''}<em>${money(it.price * per)}${per > 1 ? ` <small>(${per} \u00d7 ${money(it.price)})</small>` : ''}</em></button>`).join('')}</div>`;
  }
  const acts = [];
  if (id === 'burger' || id === 'super') acts.push(`<button class="btn pink big" data-act="work" data-v="${id}">\ud83d\udcbc Work a shift</button>`);
  if (id === 'park') acts.push(`<button class="btn big" data-act="fun" data-v="swings">\ud83c\udfa0 Swings</button><button class="btn big" data-act="fun" data-v="slide">\ud83d\udedd Slide</button><button class="btn big" data-act="fun" data-v="ducks">\ud83e\udd86 Feed the ducks</button><button class="btn big" data-act="fun" data-v="picnic">\ud83e\uddfa Picnic</button>`);
  if (id === 'pool') acts.push(`<button class="btn big" data-act="fun" data-v="swim">\ud83c\udfca Swim</button><button class="btn big" data-act="fun" data-v="splash">\ud83d\udca6 Water slide</button>`);
  if (id === 'hospital') acts.push(here.some(p => p.mum) ? `<button class="btn pink big" data-act="havebaby">\ud83d\udc76 Have a baby</button>` : `<p class="small">Mum needs to be here to have a baby.</p>`);
  if (id === 'school') acts.push(`<button class="btn big" data-act="fun" data-v="learn">\ud83d\udcda Learn something</button>`);
  app.innerHTML = `<div class="ps" style="--a:${info.bg[0]};--b:${info.bg[1]}">
    <header class="hud"><div class="money">${money(S.money)}</div><h1 class="pname">${q.icon} ${esc(signName(id))}</h1><button class="btn round" data-act="sign" data-v="${id}" aria-label="Rename">\u270f\ufe0f</button></header>
    <section class="pscene">${sceneSvg(id)}<div class="row folkrow">${here.map(p => `<div class="pp2" data-id="${p.id}">${draw(p)}<span>${esc(p.name)}</span></div>`).join('')}</div></section>
    <p class="hi">${esc(info.hi)}</p>
    ${acts.length ? `<div class="row">${acts.join('')}</div>` : ''}
    ${body}
    <div class="row"><button class="btn big" data-act="leave">\ud83d\ude97 Back to the car</button><button class="btn pink big" data-act="leave" data-v="walk">\ud83d\udeb6 Walk outside</button></div>
    ${RETAIL.includes(id) && view.carrier ? basketBar() : ''}
  </div>`;
}
// ---------- inside a place in 3D (shop3d.js draws it, the buying is the code below) ----------
let s3on = false, s3near = null;
const AISLES = { toys: ['Cuddlies', 'Play time', 'Fun stuff'], super: ['Food', 'Baby and bath', 'Treats'], homeshop: ['Comfy', 'Pretty', 'Clever'], bargain: ['Squishies', 'Slime', 'Bargains'] };
const STAFF = [{ stage: 'adult', skin: '#f6cba9', hair: '#4e3226', hairStyle: 'bun', top: '#d93025', topStyle: 'tee', bottom: '#3b3640', bottomStyle: 'trousers', shoes: '#3b3640' }, { stage: 'teen', skin: '#94603a', hair: '#2b2024', hairStyle: 'short', top: '#d93025', topStyle: 'tee', bottom: '#3b3640', bottomStyle: 'trousers', shoes: '#3b3640' }];
function stopS3() { if (s3on && window.Shop3D) { const p = window.Shop3D.stop(); s3on = false; if (p && view.name === 'place') view.pos3 = { id: view.id, ...p }; } s3near = null; }
function place3D(id, q, info) {
  const here = S.people.filter(p => p.at === id);
  const retail = RETAIL.includes(id), food = !retail && D.SHOPS[id];
  app.innerHTML = `<div class="ps3" style="--a:${info.bg[0]};--b:${info.bg[1]}">
    <header class="hud"><div class="money">${money(S.money)}</div><h1 class="pname">${q.icon} ${esc(signName(id))}</h1><button class="btn round" data-act="sign" data-v="${id}" aria-label="Rename">\u270f\ufe0f</button></header>
    <div class="hwrap s3">
      <div class="tags"></div>
      <div class="stick"><div class="knob"></div></div>
      <div class="ctx"></div>
      <button class="btn round wjump" data-act="s3jump" aria-label="Jump">\u2b06\ufe0f</button>
      <div class="wload">Going in\u2026</div>
    </div>
    <div class="basketwrap">${retail && view.carrier ? basketBar() : ''}</div>
    <div class="row prow">${id === 'burger' || id === 'super' ? `<button class="btn pink" data-act="work" data-v="${id}">\ud83d\udcbc Work a shift</button>` : ''}<button class="btn" data-act="leave">\ud83d\ude97 Back to the car</button><button class="btn" data-act="leave" data-v="walk">\ud83d\udeb6 Walk outside</button></div>
  </div>`;
  const wrap = app.querySelector('.hwrap');
  const lead = here.find(p => p.mum) || here.find(grown) || here[0];
  const ordered = lead ? [lead].concat(here.filter(p => p !== lead)) : [];
  const m = here.find(p => !isBaby(p)) || mum();
  const items = retail ? (id === 'clothes' ? D.CLOTHES : D.SHOPS[id]).map(it => ({ v: it.id, name: it.name, price: it.price, designer: it.designer, svg: id === 'clothes' ? draw(lookFor(it, m), 'happy') : `<svg viewBox="0 0 100 100">${D.ART[it.art]()}</svg>` }))
    : food ? food.map(it => ({ v: it.id, name: it.name, price: it.price, svg: `<svg viewBox="0 0 100 100">${D.ART[it.art]()}</svg>` })) : [];
  const start = () => {
    if (view.name !== 'place' || view.id !== id || !app.contains(wrap)) return;
    const l = wrap.querySelector('.wload'); if (l) l.remove();
    try {
      window.Shop3D.start({
        el: wrap, id, info, icon: q.icon, name: signName(id), brand: signName('brand'), night: night(),
        kind: retail ? 'retail' : food ? 'food' : 'fun', items, aisles: AISLES[id], staff: STAFF, work: id === 'burger',
        people: ordered.map(p => ({ id: p.id, name: p.name, look: look(p) })),
        pos: view.pos3 && view.pos3.id === id ? view.pos3 : null,
        carrier: view.carrier, count: view.basket.length,
        sound: k => sfx[k] && sfx[k](),
        near: n => { s3near = n; ctxBar(); },
        tapItem: (v, far) => { if (!retail) return; if (far) { toast('Walk up to it to pick it up'); return; } addToBasket(v); },
      });
      s3on = true;
    } catch (e) { gl = false; render(); }
  };
  if (window.Shop3D && window.Walk && window.THREE) start();
  else loadScripts(['three.min.js', 'world.js', 'shop3d.js']).then(start, () => { gl = false; render(); });
}
// the buttons for whatever she's standing by
function ctxBar() {
  const el = app.querySelector('.ctx'); if (!el) return;
  const n = s3near, id = view.id, here = S.people.filter(p => p.at === id), per = Math.max(1, here.length);
  let h = '';
  const carriers = `<button class="btn big" data-act="carrier" data-v="basket">\ud83e\uddfa Basket <small>holds ${CAP.basket}</small></button><button class="btn pink big" data-act="carrier" data-v="trolley">\ud83d\uded2 Trolley <small>holds ${CAP.trolley}</small></button>`;
  if (!n) h = '';
  else if (n.type === 'door') h = '';
  else if (n.type === 'carrier') h = view.carrier ? `<span class="ctxt">You've got a ${view.carrier}. Swap?</span>${carriers}` : `<span class="ctxt">Grab something to carry your shopping</span>${carriers}`;
  else if (n.type === 'item') {
    const it = shopItem(id, n.v), own = id === 'clothes' && S.owned.includes(n.v), inB = view.basket.filter(x => x === n.v).length;
    if (own) h = `<span class="ctxt">${esc(it.name)}: already in the wardrobe \u2714</span>`;
    else if (!view.carrier) h = `<span class="ctxt">${esc(it.name)} ${money(it.price)}. Grab a basket or trolley by the door first</span>`;
    else h = `<button class="btn pink big" data-act="add" data-v="${n.v}">\u270b Pick up ${esc(it.name)} ${money(it.price)}${inB ? ` <small>(${inB} in)</small>` : ''}</button>${it.desc ? `<span class="ctxt">${esc(it.desc)}</span>` : ''}`;
  }
  else if (n.type === 'till') { const tot = view.basket.reduce((a, v) => a + shopItem(id, v).price, 0); h = view.basket.length ? `<button class="btn pink big" data-act="pay">\ud83d\udcb3 Pay ${money(tot)}</button>` : `<span class="ctxt">Pick some things up, then pay here</span>`; if (id === 'super') h += `<button class="btn big" data-act="work" data-v="super">\ud83d\udcbc Work on the till</button>`; }
  else if (n.type === 'menu') h = D.SHOPS[id].map(it => `<button class="btn big" data-act="buy" data-v="${it.id}">${esc(it.name)} ${money(it.price * per)}</button>`).join('');
  else if (n.type === 'work') h = `<button class="btn pink big" data-act="work" data-v="${id}">\ud83d\udcbc Work a shift</button>`;
  else if (n.type === 'fun') { const L = { swings: '\ud83c\udfa0 Swings', slide: '\ud83d\udedd Slide', ducks: '\ud83e\udd86 Feed the ducks', picnic: '\ud83e\uddfa Picnic', swim: '\ud83c\udfca Swim', splash: '\ud83d\udca6 Water slide', learn: '\ud83d\udcda Learn something' }; h = `<button class="btn pink big" data-act="fun" data-v="${n.v}">${L[n.v]}</button>`; }
  else if (n.type === 'mirror') h = here.map(p => `<button class="btn big" data-act="tryon" data-v="${p.id}">\ud83d\udc57 Dress ${esc(p.name)}</button>`).join('');
  else if (n.type === 'baby') h = here.some(p => p.mum) ? `<button class="btn pink big" data-act="havebaby">\ud83d\udc76 Have a baby</button>` : `<span class="ctxt">Mum needs to be here to have a baby.</span>`;
  el.innerHTML = h; el.hidden = !h;
}
// after picking up or paying, change just the bits that need it
function refreshPlace() {
  if (!s3on) { keepScroll(render); return; }
  cart = view.carrier ? { id: view.id, carrier: view.carrier, basket: view.basket } : null;
  const bw = app.querySelector('.basketwrap'); if (bw) bw.innerHTML = RETAIL.includes(view.id) && view.carrier ? basketBar() : '';
  const m = app.querySelector('.hud .money'); if (m) m.textContent = money(S.money);
  window.Shop3D.carrier(view.carrier, view.basket.length);
  ctxBar();
}

// ---------- shops you walk round with a basket ----------
const RETAIL = ['toys', 'homeshop', 'super', 'bargain', 'clothes'];
const CAP = { basket: 8, trolley: 30 };
const lookFor = (c, m) => Object.assign({}, m, c.kind === 'topStyle' ? { topStyle: c.id } : c.kind === 'bottomStyle' ? { bottomStyle: c.id, topStyle: c.id === 'flares' || c.id === 'jeans' ? 'crop' : 'tee' } : { extra: c.id });
function shopItem(id, v) { return id === 'clothes' ? D.CLOTHES.find(c => c.id === v) : D.SHOPS[id].find(x => x.id === v); }
function itemArt(id, it, m) { return id === 'clothes' ? `<span class="mini big">${draw(lookFor(it, m), 'happy')}</span>` : art(it.art); }
function retailBody(id, here) {
  if (!view.carrier) return `<div class="carrier"><p>Grab something to carry your shopping</p><div class="row">
    <button class="btn big" data-act="carrier" data-v="basket">\ud83e\uddfa Basket<small>holds ${CAP.basket}</small></button>
    <button class="btn big pink" data-act="carrier" data-v="trolley">\ud83d\uded2 Trolley<small>holds ${CAP.trolley}</small></button></div></div>`;
  const m = here.find(p => !isBaby(p)) || mum();
  const card = it => { const own = id === 'clothes' && S.owned.includes(it.id), inB = view.basket.filter(x => x === it.id).length;
    return `<button class="item${own ? ' owned' : ''}" data-act="add" data-v="${it.id}">${itemArt(id, it, m)}<b>${esc(it.name)}</b>${it.desc ? `<small>${esc(it.desc)}</small>` : ''}<em>${own ? '\u2714 In the wardrobe' : money(it.price)}</em>${inB ? `<i>\u00d7${inB}</i>` : ''}</button>`; };
  if (id === 'clothes') {
    const plain = D.CLOTHES.filter(c => !c.designer), des = D.CLOTHES.filter(c => c.designer);
    return `<div class="shopgrid">${plain.map(card).join('')}</div>
      <h3 class="range">\u2728 ${esc(signName('brand'))} range <button class="btn round sm" data-act="sign" data-v="brand" aria-label="Name the designer">\u270f\ufe0f</button></h3>
      <div class="shopgrid">${des.map(card).join('')}</div>
      <div class="row">${here.map(p => `<button class="btn" data-act="tryon" data-v="${p.id}">\ud83d\udc57 Dress ${esc(p.name)}</button>`).join('')}</div>`;
  }
  return `<div class="shopgrid">${D.SHOPS[id].map(card).join('')}</div>`;
}
function basketBar() {
  const id = view.id, items = view.basket.map(v => shopItem(id, v)), tot = items.reduce((a, it) => a + it.price, 0);
  const m = S.people.find(p => p.at === id && !isBaby(p)) || mum();
  return `<div class="basket ${view.carrier}"><span class="bk">${view.carrier === 'trolley' ? '\ud83d\uded2' : '\ud83e\uddfa'}<small>${items.length}/${CAP[view.carrier]}</small></span>
    <div class="bitems">${items.length ? items.map((it, i) => `<button class="bi" data-act="unadd" data-v="${i}" aria-label="Put back">${itemArt(id, it, m)}</button>`).join('') : '<small>Tap things to pick them up</small>'}</div>
    <button class="btn pink pay" data-act="pay" ${items.length ? '' : 'disabled'}>Pay ${money(tot)}</button></div>`;
}
function addToBasket(v) {
  const id = view.id, it = shopItem(id, v);
  if (!view.carrier) { sfx.no(); toast('Grab a basket or trolley by the door first'); return; }
  if (id === 'clothes' && S.owned.includes(v)) { toast('Already in the wardrobe. Tap Dress to try it on.'); return; }
  if (id === 'clothes' && view.basket.includes(v)) { toast('That\u2019s already in your ' + view.carrier); return; }
  if (view.basket.length >= CAP[view.carrier]) { sfx.no(); toast(view.carrier === 'basket' ? 'Your basket is full! Pay, or get a trolley next time.' : 'Your trolley is full!'); return; }
  view.basket.push(v); sfx.pop(); refreshPlace();
}
function payBasket() {
  const id = view.id, items = view.basket.map(v => shopItem(id, v)), tot = items.reduce((a, it) => a + it.price, 0);
  if (S.money < tot) { sfx.no(); return poorModal(tot - S.money); }
  S.money -= tot; sfx.coin();
  const here = S.people.filter(p => p.at === id);
  for (const it of items) {
    if (id === 'clothes') S.owned.push(it.id);
    else if (it.stock) S[it.stock[0]] += it.stock[1];
    else if (it.treat) here.forEach(p => p.needs.fun = Math.min(100, p.needs.fun + 30));
    else S.bag.push(it.id);
  }
  const toBag = items.filter(it => id !== 'clothes' && !it.stock && !it.treat).length;
  view.basket = []; save(); confetti();
  toast(id === 'clothes' ? 'All in the wardrobe! \ud83d\udc57' : toBag ? 'Paid! The toys and things are in your bag \ud83c\udf92' : 'Paid! It\u2019s all at home in the cupboard \ud83c\udfe0');
  refreshPlace();
}
function keepScroll(fn) { const y = app.scrollTop, wy = scrollY; fn(); app.scrollTop = y; scrollTo(0, wy); }
// ---------- help and the show-me tutorial ----------
function helpMenu() {
  modal(`<h2>\u2753 How to play</h2>
    <div class="help">
      <p><b>\ud83d\udc5b Money:</b> drive to the Burger Place or the Supermarket and tap <b>Work a shift</b>. You also get \u00a315 every day you play.</p>
      <p><b>\ud83d\udeb6 Moving:</b> tap someone, then tap a room and they walk there. Or tap a button like Bath or Bed.</p>
      <p><b>\ud83d\uded2 Shopping:</b> grab a basket or trolley at the door, tap things to pick them up, then <b>Pay</b>. Toys go in your \ud83c\udf92 bag. Tap the bag at home to put them in a room.</p>
      <p><b>\u270f\ufe0f Names:</b> tap the pencil in any shop to write your own name on the sign.</p>
      <p><b>\ud83c\udf82 Growing up:</b> children grow a month every day.</p>
    </div>
    <div class="row"><button class="btn" data-m="close">Close</button><button class="btn pink big" data-m="show">Show me how to earn money</button></div>`).then(r => { if (r.a === 'show') startTut(); });
}
function moneyHelp() {
  modal(`<h2>\ud83d\udcbc Earning money</h2><p>Grown-ups can work a shift at the <b>${esc(signName('burger'))}</b> (\u00a33 a burger) or the <b>${esc(signName('super'))}</b> tills (50p a thing). You also get \u00a315 every day.</p>
    <div class="row"><button class="btn" data-m="close">OK</button><button class="btn pink big" data-m="show">Show me</button></div>`).then(r => { if (r.a === 'show') startTut(); });
}
let tut = false, tutEl = null;
function startTut() {
  tut = true;
  if (view.name !== 'house' && view.name !== 'town' && view.name !== 'place') go({ name: 'house' });
  if (!tutEl) { tutEl = document.createElement('div'); tutEl.className = 'coach'; document.body.appendChild(tutEl); }
  tutTick();
}
function endTut(msg) { tut = false; document.querySelectorAll('.tutpulse').forEach(e => e.classList.remove('tutpulse')); if (tutEl) tutEl.hidden = true; if (msg) toast(msg); }
function tutTick() {
  if (!tut) return;
  document.querySelectorAll('.tutpulse').forEach(e => e.classList.remove('tutpulse'));
  let sel = null, text = '';
  const modalOpen = document.querySelector('.modal');
  if (view.name === 'house') {
    if (modalOpen && modalOpen.querySelector('[data-m=go]')) { sel = '.modal [data-m=go]'; text = 'Make sure a grown-up is coming, then tap Let\u2019s go!'; }
    else if (!modalOpen) { sel = '[data-act=drive]'; text = 'Tap Go out to get in the car'; }
  } else if (view.name === 'town') {
    const g = document.querySelector('.goin');
    if (g && !g.hidden && g.dataset.v === 'burger') { sel = '.goin'; text = 'Tap to go in'; }
    else { sel = '[data-act=dest][data-v=burger]'; text = 'Tap the ' + signName('burger') + ' and the car drives there'; }
  } else if (view.name === 'place') {
    if (modalOpen && modalOpen.querySelector('[data-m=go]')) { sel = '.modal [data-m=go]'; text = 'Tap Let\u2019s go!'; }
    else if (view.id === 'burger') { sel = '[data-act=work]'; text = 'Tap Work a shift'; if (tut === 'done') return endTut('That\u2019s how you earn money! Work as many shifts as you like \ud83d\udcb7'); }
    else { sel = '[data-act=leave]'; text = 'Go back to the car, then drive to the ' + signName('burger'); }
  } else if (view.name === 'job') { text = 'Tap the bits in order, bottom bun first. Every burger is \u00a33!'; tut = 'done'; }
  if (sel) { const el = document.querySelector(sel); if (el) { el.classList.add('tutpulse'); if (!el._tutSeen) { el._tutSeen = 1; el.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); } } }
  tutEl.hidden = !text; tutEl.textContent = text;
}
setInterval(tutTick, 400);
function poorModal(short) {
  modal(`<h2>\ud83d\udc5b Not enough money</h2><p>You need ${money(Math.ceil(short))} more. Take something out of your ${view.carrier || 'basket'}, or go and earn some.</p>
    <div class="row"><button class="btn" data-m="close">OK</button><button class="btn pink" data-m="how">How do I earn money?</button></div>`).then(r => { if (r.a === 'how') moneyHelp(); });
}
function sceneSvg(id) {
  const L = 'stroke="#3a2442" stroke-width="3"';
  const back = {
    toys: `<rect width="800" height="300" fill="#ffe1e1"/>${[0, 1, 2, 3].map(i => `<rect x="${30 + i * 190}" y="30" width="170" height="200" fill="#fff" ${L}/>${[0, 1, 2].map(j => `<path d="M${30 + i * 190} ${90 + j * 60}h170" ${L}/>${[0, 1, 2].map(k => `<g transform="translate(${40 + i * 190 + k * 55},${40 + j * 60}) scale(.45)">${D.ART[['teddy', 'robot', 'unicorn', 'ball', 'doll', 'train', 'bunny', 'puppy', 'castle'][(i + j * 3 + k) % 9]]()}</g>`).join('')}`).join('')}`).join('')}`,
    homeshop: `<rect width="800" height="300" fill="#d4f5ee"/><g transform="translate(40,120) scale(1.6)">${D.ART.sofa2()}</g><g transform="translate(240,80) scale(1.8)">${D.ART.lamp()}</g><g transform="translate(420,120) scale(1.4)">${D.ART.fishtank()}</g><g transform="translate(600,60) scale(1.8)">${D.ART.bookcase()}</g>`,
    super: `<rect width="800" height="300" fill="#d6ebff"/>${[0, 1, 2, 3].map(i => `<rect x="${20 + i * 200}" y="40" width="180" height="190" fill="#fff" ${L}/>${[0, 1, 2].map(j => `<path d="M${20 + i * 200} ${100 + j * 50}h180" ${L}/>${[0, 1, 2, 3, 4].map(k => `<rect x="${30 + i * 200 + k * 34}" y="${66 + j * 50}" width="26" height="32" rx="4" fill="${['#ff5c5c', '#ffd23f', '#3ec4a0', '#2f80ed', '#ff9f43'][(k + j + i) % 5]}"/>`).join('')}`).join('')}`).join('')}`,
    burger: `<rect width="800" height="300" fill="#fff2c4"/><rect x="0" y="0" width="800" height="70" fill="#d93025"/><text x="400" y="50" font-size="34" text-anchor="middle" font-weight="900" fill="#ffcd3c">MENU</text>${['burger', 'fries', 'shake', 'icecream', 'kidsmeal'].map((a, i) => `<g transform="translate(${60 + i * 140},90) scale(.9)">${D.ART[a]()}</g>`).join('')}<rect x="0" y="200" width="800" height="100" fill="#c98a55"/>`,
    clothes: `<rect width="800" height="300" fill="#f6d6ff"/><path d="M20 60H780" stroke="#c9a227" stroke-width="8"/>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map(i => `<g transform="translate(${30 + i * 68},50) scale(.8)">${D.ART.hanger(['#ff6f9f', '#b68cff', '#6fd3ff', '#ffd23f', '#3ec4a0', '#ff9f43'][i % 6])}</g>`).join('')}`,
    park: `<rect width="800" height="300" fill="#bfe8ff"/><rect y="200" width="800" height="100" fill="#7bd389"/><path d="M80 200 L120 60 L160 200 M120 60 H260 M220 60 L260 200 L300 60" stroke="#ff5c5c" stroke-width="8" fill="none"/><path d="M150 60 V150 M190 60 V150" stroke="#3a2442" stroke-width="3"/><rect x="140" y="148" width="60" height="10" fill="#ffd23f"/><path d="M450 200 L540 80 L560 80 L560 200" stroke="#2f80ed" stroke-width="10" fill="none"/><path d="M540 80 L640 200" stroke="#ffd23f" stroke-width="18"/><ellipse cx="700" cy="250" rx="80" ry="24" fill="#6fb6ff"/><text x="690" y="255" font-size="26">\ud83e\udd86</text>`,
    pool: `<rect width="800" height="300" fill="#e8f7ff"/><rect y="160" width="800" height="140" fill="#4fc3f7"/>${[0, 1, 2, 3, 4].map(i => `<path d="M0 ${180 + i * 24} q50 -12 100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0 t100 0" stroke="#fff" stroke-width="3" fill="none" opacity=".6"/>`).join('')}<path d="M620 160 Q700 40 760 20" stroke="#ff8fc1" stroke-width="20" fill="none"/>`,
    school: `<rect width="800" height="300" fill="#ffe8cc"/><rect x="200" y="40" width="400" height="160" fill="#3c6b4a" stroke="#a06a42" stroke-width="12"/><text x="400" y="110" font-size="40" text-anchor="middle" fill="#fff" font-weight="800">A B C  1 2 3</text><text x="400" y="160" font-size="30" text-anchor="middle" fill="#fff">\u2b50 \ud83c\udf08 \u2b50</text>`,
    bargain: `<rect width="800" height="300" fill="#fff3b0"/><rect y="22" width="800" height="50" fill="#e0392b"/><text x="400" y="58" font-size="30" text-anchor="middle" font-weight="900" fill="#ffd23f">EVERYTHING CHEAP!</text>${[0, 1, 2, 3, 4].map(i => `<rect x="${20 + i * 156}" y="80" width="140" height="160" fill="#fff" ${L}/>${[0, 1].map(j => `<g transform="translate(${30 + i * 156},${90 + j * 72}) scale(.6)">${D.ART[['squishdonut', 'gooeyslime', 'cushion', 'candle', 'plant', 'pickmix', 'ball', 'kite', 'bubbles', 'lights'][(i * 2 + j) % 10]]()}</g><g transform="translate(${90 + i * 156},${90 + j * 72}) scale(.6)">${D.ART[['ball', 'candle', 'squishdonut', 'cushion', 'pickmix'][(i + j) % 5]]()}</g>`).join('')}`).join('')}`,
    pizza: `<rect width="800" height="300" fill="#ffe0d6"/>${[0, 1, 2, 3, 4, 5, 6, 7].map(i => [0, 1, 2].map(j => `<rect x="${i * 100 + (j % 2) * 50}" y="${j * 50}" width="50" height="50" fill="${(i + j) % 2 ? '#fff' : '#ff5c5c'}" opacity=".5"/>`).join('')).join('')}<rect x="300" y="40" width="200" height="120" rx="60" fill="#a0622d" ${L}/><path d="M330 150 Q400 70 470 150 Z" fill="#ff9f43"/>${[120, 640].map(x => `<g transform="translate(${x},150) scale(1.1)">${D.ART.pizza()}</g>`).join('')}<rect y="250" width="800" height="50" fill="#c98a55"/>`,
    sweets: `<rect width="800" height="300" fill="#ffe3f1"/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${30 + i * 108}" y="60" width="80" height="120" rx="14" fill="#fff" opacity=".9" ${L}/><rect x="${30 + i * 108}" y="50" width="80" height="18" rx="6" fill="#c56cf0" ${L}/>${[0, 1, 2, 3, 4, 5].map(k => `<circle cx="${45 + i * 108 + (k % 3) * 25}" cy="${100 + Math.floor(k / 3) * 40}" r="10" fill="${['#ff5c5c', '#ffd23f', '#7bd389', '#6fd3ff', '#b68cff', '#ff8fc1'][(k + i) % 6]}"/>`).join('')}`).join('')}<g transform="translate(360,180) scale(1.1)">${D.ART.candyfloss()}</g>`,
    cafe: `<rect width="800" height="300" fill="#f6e3c8"/><rect x="40" y="30" width="300" height="130" rx="10" fill="#3c2a20" ${L}/><text x="190" y="80" font-size="30" text-anchor="middle" fill="#fff" font-weight="800">Hot chocolate</text><text x="190" y="125" font-size="26" text-anchor="middle" fill="#ffd1e3">Cake \u2665 Cupcakes</text>${['cupcake', 'cakeslice', 'hotchoc'].map((a, i) => `<g transform="translate(${430 + i * 120},90)">${D.ART[a]()}</g>`).join('')}<rect y="210" width="800" height="90" fill="#a0622d"/>`,
    hospital: `<rect width="800" height="300" fill="#f4f6fb"/><rect x="340" y="30" width="120" height="120" rx="20" fill="#fff" ${L}/><rect x="385" y="45" width="30" height="90" fill="#d93025"/><rect x="355" y="75" width="90" height="30" fill="#d93025"/><rect x="60" y="150" width="180" height="60" rx="10" fill="#d6ebff" ${L}/><rect x="560" y="150" width="180" height="60" rx="10" fill="#ffe3ef" ${L}/>`,
  }[id] || '';
  return `<svg viewBox="0 0 800 300" preserveAspectRatio="xMidYMid slice" class="pbg">${back}</svg>`;
}
async function buy(itemId) {
  const id = view.id, it = D.SHOPS[id].find(x => x.id === itemId);
  const here = S.people.filter(p => p.at === id);
  const cost = it.price * Math.max(1, here.length);
  if (S.money < cost) { sfx.no(); poorModal(cost - S.money); return; }
  S.money -= cost; sfx.coin();
  here.forEach(p => { p.needs.food = Math.min(100, p.needs.food + 100 * (it.meal || 0)); if (it.fun) p.needs.fun = Math.min(100, p.needs.fun + 25); });
  hopHere('\ud83d\ude0b');
  if (it.toy) { const kids = here.filter(p => !p.mum); const n = Math.max(1, kids.length); for (let i = 0; i < n; i++) S.bag.push(pick(D.MEAL_TOYS)); toast('Yum! And ' + (n > 1 ? n + ' toys' : 'a toy') + ' in your bag \ud83c\udf81'); }
  else toast('Yum! ' + (it.art === 'pizza' || it.art === 'pizzaslice' ? '\ud83c\udf55' : '\ud83d\ude0b'));
  save(); const m = app.querySelector('.money'); if (m) m.textContent = money(S.money);
}
function hopHere(e) {
  if (s3on && window.Shop3D) { window.Shop3D.hop(e); const m = app.querySelector('.hud .money'); if (m) m.textContent = money(S.money); return; }
  app.querySelectorAll('.pp2').forEach((el, i) => { setTimeout(() => { el.classList.remove('hop'); void el.offsetWidth; el.classList.add('hop'); const s = document.createElement('span'); s.className = 'bub'; s.textContent = e; el.appendChild(s); setTimeout(() => s.remove(), 1600); }, i * 120); });
}
function placeFun(kind) {
  const here = S.people.filter(p => p.at === view.id);
  const fx = { swings: ['\ud83c\udfa0', { fun: 35 }], slide: ['\ud83d\udedd', { fun: 35 }], ducks: ['\ud83e\udd86', { fun: 25, love: 15 }], picnic: ['\ud83e\uddfa', { food: 40, fun: 15 }], swim: ['\ud83c\udfca', { fun: 35, clean: 50 }], splash: ['\ud83d\udca6', { fun: 45, clean: 30 }], learn: ['\u2b50', { fun: 10 }] }[kind];
  for (const p of here) for (const k in fx[1]) p.needs[k] = Math.min(100, p.needs[k] + fx[1][k]);
  if (kind === 'picnic' && S.food > 0) S.food--;
  hopHere(fx[0]); sfx.pop(); save();
  if (kind === 'learn') toast(pick(['Learned to count to 100!', 'Learned about dinosaurs!', 'Learned a new song!', 'Painted a picture!', 'Learned some French!']));
}

// ---------- jobs ----------
function jobScreen() {
  const id = view.id;
  app.innerHTML = `<div class="js"><header class="hud"><div class="money">${money(S.money)}</div><h1 class="pname">\ud83d\udcbc ${esc(signName(id))}</h1><div class="timer">60</div></header><div class="jobarea"></div><p class="hi jobhint"></p></div>`;
  if (id === 'burger') burgerJob(); else tillJob();
}
let jobT = null;
function endJob(earned, label) {
  clearInterval(jobT); jobT = null;
  S.money += earned; save(); sfx.chime(); if (earned > 10) confetti();
  modal(`<h2>Shift over!</h2><p>${label}</p><p class="earn">+${money(earned)}</p><div class="row"><button class="btn pink big" data-m="ok">Brilliant!</button></div>`).then(() => go({ name: 'place', id: view.id }));
}
function countdown(secs, onTick, onEnd) {
  let left = secs; const el = app.querySelector('.timer');
  jobT = setInterval(() => { left--; if (el) el.textContent = left; onTick && onTick(left); if (left <= 0) onEnd(); }, 1000);
}
function burgerJob() {
  const parts = [['bun', '#e8a24c', 'Bun'], ['burger', '#7a3f22', 'Burger'], ['cheese', '#ffd23f', 'Cheese'], ['lettuce', '#7bd389', 'Lettuce'], ['tomato', '#ff5c5c', 'Tomato'], ['onion', '#e9d4ff', 'Onion']];
  let order = [], made = [], done = 0, earned = 0;
  const area = app.querySelector('.jobarea'), hint = app.querySelector('.jobhint');
  hint.textContent = 'Make the burger on the ticket, from the bottom up. Each one earns \u00a33.';
  const layer = (id, i, total) => { const p = parts.find(x => x[0] === id); const top = id === 'bun' && i === total - 1 && i > 0; return `<div class="layer ${id}${top ? ' top' : ''}" style="background:${p[1]}"></div>`; };
  const newOrder = () => { const fill = 1 + Math.floor(Math.random() * 3) + (done > 3 ? 1 : 0); order = ['bun']; const mids = parts.slice(1); for (let i = 0; i < fill; i++) order.push(pick(mids)[0]); order.push('bun'); made = []; };
  const show = () => {
    area.innerHTML = `<div class="bjob"><div class="ticket"><b>Order ${done + 1}</b>${order.slice().reverse().map(o => `<span>${parts.find(x => x[0] === o)[2]}</span>`).join('')}</div>
      <div class="plate">${made.map((m, i) => layer(m, i, order.length)).reverse().join('')}</div>
      <div class="bins">${parts.map(p => `<button class="bin" data-act="part" data-v="${p[0]}"><i style="background:${p[1]}"></i>${p[2]}</button>`).join('')}</div>
      <div class="earned">Earned: ${money(earned)}</div></div>`;
  };
  newOrder(); show();
  view.part = v => {
    if (v !== order[made.length]) { sfx.no(); made = []; area.querySelector('.plate').classList.add('shake'); setTimeout(show, 350); return; }
    made.push(v); sfx.pop();
    if (made.length === order.length) { done++; earned += 3; sfx.coin(); setTimeout(() => { newOrder(); show(); }, 450); }
    show();
  };
  countdown(60, null, () => endJob(earned, `You made ${done} burger${done === 1 ? '' : 's'}.`));
}
function tillJob() {
  const goods = ['shopping', 'milk', 'fruit', 'bubbles', 'cake', 'lolly', 'burger', 'shake', 'teddy', 'ball'];
  let earned = 0, scanned = 0, items = [], t0 = performance.now(), spawn = 0;
  const area = app.querySelector('.jobarea'), hint = app.querySelector('.jobhint');
  hint.textContent = 'Tap each thing on the belt to scan it before it falls off the end. 50p each.';
  area.innerHTML = `<div class="tjob"><div class="belt"></div><div class="scanner">\ud83d\udd34 SCAN</div><div class="earned">Earned: \u00a30</div></div>`;
  const belt = area.querySelector('.belt');
  belt.addEventListener('pointerdown', e => {
    const el = e.target.closest('.good'); if (!el || el.classList.contains('done')) return;
    el.classList.add('done'); sfx.beep(); scanned++; earned = Math.floor(scanned / 2);
    area.querySelector('.earned').textContent = 'Earned: ' + money(earned) + (scanned % 2 ? '.50' : '');
  });
  let last = performance.now(), live = true;
  const loop = now => {
    if (!live || view.name !== 'job') return;
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const w = belt.clientWidth, sp = 130 + scanned * 3;
    spawn -= dt;
    if (spawn <= 0) { spawn = Math.max(0.55, 1.3 - scanned * 0.02) * (0.7 + Math.random() * 0.6); const el = document.createElement('div'); el.className = 'good'; el.innerHTML = art(pick(goods)); el._x = -80; belt.appendChild(el); items.push(el); }
    for (const el of items) { el._x += sp * dt; el.style.transform = `translateX(${el._x}px)`; }
    items = items.filter(el => { if (el._x > w + 10) { el.remove(); return false; } return true; });
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
  countdown(45, null, () => { live = false; endJob(Math.floor(scanned / 2), `You scanned ${scanned} thing${scanned === 1 ? '' : 's'}.`); });
}

// ---------- taps on buttons ----------
app.addEventListener('click', e => { if (e.target.closest('.hud .money') && view.name !== 'job') moneyHelp(); });
app.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  switch (a) {
    case 'newmum': go({ name: 'editor', mode: 'mum' }); break;
    case 'import': importOld(); break;
    case 'zin': if (houseEls && houseEls.three) window.House3D && window.House3D.zoom(1.25); else setZoom(Z * 1.25); break;
    case 'zout': if (houseEls && houseEls.three) window.House3D && window.House3D.zoom(0.8); else setZoom(Z / 1.25); break;
    case 'hop': { const p = byId(sel); if (p && p.at === 'home') { rtOf(p).hop = 0.5; sfx.jump(); } break; }
    case 'lift': { const p = byId(sel); if (!p) break; const r = rtOf(p); stopTask(p); r.q = [{ t: 'lift', f: +b.dataset.v }]; follow = p.id; liftBar(null); break; }
    case 'goplace': go({ name: 'place', id: b.dataset.v }); break;
    case 'drive': tripStart(); break;
    case 'walk': tripStart(null, true); break;
    case 'wgoin': walkIn(); break;
    case 'wjump': window.Walk && window.Walk.jump(); break;
    case 'wrun': walkRun = !walkRun; b.classList.toggle('on', walkRun); break;
    case 'whome': { const d = walkSpot('home'); window.Walk && window.Walk.teleport(d[0], d[1]); sfx.pop(); break; }
    case 'bag': bagMenu(); break;
    case 'family': familyMenu(); break;
    case 'settings': settingsMenu(); break;
    case 'do': doAct(b.dataset.a, b.dataset.u); break;
    case 'etab': view.tab = b.dataset.k; refreshEditor(); break;
    case 'set': {
      if (b.dataset.locked) { sfx.no(); toast('Buy this at the Clothes Shop in town \ud83d\udc57'); return; }
      const k = b.dataset.k; let v = b.dataset.v; if (k === 'skin') v = +v;
      view.p[k] = v; refreshEditor(); sfx.tap(); break;
    }
    case 'dummy': view.p.dummy = !view.p.dummy; refreshEditor(); break;
    case 'sex': { const p = view.p, boy = b.dataset.v === '1'; if (p.boy !== boy) { p.boy = boy; p.name = pick(boy ? BOYS : GIRLS); p.top = boy ? '#6fd3ff' : '#ffb3cf'; p.hairStyle = boy ? 'short' : 'long'; } render(); break; }
    case 'rname': { view.p.name = pick(view.p.boy ? BOYS : GIRLS); const inp = document.getElementById('nm'); if (inp) inp.value = view.p.name; break; }
    case 'ecancel': if (view.mode === 'mum') go({ name: 'welcome' }); else if (view.mode === 'baby' && view.from === 'hospital') go({ name: 'place', id: 'hospital' }); else if (view.mode === 'baby' && !S.people.some(p => !p.mum)) { /* first baby can be skipped */ go({ name: 'house' }); } else go(view.back || { name: 'house' }); break;
    case 'edone': editorDone(); break;
    case 'dest': { if (!town) return; const q = D.PLACES.find(x => x.id === b.dataset.v); town.path = roadPath(town.car, q.park); sfx.tap(); break; }
    case 'goin': arrive(b.dataset.v); break;
    case 'buy': buy(b.dataset.v); break;
    case 'carrier': { const had = view.basket || []; view.carrier = b.dataset.v; view.basket = had.slice(0, CAP[view.carrier]); sfx.tap(); refreshPlace(); break; }
    case 'add': addToBasket(b.dataset.v); break;
    case 'unadd': view.basket.splice(+b.dataset.v, 1); sfx.tap(); refreshPlace(); break;
    case 's3jump': window.Shop3D && window.Shop3D.jump(); break;
    case 'pay': payBasket(); break;
    case 'howmoney': moneyHelp(); break;
    case 'help': helpMenu(); break;
    case 'buyc': {
      const c = D.CLOTHES.find(x => x.id === b.dataset.v);
      if (S.owned.includes(c.id)) { toast('Already in the wardrobe. Tap Dress to try it on.'); return; }
      if (S.money < c.price) { sfx.no(); toast('Not enough money! Work a shift at the burger place or the supermarket \ud83d\udcbc'); return; }
      S.money -= c.price; S.owned.push(c.id); save(); sfx.coin(); toast(c.name + ' is in the wardrobe! \ud83d\udc57'); render(); break;
    }
    case 'tryon': go({ name: 'editor', mode: 'wardrobe', id: b.dataset.v, back: { name: 'place', id: view.id } }); break;
    case 'work': {
      const here = S.people.filter(p => p.at === view.id);
      if (!here.some(grown)) { toast('Only grown-ups can work'); return; }
      go({ name: 'job', id: b.dataset.v }); break;
    }
    case 'part': view.part && view.part(b.dataset.v); break;
    case 'fun': placeFun(b.dataset.v); break;
    case 'havebaby': go({ name: 'editor', mode: 'baby', from: 'hospital' }); break;
    case 'sign': await renameSign(b.dataset.v); render(); break;
    case 'leave': {
      const id = view.id, here = S.people.filter(p => p.at === id);
      if (view.basket && view.basket.length) {
        const r = await modal(`<h2>You haven\u2019t paid!</h2><p>There\u2019s still shopping in your ${view.carrier}.</p><div class="row"><button class="btn" data-m="back">Put it all back</button><button class="btn pink" data-m="pay">Pay for it</button></div>`);
        if (r.a === 'pay') { payBasket(); return; }
        view.basket = [];
      }
      cart = null;
      if (!here.some(grown)) {
        toast('Only children are here. They\u2019ll wait for a grown-up to come.');
      }
      tripStart(id, b.dataset.v === 'walk'); break;
    }
  }
});

// ---------- the loop ----------
let last = performance.now(), acc = 0, secs = 0;
function frame(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now;
  if (view.name === 'house' && houseEls) {
    step(dt); place(); followCam(dt);
    acc += dt;
    if (acc > 1) {
      acc = 0; secs++;
      decay(1 / 3600);
      syncFolk(); updateBars();
      if (secs % 4 === 0) { const p = byId(sel); if (p) { const r = rtOf(p); const key = (D.roomAt(r.f, r.x) || {}).id + r.pose + !!r.busy + r.q.length; if (key !== panel.key) { panel.key = key; panel(); } } }
      if (secs % 15 === 0) { savePositions(); save(); if (night() !== lastNight) drawHouse(); }
      if (secs % 60 === 0) birthdays();
    }
  }
  requestAnimationFrame(frame);
}
document.addEventListener('visibilitychange', () => { if (document.hidden) { savePositions(); save(); } else { const m = catchUp(); m.forEach((x, i) => setTimeout(() => toast(x), i * 3000)); birthdays(); } });

const msgs = catchUp();
if (mum() && !S.people.some(p => p.at === 'home')) { const a = S.people.find(p => placeOf(p.at)); if (a) view = { name: 'place', id: a.at }; }
render();
msgs.forEach((x, i) => setTimeout(() => toast(x), 600 + i * 3000));
setTimeout(birthdays, 800);
requestAnimationFrame(frame);
window.__fam = { get S() { return S; }, rt, go, get view() { return view; }, doAct, arrive, save, tripStart, pick: id => selectPerson(id) };
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
