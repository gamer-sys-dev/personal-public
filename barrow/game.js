// Barrow to Mayor: drawing, screens and the trading day.
(function () {
'use strict';
const B = window.B;
const KEY = 'barrow.v1';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = B.money;
const rnd = Math.random;
const pick = a => a[Math.floor(rnd() * a.length)];

// ---------- save ----------
let S;
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || S.v !== 1) S = null;
  if (S) S = Object.assign(B.newSave(), S);
}
function save() { if (!S) return; S.lastSeen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
const shopName = () => S.name ? S.name + '\u2019s Pies' : 'Hot Pies';
function diary(t, good) { S.diary.unshift({ d: S.day, t, good }); S.diary = S.diary.slice(0, 40); }

// ---------- sound ----------
let ac = null;
function tone(f, d, type, vol, slide) {
  if (!S || !S.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime;
    o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + d);
    g.gain.setValueAtTime(vol || 0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d);
  } catch (e) {}
}
const sfx = {
  coin: () => { tone(988, 0.08, 'square', 0.06); setTimeout(() => tone(1319, 0.18, 'square', 0.06), 70); },
  no: () => tone(180, 0.25, 'sawtooth', 0.08, 120),
  bell: () => { tone(1568, 0.5, 'triangle', 0.1); setTimeout(() => tone(1568, 0.5, 'triangle', 0.08), 180); },
  tap: () => tone(660, 0.05, 'triangle', 0.06),
  up: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.18, 'triangle', 0.08), i * 90)),
};
const buzz = p => { try { navigator.vibrate && navigator.vibrate(p); } catch (e) {} };

// ---------- canvas ----------
const cv = $('#cv'), g = cv.getContext('2d'), ui = $('#ui');
let cw = 0, ch = 0, dpr = 1, k = 1, W = 400, H = 700, ox = 0;
let gy = 400, fy = 500;   // counter top and where customers stand
function resizeTo(px) { resize(); fy = Math.max(330, Math.min(fy, H - px / k + 30)); gy = fy - 100; }
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1);
  cw = innerWidth; ch = innerHeight;
  cv.width = cw * dpr; cv.height = ch * dpr; cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  // the scene is drawn 400 wide but the edges can crop on narrow phones
  k = Math.min(cw / 330, ch / 600);
  W = cw / k; H = ch / k; ox = (W - 400) / 2;
  const t = ui.querySelector('.tray'), trayPx = t ? t.offsetHeight : view && view.name === 'day' ? 180 : ch * 0.5;
  fy = Math.min(H - trayPx / k - 6, H * 0.84);
  fy = Math.max(fy, 330);
  gy = fy - 100;
}

// ---------- art: pies ----------
const PIE_LOOK = {
  steak: { crust: '#c97a3a', top: '#a65a24' },
  cheese: { crust: '#e6b060', top: '#f2cf6b', drip: '#ffe14d' },
  chicken: { crust: '#e0a050', top: '#d99a46', leaf: 1 },
  mince: { crust: '#9a5a30', top: '#7d4422' },
  pork: { crust: '#c98d4e', top: '#b77a3e', tall: 1 },
  pasty: { crust: '#e0a24f', top: '#d4974a', pasty: 1 },
  apple: { crust: '#e3b26a', top: '#c98a42', lattice: 1, fill: '#9bc94a' },
  potato: { crust: '#b0703a', top: '#93582c', cross: 1 },
};
function drawPie(c, id, x, y, r) {
  const L = PIE_LOOK[id] || PIE_LOOK.steak;
  c.save(); c.translate(x, y); c.lineWidth = Math.max(1, r * 0.12); c.strokeStyle = '#3b2416';
  if (L.pasty) {
    c.fillStyle = L.crust; c.beginPath(); c.moveTo(-r, r * 0.35); c.quadraticCurveTo(0, -r * 1.2, r, r * 0.35); c.closePath(); c.fill(); c.stroke();
    c.fillStyle = L.top; for (let i = -3; i <= 3; i++) { const a = i / 3.3; c.beginPath(); c.arc(Math.sin(a) * r * 0.62, -Math.cos(a) * r * 0.6 + r * 0.1, r * 0.13, 0, 7); c.fill(); c.stroke(); }
    c.restore(); return;
  }
  if (L.tall) {
    c.fillStyle = L.crust; c.beginPath(); c.rect(-r * 0.8, -r * 0.6, r * 1.6, r * 1.1); c.fill(); c.stroke();
    c.fillStyle = L.top; c.beginPath(); c.ellipse(0, -r * 0.6, r * 0.8, r * 0.3, 0, 0, 7); c.fill(); c.stroke();
    c.fillStyle = '#7a4a22'; c.beginPath(); c.arc(0, -r * 0.6, r * 0.12, 0, 7); c.fill();
    c.restore(); return;
  }
  // tin and crust
  c.fillStyle = '#8b8f99'; c.beginPath(); c.moveTo(-r, 0); c.lineTo(-r * 0.82, r * 0.5); c.lineTo(r * 0.82, r * 0.5); c.lineTo(r, 0); c.closePath(); c.fill(); c.stroke();
  c.fillStyle = L.crust; c.beginPath(); c.ellipse(0, 0, r, r * 0.42, 0, 0, 7); c.fill(); c.stroke();
  c.fillStyle = L.top; c.beginPath(); c.ellipse(0, -r * 0.08, r * 0.8, r * 0.32, 0, Math.PI, 0); c.ellipse(0, -r * 0.08, r * 0.8, r * 0.26, 0, 0, Math.PI); c.fill();
  if (L.lattice) { c.fillStyle = L.fill; c.beginPath(); c.ellipse(0, -r * 0.05, r * 0.75, r * 0.28, 0, 0, 7); c.fill(); c.strokeStyle = L.crust; c.lineWidth = r * 0.14; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(i * r * 0.28 - r * 0.15, -r * 0.3); c.lineTo(i * r * 0.28 + r * 0.15, r * 0.2); c.stroke(); c.beginPath(); c.moveTo(i * r * 0.28 + r * 0.15, -r * 0.3); c.lineTo(i * r * 0.28 - r * 0.15, r * 0.2); c.stroke(); } }
  else {
    c.strokeStyle = '#3b2416'; c.lineWidth = Math.max(1, r * 0.09);
    if (L.cross) { c.beginPath(); c.moveTo(-r * 0.25, -r * 0.15); c.lineTo(r * 0.25, r * 0.05); c.moveTo(r * 0.25, -r * 0.15); c.lineTo(-r * 0.25, r * 0.05); c.stroke(); }
    else { for (const dx of [-0.3, 0, 0.3]) { c.beginPath(); c.moveTo(dx * r - r * 0.08, -r * 0.1); c.lineTo(dx * r + r * 0.08, -r * 0.02); c.stroke(); } }
    if (L.leaf) { c.fillStyle = '#e8c070'; c.beginPath(); c.ellipse(0, -r * 0.12, r * 0.28, r * 0.1, 0.3, 0, 7); c.fill(); c.stroke(); }
    if (L.drip) { c.fillStyle = L.drip; c.beginPath(); c.ellipse(-r * 0.5, r * 0.15, r * 0.12, r * 0.22, 0, 0, 7); c.fill(); }
  }
  c.restore();
}
// a little canvas of a pie, for buttons
function pieCanvas(id, size) {
  const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1);
  c.width = c.height = size * d; c.style.width = c.style.height = size + 'px';
  const x = c.getContext('2d'); x.scale(d, d); drawPie(x, id, size / 2, size * 0.55, size * 0.38);
  return c;
}

// ---------- art: people ----------
const SKINS = ['#f6d3b3', '#eebf95', '#d79a6b', '#a8693f', '#7a4a2a', '#5a3620'];
const HAIRS = ['#2b1d14', '#5a3a1e', '#8a5a2b', '#c98a3a', '#e3c27a', '#9b9b9b', '#d4d4d4', '#b4472a'];
const COATS = ['#3f5f8f', '#8f3f3f', '#3f7f5f', '#6f4f8f', '#8f7f3f', '#2f2f3f', '#b05a2a', '#5a7f9f', '#9f5f7f', '#4f6f4f'];
function randomLook(kind) {
  const l = { skin: pick(SKINS), hair: pick(HAIRS), style: pick(['short', 'short', 'long', 'bun', 'bald']), coat: pick(COATS), legs: pick(['#2b3550', '#3b3b3b', '#5a4a3a', '#33476b']), hat: pick(['none', 'none', 'none', 'cap', 'beanie', 'flat']), h: 64 + rnd() * 14 };
  if (kind === 'order') { l.vest = 1; l.hat = 'hard'; l.coat = '#4a5a6a'; }
  if (kind === 'rush') { l.coat = pick(['#2f2f3f', '#3f3f5a']); l.tie = 1; l.hat = 'none'; }
  if (kind === 'regular') { l.scarf = pick(['#c0392b', '#2e86c1', '#27ae60']); }
  if (l.style === 'bald' && l.hat === 'none' && rnd() < 0.5) l.hat = 'flat';
  return l;
}
const LOOKS = {
  lad: { skin: '#f0c8a0', hair: '#6a3f1e', style: 'short', coat: '#3f6f4f', legs: '#2b3550', hat: 'flat', apron: 1, h: 66 },
  nan: { skin: '#f3d0b5', hair: '#e2e2e2', style: 'bun', coat: '#8f4f7f', legs: '#5a4a5a', hat: 'none', glasses: 1, h: 60 },
  crane: { skin: '#f1cfb2', hair: '#1e1e1e', style: 'slick', coat: '#4b2a6b', legs: '#2a1e3a', hat: 'none', tie: 1, h: 74 },
  mayor: { skin: '#e8b890', hair: '#8a8a8a', style: 'bald', coat: '#2f3f5f', legs: '#1f2a3f', hat: 'none', chain: 1, h: 70 },
  mo: { skin: '#a8693f', hair: '#1e1e1e', style: 'short', coat: '#c9a227', legs: '#2b3550', hat: 'cap', vest: 1, h: 68 },
};
// feet at (x, y). facing: 1 front, 0 back. walk: phase for swinging legs
function drawPerson(c, x, y, L, o) {
  o = o || {};
  const h = (L.h || 68) * (o.sc || 1), hr = h * 0.13, legH = h * 0.36, bodyH = h * 0.36;
  const bTop = y - legH - bodyH, hy = bTop - hr * 0.9, bw = h * 0.3;
  c.save(); c.lineWidth = 1.6; c.strokeStyle = '#2a1f2d'; c.lineJoin = 'round'; c.lineCap = 'round';
  // shadow
  c.fillStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.ellipse(x, y + 1, bw * 0.7, 3, 0, 0, 7); c.fill();
  // legs
  const sw = o.walk ? Math.sin(o.walk) * 5 : 0;
  c.fillStyle = L.legs;
  for (const s of [-1, 1]) { c.beginPath(); c.roundRect ? c.roundRect(x + s * bw * 0.22 - 4 + s * sw * 0.5, y - legH, 8, legH, 3) : c.rect(x + s * bw * 0.22 - 4, y - legH, 8, legH); c.fill(); c.stroke(); }
  c.fillStyle = '#2a1f2d'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * bw * 0.22 + s * sw * 0.5, y - 2, 6, 3.5, 0, 0, 7); c.fill(); }
  // long hair behind (front view)
  if (o.front && L.style === 'long') { c.fillStyle = L.hair; c.beginPath(); c.roundRect ? c.roundRect(x - hr * 1.05, hy - hr * 0.2, hr * 2.1, hr * 2.2, hr * 0.8) : c.rect(x - hr, hy, hr * 2, hr * 2); c.fill(); c.stroke(); }
  // body
  c.fillStyle = L.coat; c.beginPath(); c.roundRect ? c.roundRect(x - bw / 2, bTop, bw, bodyH + 4, 7) : c.rect(x - bw / 2, bTop, bw, bodyH + 4); c.fill(); c.stroke();
  // arms
  for (const s of [-1, 1]) { c.beginPath(); c.moveTo(x + s * bw * 0.45, bTop + 4); c.lineTo(x + s * (bw * 0.6), bTop + bodyH * 0.85 - (o.reach && s < 0 ? 10 : 0)); c.strokeStyle = '#2a1f2d'; c.lineWidth = 7.5; c.stroke(); c.strokeStyle = L.coat; c.lineWidth = 5; c.stroke(); }
  c.lineWidth = 1.6; c.strokeStyle = '#2a1f2d';
  if (L.vest) { c.fillStyle = '#d8f23a'; c.fillRect(x - bw / 2 + 2, bTop + 2, bw - 4, bodyH); c.fillStyle = '#c0c0c0'; c.fillRect(x - bw / 2 + 2, bTop + bodyH * 0.55, bw - 4, 3); }
  if (o.front && L.apron) { c.fillStyle = '#f5efe2'; c.beginPath(); c.roundRect ? c.roundRect(x - bw * 0.36, bTop + 6, bw * 0.72, bodyH, 4) : c.rect(x - bw * 0.36, bTop + 6, bw * 0.72, bodyH); c.fill(); c.stroke(); }
  if (o.front && L.tie) { c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(x, bTop + 2); c.lineTo(x + 3, bTop + bodyH * 0.6); c.lineTo(x, bTop + bodyH * 0.7); c.lineTo(x - 3, bTop + bodyH * 0.6); c.closePath(); c.fill(); }
  if (o.front && L.chain) { c.strokeStyle = '#e3c13a'; c.lineWidth = 3; c.beginPath(); c.arc(x, bTop - 2, bw * 0.38, 0.3, Math.PI - 0.3); c.stroke(); c.fillStyle = '#e3c13a'; c.beginPath(); c.arc(x, bTop + bw * 0.4, 4, 0, 7); c.fill(); c.lineWidth = 1.6; c.strokeStyle = '#2a1f2d'; }
  if (L.scarf) { c.fillStyle = L.scarf; c.fillRect(x - bw / 2, bTop - 2, bw, 6); }
  // head
  c.fillStyle = L.skin; c.beginPath(); c.arc(x, hy, hr, 0, 7); c.fill(); c.stroke();
  // hair
  c.fillStyle = L.hair;
  if (!o.front) {
    if (L.style !== 'bald') { c.beginPath(); c.arc(x, hy - hr * 0.05, hr * 0.98, Math.PI * 0.95, Math.PI * 2.05); c.lineTo(x + hr * 0.9, hy + hr * 0.5); c.lineTo(x - hr * 0.9, hy + hr * 0.5); c.closePath(); c.fill(); }
    if (L.style === 'long') { c.fillRect(x - hr * 0.9, hy, hr * 1.8, hr * 1.5); }
    if (L.style === 'bun') { c.beginPath(); c.arc(x, hy - hr * 0.95, hr * 0.38, 0, 7); c.fill(); }
  } else {
    if (L.style === 'bald') { c.beginPath(); c.arc(x - hr * 0.85, hy, hr * 0.3, 0, 7); c.arc(x + hr * 0.85, hy, hr * 0.3, 0, 7); c.fill(); }
    else { c.beginPath(); c.arc(x, hy - hr * 0.1, hr * 1.02, Math.PI * 1.05, Math.PI * 1.95); c.quadraticCurveTo(x, hy - hr * 0.45, x - hr * 0.95, hy - hr * 0.3); c.fill(); }
    if (L.style === 'slick') { c.beginPath(); c.moveTo(x - hr, hy - hr * 0.2); c.quadraticCurveTo(x + hr * 0.2, hy - hr * 1.5, x + hr, hy - hr * 0.3); c.quadraticCurveTo(x, hy - hr * 0.6, x - hr, hy - hr * 0.2); c.fill(); }
    if (L.style === 'bun') { c.beginPath(); c.arc(x, hy - hr * 1.05, hr * 0.4, 0, 7); c.fill(); c.stroke(); }
    // face
    c.fillStyle = '#2a1f2d'; const m = o.mood || 'ok';
    for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * hr * 0.38, hy + hr * 0.08, hr * 0.12, 0, 7); c.fill(); }
    c.beginPath(); c.lineWidth = 1.6;
    if (m === 'happy') { c.arc(x, hy + hr * 0.3, hr * 0.32, 0.2, Math.PI - 0.2); } else if (m === 'cross') { c.arc(x, hy + hr * 0.7, hr * 0.3, Math.PI + 0.4, -0.4); } else if (m === 'smug') { c.moveTo(x - hr * 0.3, hy + hr * 0.5); c.quadraticCurveTo(x + hr * 0.1, hy + hr * 0.6, x + hr * 0.4, hy + hr * 0.35); } else { c.moveTo(x - hr * 0.25, hy + hr * 0.5); c.lineTo(x + hr * 0.25, hy + hr * 0.5); }
    c.stroke();
    c.fillStyle = 'rgba(255,120,120,.35)'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * hr * 0.6, hy + hr * 0.35, hr * 0.16, 0, 7); c.fill(); }
    if (L.glasses) { c.strokeStyle = '#2a1f2d'; for (const s of [-1, 1]) { c.beginPath(); c.arc(x + s * hr * 0.38, hy + hr * 0.08, hr * 0.24, 0, 7); c.stroke(); } }
  }
  // hats
  c.fillStyle = L.hat === 'hard' ? '#f2c230' : L.hat === 'beanie' ? '#c0392b' : L.hat === 'cap' ? '#2e5c9a' : '#5a4a3a';
  if (L.hat === 'flat') { c.beginPath(); c.ellipse(x, hy - hr * 0.6, hr * 1.1, hr * 0.42, 0, Math.PI, 0); c.fill(); c.stroke(); c.beginPath(); c.ellipse(x + (o.front ? 0 : 0), hy - hr * 0.55, hr * 1.15, hr * 0.15, 0, 0, 7); c.fill(); c.stroke(); }
  if (L.hat === 'beanie') { c.beginPath(); c.arc(x, hy - hr * 0.25, hr * 1.02, Math.PI, 0); c.fill(); c.stroke(); c.beginPath(); c.arc(x, hy - hr * 1.3, hr * 0.25, 0, 7); c.fill(); }
  if (L.hat === 'cap' || L.hat === 'hard') { c.beginPath(); c.arc(x, hy - hr * 0.3, hr * 0.98, Math.PI, 0); c.fill(); c.stroke(); if (o.front) { c.beginPath(); c.ellipse(x, hy - hr * 0.3, hr * 1.2, hr * 0.18, 0, 0, 7); c.fill(); c.stroke(); } }
  // umbrella
  if (o.brolly) { c.fillStyle = o.brolly; c.beginPath(); c.arc(x + 4, hy - hr * 1.6, h * 0.42, Math.PI, 0); c.fill(); c.stroke(); c.beginPath(); c.moveTo(x + 4, hy - hr * 1.6); c.lineTo(x + 4, bTop + bodyH * 0.6); c.stroke(); }
  c.restore();
}
// a portrait for story cards
function portrait(who, mood) {
  const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1), s = 96;
  c.width = c.height = s * d; c.style.width = c.style.height = s + 'px';
  const x = c.getContext('2d'); x.scale(d, d);
  x.fillStyle = { nan: '#f6e1ea', crane: '#e6dcf2', mayor: '#dfe7f2', mo: '#f6efcf', lad: '#e3f1e6' }[who] || '#eee'; x.beginPath(); x.arc(48, 48, 48, 0, 7); x.fill();
  x.save(); x.beginPath(); x.arc(48, 48, 46, 0, 7); x.clip();
  drawPerson(x, 48, 150, Object.assign({}, LOOKS[who], { h: 150 }), { front: 1, mood });
  x.restore();
  return c;
}

// ---------- the scene ----------
const scene = { walkers: [], drops: [], floats: [], fly: [], t: 0, lad: { reach: 0 } };
function lookWeather() { return B.WEATHER[S ? S.forecast : 'cloud']; }
function drawSky(c, w) {
  const night = view.name === 'evening';
  const grad = c.createLinearGradient(0, 0, 0, gy);
  const top = night ? '#2b2f55' : { sun: '#7cc4f0', cloud: '#a9b8c8', rain: '#7f8c9c', cold: '#b9d3e6', snow: '#c9d3dc', heat: '#f6c27a' }[S.forecast] || '#a9b8c8';
  const bot = night ? '#e08a6a' : { heat: '#fde7b0', snow: '#eef2f5' }[S.forecast] || '#e6eef2';
  grad.addColorStop(0, top); grad.addColorStop(1, bot); c.fillStyle = grad; c.fillRect(0, 0, W, gy + 10);
  if (!night && (S.forecast === 'sun' || S.forecast === 'heat')) { c.fillStyle = '#ffe38a'; c.beginPath(); c.arc(ox + 330, 70, 26, 0, 7); c.fill(); }
  if (night) { c.fillStyle = '#fff6d0'; c.beginPath(); c.arc(ox + 320, 80, 18, 0, 7); c.fill(); }
  if (['cloud', 'rain', 'snow', 'cold'].includes(S.forecast) && !night) {
    c.fillStyle = S.forecast === 'rain' ? '#8995a3' : '#eef1f4';
    for (let i = 0; i < 4; i++) { const x = ((i * 130 + scene.t * 6) % (W + 160)) - 80, y = 50 + (i % 2) * 40; c.beginPath(); c.arc(x, y, 22, 0, 7); c.arc(x + 24, y - 10, 26, 0, 7); c.arc(x + 50, y, 20, 0, 7); c.fill(); }
  }
}
function drawStreet(c) {
  // terraced shops behind
  const base = gy - 30, cols = ['#a2563a', '#8f4a33', '#b06a48', '#985238'];
  for (let i = -2; i < 9; i++) {
    const x = ox + i * 80 - 20, hgt = 190 + (i % 3) * 18;
    c.fillStyle = cols[(i + 8) % 4]; c.fillRect(x, base - hgt, 80, hgt);
    c.fillStyle = '#5a3a2a'; c.fillRect(x, base - hgt - 8, 80, 8);
    c.fillStyle = '#cfe2ee'; for (const wx of [14, 46]) { c.fillRect(x + wx, base - hgt + 26, 20, 28); c.fillRect(x + wx, base - hgt + 74, 20, 28); }
    // shop fronts
    const crust = i === 5;
    c.fillStyle = crust ? '#5b2a86' : ['#2e5c4a', '#6b2f2f', '#2f4a6b', '#5a5a2f'][(i + 8) % 4]; c.fillRect(x + 4, base - 62, 72, 62);
    c.fillStyle = crust ? '#ffd84d' : '#e9dcc0'; c.fillRect(x + 6, base - 60, 68, 14);
    if (crust) { c.fillStyle = '#5b2a86'; c.font = 'bold 11px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText('CRUSTCO', x + 40, base - 49); }
    c.fillStyle = 'rgba(200,225,240,.8)'; c.fillRect(x + 10, base - 42, 34, 34); c.fillStyle = '#3a2a2a'; c.fillRect(x + 50, base - 42, 20, 42);
  }
  // the clock
  const cx = ox + 40;
  c.fillStyle = '#7b7f86'; c.fillRect(cx - 6, base - 150, 12, 150); c.fillStyle = '#f5f0e0'; c.beginPath(); c.arc(cx, base - 160, 20, 0, 7); c.fill(); c.strokeStyle = '#3a3a3a'; c.lineWidth = 3; c.stroke();
  const hr = view.name === 'day' ? 9 + dayFrac() * 8 : view.name === 'evening' ? 17.5 : 8.5;
  c.lineWidth = 2.5; c.beginPath(); c.moveTo(cx, base - 160); c.lineTo(cx + Math.sin(hr / 12 * Math.PI * 2) * 10, base - 160 - Math.cos(hr / 12 * Math.PI * 2) * 10); c.stroke();
  c.beginPath(); c.moveTo(cx, base - 160); c.lineTo(cx + Math.sin(hr * Math.PI * 2) * 15, base - 160 - Math.cos(hr * Math.PI * 2) * 15); c.stroke();
  // pavement
  c.fillStyle = '#b8b4ac'; c.fillRect(0, base, W, H - base);
  c.strokeStyle = 'rgba(0,0,0,.08)'; c.lineWidth = 1; for (let x = -40; x < W; x += 40) { c.beginPath(); c.moveTo(x + (ox % 40), base); c.lineTo(x + (ox % 40) - 20, H); c.stroke(); }
  for (let y = base + 30; y < H; y += 30) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
  if (S.forecast === 'snow') { c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(0, base, W, 6); }
  if (lookWeather().wet && S.forecast === 'rain') { c.fillStyle = 'rgba(120,140,170,.25)'; for (let i = 0; i < 6; i++) { c.beginPath(); c.ellipse(ox + 30 + i * 70, base + 40 + (i % 3) * 50, 26, 5, 0, 0, 7); c.fill(); } }
}
function drawMarket(c) {
  const base = gy - 30;
  // the market hall
  c.fillStyle = '#c9b48a'; c.fillRect(0, base - 230, W, 230);
  c.fillStyle = '#8f7a55'; for (let x = ox - 200; x < W + 40; x += 60) c.fillRect(x, base - 230, 10, 230);
  c.fillStyle = '#6b5a3f'; c.beginPath(); c.moveTo(-10, base - 230); c.lineTo(W / 2, base - 290); c.lineTo(W + 10, base - 230); c.closePath(); c.fill();
  c.fillStyle = '#efe6d2'; c.font = 'bold 18px Georgia,serif'; c.textAlign = 'center'; c.fillText('KETTLEWICK MARKET', W / 2, base - 246);
  // other stalls in the back
  const aw = ['#c0392b', '#2e86c1', '#27ae60', '#8e44ad', '#d35400'];
  for (let i = -1; i < 7; i++) {
    const x = ox + i * 75 - 10;
    c.fillStyle = '#7a5a3a'; c.fillRect(x + 4, base - 90, 4, 70); c.fillRect(x + 58, base - 90, 4, 70);
    c.fillStyle = aw[(i + 5) % 5]; c.fillRect(x, base - 100, 66, 16); c.fillStyle = '#fff'; for (let j = 0; j < 66; j += 16) c.fillRect(x + j, base - 100, 8, 16);
    c.fillStyle = '#9a7a52'; c.fillRect(x, base - 40, 66, 20);
    c.fillStyle = ['#e74c3c', '#f1c40f', '#2ecc71', '#e67e22'][(i + 4) % 4]; for (let j = 0; j < 4; j++) { c.beginPath(); c.arc(x + 12 + j * 14, base - 44, 6, 0, 7); c.fill(); }
  }
  c.fillStyle = '#a59f94'; c.fillRect(0, base, W, H - base);
  c.strokeStyle = 'rgba(0,0,0,.08)'; for (let y = base + 26; y < H; y += 26) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
}
function drawShopInside(c) {
  const base = gy - 30;
  c.fillStyle = '#f3e6cf'; c.fillRect(0, 0, W, base);
  // tiles
  c.fillStyle = '#e6d3b0'; for (let x = 0; x < W; x += 24) for (let y = base - 144; y < base; y += 24) if (((x + y) / 24) % 2 < 1) c.fillRect(x, y, 24, 24);
  c.fillStyle = '#7a4a2a'; c.fillRect(0, base - 150, W, 6);
  const bt = Math.max(64, base - 320);
  // menu board
  c.fillStyle = '#2f3a2f'; c.fillRect(ox + 60, bt, 280, 110); c.strokeStyle = '#8f6a3f'; c.lineWidth = 8; c.strokeRect(ox + 60, bt, 280, 110);
  c.fillStyle = '#f6f2e0'; c.font = 'bold 16px Georgia,serif'; c.textAlign = 'center'; c.fillText(shopName(), ox + 200, bt + 26);
  c.font = '11px system-ui,sans-serif'; c.textAlign = 'left';
  S.pies.slice(0, 8).forEach((id, i) => { const x = ox + 76 + (i % 2) * 136, y = bt + 48 + Math.floor(i / 2) * 15; c.fillText(B.PIES[id].name, x, y); c.textAlign = 'right'; c.fillText(money(B.priceOf(S, id)), x + 118, y); c.textAlign = 'left'; });
  // shelves and ovens
  c.fillStyle = '#9a7a52'; c.fillRect(ox + 10, base - 110, 40, 6); c.fillRect(ox + 350, base - 110, 40, 6);
  if (S.ups.ovens) { c.fillStyle = '#5a5a60'; c.fillRect(ox - 60, base - 120, 60, 90); c.fillStyle = '#ff9a3a'; c.fillRect(ox - 50, base - 90, 40, 26); }
  if (S.ups.cafe) { c.fillStyle = '#b8835a'; c.fillRect(ox + 400, base - 60, 50, 6); c.fillRect(ox + 420, base - 60, 6, 40); }
  c.fillStyle = '#c9b08a'; c.fillRect(0, base, W, H - base);
  c.strokeStyle = 'rgba(0,0,0,.06)'; for (let x = 0; x < W; x += 30) { c.beginPath(); c.moveTo(x, base); c.lineTo(x, H); c.stroke(); }
  if (S.ups.window) { c.fillStyle = 'rgba(200,230,250,.5)'; c.fillRect(W - 50, base - 200, 50, 200); }
}
// the barrow / stall / counter, with the people behind it
function slotXs() {
  const n = 1 + Math.min(S.staff.length, B.STAGES[S.stage].staff);
  if (S.stage === 0) return [ox + 200];
  if (S.stage === 1) return [ox + 150, ox + 250].slice(0, Math.max(1, n));
  return [ox + 90, ox + 165, ox + 240, ox + 315].slice(0, Math.max(1, n));
}
function drawCounter(c) {
  const xs = slotXs();
  // servers behind
  const servers = [{ L: LOOKS.lad, x: xs[0], me: 1 }];
  S.staff.slice(0, xs.length - 1).forEach((w, i) => servers.push({ L: w.look || (w.look = randomLook()), x: xs[i + 1], w }));
  if (S.stage === 0) {
    const x0 = ox + 130, x1 = ox + 270;
    if (S.ups.umbrella) { c.fillStyle = '#c0392b'; c.beginPath(); c.moveTo(x0 + 70, gy - 140); c.lineTo(x0 - 10, gy - 95); c.lineTo(x1 + 10, gy - 95); c.closePath(); c.fill(); c.fillStyle = '#fff'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x0 + 70, gy - 140); c.lineTo(x0 + 10 + i * 50, gy - 95); c.lineTo(x0 + 30 + i * 50, gy - 95); c.closePath(); c.fill(); } c.fillStyle = '#5a4a3a'; c.fillRect(x0 + 68, gy - 140, 4, 140); }
    for (const sv of servers) drawServer(c, sv);
    // the cart
    c.fillStyle = '#8a5a32'; c.fillRect(x0, gy, x1 - x0, 50); c.strokeStyle = '#3b2416'; c.lineWidth = 2; c.strokeRect(x0, gy, x1 - x0, 50);
    c.fillStyle = '#a06a3c'; for (let y = gy + 10; y < gy + 50; y += 12) c.fillRect(x0 + 2, y, x1 - x0 - 4, 3);
    c.fillStyle = '#6b4424'; c.fillRect(x0 - 6, gy - 4, x1 - x0 + 12, 8);
    // wheel and handles
    c.fillStyle = '#3b2416'; c.beginPath(); c.arc(x1 - 30, gy + 62, 18, 0, 7); c.fill(); c.fillStyle = '#9a7a52'; c.beginPath(); c.arc(x1 - 30, gy + 62, 6, 0, 7); c.fill();
    c.strokeStyle = '#6b4424'; c.lineWidth = 5; c.beginPath(); c.moveTo(x0, gy + 20); c.lineTo(x0 - 40, gy + 34); c.stroke();
    // sign
    c.fillStyle = '#5a3a22'; c.fillRect(x0 + 2, gy - 96, 5, 96);
    c.fillStyle = '#f2e6c8'; c.fillRect(ox + 56, gy - 104, 112, 26); c.strokeStyle = '#3b2416'; c.lineWidth = 2; c.strokeRect(ox + 56, gy - 104, 112, 26);
    c.fillStyle = '#7a2a1a'; c.font = 'bold 13px Georgia,serif'; c.textAlign = 'center'; c.fillText(shopName(), ox + 112, gy - 86);
    drawStockOnTop(c, x0 + 8, x1 - 8);
    if (S.ups.board) drawBoard(c, x0 - 40, gy + 40);
    if (S.ups.bell) { c.fillStyle = '#e3c13a'; c.beginPath(); c.arc(x1 - 6, gy - 14, 6, Math.PI, 0); c.fill(); }
  } else if (S.stage === 1) {
    const x0 = ox + 70, x1 = ox + 330;
    c.fillStyle = '#6b4a2a'; c.fillRect(x0, gy - 150, 6, 150); c.fillRect(x1 - 6, gy - 150, 6, 150);
    const aw = S.ups.awning;
    c.fillStyle = aw ? '#2e7d5a' : '#7f8a95'; c.fillRect(x0 - 10, gy - 160, x1 - x0 + 20, 26);
    if (aw) { c.fillStyle = '#f5efe2'; for (let x = x0 - 10; x < x1 + 10; x += 24) c.fillRect(x, gy - 160, 12, 26); }
    c.fillStyle = '#f2e6c8'; c.fillRect(x0 + 40, gy - 134, x1 - x0 - 80, 22); c.fillStyle = '#7a2a1a'; c.font = 'bold 15px Georgia,serif'; c.textAlign = 'center'; c.fillText(shopName(), (x0 + x1) / 2, gy - 118);
    if (S.ups.sign) { c.fillStyle = '#c0392b'; c.fillRect(x1 + 6, gy - 120, 50, 40); c.fillStyle = '#fff'; c.font = 'bold 11px system-ui'; c.fillText('HOT', x1 + 31, gy - 102); c.fillText('PIES', x1 + 31, gy - 88); }
    for (const sv of servers) drawServer(c, sv);
    c.fillStyle = '#9a7a52'; c.fillRect(x0, gy, x1 - x0, 60); c.strokeStyle = '#3b2416'; c.lineWidth = 2; c.strokeRect(x0, gy, x1 - x0, 60);
    c.fillStyle = '#e9dcc0'; c.fillRect(x0, gy - 4, x1 - x0, 8);
    drawStockOnTop(c, x0 + 10, x1 - 10);
    if (S.ups.warmer) { c.fillStyle = 'rgba(220,240,255,.5)'; c.fillRect(x0 + 10, gy - 30, x1 - x0 - 20, 26); c.strokeStyle = '#8f9aa5'; c.strokeRect(x0 + 10, gy - 30, x1 - x0 - 20, 26); }
    if (S.ups.radio) { c.fillStyle = '#c0392b'; c.fillRect(x1 - 30, gy - 16, 22, 14); }
    if (S.ups.board) drawBoard(c, x0 - 30, gy + 40);
  } else {
    const x0 = ox + 40, x1 = ox + 360;
    for (const sv of servers) drawServer(c, sv);
    c.fillStyle = '#7a4a2a'; c.fillRect(x0, gy, x1 - x0, 64); c.strokeStyle = '#3b2416'; c.lineWidth = 2; c.strokeRect(x0, gy, x1 - x0, 64);
    c.fillStyle = 'rgba(220,240,255,.5)'; c.fillRect(x0 + 10, gy - 34, x1 - x0 - 20, 30); c.strokeStyle = '#8f9aa5'; c.strokeRect(x0 + 10, gy - 34, x1 - x0 - 20, 30);
    c.fillStyle = '#e9dcc0'; c.fillRect(x0, gy - 4, x1 - x0, 8);
    drawStockOnTop(c, x0 + 16, x1 - 16, gy - 10);
    if (S.ups.shelf) { const sx = Math.min(ox + 366, W - 36); c.fillStyle = '#9a7a52'; c.fillRect(sx, gy - 60, 34, 110); c.fillStyle = '#e9dcc0'; for (let i = 0; i < 3; i++) c.fillRect(sx + 2, gy - 54 + i * 34, 30, 4); }
  }
}
function drawServer(c, sv) {
  const busy = sv.me ? day && day.busy > 0 : sv.w && sv.w.busyT > 0;
  drawPerson(c, sv.x, gy + 26, sv.L, { front: 1, mood: sv.w && sv.w.sick ? 'cross' : 'happy', reach: busy && Math.sin(scene.t * 20) > 0 });
  if (sv.w && sv.w.sick) { c.font = '16px system-ui'; c.textAlign = 'center'; c.fillText('\ud83e\udd27', sv.x + 18, gy - 50); }
}
function drawStockOnTop(c, x0, x1, y) {
  y = y || gy - 4;
  const ids = S.pies.filter(id => (S.stock[id] || 0) > 0);
  let n = 0; const max = Math.floor((x1 - x0) / 13);
  for (const id of ids) { const m = Math.min(S.stock[id], Math.max(1, Math.floor(max / ids.length))); for (let i = 0; i < m && n < max; i++, n++) drawPie(c, id, x0 + 7 + n * 13, y - 3 - (i % 2) * 3, 7); }
}
function drawBoard(c, x, y) {
  c.fillStyle = '#2f3a2f'; c.fillRect(x, y - 40, 34, 40); c.strokeStyle = '#8f6a3f'; c.lineWidth = 3; c.strokeRect(x, y - 40, 34, 40);
  c.fillStyle = '#fff'; c.font = '8px system-ui'; c.textAlign = 'center'; c.fillText('HOT', x + 17, y - 26); c.fillText('PIES', x + 17, y - 16);
}
function drawWeatherFx(c, dt) {
  const w = S.forecast;
  if (w !== 'rain' && w !== 'snow') { scene.drops.length = 0; return; }
  if (S.stage === 2) return;
  while (scene.drops.length < (w === 'rain' ? 90 : 60)) scene.drops.push({ x: rnd() * W, y: rnd() * H, v: w === 'rain' ? 420 + rnd() * 200 : 40 + rnd() * 30, s: rnd() });
  c.strokeStyle = 'rgba(200,215,235,.55)'; c.fillStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.2;
  for (const d of scene.drops) {
    d.y += d.v * dt; if (w === 'snow') d.x += Math.sin(scene.t + d.s * 6) * 12 * dt;
    if (d.y > H) { d.y = -10; d.x = rnd() * W; }
    if (w === 'rain') { c.beginPath(); c.moveTo(d.x, d.y); c.lineTo(d.x - 2, d.y + 9); c.stroke(); } else { c.beginPath(); c.arc(d.x, d.y, 1.6 + d.s, 0, 7); c.fill(); }
  }
}
// passers-by between the counter and the queue
function stepWalkers(dt) {
  if (scene.walkers.length < 4 && rnd() < dt * 0.5) {
    const dir = rnd() < 0.5 ? 1 : -1;
    scene.walkers.push({ x: dir > 0 ? -30 : W + 30, dir, L: randomLook(), sp: 30 + rnd() * 20, ph: rnd() * 6, y: fy - 52 - rnd() * 6 });
  }
  for (const w of scene.walkers) { w.x += w.dir * w.sp * dt; w.ph += dt * 8; }
  scene.walkers = scene.walkers.filter(w => w.x > -60 && w.x < W + 60);
}
function brolly() { return S.stage < 2 && lookWeather().wet ? pick(['#2e86c1', '#c0392b', '#2a2a2a', '#8e44ad']) : null; }

// ---------- the trading day ----------
let day = null;
const dayFrac = () => day ? Math.min(1, day.t / day.P.len) : 0;
function openUp() {
  const r = B.startDay(S);
  if (!r.ok) { sfx.no(); toast(r.why === 'money' ? 'Not enough money for all those pies. Bake fewer.' : 'That\u2019s more than the oven holds.'); return; }
  S.lastBake = Object.assign({}, S.bake);
  const P = B.params(S);
  day = { P, t: 0, q: [], busy: 0, closing: false, combo: 0, shelfT: 0 };
  S.staff.forEach(w => { w.busyT = 0; });
  save(); sfx.bell(); go('day');
}
function custBubbleY(c) { return c.y - (c.L.h || 68) - 12; }
function stepDay(dt) {
  const d = day, P = d.P;
  d.t += dt;
  // new customers, while open
  if (d.t < P.len && rnd() < P.foot * dt && d.q.length < P.queue) {
    const c = B.customer(S, P, rnd);
    c.L = randomLook(c.kind); c.x = W + 30; c.y = fy - 30; c.wait = c.pat; c.slot = -1; c.state = 'walk'; c.ph = 0; c.br = brolly();
    d.q.push(c);
  }
  if (d.t >= P.len && !d.closing) { d.closing = true; toast('Five o\u2019clock. Serve who\u2019s waiting, then that\u2019s your lot.'); }
  const xs = slotXs();
  // fill free slots from the front of the line
  for (let i = 0; i < xs.length; i++) {
    if (i > 0) { const w = S.staff[i - 1]; if (!w || w.sick) continue; }
    if (d.q.some(c => c.slot === i)) continue;
    const next = d.q.find(c => c.slot < 0 && c.state !== 'leave');
    if (next) next.slot = i;
  }
  // line positions for those not at a slot
  let li = 0;
  for (const c of d.q) {
    if (c.state === 'leave') { c.x += 80 * dt; c.ph += dt * 9; if (c.sayT) c.sayT -= dt; continue; }
    let tx, ty;
    if (c.slot >= 0) { tx = xs[c.slot]; ty = fy; } else { tx = Math.min(ox + 385, W - 24) - li * 30; ty = fy - 26; li++; }
    const dx = tx - c.x, dy = ty - c.y, dist = Math.hypot(dx, dy);
    if (dist > 2) { const sp = Math.min(dist, 95 * dt); c.x += dx / dist * sp; c.y += dy / dist * sp; c.ph += dt * 9; c.state = 'walk'; }
    else { c.state = c.slot >= 0 ? 'at' : 'line'; c.ph = 0; }
    if (c.state === 'at' || c.state === 'line') c.wait -= dt;
    // ran out of patience
    if (c.wait <= 0) { leave(c, false, pick(['Forget it', 'Too slow!', 'I\u2019ll go to Crustco', 'Tut'])); B.miss(S, 'wait'); buzz(25); continue; }
    // sold out of what they want
    if (c.state === 'at' && c.slot === 0 && !(S.stock[c.want] > 0) && !c.outT) c.outT = 1.3;
    if (c.outT) { c.outT -= dt; if (c.outT <= 0 && c.state !== 'leave') { leave(c, false, 'Sold out?!'); B.miss(S, 'out'); } }
    if (c.sayT) c.sayT -= dt;
  }
  // helpers serve their customers
  S.staff.forEach((w, i) => {
    if (w.sick) return;
    const c = d.q.find(q => q.slot === i + 1 && q.state === 'at');
    if (!c) { w.busyT = 0; return; }
    if (!w.busyT) w.busyT = B.serveTimeOf(w);
    w.busyT -= dt;
    if (w.busyT <= 0) {
      w.busyT = 0;
      if (!(S.stock[c.want] > 0)) { leave(c, false, 'Sold out?!'); B.miss(S, 'out'); return; }
      if (w.traits.includes('clumsy') && rnd() < 0.08) { S.stock[c.want]--; float('Dropped one!', xs[i + 1], gy - 70, '#ff8a7a'); return; }
      const take = B.sell(S, c, false, w);
      float('+' + money(take), xs[i + 1], gy - 70, '#ffe08a'); leave(c, true);
    }
  });
  // the grab-and-go shelf
  if (S.ups.shelf) {
    d.shelfT -= dt;
    const c = d.q.find(q => q.state === 'line' && q.wait < q.pat * 0.7 && S.stock[q.want] > 0);
    if (c && d.shelfT <= 0) { d.shelfT = 3.5; const t0 = c.tip; c.tip = 0; const take = B.sell(S, c, false); c.tip = t0; float('+' + money(take), c.x, c.y - 90, '#ffe08a'); leave(c, true, 'Grabbed one'); }
  }
  d.busy = Math.max(0, d.busy - dt);
  d.q = d.q.filter(c => !(c.state === 'leave' && c.x > W + 40));
  // closing: everyone left in the line goes home without a fuss
  if (d.closing) {
    d.q.forEach(c => { if (c.slot === -1 && c.state !== 'leave') leave(c, true); });
    if (!d.q.some(c => c.state !== 'leave') || d.t > d.P.len + 15) endOfDay();
  }
  // floating bits
  for (const f of scene.fly) { f.t += dt; }
  scene.fly = scene.fly.filter(f => f.t < f.d);
  if (Math.floor(d.t * 2) !== Math.floor((d.t - dt) * 2)) { save(); refreshTray(); }
}
function leave(c, happy, say) { c.state = 'leave'; c.happy = happy; c.slot = -2; if (say) { c.say = say; c.sayT = 1.4; } }
function float(t, x, y, col) { scene.floats.push({ t, x, y, col, a: 0 }); }
// you tap a pie in the tray
function serve(id) {
  if (!day || view.name !== 'day') return;
  const c = day.q.find(q => q.slot === 0 && q.state === 'at');
  if (day.busy > 0) return;
  if (!c) { sfx.tap(); return; }
  if (!(S.stock[id] > 0)) { sfx.no(); return; }
  if (c.want !== id) { B.wrong(S); sfx.no(); buzz(40); c.say = pick(['Not that one!', 'I said ' + B.PIES[c.want].name.toLowerCase() + '!', 'Eh?']); c.sayT = 1.2; day.busy = 0.5; day.combo = 0; refreshTray(); return; }
  const quick = c.wait > c.pat * 0.6;
  const take = B.sell(S, c, quick);
  day.busy = day.P.serve; day.combo = quick ? day.combo + 1 : 0;
  scene.fly.push({ id, x0: slotXs()[0], y0: gy - 10, x1: c.x, y1: c.y - 40, t: 0, d: 0.35 });
  float('+' + money(take) + (quick ? ' \u2605' : ''), c.x, c.y - 100, quick ? '#ffd84d' : '#ffe08a');
  if (day.combo >= 3 && day.combo % 3 === 0) float(day.combo + ' quick in a row!', ox + 200, gy - 120, '#9fe3b0');
  leave(c, true, c.kind === 'order' ? pick(['Lads\u2019ll love these', 'Cheers, chief']) : quick ? pick(['Ta!', 'Lovely', 'Cheers love', 'Smashing']) : null);
  sfx.coin(); buzz(10); refreshTray();
}
function drawDayPeople(c) {
  const d = day; if (!d) return;
  const sorted = d.q.slice().sort((a, b) => a.y - b.y);
  for (const q of sorted) {
    drawPerson(c, q.x, q.y, q.L, { walk: q.ph, sc: q.slot < 0 && q.state !== 'leave' ? 0.92 : 1, front: q.state === 'leave', mood: q.happy ? 'happy' : 'cross', brolly: q.slot === -1 || q.state === 'leave' ? q.br : null });
    if (q.state === 'leave') { if (q.sayT > 0 && q.say) speech(c, q.x, custBubbleY(q) - 6, q.say); continue; }
    // what they want
    const big = q.slot === 0, r = big ? 22 : 15, by = q.slot >= 0 && q.state === 'at' ? gy - 78 : custBubbleY(q) - 4;
    c.fillStyle = '#fff'; c.strokeStyle = '#2a1f2d'; c.lineWidth = 2; c.beginPath(); c.arc(q.x, by, r, 0, 7); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(q.x - 5, by + r - 1); c.lineTo(q.x, by + r + 7); c.lineTo(q.x + 5, by + r - 1); c.fill();
    drawPie(c, q.want, q.x, by + 2, r * 0.62);
    if (q.n > 1) { c.fillStyle = '#c0392b'; c.beginPath(); c.arc(q.x + r * 0.8, by - r * 0.7, 10, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = 'bold 11px system-ui'; c.textAlign = 'center'; c.fillText('\u00d7' + q.n, q.x + r * 0.8, by - r * 0.7 + 4); }
    // patience ring
    const f = Math.max(0, q.wait / q.pat);
    c.strokeStyle = f > 0.6 ? '#3fbf6a' : f > 0.3 ? '#f2b630' : '#e5533d'; c.lineWidth = big ? 4 : 3;
    c.beginPath(); c.arc(q.x, by, r + 3, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); c.stroke();
    if (q.kind === 'rush' && big) { c.font = '13px system-ui'; c.fillText('\u23f1', q.x - r - 8, by - r + 4); }
    if (q.sayT > 0 && q.say) speech(c, q.x, by - r - 16, q.say);
  }
}
function speech(c, x, y, t) {
  c.font = 'bold 12px system-ui,sans-serif'; const w = c.measureText(t).width + 14;
  x = Math.max(w / 2 + 4, Math.min(W - w / 2 - 4, x));
  c.fillStyle = '#fff'; c.strokeStyle = '#2a1f2d'; c.lineWidth = 1.5;
  c.beginPath(); c.roundRect ? c.roundRect(x - w / 2, y - 12, w, 22, 9) : c.rect(x - w / 2, y - 12, w, 22); c.fill(); c.stroke();
  c.fillStyle = '#2a1f2d'; c.textAlign = 'center'; c.fillText(t, x, y + 3);
}

// ---------- the frame ----------
let lastT = performance.now(), paused = false;
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  if (S && view.name !== 'title') {
    if (!paused) { scene.t += dt; if (view.name === 'day' && day) stepDay(dt); stepWalkers(dt); }
    render(dt);
  } else drawTitleBg(dt);
  requestAnimationFrame(frame);
}
function render(dt) {
  g.setTransform(dpr * k, 0, 0, dpr * k, 0, 0);
  drawSky(g);
  if (S.stage === 0) drawStreet(g); else if (S.stage === 1) drawMarket(g); else drawShopInside(g);
  for (const w of scene.walkers) if (S.stage < 2) drawPerson(g, w.x, w.y, w.L, { walk: w.ph, sc: 0.8, brolly: lookWeather().wet ? '#555' : null });
  drawCounter(g);
  if (view.name === 'day') drawDayPeople(g);
  // pies flying to customers
  for (const f of scene.fly) { const t = f.t / f.d; drawPie(g, f.id, f.x0 + (f.x1 - f.x0) * t, f.y0 + (f.y1 - f.y0) * t - Math.sin(t * Math.PI) * 30, 9); }
  for (const f of scene.floats) { f.a += dt; g.globalAlpha = Math.max(0, 1 - f.a / 1.2); g.fillStyle = f.col; g.strokeStyle = '#2a1f2d'; g.lineWidth = 3; g.font = 'bold 16px system-ui,sans-serif'; g.textAlign = 'center'; g.strokeText(f.t, f.x, f.y - f.a * 30); g.fillText(f.t, f.x, f.y - f.a * 30); g.globalAlpha = 1; }
  scene.floats = scene.floats.filter(f => f.a < 1.2);
  drawWeatherFx(g, paused ? 0 : dt);
  if (view.name === 'evening') { g.fillStyle = 'rgba(30,20,50,.25)'; g.fillRect(0, 0, W, H); }
  if (view.name === 'day' && day) updateHud();
}
function drawTitleBg(dt) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const grd = g.createLinearGradient(0, 0, 0, ch); grd.addColorStop(0, '#3b2a4a'); grd.addColorStop(1, '#c9763a'); g.fillStyle = grd; g.fillRect(0, 0, cw, ch);
  scene.t += dt;
  for (let i = 0; i < 14; i++) { const x = (i * 97 + scene.t * 20) % (cw + 80) - 40, y = (i * 173) % ch; drawPie(g, B.PIE_IDS[i % 8], x, y, 18); }
}

// ---------- screens ----------
let view = { name: 'title' };
function go(name, extra) {
  if (name !== 'day') document.querySelectorAll('.toast').forEach(t => t.remove());
  view = Object.assign({ name }, extra || {});
  resize();
  if (name !== 'day') day = name === 'evening' ? day : null;
  ui.innerHTML = '';
  ({ title: titleScreen, morning: morningScreen, day: dayScreen, evening: eveningScreen })[name]();
}
function toast(t) {
  const el = document.createElement('div'); el.className = 'toast'; el.textContent = t; document.body.appendChild(el);
  setTimeout(() => el.classList.add('out'), 2600); setTimeout(() => el.remove(), 3100);
}
// a sheet over the scene; resolves with the data-m value tapped
function sheet(html, cls) {
  closeSheet();
  return new Promise(res => {
    const w = document.createElement('div'); w.className = 'sheet-wrap' + (cls ? ' ' + cls : '');
    w.innerHTML = `<div class="sheet">${html}</div>`;
    w.addEventListener('click', e => { const b = e.target.closest('[data-m]'); if (!b) return; if (b.dataset.keep) { res({ a: b.dataset.m, v: b.dataset.v, el: w }); return; } const inp = w.querySelector('input'); w.remove(); res({ a: b.dataset.m, v: b.dataset.v, text: inp ? inp.value : '' }); });
    document.body.appendChild(w);
  });
}
function closeSheet() { document.querySelectorAll('.sheet-wrap').forEach(e => e.remove()); }

// story cards: a run of lines, each with a speaker
const STORY = {
  intro: [
    ['nan', 'Your grandad pushed this barrow round Kettlewick for forty years. Best pies in the county.'],
    ['nan', 'Then Crustco came. Forty shops across the north, all the same, all frozen. The market went quiet.'],
    ['mayor', 'The council is selling the market hall to Crustco. Nobody buys pies off a cart any more. That\u2019s progress.'],
    ['nan', 'Is it now. Two recipes, eighteen pies and the corner by the clock. Go on, love. Prove him wrong.'],
  ],
  first: [['nan', 'Not bad for a first go. Keep your prices fair and your pastry short, and they\u2019ll come back.']],
  rival: [['crane', 'Giles Crane. Crustco, regional. Cute barrow.'], ['crane', 'I give it a month. Nothing personal. It\u2019s just numbers.']],
  stall: [['mo', 'Mo, market inspector. Pitch fee\u2019s due every Sunday. Miss two and it goes to someone who\u2019ll pay.'], ['crane', 'A market stall. How quaint. We\u2019re opening a drive-through on the ring road.'], ['nan', 'Ignore him. Hire some help, love. You can\u2019t do it all with two hands.']],
  shop: [['nan', 'The old cobbler\u2019s. Your grandad had his boots mended here.'], ['crane', 'I was about to buy this unit. You do know rent comes every week, whether people want pies or not?'], ['mayor', 'Mr... Pie, is it? People are talking about you at the council. Keep it up and we may need a word.']],
  van: [['mayor', 'The high street\u2019s up for sale, unit by unit. Crustco want all of it.'], ['nan', 'Then you\u2019d best get there first. You\u2019ve got the van. The street\u2019s next.'], ['lad', 'The next part of the story is coming soon. Keep trading in the meantime.']],
  lost: [['crane', 'Told you. Nothing personal.'], ['nan', 'Chin up. Your grandad lost the lot twice and built it back both times.']],
  nanLoan: [['nan', 'Here\u2019s twenty quid for flour. Don\u2019t tell your mother.']],
};
const WHO = { nan: 'Nan', crane: 'Giles Crane', mayor: 'Mayor Pryce', mo: 'Mo', lad: () => S.name || 'You' };
async function story(key) {
  const lines = STORY[key];
  for (const [who, t] of lines) {
    const p = sheet(`<div class="story"><div class="por"></div><div><b>${esc(typeof WHO[who] === 'function' ? WHO[who]() : WHO[who])}</b><p>${esc(t)}</p></div></div><button class="big" data-m="next">Next</button>`, 'storyw');
    const por = document.querySelector('.storyw .por'); if (por) por.appendChild(portrait(who, who === 'crane' ? 'smug' : 'happy'));
    await p;
  }
  S.story[key] = 1; save();
}

// title
function titleScreen() {
  const has = !!S;
  ui.innerHTML = `<div class="title"><h1>Barrow<small>to</small>Mayor</h1><p>From a pie barrow on a wet corner to the mayor\u2019s chain.</p>
    <button class="big" data-a="${has ? 'continue' : 'new'}">${has ? 'Carry on' : 'Start'}</button></div>`;
}
async function newGame() {
  S = B.newSave(); S.forecast = 'cloud';
  view = { name: 'morning' }; ui.innerHTML = ''; resize();
  await story('intro');
  const r = await sheet(`<h2>What do they call you?</h2><p>The name on the barrow.</p><input class="field" maxlength="16" placeholder="Your name" value=""><button class="big" data-m="ok">That\u2019s me</button>`);
  S.name = (r.text || '').trim() || 'Danny';
  diary('Took Nan\u2019s barrow out for the first time.', true);
  save(); go('morning');
}

// morning: plan the day
function morningScreen() {
  const P = B.params(S), w = B.WEATHER[S.forecast], oven = B.oven(S), planned = B.planCount(S), cost = B.planCost(S);
  const dn = B.dayName(S.day), mods = S.mods.map(m => `<span class="chip">${esc(m.label)} \u00b7 ${m.days}d</span>`).join('');
  const nx = B.canMove(S);
  const need = nx ? [['money', money(nx.money), S.money >= nx.money], ['rep', 'name ' + nx.rep, S.rep >= nx.rep], ['level', 'level ' + nx.level, S.level >= nx.level]] : [];
  const xpN = B.levelXP(S.level);
  ui.innerHTML = `
    <header class="top"><div class="pill money">${money(S.money)}</div><div class="pill">\u2b50 Lv ${S.level}<i class="bar"><b style="width:${Math.round(S.xp / xpN * 100)}%"></b></i></div><div class="pill">\u2764\ufe0f ${Math.round(S.rep)}</div><button class="ib" data-a="settings">\u2699\ufe0f</button></header>
    <div class="plan">
      <div class="dayline"><b>Day ${S.day} \u00b7 ${dn}${dn === 'Saturday' ? ' (market day)' : ''}</b><span>${w.name}${w.meat > 1.1 ? ', meat pies will fly' : w.sweet > 1.1 ? ', sweet pies sell' : ''}</span></div>
      ${mods ? `<div class="chips">${mods}</div>` : ''}
      ${S.strikes ? `<div class="warn">\u26a0\ufe0f You couldn\u2019t pay last week. Miss again and you lose ${esc(B.STAGES[S.stage].name.toLowerCase())}.</div>` : ''}
      <div class="bakes">${S.pies.map(id => `<div class="bk"><span class="pc" data-pie="${id}"></span><div class="nm"><b>${esc(B.PIES[id].name)}</b><small>sells ${money(B.priceOf(S, id))} \u00b7 costs ${money(Math.round(B.costOf(S, id) * 100) / 100)}${S.stock[id] ? ' \u00b7 ' + S.stock[id] + ' kept' : ''}</small></div><button class="st" data-a="bk" data-v="${id}" data-d="-1">\u2212</button><b class="n">${S.bake[id] || 0}</b><button class="st" data-a="bk" data-v="${id}" data-d="1">+</button></div>`).join('')}</div>
      <div class="ovenline ${planned > oven ? 'bad' : ''}">\ud83d\udd25 ${planned}/${oven} in the oven \u00b7 ingredients ${money(Math.round(cost * 100) / 100)}${cost > S.money ? ' (too dear)' : ''}<span><button class="mini" data-a="fill">Fill it</button><button class="mini" data-a="same">Same as last time</button></span></div>
      <div class="prices">${B.PRICES.map((p, i) => `<button class="pr ${S.price === i ? 'on' : ''}" data-a="price" data-v="${i}">${p.name}</button>`).join('')}</div>
      ${nx ? `<div class="next ${nx.ok ? 'ok' : ''}"><b>Next: ${esc(nx.text)}</b><span>${need.map(([, t, ok]) => `<i class="${ok ? 'y' : ''}">${ok ? '\u2714' : '\u2716'} ${t}</i>`).join('')}</span>${nx.ok ? `<button data-a="move">Do it</button>` : ''}</div>` : ''}
      <div class="row">
        <button data-a="shop">\ud83d\uded2 Buy</button>
        <button data-a="skills">\ud83c\udf93 Skills${S.sp ? `<i class="dot">${S.sp}</i>` : ''}</button>
        ${S.stage > 0 ? `<button data-a="staff">\ud83e\uddd1\u200d\ud83c\udf73 Staff</button>` : ''}
        <button data-a="diary">\ud83d\udcd6 Diary</button>
      </div>
      <button class="big go" data-a="open">Open up \ud83d\udd14</button>
    </div>`;
  ui.querySelectorAll('[data-pie]').forEach(el => el.appendChild(pieCanvas(el.dataset.pie, 40)));
  const pl = ui.querySelector('.plan'); if (pl) { const keep = pl.offsetHeight; resizeTo(keep); }
}

// the day's controls
function dayScreen() {
  ui.innerHTML = `
    <header class="top day"><div class="pill money">${money(S.money)}</div><div class="clock"><i><b></b></i><span></span></div><button class="ib" data-a="pause">\u23f8</button></header>
    <div class="tray">${S.pies.map(id => `<button class="tp" data-a="serve" data-v="${id}"><span class="pc" data-pie="${id}"></span><b>${esc(B.PIES[id].name)}</b><i class="cnt"></i></button>`).join('')}<div class="busy"><b></b></div></div>`;
  ui.querySelectorAll('[data-pie]').forEach(el => el.appendChild(pieCanvas(el.dataset.pie, 38)));
  resize(); refreshTray();
}
function refreshTray() {
  if (view.name !== 'day') return;
  ui.querySelectorAll('.tp').forEach(b => { const n = S.stock[b.dataset.v] || 0; b.querySelector('.cnt').textContent = n; b.classList.toggle('out', !n); });
  const m = ui.querySelector('.money'); if (m) m.textContent = money(S.money);
}
function updateHud() {
  const f = dayFrac(), cl = ui.querySelector('.clock b'), sp = ui.querySelector('.clock span');
  if (cl) cl.style.width = (f * 100) + '%';
  if (sp) { const h = 9 + f * 8, hh = Math.floor(h), mm = Math.floor((h - hh) * 60 / 15) * 15; sp.textContent = (hh > 12 ? hh - 12 : hh) + ':' + String(mm).padStart(2, '0') + (hh >= 12 ? 'pm' : 'am'); }
  const bz = ui.querySelector('.busy b'); if (bz) bz.style.width = day.busy > 0 ? (day.busy / day.P.serve * 100) + '%' : '0';
  ui.querySelector('.tray') && ui.querySelector('.tray').classList.toggle('wait', day.busy > 0);
}

// evening: how it went
let lastOut = null;
async function endOfDay() {
  if (!day || view.name !== 'day') return;
  const d = S.inDay;
  const out = B.endDay(S, rnd);
  lastOut = out;
  if (out.level) { sfx.up(); diary('Reached level ' + S.level + '.', true); }
  if (out.week) {
    const w = out.week;
    if (w.lost) diary('Lost ' + w.lost.toLowerCase() + '. Couldn\u2019t pay the bills.', false);
    if (w.rival) diary(w.rival.t + ' ' + w.rival.fx, false);
  }
  diary(`Sold ${d.sold}, made ${money(Math.round(out.profit * 100) / 100)} after ingredients.`, out.profit >= 0);
  save();
  go('evening');
}
async function eveningScreen() {
  const o = lastOut, d = o.d, w = o.week;
  const r2 = v => money(Math.round(v * 100) / 100);
  ui.innerHTML = '';
  if (!S.story.first) await story('first');
  if (w && w.rival && !S.story.rival) await story('rival');
  if (w && w.lost) await story('lost');
  if (w && w.nan && !S.story.nanLoan) await story('nanLoan');
  const html = `<h2>Day ${o.day} done</h2>
    <div class="stats"><div><b>${d.sold}</b><span>pies sold</span></div><div><b>${d.missed}</b><span>walked off</span></div><div><b>${d.orders}</b><span>big orders</span></div></div>
    <table class="sums">
      <tr><td>Pies</td><td>${r2(d.takings)}</td></tr>
      <tr><td>Tips</td><td>${r2(d.tips)}</td></tr>
      ${d.teas ? `<tr><td>Teas</td><td>${r2(d.teas)}</td></tr>` : ''}
      <tr><td>Ingredients</td><td>\u2212${r2(d.spent)}</td></tr>
      <tr class="tot"><td>Made today</td><td class="${o.profit < 0 ? 'neg' : ''}">${r2(o.profit)}</td></tr>
    </table>
    ${o.lines.map(l => `<p class="small">${esc(l)}</p>`).join('')}
    ${o.level ? `<p class="lvl">\u2b50 Level ${S.level}! +${o.level} skill point${o.level > 1 ? 's' : ''}</p>` : ''}
    ${w ? `<div class="week"><b>End of the week</b>
      ${w.bill ? `<p>${esc(B.STAGES[S.stage + (w.lost ? 1 : 0)].billName)}: \u2212${money(w.bill)}</p>` : ''}${w.wages ? `<p>Wages: \u2212${money(w.wages)}</p>` : ''}
      ${w.lost ? `<p class="bad">You couldn\u2019t pay two weeks running. You\u2019ve lost ${esc(w.lost.toLowerCase())}.${w.left && w.left.length ? ' ' + esc(w.left.join(' and ')) + ' had to go.' : ''}</p>` : w.warned ? `<p class="bad">You\u2019re short. Pay next week or lose ${esc(B.STAGES[S.stage].name.toLowerCase())}.</p>` : ''}
      ${w.nan ? `<p>Nan slipped you \u00a320 for flour.</p>` : ''}
      ${w.rival ? `<div class="rival"><span class="por"></span><p><b>${esc(w.rival.t)}</b> ${esc(w.rival.fx)}</p></div>` : ''}</div>` : ''}
    <p class="small">Tomorrow: ${esc(B.dayName(S.day))}, ${esc(B.WEATHER[S.forecast].name.toLowerCase())}.</p>
    <button class="big" data-m="next">Next morning</button>`;
  const p = sheet(html, 'eve');
  const por = document.querySelector('.eve .rival .por'); if (por) por.appendChild(portrait('crane', 'smug'));
  await p;
  go('morning');
}

// ---------- menus ----------
function shopMenu(tab) {
  tab = tab || 'ups';
  const ups = Object.entries(B.UPGRADES).map(([id, u]) => {
    const own = S.ups[id], lock = u.stage > S.stage;
    return `<div class="it ${own ? 'own' : ''} ${lock ? 'lock' : ''}"><div><b>${esc(u.name)}</b><small>${esc(u.desc)}</small></div>${own ? '<i>\u2714</i>' : lock ? `<i>at the ${esc(B.STAGES[u.stage].id)}</i>` : `<button data-m="buyup" data-v="${id}" data-keep="1" ${S.money < u.cost ? 'disabled' : ''}>${money(u.cost)}</button>`}</div>`;
  }).join('');
  const pies = B.PIE_IDS.map(id => {
    const p = B.PIES[id], own = S.pies.includes(id), lock = p.stage > S.stage;
    return `<div class="it ${own ? 'own' : ''} ${lock ? 'lock' : ''}"><span class="pc" data-pie="${id}"></span><div><b>${esc(p.name)}</b><small>sells ${money(p.price)}${p.meat ? '' : p.sweet ? ', sweet' : ', no meat'}</small></div>${own ? '<i>\u2714</i>' : lock ? `<i>at the ${esc(B.STAGES[p.stage].id)}</i>` : `<button data-m="buypie" data-v="${id}" data-keep="1" ${S.money < p.buy ? 'disabled' : ''}>${money(p.buy)}</button>`}</div>`;
  }).join('');
  sheet(`<h2>Buy</h2><div class="pill money c">${money(S.money)}</div><div class="tabs"><button class="${tab === 'ups' ? 'on' : ''}" data-m="tab" data-v="ups" data-keep="1">Kit</button><button class="${tab === 'pies' ? 'on' : ''}" data-m="tab" data-v="pies" data-keep="1">Nan\u2019s recipes</button></div>
    <div class="list">${tab === 'ups' ? ups : pies}</div><button class="big" data-m="close">Done</button>`).then(r => {
    if (r.a === 'tab') return shopMenu(r.v);
    if (r.a === 'buyup') { if (B.buyUp(S, r.v)) { sfx.coin(); diary('Bought ' + B.UPGRADES[r.v].name.toLowerCase() + '.', true); save(); if (r.v === 'van') { closeSheet(); return story('van').then(() => go('morning')); } } return shopMenu('ups'); }
    if (r.a === 'buypie') { if (B.buyPie(S, r.v)) { sfx.coin(); diary('Nan taught you her ' + B.PIES[r.v].name.toLowerCase() + ' recipe.', true); save(); } return shopMenu('pies'); }
    go('morning');
  });
  document.querySelectorAll('.sheet [data-pie]').forEach(el => el.appendChild(pieCanvas(el.dataset.pie, 34)));
}
function skillsMenu() {
  sheet(`<h2>Skills</h2><p class="small">${S.sp ? `${S.sp} point${S.sp > 1 ? 's' : ''} to spend. You get one every level.` : 'You get a point every level.'}</p>
    <div class="list">${Object.entries(B.SKILLS).map(([id, s]) => `<div class="it"><div><b>${esc(s.name)} <span class="pips">${'\u25cf'.repeat(S.skills[id])}${'\u25cb'.repeat(B.SKILL_MAX - S.skills[id])}</span></b><small>${esc(s.desc)}</small></div>${S.sp && S.skills[id] < B.SKILL_MAX ? `<button data-m="train" data-v="${id}" data-keep="1">+1</button>` : ''}</div>`).join('')}</div>
    <p class="small">Luck now: ${Math.round(B.goodChance(S) * 100)}% of what happens while you\u2019re away is good.</p>
    <button class="big" data-m="close">Done</button>`).then(r => { if (r.a === 'train') { B.train(S, r.v); sfx.up(); save(); return skillsMenu(); } go('morning'); });
}
function staffMenu() {
  const cap = B.STAGES[S.stage].staff;
  if (!S.hire) S.hire = B.candidates(S, rnd);
  const tr = w => w.traits.map(t => `<span class="tr ${['clumsy', 'sticky', 'sickly', 'lazy'].includes(t) ? 'b' : 'g'}">${esc(B.TRAITS[t].name)}</span>`).join('');
  sheet(`<h2>Staff</h2><p class="small">Room for ${cap}. Wages come out every Sunday. Staff keep selling while you\u2019re away, up to four hours.</p>
    <div class="list">${S.staff.length ? S.staff.map(w => `<div class="it"><div><b>${esc(w.name)}</b> ${tr(w)}<small>${money(w.wage)} a week${w.sick ? ' \u00b7 off sick' : ''}</small></div><button class="ghost" data-m="fire" data-v="${w.id}" data-keep="1">Let go</button></div>`).join('') : '<p class="small">Nobody yet.</p>'}</div>
    <h3>Looking for work</h3>
    <div class="list">${S.hire.map(w => `<div class="it"><div><b>${esc(w.name)}</b> ${tr(w)}<small>${money(w.wage)} a week</small></div>${S.staff.length < cap ? `<button data-m="hire" data-v="${w.id}" data-keep="1">Hire</button>` : ''}</div>`).join('')}</div>
    <p class="small">More people come looking each day. Nous finds better ones.</p>
    <button class="big" data-m="close">Done</button>`).then(r => {
    if (r.a === 'hire') { const w = S.hire.find(x => x.id === r.v); S.staff.push(w); S.hire = S.hire.filter(x => x !== w); diary('Took on ' + w.name + '.', true); save(); sfx.coin(); return staffMenu(); }
    if (r.a === 'fire') { const w = S.staff.find(x => x.id === r.v); S.staff = S.staff.filter(x => x !== w); diary('Let ' + w.name + ' go.', false); save(); return staffMenu(); }
    go('morning');
  });
}
function diaryMenu() {
  sheet(`<h2>Diary</h2><div class="diary">${S.diary.map(e => `<p class="${e.good ? 'g' : 'b'}"><i>Day ${e.d}</i> ${esc(e.t)}</p>`).join('') || '<p>Nothing yet.</p>'}</div>
    <p class="small">All time: ${S.sold} pies, ${money(Math.round(S.total))} taken. Best day ${money(Math.round(S.best))}.</p><button class="big" data-m="close">Close</button>`).then(() => go('morning'));
}
function settingsMenu() {
  sheet(`<h2>Settings</h2><button class="wide" data-m="sound">${S.sound ? '\ud83d\udd0a Sound on' : '\ud83d\udd07 Sound off'}</button><button class="wide" data-m="name">Change your name</button><button class="wide ghost" data-m="reset">Start again</button><button class="big" data-m="close">Done</button>`).then(async r => {
    if (r.a === 'sound') { S.sound = !S.sound; save(); return settingsMenu(); }
    if (r.a === 'name') { const q = await sheet(`<h2>Your name</h2><input class="field" maxlength="16" value="${esc(S.name)}"><button class="big" data-m="ok">Save</button>`); if (q.text.trim()) S.name = q.text.trim(); save(); return go('morning'); }
    if (r.a === 'reset') { const q = await sheet(`<h2>Start again?</h2><p>Everything goes: the money, the shop, the skills.</p><button class="wide" data-m="no">Keep going</button><button class="wide ghost" data-m="yes">Wipe it and start again</button>`); if (q.a === 'yes') { localStorage.removeItem(KEY); S = null; return go('title'); } }
    go('morning');
  });
}
async function moveUp() {
  if (!B.moveUp(S)) return;
  sfx.up(); diary('Moved up: ' + B.STAGES[S.stage].name.toLowerCase() + '.', true); save();
  closeSheet(); resize();
  await story(S.stage === 1 ? 'stall' : 'shop');
  go('morning');
}

// while you were away
async function awayCheck() {
  if (!S || S.inDay) return;
  const hours = (Date.now() - (S.lastSeen || Date.now())) / 3600000;
  if (hours < 1) return;
  const o = B.away(S, Math.min(48, hours), rnd);
  S.lastSeen = Date.now();
  if (!o.events.length && !o.sold) { save(); return; }
  o.events.forEach(e => diary(e.t, e.good));
  if (o.sold) diary('Staff sold ' + o.sold + ' pies while you were out.', true);
  save();
  const h = Math.round(hours);
  await sheet(`<h2>While you were away</h2><p class="small">${h > 47 ? 'Two days and more' : h + ' hour' + (h === 1 ? '' : 's')}. Luck: ${Math.round(B.goodChance(S) * 100)}% good.</p>
    ${o.sold ? `<p class="g">\ud83e\uddd1\u200d\ud83c\udf73 Your staff kept going and sold ${o.sold} pies: +${money(Math.round(o.took * 100) / 100)}</p>` : ''}
    <div class="diary">${o.events.map(e => `<p class="${e.good ? 'g' : 'b'}">${e.good ? '\ud83c\udf40' : '\u26c8\ufe0f'} ${esc(e.t)}</p>`).join('')}</div>
    <button class="big" data-m="ok">Right then</button>`);
  if (view.name === 'morning') go('morning');
}

// ---------- taps ----------
ui.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a;
  if (a === 'new') return newGame();
  if (a === 'continue') { go(S.inDay ? 'morning' : 'morning'); return awayCheck(); }
  if (a === 'serve') return serve(b.dataset.v);
  sfx.tap();
  if (a === 'bk') { const id = b.dataset.v; S.bake[id] = Math.max(0, (S.bake[id] || 0) + +b.dataset.d); save(); return go('morning'); }
  if (a === 'fill') { fillOven(); save(); return go('morning'); }
  if (a === 'same') { if (S.lastBake) for (const id of S.pies) S.bake[id] = S.lastBake[id] || 0; save(); return go('morning'); }
  if (a === 'price') { S.price = +b.dataset.v; save(); return go('morning'); }
  if (a === 'open') return openUp();
  if (a === 'shop') return shopMenu();
  if (a === 'skills') return skillsMenu();
  if (a === 'staff') return staffMenu();
  if (a === 'diary') return diaryMenu();
  if (a === 'settings') return settingsMenu();
  if (a === 'move') return moveUp();
  if (a === 'pause') { paused = true; sheet(`<h2>Paused</h2><button class="big" data-m="go">Back to it</button><button class="wide ghost" data-m="shut">Shut up shop early</button>`).then(r => { paused = false; lastT = performance.now(); if (r.a === 'shut' && day) { day.t = day.P.len; day.q.forEach(c => { if (c.state !== 'leave') leave(c, true); }); } }); }
});
// fill the oven, split by what the weather favours, within what you can afford
function fillOven() {
  const P = B.params(S), cap = B.oven(S), ws = S.pies.reduce((a, id) => a + P.wants[id], 0);
  for (const id of S.pies) S.bake[id] = Math.max(0, Math.round(cap * P.wants[id] / ws) - (S.stock[id] || 0));
  let guard = 200;
  while (B.planCount(S) > cap && guard--) { const id = S.pies.reduce((a, b) => (S.bake[b] || 0) > (S.bake[a] || 0) ? b : a); S.bake[id]--; }
  while (B.planCost(S) > S.money && B.planCount(S) > 0 && guard--) { const id = S.pies.reduce((a, b) => (S.bake[b] || 0) > (S.bake[a] || 0) ? b : a); S.bake[id]--; }
}

// ---------- start ----------
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { if (view.name === 'day') paused = true; save(); }
  else { lastT = performance.now(); if (view.name === 'day' && paused && !document.querySelector('.sheet-wrap')) { paused = false; } if (view.name === 'morning') awayCheck(); }
});
addEventListener('resize', () => { resize(); if (view.name === 'morning') go('morning'); });
load();
// a day that was cut off (the page closed mid-day) ends with what it had
if (S && S.inDay) { const o = B.endDay(S, rnd); lastOut = o; save(); }
resize();
go('title');
requestAnimationFrame(frame);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__bar = { get S() { return S; }, get day() { return day; }, get view() { return view; }, go, serve, endOfDay, awayCheck, save, B };
})();
