// Barrow to Mayor: the screen. Steer the lad with a thumb, everything else happens underfoot.
(function () {
'use strict';
const B = window.B;
const KEY = 'barrow.v2';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const money = B.money;
const rnd = Math.random;
const pick = a => a[Math.floor(rnd() * a.length)];
let S = null;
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
  frankie: { skin: '#eebf95', hair: '#b4472a', style: 'short', coat: '#5a7f9f', legs: '#2b3550', hat: 'none', glasses: 1, h: 66 },
  asha: { skin: '#a8693f', hair: '#1e1e1e', style: 'long', coat: '#2e7d5a', legs: '#2a1e3a', hat: 'none', scarf: '#c9a227', h: 64 },
  okafor: { skin: '#5a3620', hair: '#d4d4d4', style: 'bald', coat: '#f5efe2', legs: '#3b3b3b', hat: 'none', glasses: 1, h: 66 },
  holt: { skin: '#f1cfb2', hair: '#e3c27a', style: 'bun', coat: '#4b2a6b', legs: '#2a1e3a', hat: 'none', h: 70 },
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
  x.fillStyle = { nan: '#f6e1ea', crane: '#e6dcf2', mayor: '#dfe7f2', mo: '#f6efcf', lad: '#e3f1e6', frankie: '#e2ecf4', asha: '#e1f2e8', okafor: '#f3ece0', holt: '#ece0f4' }[who] || '#eee'; x.beginPath(); x.arc(48, 48, 48, 0, 7); x.fill();
  x.save(); x.beginPath(); x.arc(48, 48, 46, 0, 7); x.clip();
  drawPerson(x, 48, 150, Object.assign({}, LOOKS[who], { h: 150 }), { front: 1, mood });
  x.restore();
  return c;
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

// ---------- save ----------
function load() {
  try { S = JSON.parse(localStorage.getItem(KEY)); } catch (e) { S = null; }
  if (!S || !(S.v >= 2)) S = null;
  if (S) S = B.fix(Object.assign(B.newSave(), S));
}
function save() { if (!S) return; S.lastSeen = Date.now(); try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
const shopName = () => S.name ? S.name + '\u2019s Pies' : 'Hot Pies';
function diary(t, good) { S.diary.unshift({ d: S.day, t, good }); S.diary = S.diary.slice(0, 50); }

// ---------- canvas and camera ----------
const cv = $('#cv'), g = cv.getContext('2d'), ui = $('#ui');
let cw = 0, ch = 0, dpr = 1, k = 1;
const cam = [210, 1200];
function resize() {
  dpr = Math.min(2, devicePixelRatio || 1); cw = innerWidth; ch = innerHeight;
  cv.width = cw * dpr; cv.height = ch * dpr; cv.style.width = cw + 'px'; cv.style.height = ch + 'px';
  k = Math.min(cw / 380, ch / 560);
}
const rr = (x, y, w, h, r) => { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); };

// ---------- art: goods ----------
const PIE_COL = { steak: ['#c97a3a', '#8a4a22'], cheese: ['#e6b060', '#f6d870'], chicken: ['#e0a050', '#f0d0a0'], apple: ['#e3b26a', '#8bc04a'], potato: ['#b0703a', '#6a3a1a'] };
function item(k, x, y, z) {
  g.save(); g.translate(x, y); if (z) g.scale(z, z);
  if (B.PIES[k]) {
    const [crust, mark] = PIE_COL[k];
    g.fillStyle = '#9a9ea8'; g.beginPath(); g.ellipse(0, 2, 8.5, 3.8, 0, 0, 7); g.fill();
    g.fillStyle = crust; g.beginPath(); g.ellipse(0, 0, 7.5, 3.6, 0, 0, 7); g.fill();
    g.strokeStyle = 'rgba(60,30,10,.55)'; g.lineWidth = 0.8; g.beginPath(); g.ellipse(0, 0, 7.5, 3.6, 0, 0, 7); g.stroke();
    g.fillStyle = mark;
    if (k === 'apple') { g.fillRect(-4, -1.5, 8, 3); g.strokeStyle = crust; g.lineWidth = 1.2; for (const a of [-3, 0, 3]) { g.beginPath(); g.moveTo(a, -2); g.lineTo(a, 2); g.stroke(); } }
    else if (k === 'cheese') { g.beginPath(); g.ellipse(-3, 1, 1.6, 1.2, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(3, -0.5, 1.2, 1, 0, 0, 7); g.fill(); }
    else { g.strokeStyle = mark; g.lineWidth = 1; for (const a of [-3, 0, 3]) { g.beginPath(); g.moveTo(a - 1, -1.5); g.lineTo(a + 1, 1.5); g.stroke(); } }
    if (k === 'potato') { g.strokeStyle = mark; g.beginPath(); g.moveTo(-2, 0); g.lineTo(2, 0); g.stroke(); }
    g.restore(); return;
  }
  switch (k) {
    case 'flour': g.fillStyle = '#efe4cc'; rr(-6, -7, 12, 14, 4); g.fill(); g.strokeStyle = '#b89a6a'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#c8a86a'; g.fillRect(-4, -8.5, 8, 2.5); g.fillStyle = '#a07a3a'; g.font = 'bold 7px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('F', 0, 1.5); break;
    case 'meat': g.fillStyle = '#c0444a'; g.beginPath(); g.ellipse(0, 0, 7, 5, -0.3, 0, 7); g.fill(); g.fillStyle = '#f2d8d0'; g.beginPath(); g.ellipse(-2.5, -1, 2.2, 1.6, 0, 0, 7); g.fill(); g.strokeStyle = '#f2d8d0'; g.lineWidth = 1.2; g.beginPath(); g.arc(1, 1, 3.5, 0.2, 2.2); g.stroke(); break;
    case 'dairy': g.fillStyle = '#f2c84a'; g.beginPath(); g.moveTo(-7, 4); g.lineTo(7, 4); g.lineTo(7, -2); g.lineTo(-7, -5); g.closePath(); g.fill(); g.fillStyle = '#d8a830'; for (const [a, b] of [[-3, 0], [2, 1.5], [4, -1]]) { g.beginPath(); g.arc(a, b, 1.2, 0, 7); g.fill(); } break;
    case 'poultry': g.fillStyle = '#e8b070'; g.beginPath(); g.ellipse(-1, 0, 6, 4.5, 0.4, 0, 7); g.fill(); g.fillStyle = '#f4ece0'; g.fillRect(3, -1, 5, 2); g.beginPath(); g.arc(8, -1.5, 1.6, 0, 7); g.arc(8, 1.5, 1.6, 0, 7); g.fill(); break;
    case 'apples': g.fillStyle = '#d8342a'; g.beginPath(); g.arc(-2, 1, 4.6, 0, 7); g.arc(2, 1, 4.6, 0, 7); g.fill(); g.fillStyle = '#5aa83a'; g.beginPath(); g.ellipse(2.5, -5, 2.6, 1.3, -0.4, 0, 7); g.fill(); g.fillStyle = '#5a3418'; g.fillRect(-0.7, -6, 1.4, 3.5); break;
    case 'spuds': g.fillStyle = '#c8a060'; g.beginPath(); g.ellipse(0, 0, 7, 4.8, 0.2, 0, 7); g.fill(); g.fillStyle = '#8a6a3a'; for (const [a, b] of [[-3, -1], [2, 1], [3, -2]]) { g.beginPath(); g.arc(a, b, 0.9, 0, 7); g.fill(); } break;
    case 'coin': g.fillStyle = '#b8860b'; g.beginPath(); g.ellipse(0, 1.5, 7, 3.5, 0, 0, 7); g.fill(); g.fillStyle = '#ffd34a'; g.beginPath(); g.ellipse(0, 0, 7, 3.5, 0, 0, 7); g.fill(); break;
    case 'note': g.fillStyle = '#5aa06a'; g.save(); g.rotate(-0.2); g.fillRect(-8, -4, 16, 8); g.fillStyle = '#8ad09a'; g.fillRect(-5, -2, 10, 4); g.restore(); break;
  }
  g.restore();
}
// pad icons, drawn small
function icon(kind, x, y, s) {
  g.save(); g.translate(x, y); g.scale(s, s); g.lineWidth = 1.6; g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round'; g.lineJoin = 'round';
  switch (kind) {
    case 'tray': g.strokeRect(-8, -2, 16, 6); item('steak', -3, -4, 0.6); item('cheese', 4, -5, 0.6); break;
    case 'board': g.strokeRect(-6, -8, 12, 10); g.beginPath(); g.moveTo(-4, 2); g.lineTo(-6, 8); g.moveTo(4, 2); g.lineTo(6, 8); g.stroke(); break;
    case 'bell': g.beginPath(); g.moveTo(-6, 4); g.quadraticCurveTo(-6, -8, 0, -8); g.quadraticCurveTo(6, -8, 6, 4); g.closePath(); g.fill(); g.beginPath(); g.arc(0, 6, 2, 0, 7); g.fill(); break;
    case 'umbrella': g.beginPath(); g.arc(0, 0, 8, Math.PI, 0); g.fill(); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, 8); g.arc(-2, 8, 2, 0, Math.PI); g.stroke(); break;
    case 'oven': g.strokeRect(-8, -7, 16, 14); g.fillStyle = '#ff9a3a'; g.fillRect(-5, -2, 10, 6); break;
    case 'meat': item('meat', 0, 0, 1.2); break;
    case 'chicken': item('chicken', 0, 0, 1.2); break;
    case 'apple': item('apple', 0, 0, 1.2); break;
    case 'potato': item('potato', 0, 0, 1.2); break;
    case 'crate': g.strokeRect(-7, -6, 14, 12); g.beginPath(); g.moveTo(-7, -6); g.lineTo(7, 6); g.stroke(); break;
    case 'hand': g.beginPath(); g.arc(0, -4, 4, 0, 7); g.fill(); g.beginPath(); g.moveTo(-7, 8); g.quadraticCurveTo(0, -2, 7, 8); g.fill(); break;
    case 'stall': g.fillRect(-9, -8, 18, 4); g.strokeRect(-8, -4, 16, 12); g.beginPath(); g.moveTo(-8, 2); g.lineTo(8, 2); g.stroke(); break;
    case 'shop': g.beginPath(); g.moveTo(-9, -2); g.lineTo(0, -9); g.lineTo(9, -2); g.stroke(); g.strokeRect(-7, -2, 14, 10); g.fillRect(-2, 2, 4, 6); break;
    case 'civic': g.beginPath(); g.arc(0, 0, 7, 0, 7); g.stroke(); g.font = 'bold 10px Georgia'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('\u2605', 0, 1); break;
    case 'cup': g.strokeRect(-6, -4, 10, 9); g.beginPath(); g.arc(5, 0, 3, -1.5, 1.5); g.stroke(); break;
    case 'coin': item('coin', 0, 0, 1.3); break;
    case 'van': g.fillRect(-9, -5, 13, 9); g.fillRect(4, -2, 5, 6); g.fillStyle = '#333'; g.beginPath(); g.arc(-5, 5, 2.5, 0, 7); g.arc(5, 5, 2.5, 0, 7); g.fill(); break;
  }
  g.restore();
}
// a top-down person: feet at x,y, stack on their back
const L_SKIN = ['#f6d3b3', '#eebf95', '#d79a6b', '#a8693f', '#7a4a2a'], L_HAIR = ['#2b1d14', '#5a3a1e', '#8a5a2b', '#c98a3a', '#e3c27a', '#9b9b9b', '#d4d4d4'], L_COAT = ['#3f5f8f', '#8f3f3f', '#3f7f5f', '#6f4f8f', '#8f7f3f', '#2f2f3f', '#b05a2a', '#5a7f9f', '#9f5f7f'];
const lookOf = n => ({ skin: L_SKIN[n % 5], hair: L_HAIR[(n >> 3) % 7], coat: L_COAT[(n >> 6) % 9], hat: (n >> 10) % 5 === 0 ? '#c0392b' : (n >> 10) % 5 === 1 ? '#5a4a3a' : null, h: 1 + ((n >> 13) % 5) * 0.04 });
const LAD = { skin: '#f0c8a0', hair: '#6a3f1e', coat: '#3f6f4f', apron: 1, hat: '#5a4a3a', flat: 1, h: 1.05 };
function person(x, y, L, face, walk, t, stack, o) {
  o = o || {};
  const bob = walk ? Math.abs(Math.sin(t * 12)) * 1.5 : 0, lg = walk ? Math.sin(t * 12) * 3 : 0, s = L.h || 1;
  g.save(); g.translate(x, y); g.scale(s, s);
  g.fillStyle = 'rgba(0,0,0,.22)'; g.beginPath(); g.ellipse(0, 0, 8, 3, 0, 0, 7); g.fill();
  g.strokeStyle = '#2f2a38'; g.lineWidth = 3.2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-2.5, -9); g.lineTo(-2.5 + lg, -1); g.moveTo(2.5, -9); g.lineTo(2.5 - lg, -1); g.stroke();
  g.translate(0, -bob);
  g.fillStyle = L.vest ? '#d8f23a' : L.coat; rr(-6.5, -22, 13, 14, 4); g.fill();
  if (L.apron) { g.fillStyle = '#f5efe2'; rr(-4.5, -19, 9, 11, 2); g.fill(); }
  if (L.chain) { g.strokeStyle = '#e3c13a'; g.lineWidth = 1.5; g.beginPath(); g.arc(0, -21, 4.5, 0.3, Math.PI - 0.3); g.stroke(); }
  g.fillStyle = L.skin; g.beginPath(); g.arc(0, -28, 6, 0, 7); g.fill();
  g.fillStyle = L.hair; g.beginPath(); g.arc(0, -30, 6.2, Math.PI * 1.05, Math.PI * 1.95); g.fill(); g.fillRect(face < 0 ? 2 : -6, -31, 4, 5);
  g.fillStyle = '#2a1a10'; g.fillRect(face < 0 ? -3.5 : 1.5, -29, 1.6, 1.6);
  if (o.mood === 'cross') { g.strokeStyle = '#2a1a10'; g.lineWidth = 1; g.beginPath(); g.moveTo(-3, -25); g.lineTo(1, -25.5); g.stroke(); }
  if (L.hat) { g.fillStyle = L.hat; if (L.flat) { g.beginPath(); g.ellipse(0, -33, 7.5, 3, 0, Math.PI, 0); g.fill(); g.fillRect(face < 0 ? -9 : 1, -33.5, 8, 2); } else { g.beginPath(); g.arc(0, -31, 6.4, Math.PI, 0); g.fill(); } }
  if (o.sick) { g.font = '10px system-ui'; g.textAlign = 'center'; g.fillText('\ud83e\udd27', 9, -34); }
  if (stack && stack.length) {
    const n = stack.length, step = n > 12 ? 5.5 : 7.5;
    for (let i = 0; i < n; i++) item(stack[i], Math.sin(t * 6 + i * 0.6) * (walk ? 0.7 : 0.15) * i * 0.18, -40 - i * step, 0.85);
  }
  g.restore();
}

// ---------- the town ----------
const TREES = [[20, 960], [400, 960], [20, 490], [400, 500]];
function drawGround(t) {
  const Z = B.ZONES;
  // Clock Square: cobbles
  g.fillStyle = '#b9b2a6'; g.fillRect(0, Z[0].y0, B.WW, Z[0].y1 - Z[0].y0);
  g.strokeStyle = 'rgba(0,0,0,.06)'; g.lineWidth = 1;
  for (let y = Z[0].y0; y < Z[0].y1; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(B.WW, y); g.stroke(); for (let x = (y / 16 % 2) * 12; x < B.WW; x += 24) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 16); g.stroke(); } }
  // the market: flagstones under a hall roof edge
  g.fillStyle = '#c8bca4'; g.fillRect(0, Z[1].y0, B.WW, Z[1].y1 - Z[1].y0);
  g.strokeStyle = 'rgba(0,0,0,.07)'; for (let y = Z[1].y0; y < Z[1].y1; y += 40) { g.beginPath(); g.moveTo(0, y); g.lineTo(B.WW, y); g.stroke(); } for (let x = 0; x < B.WW; x += 40) { g.beginPath(); g.moveTo(x, Z[1].y0); g.lineTo(x, Z[1].y1); g.stroke(); }
  // high street: shop floor tiles in front, pavement and road at the top
  g.fillStyle = '#e8dcc0'; g.fillRect(0, 60, B.WW, Z[2].y1 - 60);
  g.fillStyle = '#d8c8a4'; for (let y = 60; y < Z[2].y1; y += 30) for (let x = ((y - 60) / 30 % 2) * 30; x < B.WW; x += 60) g.fillRect(x, y, 30, 30);
  g.fillStyle = '#5a5a60'; g.fillRect(0, 0, B.WW, 60); g.fillStyle = '#e8e2d0'; for (let x = 10; x < B.WW; x += 50) g.fillRect(x, 28, 26, 4);
  // walls between zones
  g.fillStyle = '#7a4a2a'; g.fillRect(0, Z[0].y0 - 6, B.WW, 10); g.fillRect(0, Z[1].y0 - 6, B.WW, 10);
  g.fillStyle = '#c8bca4'; g.fillRect(170, Z[0].y0 - 6, 80, 10); g.fillStyle = '#e8dcc0'; g.fillRect(170, Z[1].y0 - 6, 80, 10);
}
function drawDecor(t) {
  // Clock Square: the clock, Crustco, Nan's front door
  const cx = 360, cy = 1000;
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(cx, cy + 8, 26, 8, 0, 0, 7); g.fill();
  g.fillStyle = '#8a4a32'; g.fillRect(cx - 14, cy - 60, 28, 66); g.fillStyle = '#6a3424'; g.beginPath(); g.moveTo(cx - 18, cy - 60); g.lineTo(cx, cy - 82); g.lineTo(cx + 18, cy - 60); g.fill();
  g.fillStyle = '#f5f0e0'; g.beginPath(); g.arc(cx, cy - 42, 10, 0, 7); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 1.5; g.stroke();
  const h = B.hour(S); g.beginPath(); g.moveTo(cx, cy - 42); g.lineTo(cx + Math.sin(h / 12 * 6.283) * 5, cy - 42 - Math.cos(h / 12 * 6.283) * 5); g.moveTo(cx, cy - 42); g.lineTo(cx + Math.sin(h * 6.283) * 8, cy - 42 - Math.cos(h * 6.283) * 8); g.stroke();
  // Crustco across the square
  g.fillStyle = '#5b2a86'; g.fillRect(4, 1380, 44, 56); g.fillStyle = '#ffd84d'; g.fillRect(4, 1380, 44, 10); g.fillStyle = '#5b2a86'; g.font = 'bold 7px system-ui'; g.textAlign = 'center'; g.fillText('CRUSTCO', 26, 1388);
  // Nan's door by the oven
  g.fillStyle = '#9a5a3a'; g.fillRect(390, 1200, 30, 40); g.fillStyle = '#2e5c4a'; g.fillRect(398, 1214, 14, 26);
  // market hall pillars and other stalls
  for (const [x, y, c] of [[40, 520, '#c0392b'], [380, 520, '#2e86c1'], [40, 950 - 60, null]]) if (c) { g.fillStyle = '#7a5a3a'; g.fillRect(x - 24, y - 2, 4, 30); g.fillRect(x + 20, y - 2, 4, 30); g.fillStyle = c; g.fillRect(x - 28, y - 10, 56, 12); g.fillStyle = '#fff'; for (let i = 0; i < 56; i += 14) g.fillRect(x - 28 + i, y - 10, 7, 12); g.fillStyle = '#9a7a52'; g.fillRect(x - 26, y + 18, 52, 10); }
  if (S.stage < 1) hoarding(B.ZONES[1], 'Kettlewick Market', 'Take a market pitch to open it');
  if (S.stage < 2) hoarding(B.ZONES[2], 'The old cobbler\u2019s', 'Lease it to open the shop');
  if (S.street) { van(B.VAN_HOME[0], B.VAN_HOME[1] + 6); label('Drive to the high street', B.VAN_HOME[0], B.VAN_HOME[1] + 32, '#fff', 8); }
  // Cobbler's Lane: Crustco's flagship opposite
  g.fillStyle = '#5b2a86'; g.fillRect(300, 0, 110, 20); g.fillStyle = '#ffd84d'; g.font = 'bold 9px system-ui'; g.textAlign = 'center'; g.fillText('CRUSTCO', 355, 14);
}
function hoarding(Z, title, sub) {
  g.fillStyle = 'rgba(70,50,40,.88)'; g.fillRect(0, Z.y0, B.WW, Z.y1 - Z.y0);
  g.strokeStyle = 'rgba(255,255,255,.08)'; g.lineWidth = 6; for (let x = -Z.y1; x < B.WW; x += 40) { g.beginPath(); g.moveTo(x, Z.y1); g.lineTo(x + (Z.y1 - Z.y0), Z.y0); g.stroke(); }
  g.fillStyle = '#f2e6c8'; g.font = 'bold 22px Georgia,serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(title, B.WW / 2, Z.y1 - 70);
  g.font = '13px system-ui,sans-serif'; g.fillStyle = 'rgba(242,230,200,.8)'; g.fillText(sub, B.WW / 2, Z.y1 - 46); g.textBaseline = 'alphabetic';
}
function drawCounter(t) {
  for (let z = 0; z <= S.stage; z++) drawSite(z, t);
  drawTin();
}
// standing on something that spends: a ring fills before the money moves
function drawDwell() {
  const d = S.dwell; if (!d || d.t >= d.need) return;
  const f = Math.min(1, d.t / d.need), r = 26;
  g.lineWidth = 5; g.strokeStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.arc(d.x, d.y, r, 0, 7); g.stroke();
  g.strokeStyle = '#ffd34a'; g.lineCap = 'round'; g.beginPath(); g.arc(d.x, d.y, r, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); g.stroke(); g.lineCap = 'butt';
}
// the bills tin: a money box on a little stand, with what's in it against what's due
function drawTin(x, y) {
  if (x == null) [x, y] = B.TINS[S.stage];
  const due = B.due(S), st = billState(), col = st === 'ok' ? '#9fe3b0' : st === 'bad' ? '#ff9a8a' : '#ffe08a';
  ring(x, y, 20, st === 'ok' ? 'rgba(159,227,176,.7)' : 'rgba(255,224,138,.6)');
  g.fillStyle = 'rgba(0,0,0,.2)'; g.beginPath(); g.ellipse(x, y + 6, 14, 5, 0, 0, 7); g.fill();
  g.fillStyle = '#3a6a8a'; rr(x - 11, y - 14, 22, 18, 4); g.fill(); g.fillStyle = '#2a4a62'; g.fillRect(x - 6, y - 12, 12, 2.5);
  g.fillStyle = '#f2e6c8'; g.font = 'bold 7px system-ui'; g.textAlign = 'center'; g.fillText('BILLS', x, y - 1);
  const fill = due ? Math.min(1, S.pot / due) : 1;
  g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - 14, y + 8, 28, 4); g.fillStyle = col; g.fillRect(x - 14, y + 8, 28 * fill, 4);
  label(money(S.pot) + ' / ' + money(due), x, y + 20, col, 8);
}
// one place: its counter, its shelves, its cash pile. Old places stay shut unless someone's minding them.
function drawSite(z, t) {
  const C = B.COUNTERS[z], x0 = C.x - C.w / 2, T = S.sites[z], open = B.siteOpen(S, z);
  if (z === 0) drawBarrow(x0, C.y, C.w, open, t);
  else if (z === 1) drawStall(x0, C.y, C.w, open);
  else { g.fillStyle = 'rgba(0,0,0,.2)'; rr(x0 + 3, C.y - C.h / 2 + 6, C.w, C.h, 6); g.fill(); g.fillStyle = '#7a4a2a'; rr(x0, C.y - C.h / 2, C.w, C.h, 6); g.fill(); g.fillStyle = 'rgba(220,240,255,.6)'; rr(x0 + 6, C.y - C.h / 2 + 4, C.w - 12, 12, 3); g.fill();
    g.fillStyle = '#7a2a1a'; rr(C.x - 70, C.y + C.h / 2 - 6, 140, 18, 4); g.fill(); g.fillStyle = '#f2e6c8'; g.font = 'bold 12px Georgia,serif'; g.textAlign = 'center'; g.fillText(shopName(), C.x, C.y + C.h / 2 + 7);
    if (S.built.cafe) for (const [x, y] of [[60, 120], [360, 120]]) { g.fillStyle = '#9a6a3a'; g.beginPath(); g.arc(x, y, 12, 0, 7); g.fill(); } }
  if (!open) return;
  // shelves: one slot per pie kind, n/cap
  // a name tag over each, the count under it: amber when low, red and pulsing when it's out and someone's waiting for it
  const kinds = B.siteKinds(S, z), cap = B.shelfCap(S, z), sw = Math.min(38, (C.w - 6) / kinds.length);
  const wanted = new Set(T.cust.filter(c => !c.out).map(c => c.k));
  kinds.forEach((kk, i) => {
    const sx = C.x - (kinds.length - 1) * sw / 2 + i * sw, n = T.shelf[kk] || 0, low = n <= Math.floor(cap / 3);
    for (let j = 0; j < Math.min(n, 4); j++) item(kk, sx, C.y - 4 - j * 3, 0.75);
    if (!n && wanted.has(kk)) { g.strokeStyle = `rgba(255,90,70,${0.5 + 0.5 * Math.sin(t * 8)})`; g.lineWidth = 2.5; rr(sx - sw / 2 + 2, C.y - 46, sw - 4, 34, 6); g.stroke(); }
    tag(kk, sx, C.y - 36, 6.5);
    g.font = 'bold 9px system-ui'; g.textAlign = 'center'; g.fillStyle = !n ? '#ff8a78' : low ? '#ffcf5a' : '#fff'; g.strokeStyle = 'rgba(0,0,0,.7)'; g.lineWidth = 3; g.strokeText(n + '/' + cap, sx, C.y - 20); g.fillText(n + '/' + cap, sx, C.y - 20);
  });
  // drop zone and the cash pile
  ring(C.drop[0], C.drop[1], C.drop[2], 'rgba(255,255,255,.35)');
  const pile = T.pile;
  g.fillStyle = 'rgba(0,0,0,.18)'; g.beginPath(); g.ellipse(C.cash[0], C.cash[1] + 4, 20, 7, 0, 0, 7); g.fill();
  const notes = Math.min(14, Math.ceil(pile / 4));
  for (let i = 0; i < notes; i++) item(i % 3 === 2 ? 'coin' : 'note', C.cash[0] - 8 + (i * 7) % 18, C.cash[1] - Math.floor(i / 3) * 3, 0.9);
  if (pile > 0) label(money(pile), C.cash[0], C.cash[1] - 20, '#ffe08a');
  // the float an old place buys its ingredients with
  if (z !== S.stage) label('Float ' + money(T.float) + ' of ' + money(T.target), C.x, C.y + C.h / 2 + 22, T.float < 3 ? '#ffb0a0' : '#cfe', 8);
}
function drawBarrow(x0, y, w, open, t) {
  if (S.built.umbrella && S.stage === 0) { g.fillStyle = 'rgba(0,0,0,.15)'; g.beginPath(); g.ellipse(x0 + w / 2 + 6, y + 10, w * 0.6, 18, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,.2)'; rr(x0 + 4, y - 10, w, 30, 5); g.fill();
  g.fillStyle = '#2e6b4a'; rr(x0, y - 16, w, 30, 5); g.fill(); g.fillStyle = '#3f8a60'; rr(x0, y - 16, w, 8, 4); g.fill();
  g.fillStyle = '#3b2416'; g.beginPath(); g.arc(x0 + 10, y + 16, 8, 0, 7); g.arc(x0 + w - 10, y + 16, 8, 0, 7); g.fill(); g.fillStyle = '#9a7a52'; g.beginPath(); g.arc(x0 + 10, y + 16, 3, 0, 7); g.arc(x0 + w - 10, y + 16, 3, 0, 7); g.fill();
  g.strokeStyle = '#6b4424'; g.lineWidth = 4; g.beginPath(); g.moveTo(x0, y); g.lineTo(x0 - 18, y + 8); g.stroke();
  if (S.built.umbrella && S.stage === 0) { g.fillStyle = '#c0392b'; g.beginPath(); g.ellipse(x0 + w / 2, y - 30, w * 0.62, 16, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; for (let i = -2; i <= 2; i += 2) { g.beginPath(); g.moveTo(x0 + w / 2, y - 30); g.lineTo(x0 + w / 2 + i * 14 - 5, y - 18); g.lineTo(x0 + w / 2 + i * 14 + 5, y - 18); g.fill(); } }
  g.fillStyle = '#f2e6c8'; rr(x0 + w / 2 - 40, y + 4, 80, 13, 3); g.fill(); g.fillStyle = '#7a2a1a'; g.font = 'bold 9px Georgia,serif'; g.textAlign = 'center'; g.fillText(S.stage === 0 ? shopName() : 'Nan\u2019s barrow', x0 + w / 2, y + 14);
  if (S.built.board && S.stage === 0) { g.fillStyle = '#2f3a2f'; g.fillRect(x0 + w + 8, y - 20, 18, 22); g.fillStyle = '#fff'; g.font = '5px system-ui'; g.fillText('HOT', x0 + w + 17, y - 11); g.fillText('PIES', x0 + w + 17, y - 4); }
}
function drawStall(x0, y, w, open) {
  g.fillStyle = 'rgba(0,0,0,.2)'; rr(x0 + 4, y - 10, w, 30, 4); g.fill();
  g.fillStyle = '#9a7a52'; rr(x0, y - 16, w, 30, 4); g.fill(); g.fillStyle = '#e9dcc0'; g.fillRect(x0, y - 16, w, 6);
  const aw = S.built.awning;
  g.fillStyle = aw ? '#2e7d5a' : '#7f8a95'; g.fillRect(x0 - 6, y - 52, w + 12, 16);
  if (aw) { g.fillStyle = '#f5efe2'; for (let x = x0 - 6; x < x0 + w + 6; x += 20) g.fillRect(x, y - 52, 10, 16); }
  g.fillStyle = '#6b4a2a'; g.fillRect(x0, y - 36, 4, 22); g.fillRect(x0 + w - 4, y - 36, 4, 22);
  g.fillStyle = '#f2e6c8'; rr(x0 + w / 2 - 50, y + 2, 100, 13, 3); g.fill(); g.fillStyle = '#7a2a1a'; g.font = 'bold 9px Georgia,serif'; g.textAlign = 'center'; g.fillText(S.stage === 1 ? shopName() : 'The market stall', x0 + w / 2, y + 12);
  if (!open) { g.fillStyle = 'rgba(80,80,90,.6)'; g.fillRect(x0, y - 16, w, 30); }
  if (S.built.sign && S.stage === 1) { g.fillStyle = '#c0392b'; g.fillRect(x0 + w + 6, y - 40, 30, 24); g.fillStyle = '#fff'; g.font = 'bold 7px system-ui'; g.fillText('HOT', x0 + w + 21, y - 30); g.fillText('PIES', x0 + w + 21, y - 21); }
}
function ring(x, y, r, col) { g.strokeStyle = col; g.lineWidth = 2; g.setLineDash([5, 5]); g.beginPath(); g.arc(x, y, r, 0, 7); g.stroke(); g.setLineDash([]); }
function label(t, x, y, col, size) { g.font = `bold ${size || 9}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.strokeStyle = 'rgba(0,0,0,.65)'; g.lineWidth = 3; g.strokeText(t, x, y); g.fillStyle = col || '#fff'; g.fillText(t, x, y); g.textBaseline = 'alphabetic'; }
function drawCrates(t) {
  for (const c of B.CRATES) {
    if (!B.crateOpen(S, c)) continue;
    const [x, y] = c.at, n = S.crates[c.id];
    g.fillStyle = 'rgba(0,0,0,.2)'; rr(x - 15, y - 8, 32, 22, 3); g.fill();
    g.fillStyle = '#a8743a'; rr(x - 17, y - 12, 34, 22, 3); g.fill(); g.fillStyle = '#7a4a22'; rr(x - 14, y - 9, 28, 16, 2); g.fill();
    for (let i = 0; i < Math.min(n, 6); i++) item(c.item, x - 9 + (i % 3) * 9, y - 1 - Math.floor(i / 3) * 5, 0.7);
    label(c.name, x, y - 22, '#fff', 8);
    label(money(Math.round(B.costOf(S, c.item) * 100) / 100), x, y + 18, '#ffe08a', 8);
    if (!n) label('empty', x, y, '#ffb0a0', 8);
  }
}
function drawOvens(t) {
  for (const o of B.OVENS) {
    if (!B.ovenOpen(S, o)) continue;
    const st = S.ovens[o.id], [x, y] = o.at;
    g.fillStyle = 'rgba(0,0,0,.2)'; rr(x - 30, y - 18, 64, 42, 10); g.fill();
    g.fillStyle = '#b0563a'; rr(x - 32, y - 24, 64, 40, 12); g.fill(); g.fillStyle = '#8a3e28'; for (let i = 0; i < 4; i++) g.fillRect(x - 30, y - 16 + i * 9, 60, 1.5);
    const on = st.t > 0; g.fillStyle = on ? `rgba(255,${150 + 50 * Math.sin(t * 8)},60,.95)` : '#3a2a22'; rr(x - 14, y - 6, 28, 16, 6); g.fill();
    if (on) { const f = st.t / B.bakeTime(S, o); g.fillStyle = 'rgba(0,0,0,.4)'; g.fillRect(x - 20, y + 18, 40, 4); g.fillStyle = '#ffd34a'; g.fillRect(x - 20, y + 18, 40 * f, 4); g.fillStyle = 'rgba(220,220,220,.4)'; g.beginPath(); g.arc(x + 8, y - 30 - (t * 20 % 14), 4, 0, 7); g.fill(); }
    label(o.name, x, y - 32, '#fff', 8);
    // in tray: flour and fillings waiting
    const [ix, iy] = o.in; g.fillStyle = '#5a3414'; rr(ix - 18, iy - 9, 36, 18, 3); g.fill();
    for (let i = 0; i < Math.min(st.flour, 4); i++) item('flour', ix - 11 + i * 4, iy, 0.55);
    for (let i = 0; i < Math.min(st.fill.length, 4); i++) item(st.fill[i], ix + 3 + i * 4, iy, 0.6);
    label('in ' + st.flour + '+' + st.fill.length, ix, iy + 16, st.flour && st.fill.length ? '#cfe' : '#ffcf9a', 7);
    const [ox2, oy2] = o.out; g.fillStyle = '#7a4a22'; rr(ox2 - 18, oy2 - 9, 36, 18, 3); g.fill();
    for (let i = 0; i < Math.min(st.out.length, 8); i++) item(st.out[i], ox2 - 11 + (i % 4) * 7, oy2 + 2 - Math.floor(i / 4) * 5, 0.6);
    label(st.out.length ? st.out.length + ' pies' : 'out', ox2, oy2 + 16, st.out.length ? '#ffe08a' : 'rgba(255,255,255,.6)', 7);
  }
  for (let i = 0; i <= S.stage; i++) { const [x, y] = B.BINS[i]; g.fillStyle = '#4a5a4a'; rr(x - 9, y - 10, 18, 20, 3); g.fill(); g.fillStyle = '#6a7a6a'; g.fillRect(x - 11, y - 12, 22, 4); label('bin', x, y + 16, 'rgba(255,255,255,.7)', 7); }
}
function drawPads(t) {
  for (const p of B.PADS) {
    if (!B.padShown(S, p)) continue;
    const [x, y] = p.at, lock = B.padLock(S, p), paid = S.paid[p.id] || 0, left = p.cost - paid, can = !lock && S.bank >= left;
    const big = p.kind === 'move' || p.kind === 'end';
    g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y + 4, 26, 11, 0, 0, 7); g.fill();
    g.fillStyle = lock ? '#5a5a60' : can ? (big ? '#2e9a5a' : '#2e7d5a') : '#46524a'; g.beginPath(); g.ellipse(x, y, 25, 11, 0, 0, 7); g.fill();
    if (can) { g.strokeStyle = `rgba(140,255,170,${0.5 + 0.4 * Math.sin(t * 5)})`; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, 28, 13, 0, 0, 7); g.stroke(); }
    if (paid > 0) { g.strokeStyle = '#ffd34a'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 25, 11, 0, -Math.PI / 2, -Math.PI / 2 + paid / p.cost * Math.PI * 2); g.stroke(); }
    icon(p.icon, x, y - 18, 0.9);
    label(lock ? '\ud83d\udd12 ' + lock : money(left), x, y + 1, lock ? '#ddd' : '#ffe08a', 9);
    label(p.name, x, y + 19, '#fff', 8);
  }
}
// ---------- the frame ----------
const fx = { floats: [], flies: [], drops: [] };
function float(t, x, y, col, size) { fx.floats.push({ t, x, y, col, a: 0, size: size || 13 }); }
let mv = [0, 0], joy = null, paused = false, lastT = performance.now(), saveT = 0, wkPending = null;
function render(dt, t) {
  if (S.where === 'street' && S.street) return renderStreet(dt, t);
  // camera: follow the lad, keep inside the open part of town
  const vw = cw / k, vh = ch / k, P = S.pos;
  cam[0] += (P[0] - cam[0]) * Math.min(1, dt * 5); cam[1] += (P[1] - 40 - cam[1]) * Math.min(1, dt * 5);
  const top = Math.max(0, B.ZONE_TOP[S.stage] - 150);
  const cx = vw >= B.WW ? B.WW / 2 : Math.max(vw / 2, Math.min(B.WW - vw / 2, cam[0]));
  const cy = Math.max(top + vh / 2 - 60, Math.min(B.WH - vh / 2 + 110, cam[1]));
  const ox = cw / 2 - cx * k, oy = ch / 2 - cy * k;
  view.ox = ox; view.oy = oy;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#2b2a33'; g.fillRect(0, 0, cw, ch);
  g.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
  drawGround(t); drawDecor(t); drawCrates(t); drawOvens(t); drawPads(t); drawCounter(t); drawDwell();
  // people, back to front
  const ppl = [];
  for (const T of S.sites) for (const c of T.cust) ppl.push([c.y, () => { person(c.x, c.y, lookOf(c.look), c.face || -1, c.walk, t, null, { mood: c.out === 'cross' ? 'cross' : '' }); if (!c.out) want(c, t); }]);
  for (const w of S.staff) ppl.push([w.y, () => { person(w.x, w.y, w.look || (w.look = lookOf(Math.floor(rnd() * 1e6))), w.face || 1, w.walk, t, w.stack, { sick: w.sick > 0 }); label(w.name, w.x, w.y + 8, '#cfe', 7); }]);
  ppl.push([P[1], () => person(P[0], P[1], LAD, S.face, !!(mv[0] || mv[1]), t, S.stack)]);
  ppl.sort((a, b) => a[0] - b[0]).forEach(p => p[1]());
  if (S.stack.length) label(S.stack.length + '/' + B.carry(S), P[0] + 16, P[1] - 8, S.stack.length >= B.carry(S) ? '#ffb0a0' : '#fff', 8);
  // money flying to the pile, coins to pads
  for (const f of fx.flies) { f.t += dt * 2.2; const q = Math.min(1, f.t); item(f.k || 'coin', f.x0 + (f.x1 - f.x0) * q, f.y0 + (f.y1 - f.y0) * q - Math.sin(q * Math.PI) * 30, 0.8); }
  fx.flies = fx.flies.filter(f => f.t < 1);
  for (const f of fx.floats) { f.a += dt; g.globalAlpha = Math.max(0, 1 - f.a / 1.3); label(f.t, f.x, f.y - f.a * 26, f.col, f.size); g.globalAlpha = 1; }
  fx.floats = fx.floats.filter(f => f.a < 1.3);
  guide(t);
  // weather, over everything in the square and the market
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  weather(dt);
  if (B.hour(S) > 16.5) { g.fillStyle = `rgba(40,30,80,${(B.hour(S) - 16.5) / 1.5 * 0.22})`; g.fillRect(0, 0, cw, ch); }
  drawJoy();
}
// each pie gets a name tag in its own colour, used on the shelves and in what people ask for
const PIE_TAG = { steak: ['Steak', '#8a3a22'], cheese: ['Cheese', '#b8860b'], chicken: ['Chicken', '#c8601a'], apple: ['Apple', '#3f8f3a'], potato: ['Potato', '#6a4aa0'] };
function tag(k, x, y, size, alpha) {
  const [name, col] = PIE_TAG[k]; g.font = `bold ${size}px system-ui,sans-serif`; const w = g.measureText(name).width + size;
  g.globalAlpha = alpha == null ? 1 : alpha; g.fillStyle = col; rr(x - w / 2, y - size * 0.75, w, size * 1.5, size * 0.6); g.fill();
  g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, x, y + 0.5); g.textBaseline = 'alphabetic'; g.globalAlpha = 1;
  return w;
}
function want(c, t) {
  // every other bubble sits higher so a queue's bubbles don't cover each other
  const x = c.x, y = c.y - 50 - ((c.slot || 0) % 2) * 20, f = Math.max(0, 1 - c.wait / c.pat);
  g.font = 'bold 8px system-ui,sans-serif'; const nw = g.measureText(PIE_TAG[c.k][0]).width + 8, w = nw + 22;
  g.fillStyle = c.order ? '#fff3c4' : '#fff'; rr(x - w / 2, y - 11, w, 20, 7); g.fill();
  g.beginPath(); g.moveTo(x - 3, y + 9); g.lineTo(x, y + 13); g.lineTo(x + 3, y + 9); g.fill();
  tag(c.k, x - w / 2 + 3 + nw / 2, y - 2, 8);
  g.font = 'bold 9px system-ui'; g.textAlign = 'center'; g.fillStyle = '#2a1a10'; g.fillText('\u00d7' + c.n, x + w / 2 - 9, y + 1);
  g.strokeStyle = f > 0.5 ? '#3fbf6a' : f > 0.25 ? '#f2b630' : '#e5533d'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(x - w / 2 + 2, y + 10); g.lineTo(x - w / 2 + 2 + (w - 4) * f, y + 10); g.stroke();
}
// the arrow: the tutorial, then the next thing worth doing
function guideTarget() {
  const C = B.COUNTERS[S.stage];
  if (S.intro < 6) return [[B.CRATES[0].at, B.CRATES[1].at][S.intro === 0 ? 0 : 1], null, B.OVENS[0].in, B.OVENS[0].out, C.drop, C.cash][S.intro] || null;
  if (B.daysToBills(S) <= 2 && B.tinShort(S) > 0 && S.bank >= 1) return B.TINS[S.stage];
  const mvp = B.PADS.find(p => p.kind === 'move' && B.padShown(S, p) && !B.padLock(S, p) && S.bank >= p.cost - (S.paid[p.id] || 0));
  if (mvp) return mvp.at;
  const p = B.PADS.filter(p => B.padShown(S, p) && !B.padLock(S, p) && p.kind !== 'move' && S.bank >= p.cost - (S.paid[p.id] || 0)).sort((a, b) => a.cost - b.cost)[0];
  return p && !S.stack.length ? p.at : null;
}
function guide(t) {
  let tg = guideTarget();
  if (S.intro === 1) tg = S.stack.includes('flour') ? B.CRATES[0].at : B.CRATES[1].at;
  if (!tg) return;
  const [x, y] = tg, b = Math.abs(Math.sin(t * 4)) * 8;
  g.fillStyle = '#ffd34a'; g.strokeStyle = '#7a4a10'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x, y - 30 - b); g.lineTo(x - 9, y - 46 - b); g.lineTo(x - 4, y - 46 - b); g.lineTo(x - 4, y - 58 - b); g.lineTo(x + 4, y - 58 - b); g.lineTo(x + 4, y - 46 - b); g.lineTo(x + 9, y - 46 - b); g.closePath(); g.fill(); g.stroke();
  // off screen: point from the lad
  const P = S.pos, dx = x - P[0], dy = y - P[1], d = Math.hypot(dx, dy);
  if (d > 220) { const ax = P[0] + dx / d * 40, ay = P[1] - 20 + dy / d * 40, a = Math.atan2(dy, dx); g.save(); g.translate(ax, ay); g.rotate(a); g.fillStyle = 'rgba(255,211,74,.9)'; g.beginPath(); g.moveTo(10, 0); g.lineTo(-6, -7); g.lineTo(-6, 7); g.closePath(); g.fill(); g.restore(); }
}
function weather(dt) {
  const w = S.forecast; if ((w !== 'rain' && w !== 'snow') || S.where !== 'street' && S.pos[1] < B.ZONES[1].y1 && S.stage >= 1 && S.pos[1] < 940) { fx.drops.length = 0; return; }
  while (fx.drops.length < (w === 'rain' ? 80 : 50)) fx.drops.push({ x: rnd() * cw, y: rnd() * ch, v: w === 'rain' ? 500 + rnd() * 200 : 40 + rnd() * 30, s: rnd() });
  g.strokeStyle = 'rgba(200,215,235,.5)'; g.fillStyle = 'rgba(255,255,255,.85)'; g.lineWidth = 1.2;
  for (const d of fx.drops) { d.y += d.v * dt; if (d.y > ch) { d.y = -10; d.x = rnd() * cw; } if (w === 'rain') { g.beginPath(); g.moveTo(d.x, d.y); g.lineTo(d.x - 2, d.y + 10); g.stroke(); } else { g.beginPath(); g.arc(d.x, d.y, 1.6 + d.s, 0, 7); g.fill(); } }
}
function drawJoy() {
  if (!joy) return;
  g.strokeStyle = 'rgba(255,255,255,.5)'; g.lineWidth = 3; g.beginPath(); g.arc(joy.x, joy.y, 46, 0, 7); g.stroke();
  g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.arc(joy.kx, joy.ky, 22, 0, 7); g.fill();
}


// ---------- the high street ----------
const UCOL = { pies: '#7a2a1a', bakery: '#b8742a', cafe: '#2e6b8a', butty: '#3f7f3a' };
const uSign = ty => ({ pies: shopName(), bakery: (S.name || 'Hot') + '\u2019s Bakery', cafe: 'Caf\u00e9 ' + (S.name || 'Hot'), butty: (S.name || 'Hot') + '\u2019s Butties' })[ty];
const walkers = [], cars = [];
function okaforFree(S) { const U = S.street.units.u3; U.owner = 'empty'; U.type = null; U.held = 1; U.price = Math.round(B.UNIT.u3.cost / 2); }
function streetCam(dt) {
  const vw = cw / k, vh = ch / k, P = S.street.pos;
  cam[0] += (P[0] - cam[0]) * Math.min(1, dt * 5); cam[1] += (P[1] - 40 - cam[1]) * Math.min(1, dt * 5);
  const cx = vw >= B.SW ? B.SW / 2 : Math.max(vw / 2, Math.min(B.SW - vw / 2, cam[0]));
  const cy = Math.max(230 + vh / 2 - 60, Math.min(B.SH - vh / 2 + 110, cam[1]));
  return [cw / 2 - cx * k, ch / 2 - cy * k];
}
function drawStreetGround(t) {
  // the Town Hall and its square
  g.fillStyle = '#3a3640'; g.fillRect(0, 0, B.SW, 400);
  g.fillStyle = '#d8cfc0'; g.fillRect(0, 380, B.SW, B.BAND[0] - 380);
  g.strokeStyle = 'rgba(0,0,0,.07)'; g.lineWidth = 1; for (let y = 380; y < B.BAND[0]; y += 28) { g.beginPath(); g.moveTo(0, y); g.lineTo(B.SW, y); g.stroke(); }
  g.fillStyle = '#b8a888'; g.fillRect(70, 240, 280, 150); g.fillStyle = '#9a8a6a'; g.beginPath(); g.moveTo(60, 244); g.lineTo(210, 190); g.lineTo(360, 244); g.closePath(); g.fill();
  g.fillStyle = '#efe6d2'; for (let x = 90; x < 340; x += 40) g.fillRect(x, 270, 12, 110);
  g.fillStyle = '#f5f0e0'; g.beginPath(); g.arc(210, 222, 14, 0, 7); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 1.5; g.stroke();
  const h = B.hour(S); g.beginPath(); g.moveTo(210, 222); g.lineTo(210 + Math.sin(h / 12 * 6.283) * 7, 222 - Math.cos(h / 12 * 6.283) * 7); g.moveTo(210, 222); g.lineTo(210 + Math.sin(h * 6.283) * 11, 222 - Math.cos(h * 6.283) * 11); g.stroke();
  g.fillStyle = '#3a2a1a'; g.font = 'bold 13px Georgia,serif'; g.textAlign = 'center'; g.fillText('KETTLEWICK TOWN HALL', 210, 262);
  g.fillStyle = '#c8bca4'; g.fillRect(150, 384, 120, 14); g.fillRect(140, 396, 140, 10);
  if (S.street.camp || S.street.mayor) { for (const x of [100, 320]) { g.fillStyle = '#7a5a3a'; g.fillRect(x, 300, 3, 80); g.fillStyle = S.street.mayor ? '#e3c13a' : '#c0392b'; g.fillRect(x + 3, 300, 30, 18); } }
  // pavements, the road, the units either side
  g.fillStyle = '#c9c6be'; g.fillRect(130, B.BAND[0], 40, B.BAND[1] - B.BAND[0]); g.fillRect(250, B.BAND[0], 40, B.BAND[1] - B.BAND[0]);
  g.fillStyle = '#55555c'; g.fillRect(170, B.BAND[0], 80, B.BAND[1] - B.BAND[0]);
  g.fillStyle = '#e8e2d0'; for (let y = B.BAND[0] + 10; y < B.BAND[1]; y += 50) g.fillRect(208, y, 4, 26);
  // the car park
  g.fillStyle = '#4a4a52'; g.fillRect(0, B.BAND[1], B.SW, B.SH - B.BAND[1]);
  g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; for (let x = 20; x < B.SW; x += 50) { g.beginPath(); g.moveTo(x, B.BAND[1] + 20); g.lineTo(x, B.BAND[1] + 60); g.stroke(); }
  label('THE HIGH STREET', 210, B.BAND[1] + 14, '#ffe08a', 11);
  // the van home
  van(B.VAN_AT[0], B.VAN_AT[1]); label('Drive back to Cobbler\u2019s Lane', B.VAN_AT[0], B.VAN_AT[1] + 26, '#fff', 8);
}
function van(x, y) {
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y + 10, 34, 8, 0, 0, 7); g.fill();
  g.fillStyle = '#2e6b4a'; rr(x - 32, y - 22, 48, 30, 5); g.fill(); g.fillStyle = '#3f8a60'; rr(x + 14, y - 14, 18, 22, 4); g.fill();
  g.fillStyle = '#bfe0f0'; g.fillRect(x + 18, y - 10, 10, 8);
  g.fillStyle = '#f2e6c8'; g.font = 'bold 7px Georgia,serif'; g.textAlign = 'center'; g.fillText('PIES', x - 8, y - 4);
  g.fillStyle = '#222'; g.beginPath(); g.arc(x - 20, y + 8, 5, 0, 7); g.arc(x + 18, y + 8, 5, 0, 7); g.fill();
}
function drawUnit(u, t) {
  const U = S.street.units[u.id], x0 = u.side < 0 ? 0 : 290, w = 130, y0 = u.y - 95, h = 190, front = u.side < 0 ? 106 : 290;
  const col = U.owner === 'you' ? (UCOL[U.type] || '#6a5a4a') : U.owner === 'crustco' ? '#5b2a86' : U.owner === 'local' ? (u.id === 'u3' ? '#3a5a7a' : '#4a7a4a') : '#8a8278';
  g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(x0 + 3, y0 + 6, w, h);
  g.fillStyle = '#9a8f80'; g.fillRect(x0, y0, w, h);                 // the roof
  g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x0, y0, w, 8);
  g.fillStyle = col; g.fillRect(front, y0 + 6, 24, h - 12);            // the shopfront along the pavement
  g.fillStyle = U.owner === 'empty' ? '#c8b89a' : 'rgba(220,240,255,.75)';
  g.fillRect(front + 5, y0 + 18, 14, 60); g.fillRect(front + 5, y0 + h - 78, 14, 60);
  if (U.owner === 'empty') { g.strokeStyle = '#8a6a4a'; g.lineWidth = 3; for (const yy of [y0 + 18, y0 + h - 78]) { g.beginPath(); g.moveTo(front + 5, yy); g.lineTo(front + 19, yy + 60); g.moveTo(front + 19, yy); g.lineTo(front + 5, yy + 60); g.stroke(); } }
  if (U.owner === 'you' && U.fit >= 1) { g.fillStyle = '#f5efe2'; for (let yy = y0 + 6; yy < y0 + h - 6; yy += 16) g.fillRect(u.side < 0 ? front + 22 : front - 6, yy, 8, 8); g.fillStyle = col; for (let yy = y0 + 14; yy < y0 + h - 6; yy += 16) g.fillRect(u.side < 0 ? front + 22 : front - 6, yy, 8, 8); }
  if (U.owner === 'you' && U.fit >= 2) { for (let yy = y0 + 12; yy < y0 + h; yy += 22) { g.fillStyle = `rgba(255,220,120,${0.5 + 0.5 * Math.sin(t * 3 + yy)})`; g.beginPath(); g.arc(front + 12, yy, 2.5, 0, 7); g.fill(); } }
  if (u.id === 'u3' && U.owner === 'local') { g.fillStyle = '#fff'; g.fillRect(front + 26, u.y - 30, 6, 30); g.fillStyle = '#c0392b'; for (let i = 0; i < 30; i += 8) g.fillRect(front + 26, u.y - 30 + i, 6, 4); }
  // the sign, on the roof where you can read it
  const name = U.owner === 'you' ? (U.type ? uSign(U.type) : 'Yours: choose') : U.owner === 'crustco' ? 'CRUSTCO' : U.owner === 'local' ? (u.id === 'u3' ? 'Okafor\u2019s barbers' : 'Charity shop') : 'TO LET';
  const sx = u.side < 0 ? 70 : 350;
  g.fillStyle = U.owner === 'crustco' ? '#ffd84d' : '#f2e6c8'; rr(sx - 48, u.y - 12, 96, 22, 4); g.fill();
  g.fillStyle = U.owner === 'crustco' ? '#5b2a86' : col; g.font = `bold ${name.length > 14 ? 8 : 10}px Georgia,serif`; g.textAlign = 'center'; g.fillText(name, sx, u.y + 3);
  g.fillStyle = 'rgba(255,255,255,.75)'; g.font = '8px system-ui'; g.fillText(U.owner === 'you' && U.type ? B.UTYPES[U.type].name : u.name, sx, u.y + 22);
  if (U.owner === 'you') {
    const [dx, dy] = B.door(u);
    if (!U.mgr) label('Needs a manager', sx, u.y - 24, '#ffb0a0', 9);
    else if (U.sick) label(U.mgr.name + ' is off sick', sx, u.y - 24, '#ffcf9a', 8);
    else { label(U.mgr.name + ' \u00b7 ' + B.MGR[U.mgr.mgr].name, sx, u.y - 24, '#cfe', 8); if (U.crew) label('+' + U.crew + ' crew', sx, u.y + 34, '#cfe', 7); }
    // the takings by the door
    const notes = Math.min(10, Math.ceil(U.pile / 10));
    for (let i = 0; i < notes; i++) item(i % 3 === 2 ? 'coin' : 'note', dx - 8 + (i * 7) % 18, dy + 2 - Math.floor(i / 3) * 3, 0.8);
    if (U.pile > 0) label(money(Math.round(U.pile)), dx, dy - 16, '#ffe08a', 9);
    ring(dx, dy, 18, 'rgba(255,255,255,.3)');
    if (U.prob) { const a = 0.6 + 0.4 * Math.sin(t * 6); g.globalAlpha = a; label('\u26a0\ufe0f ' + B.PROBS[U.prob.k].name, dx, dy + 24, '#ffb0a0', 8); g.globalAlpha = 1; label('Stand here to sort it: ' + money(Math.round(B.PROBS[U.prob.k].cost * (1 + 0.5 * (u.foot - 1)))), dx, dy + 36, '#fff', 7); }
  }
  if (U.owner === 'empty' && U.bid) { const a = 0.6 + 0.4 * Math.sin(t * 5); g.globalAlpha = a; label('CRUSTCO BID: ' + U.bid + ' DAY' + (U.bid > 1 ? 'S' : ''), sx, u.y - 26, '#ffd84d', 9); g.globalAlpha = 1; }
  if (U.owner === 'empty' && U.held) label('Held by Mr Okafor', sx, u.y - 26, '#cfe', 8);
}
function drawPadAt(p, lock, paid, t) {
  const [x, y] = p.at, left = p.cost - paid, can = !lock && S.bank >= left, big = p.kind === 'buy' || p.kind === 'stand';
  g.fillStyle = 'rgba(0,0,0,.25)'; g.beginPath(); g.ellipse(x, y + 4, 26, 11, 0, 0, 7); g.fill();
  g.fillStyle = lock ? '#5a5a60' : can ? (big ? '#2e9a5a' : '#2e7d5a') : '#46524a'; g.beginPath(); g.ellipse(x, y, 25, 11, 0, 0, 7); g.fill();
  if (can) { g.strokeStyle = `rgba(140,255,170,${0.5 + 0.4 * Math.sin(t * 5)})`; g.lineWidth = 2.5; g.beginPath(); g.ellipse(x, y, 28, 13, 0, 0, 7); g.stroke(); }
  if (paid > 0) { g.strokeStyle = '#ffd34a'; g.lineWidth = 3; g.beginPath(); g.ellipse(x, y, 25, 11, 0, -Math.PI / 2, -Math.PI / 2 + paid / p.cost * Math.PI * 2); g.stroke(); }
  icon(p.icon, x, y - 18, 0.9);
  label(lock ? '\ud83d\udd12 ' + lock : money(left), x, y + 1, lock ? '#ddd' : '#ffe08a', 9);
  label(p.name, x, y + 19, '#fff', 8);
}
function drawStreetPeople(dt, t) {
  // people out shopping: more of them the busier the street
  const want = 10 + B.mine(S).length * 3;
  while (walkers.length < want) walkers.push({ x: rnd() < 0.5 ? 140 + rnd() * 24 : 256 + rnd() * 24, y: B.BAND[0] + rnd() * (B.BAND[1] - B.BAND[0]), v: (rnd() < 0.5 ? -1 : 1) * (28 + rnd() * 20), look: Math.floor(rnd() * 1e6) });
  while (cars.length < 2) cars.push({ y: rnd() * B.SH, v: rnd() < 0.5 ? -110 : 110, c: pick(['#c0392b', '#2e86c1', '#e0e0e0', '#27ae60', '#333']) });
  const ppl = [];
  for (const w of walkers) { w.y += w.v * dt; if (w.y < B.BAND[0] - 20 || w.y > B.BAND[1] + 20) { w.v = -w.v; } ppl.push([w.y, () => person(w.x, w.y, lookOf(w.look), w.v < 0 ? -1 : 1, true, t)]); }
  for (const u of B.mine(S)) { const U = S.street.units[u.id]; if (!U.mgr || U.sick) continue; const [dx, dy] = B.door(u), mx = dx + (u.side < 0 ? -26 : 26); ppl.push([dy - 20, () => { person(mx, dy - 20, U.mgr.look || (U.mgr.look = lookOf(Math.floor(rnd() * 1e6))), -u.side, false, t); }]); }
  const P = S.street.pos; ppl.push([P[1], () => person(P[0], P[1], LAD, S.face, !!(mv[0] || mv[1]), t)]);
  ppl.sort((a, b) => a[0] - b[0]).forEach(p => p[1]());
  for (const c of cars) { c.y += c.v * dt; if (c.y < -60) c.y = B.SH + 40; if (c.y > B.SH + 60) c.y = 300; if (c.y > B.BAND[0] - 30 && c.y < B.BAND[1]) { const x = c.v < 0 ? 192 : 228; g.fillStyle = 'rgba(0,0,0,.25)'; rr(x - 11, c.y - 18, 24, 40, 6); g.fill(); g.fillStyle = c.c; rr(x - 12, c.y - 20, 24, 40, 6); g.fill(); g.fillStyle = 'rgba(200,230,255,.8)'; g.fillRect(x - 8, c.y + (c.v < 0 ? -14 : 6), 16, 8); } }
}
function renderStreet(dt, t) {
  const [ox, oy] = streetCam(dt); view.ox = ox; view.oy = oy;
  g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#2b2a33'; g.fillRect(0, 0, cw, ch);
  g.setTransform(dpr * k, 0, 0, dpr * k, dpr * ox, dpr * oy);
  drawStreetGround(t);
  for (const u of B.UNITS) drawUnit(u, t);
  const T = S.street;
  for (const p of B.allSPads(S)) drawPadAt(p, B.sPadLock(S, p), T.paid[p.id] || 0, t);
  drawTin(...B.STIN);
  drawDwell();
  drawStreetPeople(dt, t);
  for (const f of fx.flies) { f.t += dt * 2.2; const q = Math.min(1, f.t); item(f.k || 'coin', f.x0 + (f.x1 - f.x0) * q, f.y0 + (f.y1 - f.y0) * q - Math.sin(q * Math.PI) * 30, 0.8); }
  fx.flies = fx.flies.filter(f => f.t < 1);
  for (const f of fx.floats) { f.a += dt; g.globalAlpha = Math.max(0, 1 - f.a / 1.3); label(f.t, f.x, f.y - f.a * 26, f.col, f.size); g.globalAlpha = 1; }
  fx.floats = fx.floats.filter(f => f.a < 1.3);
  guideStreet(t);
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  weather(dt);
  if (B.hour(S) > 16.5) { g.fillStyle = `rgba(40,30,80,${(B.hour(S) - 16.5) / 1.5 * 0.22})`; g.fillRect(0, 0, cw, ch); }
  drawJoy();
}
function guideStreet(t) {
  const T = S.street, P = T.pos;
  let tg = null;
  const probs = B.mine(S).filter(u => T.units[u.id].prob && S.bank >= B.PROBS[T.units[u.id].prob.k].cost * 1.3).map(u => B.door(u));
  if (B.daysToBills(S) <= 2 && B.tinShort(S) > 0 && S.bank >= 1) tg = B.STIN;
  else if (probs.length) tg = probs.sort((a, b) => Math.hypot(a[0] - P[0], a[1] - P[1]) - Math.hypot(b[0] - P[0], b[1] - P[1]))[0];
  else { const pads = B.allSPads(S).filter(p => !B.sPadLock(S, p) && S.bank >= p.cost - (T.paid[p.id] || 0) && p.kind !== 'camp' || (p.kind === 'camp' && S.bank >= p.cost)); const bid = pads.find(p => p.kind === 'buy' && T.units[p.u].bid); const pp = bid || pads.find(p => p.kind === 'mgr') || pads.find(p => p.kind === 'stand') || pads.sort((a, b) => a.cost - b.cost)[0]; if (pp) tg = pp.at; }
  if (!tg) return;
  const [x, y] = tg, b = Math.abs(Math.sin(t * 4)) * 8;
  g.fillStyle = '#ffd34a'; g.strokeStyle = '#7a4a10'; g.lineWidth = 2;
  g.beginPath(); g.moveTo(x, y - 30 - b); g.lineTo(x - 9, y - 46 - b); g.lineTo(x - 4, y - 46 - b); g.lineTo(x - 4, y - 58 - b); g.lineTo(x + 4, y - 58 - b); g.lineTo(x + 4, y - 46 - b); g.lineTo(x + 9, y - 46 - b); g.closePath(); g.fill(); g.stroke();
  const dx = x - P[0], dy = y - P[1], d = Math.hypot(dx, dy);
  if (d > 220) { const ax = P[0] + dx / d * 40, ay = P[1] - 20 + dy / d * 40, a = Math.atan2(dy, dx); g.save(); g.translate(ax, ay); g.rotate(a); g.fillStyle = 'rgba(255,211,74,.9)'; g.beginPath(); g.moveTo(10, 0); g.lineTo(-6, -7); g.lineTo(-6, 7); g.closePath(); g.fill(); g.restore(); }
}
// after buying a unit: what it sells, then who runs it
async function unitBought(uid) {
  paused = true; const u = B.UNIT[uid], U = S.street.units[uid];
  sfx.up(); buzz([30, 30, 80]); diary('Took the lease on ' + u.name + '.', true);
  const r = await sheet(`<h2>${esc(u.name)} is yours</h2><p class="small">What will it be? You can\u2019t change it later. Rent ${money(u.rent)} a week.</p>
    <div class="list">${Object.entries(B.UTYPES).map(([k, d]) => `<div class="it"><div><b>${esc(d.name)}</b><small>${esc(d.desc)}</small></div><button data-m="ty" data-v="${k}">Open it</button></div>`).join('')}</div>`);
  U.type = r.v || 'pies'; S.story.ctx = u.name;
  if (!S.story.unit1) await story('unit1');
  await chooseMgr(uid);
  save(); resume();
}
// who could run a unit: Kettlewick staff with three stars or already managing
const mgrReady = () => S.staff.filter(w => w.mgr || B.stars(w) >= 3);
async function chooseMgr(uid) {
  const u = B.UNIT[uid], ready = mgrReady();
  const r = await sheet(`<h2>Who runs ${esc(u.name)}?</h2>
    ${ready.length ? `<p class="small">Your three-star staff and managers can move over from Kettlewick. They\u2019re paid street rates.</p><div class="list">${ready.map(w => `<div class="it"><div><b>${esc(w.name)}</b> ${traitChips(w)}<small><span class="stars">${starsOf(w)}</span> ${w.mgr ? esc(B.MGR[w.mgr].name) + ' manager, ' : ''}now at ${esc(placeName(B.zoneOf(S, w)).toLowerCase())} \u00b7 ${money(B.mgrWage(w))} a week here</small></div><button data-m="pick" data-v="${w.id}">Send</button></div>`).join('')}</div>` : '<p class="small">Nobody at Kettlewick has three stars yet.</p>'}
    <p class="small">Or hire one at the job centre in the car park: ${money(B.SPAD.jobs.cost)} to find someone, and they come ready.</p>
    <button class="wide" data-m="later">Later</button>`);
  if (r.a !== 'pick') { nanSay('That unit stays shut till someone runs it. The job centre\u2019s in the car park.', 7); return; }
  const w = S.staff.find(x => x.id === r.v); if (!w) return;
  if (!w.mgr) { const q = await sheet(`<h2>What kind of manager is ${esc(w.name)}?</h2><div class="list">${Object.entries(B.MGR).map(([k, d]) => `<div class="it"><div><b>${esc(d.name)}</b><small>${esc(d.desc)}</small></div><button data-m="st" data-v="${k}">Pick</button></div>`).join('')}</div>`); w.mgr = q.v || 'sharp'; }
  B.placeMgr(S, w, uid); diary(w.name + ' now runs ' + u.name + '.', true); toast(w.name + ' runs ' + u.name + ' now.');
}
async function jobCentre() {
  paused = true;
  const c = B.mgrCandidates(S, rnd), free = B.mine(S).filter(u => !S.street.units[u.id].mgr);
  const r = await sheet(`<h2>The job centre</h2><p class="small">Managers ready to start: three stars and their own way of doing things. Street pay.</p>
    <div class="list">${c.map(w => `<div class="it"><div><b>${esc(w.name)}</b> <span class="tr m">${esc(B.MGR[w.mgr].name)}</span> ${traitChips(w)}<small>${esc(B.MGR[w.mgr].desc)} \u00b7 ${money(B.mgrWage(w))} a week</small></div><button data-m="h" data-v="${w.id}">Hire</button></div>`).join('')}</div>`);
  const w = c.find(x => x.id === r.v) || c[0];
  let uid = free[0] && free[0].id;
  if (free.length > 1) { const q = await sheet(`<h2>Where does ${esc(w.name)} go?</h2>${free.map(u => `<button class="wide" data-m="u" data-v="${u.id}">${esc(u.name)}</button>`).join('')}`); uid = q.v || uid; }
  if (uid) { B.placeMgr(S, w, uid); diary('Hired ' + w.name + ' to run ' + B.UNIT[uid].name + '.', true); toast(w.name + ' runs ' + B.UNIT[uid].name + ' now.'); sfx.up(); }
  save(); resume();
}
async function drive(to) {
  paused = true; closeSheet();
  if (to === 'street') { S.where = 'street'; S.street.pos = [B.VAN_AT[0], B.VAN_AT[1] - 60]; }
  else { S.where = 'town'; S.pos = [B.VAN_HOME[0], B.VAN_HOME[1] + 60]; }
  cam[0] = to === 'street' ? S.street.pos[0] : S.pos[0]; cam[1] = to === 'street' ? S.street.pos[1] : S.pos[1];
  playScreen(); toast(to === 'street' ? 'The High Street' : 'Back on Cobbler\u2019s Lane');
  if (to === 'street' && !S.story.street) await story('street');
  save(); resume();
}
// story beats on the street, one at a time, when nothing else is open
let beatT = 0, beating = false;
async function beats(dt) {
  if (beating || !S.street || S.where !== 'street' || document.querySelector('.sheet-wrap')) return;
  beatT += dt; if (beatT < 1.5) return; beatT = 0;
  const n = B.mine(S).length, T = S.street, st = S.story;
  let key = null;
  if (n >= 2 && !st.okafor && T.units.u3.owner === 'local') key = 'okafor';
  else if (n >= 3 && !st.gazette) key = 'gazette';
  else if (n >= 4 && !st.holt) key = 'holt';
  else if (n >= 4 && !st.charity && T.units.u8.owner === 'local') key = 'charity';
  else if (!st.scandal && (n >= 4 && B.chain(S) >= 50 || st.asked && n >= 3 && B.chain(S) >= 45)) key = 'scandal';
  else if (T.camp && T.camp.day >= 2 && !T.camp.hustings) { T.camp.hustings = 1; key = 'hustings'; }
  else if (T.camp && T.camp.day >= 4 && !T.camp.dirty) { T.camp.dirty = 1; key = 'dirty'; }
  if (!key) return;
  beating = true; paused = true; await story(key); beating = false; resume();
}

// ---------- HUD ----------
const view = { name: 'title' };
function hud() {
  if (view.name !== 'play') return;
  const st = B.STAGES[S.stage], due = B.daysToBills(S), bill = B.due(S), cover = billState();
  const h = B.hour(S), hh = Math.floor(h), mm = Math.floor((h - hh) * 4) * 15;
  const set = (sel, html) => { const el = ui.querySelector(sel); if (el && el.__h !== html) { el.innerHTML = html; el.__h = html; } };
  set('.h-bank', money(S.bank));
  set('.h-carry', `\ud83e\udd67 ${S.stack.length}/${B.carry(S)}`);
  set('.h-place', `<b>${esc(S.where === 'street' ? 'The High Street' : st.name)}</b><span class="${cover}">${S.grace && !bill ? 'First week free' : `${S.grace ? 'Wages' : esc(st.billName) + (S.staff.length ? ' + wages' : '')}: ${money(bill)} in ${due} day${due > 1 ? 's' : ''} \u00b7 tin ${money(S.pot)}`}${S.strikes ? ' \u00b7 1 missed' : ''}</span>`);
  set('.h-lv', `<b>Lv ${S.level}</b> ${esc(S.street && S.street.mayor ? 'Mayor' : S.street && B.mine(S).length ? 'High street trader' : st.title)}<i class="bar"><b style="width:${Math.round(S.xp / B.levelXP(S.level) * 100)}%"></b></i>`);
  set('.h-chain', S.street && S.street.camp ? `\ud83d\uddf3\ufe0f Polls ${B.poll(S)}% \u00b7 day ${S.street.camp.day + 1} of ${B.CAMP_DAYS}` : S.street && S.street.mayor ? '\ud83c\udfc5 Mayor of Kettlewick' : `\ud83c\udfc5 Mayor\u2019s chain ${B.chain(S)}%`);
  set('.h-day', `${B.dayName(S.day).slice(0, 3)} ${(hh > 12 ? hh - 12 : hh)}:${String(mm).padStart(2, '0')}${hh >= 12 ? 'pm' : 'am'} \u00b7 ${esc(B.WEATHER[S.forecast].name)} \u00b7 \u2764\ufe0f ${Math.round(S.rep)}`);
  const sk = ui.querySelector('[data-a=skills] .dot'); if (sk) sk.hidden = !S.sp;
}
function playScreen() {
  view.name = 'play';
  ui.innerHTML = `
    <div class="hud">
      <div class="row1"><div class="pill money h-bank"></div><div class="pill h-lv"></div><div class="pill h-carry"></div></div>
      <div class="h-place" data-a="bills"></div>
      <div class="row2"><div class="h-day"></div><div class="pill gold h-chain"></div></div>
    </div>
    <div class="nan" hidden></div>
    <div class="bar-bottom">
      <button data-a="skills">\ud83c\udf93<span>Skills</span><i class="dot" hidden>!</i></button>
      <button data-a="staff">\ud83e\uddd1\u200d\ud83c\udf73<span>Staff</span></button>
      <button data-a="diary">\ud83d\udcd6<span>Diary</span></button>
      <button data-a="settings">\u2699\ufe0f<span>Settings</span></button>
    </div>`;
  hud(); nanTip();
}
// Nan's tips along the bottom during the tutorial and at moments that matter
const TUT = [
  'Grab some steak from the butcher\u2019s crate. Stand on it a second till the ring fills. It comes out of your money.',
  'Now a bag of flour. One flour and one filling make two pies.',
  'Take them to my oven and drop them in the tray on the left.',
  'They\u2019re baking. Stand by the tray on the right and pick them up when they\u2019re done.',
  'Now get them on the barrow. Stand by it and they\u2019ll go on the shelf.',
  'Somebody\u2019s paid! Scoop the money up off the pile.',
];
let nanMsg = '', nanT = 0;
function nanSay(t, secs) { nanMsg = t; nanT = secs || 6; nanTip(); }
function nanTip() {
  const el = ui.querySelector('.nan'); if (!el) return;
  const t = S.intro < 6 ? TUT[S.intro] : nanT > 0 ? nanMsg : '';
  el.hidden = !t; if (t && el.__t !== t) { el.__t = t; el.innerHTML = `<span class="por"></span><p>${esc(t)}</p>`; el.querySelector('.por').appendChild(portrait('nan', 'happy')); }
}

// ---------- events from the rules ----------
let upN = 0, crossT = 0, brokeT = 0, fullT = 0, lockT = 0;
const ME = () => S.where === 'street' && S.street ? S.street.pos : S.pos;
function handle(ev) {
  for (const e of ev) {
    if (e.t === 'sale') { float('+' + money(e.n), e.x, e.y - 60, e.order ? '#ffd84d' : '#ffe08a', e.order ? 15 : 12); fx.flies.push({ k: 'note', x0: e.x, y0: e.y - 30, x1: B.COUNTERS[e.z].cash[0], y1: B.COUNTERS[e.z].cash[1], t: 0 }); if (e.z === S.stage) sfx.coin(); if (e.order) nanSay('A big order! Builders off the site. They tip well, them.', 4); }
    else if (e.t === 'coins') { if (++upN % 3 === 0) { tone(1100 + rnd() * 300, 0.05, 'square', 0.04); buzz(5); } if (e.till && S.where !== 'street') float('+' + money(e.n), B.COUNTERS[S.stage].cash[0], B.COUNTERS[S.stage].cash[1] - 20, '#9fe3b0'); }
    else if (e.t === 'buy') { tone(520, 0.04, 'triangle', 0.05); if (++upN % 2 === 0) buzz(4); float('\u2212' + money(Math.round(e.n * 100) / 100), e.x, e.y - 30, '#ffb0a0', 9); }
    else if (e.t === 'up' || e.t === 'down') { tone(e.t === 'up' ? 700 : 600, 0.04, 'triangle', 0.05); if (++upN % 2 === 0) buzz(4); }
    else if (e.t === 'pay') { fx.flies.push({ k: 'coin', x0: ME()[0], y0: ME()[1] - 30, x1: e.x, y1: e.y, t: 0 }); if (++upN % 2 === 0) { tone(900, 0.03, 'square', 0.03); buzz(3); } }
    else if (e.t === 'built') built(e);
    else if (e.t === 'cross') { float('Tut!', e.x, e.y - 60, '#ffb0a0'); sfx.no(); if (crossT <= 0) { nanSay(pick(['They gave up waiting. Keep that shelf full, love.', 'Lost one. They\u2019ll be off to Crustco now.', 'Empty shelf, empty pockets. Your grandad used to say that.']), 4); crossT = 25; } }
    else if (e.t === 'swap') float('Go on then', e.x, e.y - 60, '#fff');
    else if (e.t === 'tin') { if (++upN % 3 === 0) tone(700 + rnd() * 200, 0.05, 'square', 0.04); if (rnd() < 0.3) fx.flies.push({ k: 'coin', x0: ME()[0], y0: ME()[1] - 30, x1: e.x, y1: e.y, t: 0 }); }
    else if (e.t === 'tinfull') { float('Sunday\u2019s covered', B.TINS[S.stage][0], B.TINS[S.stage][1] - 34, '#9fe3b0', 12); sfx.up(); }
    else if (e.t === 'shortwarn') { sfx.no(); buzz([40, 40, 40]); nanSay(`Hang on. Spend that and you\u2019re ${money(e.short)} short for Sunday\u2019s bills. Step off and on again if you\u2019re sure.`, 7); float('Bills due!', e.x, e.y - 40, '#ffb0a0', 12); }
    else if (e.t === 'broke' && brokeT <= 0) { brokeT = 6; float('Not enough money', e.x, e.y - 30, '#ffb0a0', 11); sfx.no(); }
    else if (e.t === 'full' && fullT <= 0) { fullT = 4; float('Hands full', ME()[0], ME()[1] - 60, '#ffb0a0', 11); }
    else if (e.t === 'locked' && lockT <= 0) { lockT = 4; const p = B.PAD[e.id]; float('Needs ' + B.padLock(S, p).toLowerCase(), p.at[0], p.at[1] - 40, '#ffcf9a', 11); }
    else if (e.t === 'empty' && fullT <= 0) { fullT = 3; float('Empty. A delivery\u2019s coming', e.x, e.y - 30, '#ffcf9a', 10); }
    else if (e.t === 'drop') float(e.who + ' dropped one!', e.x, e.y - 50, '#ffb0a0', 10);
    else if (e.t === 'level') { sfx.up(); float('LEVEL ' + e.lv + '!', ME()[0], ME()[1] - 80, '#ffd84d', 16); diary('Reached level ' + e.lv + '.', true); toast('Level ' + e.lv + '. A skill point to spend.'); }
    else if (e.t === 'nan') { nanSay('Here, ten quid for ingredients. Don\u2019t tell your mother.', 6); diary('Nan lent you \u00a310.', false); }
    else if (e.t === 'bin') tone(220, 0.05, 'sawtooth', 0.04);
    else if (e.t === 'day') endDay(e);
    else if (e.t === 'usale') { const u = B.UNIT[e.u], d = B.door(u), P = ME(); if (S.where === 'street' && Math.abs(d[1] - P[1]) < 260 && rnd() < 0.3) { float('+' + money(e.n), d[0], d[1] - 30, '#9fe3b0', 10); if (rnd() < 0.3) tone(1200 + rnd() * 200, 0.04, 'square', 0.025); } }
    else if (e.t === 'ubought') unitBought(e.u);
    else if (e.t === 'sbuilt') { sfx.up(); buzz([30, 30, 80]); float(e.name.toUpperCase() + '!', e.x, e.y - 50, '#ffd84d', 14); diary('Paid for: ' + e.name + '.', true); if (e.civic) nanSay(pick(['The council\u2019s noticed that. So has the Gazette.', 'People stop me in the Co-op to say thanks for that.', 'That\u2019s the chain getting closer, love.']), 6); save(); }
    else if (e.t === 'fixed') { sfx.coin(); float('Sorted!', e.x, e.y - 40, '#9fe3b0', 13); diary('Sorted out ' + e.name.toLowerCase() + ' at ' + B.UNIT[e.u].name + ' (' + money(Math.round(e.cost)) + ').', true); }
    else if (e.t === 'drive') drive(e.to);
    else if (e.t === 'mgrhire') jobCentre();
    else if (e.t === 'stand') { (async () => { paused = true; diary('Stood for mayor against Pryce.', true); await story('campaign'); resume(); })(); }
    else if (e.t === 'slocked' && lockT <= 0) { lockT = 4; float('Needs mayor\u2019s chain ' + e.lock.replace('Chain ', ''), e.x, e.y - 40, '#ffcf9a', 11); }
  }
}
async function built(e) {
  const W = cw / 2, P = B.PAD[e.id];
  sfx.up(); buzz([30, 30, 80]); float(e.name.toUpperCase() + '!', e.x, e.y - 50, '#ffd84d', 15);
  if (!P.repeat) diary('Built: ' + e.name + '.', true); save();
  if (S.intro === 6 && !S.story.firstPad) { S.story.firstPad = 1; nanSay('Look at you, spending money like a proper business.', 5); }
  if (e.kind === 'hire' || e.kind === 'site') { paused = true; await hireSheet(); paused = false; }
  else if (e.kind === 'move') { paused = true; S.pos = [B.COUNTERS[S.stage].drop[0], B.COUNTERS[S.stage].drop[1] + 40]; await story(S.stage === 1 ? 'stall' : 'shop'); paused = false; toast('Your first week\u2019s ' + B.STAGES[S.stage].billName.toLowerCase() + ' is free.'); }
  else if (e.kind === 'end') { paused = true; await story('van'); paused = false; diary('Bought the old van. The high street\u2019s next.', true); }
  else if (P.civic) { nanSay(e.id === 'band' ? 'The mayor came to hear the band. He shook your hand, and he wiped it after.' : 'The council\u2019s noticed you. That\u2019s the chain getting closer.', 6); }
  save();
}
async function endDay(e) {
  if (e.street) {
    const st = e.street;
    if (st.banked > 0) toast('Your managers banked ' + money(Math.round(st.banked)) + ' from the high street.');
    st.probs.forEach(p => diary('Trouble on the high street. ' + p + '.', false));
    if (st.probs.length && S.where === 'street') nanSay('Trouble at ' + st.probs[0].split(':')[0] + '. Go and stand by the door to sort it.', 7);
    for (const n of st.took) { diary('Crustco took ' + n + '.', false); if (!S.story.crusttook) { S.story.ctx = n; paused = true; await story('crusttook'); resume(); } }
  }
  if (e.camp) {
    if (e.camp.vote) {
      paused = true; S.story.ctx = String(e.camp.vote.share);
      const v = e.camp.vote; diary(v.won ? 'Elected Mayor of Kettlewick with ' + v.share + '% of the vote!' : 'Lost the election: ' + v.share + '% of the vote.', v.won);
      await sheet(`<h2>Election night</h2><p>The count\u2019s in at the Town Hall.</p><table class="sums"><tr><td>${esc(S.name || 'You')}</td><td>${v.share}%</td></tr><tr><td>Mayor Pryce</td><td>${100 - v.share}%</td></tr></table><button class="big" data-m="ok">${v.won ? 'Go on then' : 'Right'}</button>`);
      await story(v.won ? 'won' : 'lostvote'); resume();
    } else toast('Campaign day ' + e.camp.day + ' done. Polls: ' + e.camp.poll + '%.');
  }
  diary(`${B.dayName(e.day)}: sold ${e.sold}, took ${money(Math.round(e.take))}${e.lost ? ', ' + e.lost + ' walked off' : ''}.`, true);
  if (!e.week && !S.story.tin && S.intro >= 6) { S.story.tin = 1; nanSay('See the blue tin by the counter? That\u2019s for the bills. Stand on it to put money by, and Sunday comes out of there first. I\u2019ll pop a quarter of your takings in too. Tap the bar at the top to see what\u2019s due.', 12); diary('Started a bills tin.', true); save(); return; }
  if (e.ready) e.ready.forEach(n => { diary(n + ' has three stars and could run a place. See Staff.', true); nanSay(n + '’s been grafting. Three stars. Make them a manager in Staff if you like.', 7); });
  if (!e.week) { toast(`${B.dayName(e.day)} done: sold ${e.sold}, took ${money(Math.round(e.take))}. ${B.dayName(S.day)} tomorrow, ${B.WEATHER[S.forecast].name.toLowerCase()}.`); if (B.daysToBills(S) <= 3 && billState() !== 'ok') { const d = B.daysToBills(S), short = B.due(S) - S.pot - S.bank; nanSay(short > 0 ? `Bills in ${d} day${d > 1 ? 's' : ''} and you\u2019re ${money(short)} short. Sell, and don\u2019t spend.` : `Bills in ${d} day${d > 1 ? 's' : ''}. The tin\u2019s ${money(B.tinShort(S))} short. Stand on it ${S.where === 'street' ? 'in the car park' : 'by the counter'} and top it up.`, 8); } save(); return; }
  const w = e.week; paused = true; save();
  if (w.lost) diary('Lost ' + w.lost.toLowerCase() + '. Couldn\u2019t pay two weeks running.', false);
  if (w.quit) diary(w.quit.join(' and ') + ' walked out. The manager drove them too hard.', false);
  if (w.rival) diary('Crustco: ' + w.rival.t + ' ' + w.rival.fx, false);
  const r2 = v => money(Math.round(v));
  const p = sheet(`<h2>End of the week</h2>
    <table class="sums"><tr><td>Taken this week</td><td>${r2(w.take)}</td></tr><tr><td>Spent on ingredients</td><td>\u2212${r2(w.spent)}</td></tr>
    ${w.grace ? `<tr><td>${esc(B.STAGES[w.stage].billName)}</td><td>free this week</td></tr>` : w.bill ? `<tr><td>${esc(B.STAGES[w.stage].billName)}</td><td>\u2212${r2(w.bill)}</td></tr>` : ''}
    ${w.wages ? `<tr><td>Wages</td><td>\u2212${r2(w.wages)}</td></tr>` : ''}${w.skim ? `<tr><td>The till came up short</td><td>\u2212${r2(w.skim)}</td></tr>` : ''}
    <tr class="tot"><td>Bills due</td><td>${r2(w.due)}</td></tr>
    <tr><td>Paid from the bills tin</td><td>${r2(w.fromTin)}</td></tr><tr><td>Paid from the bank</td><td>${r2(w.fromBank)}</td></tr>
    ${w.short ? `<tr class="bad"><td>Couldn\u2019t pay</td><td>${money(w.short)}</td></tr>` : ''}
    <tr class="tot"><td>In the bank</td><td>${r2(S.bank)}</td></tr></table>
    ${w.lost ? `<p class="bad">You owed ${money(w.due)} and only had ${money(w.due - w.short)} between the tin and the bank. That\u2019s two weeks running, so you\u2019ve lost ${esc(w.lost.toLowerCase())}.${w.left && w.left.length ? ' ' + esc(w.left.join(' and ')) + ' had to go.' : ''}</p>` : w.short ? `<p class="bad">You owed ${money(w.due)} and had ${money(w.due - w.short)}: ${money(w.short)} short. ${S.stage ? `Miss again next week and you lose ${esc(B.STAGES[S.stage].name.toLowerCase())}.` : ''}</p>` : ''}
    ${w.quit ? `<p class="bad">${esc(w.quit.join(' and '))} walked out. Your Driver pushed too hard.</p>` : ''}
    ${w.nan ? '<p>Nan slipped you \u00a320 for flour.</p>' : ''}
    ${w.rival ? `<div class="rival"><span class="por"></span><p><b>${esc(w.rival.t)}</b> ${esc(w.rival.fx)}</p></div>` : ''}
    <p class="small">${esc(B.dayName(S.day))} tomorrow, ${esc(B.WEATHER[S.forecast].name.toLowerCase())}.</p>
    <button class="big" data-m="ok">Back to work</button>`, 'eve');
  const por = document.querySelector('.eve .rival .por'); if (por) por.appendChild(portrait('crane', 'smug'));
  await p;
  if (w.rival && !S.story.rival && !S.street) await story('rival');
  if (w.rival && w.rival.bid && !S.story.crustbid) { S.story.ctx = B.UNIT[w.rival.bid].name; await story('crustbid'); }
  if (w.rival && w.rival.out && !S.story.crustout) { S.story.ctx = w.rival.t.replace(/^Crustco (have pulled out of|shut) /, '').replace(/\.$/, ''); await story('crustout'); }
  if (w.lost && !w.lostUnit) await story('lost');
  paused = false; lastT = performance.now(); save();
}

// ---------- menus ----------
function traitChips(w) { return w.traits.map(t => `<span class="tr ${B.TRAITS[t].good ? 'g' : 'b'}" title="${esc(B.TRAITS[t].desc)}">${esc(B.TRAITS[t].name)}</span>`).join(''); }
async function hireSheet() {
  if (!S.hire) S.hire = B.candidates(S, rnd);
  const site = S.hireSite != null;
  const r = await sheet(`<h2>Who do you take on?</h2><p class="small">${site ? `They run ${S.hireSite ? 'the stall' : 'Nan\u2019s barrow'} on their own: buy, bake, serve. They pay for ingredients out of its float and leave the rest of the takings on the pile for you to collect.` : 'They fetch ingredients, feed the ovens and fill the shelves.'} Wages come out every Sunday.</p>
    <div class="list">${S.hire.map(w => `<div class="it"><div><b>${esc(w.name)}</b> ${traitChips(w)}<small>${w.traits.map(t => esc(B.TRAITS[t].desc)).join(', ')} \u00b7 ${money(w.wage)} a week</small></div><button data-m="hire" data-v="${w.id}">Hire</button></div>`).join('')}</div>`);
  const w = S.hire.find(x => x.id === r.v) || S.hire[0];
  const z = S.hireSite; B.hire(S, w, z); S.hire = null; S.hireSite = null;
  if (z != null) { B.setFloat(S, z, B.FLOAT[z]); diary(w.name + ' is running ' + (z ? 'the stall' : 'Nan\u2019s barrow') + '.', true); toast(w.name + ' starts now with a ' + money(B.site(S, z).float) + ' float. Set it in Staff.'); }
  else { diary('Took on ' + w.name + '.', true); toast(w.name + ' starts now.'); }
  save();
}
function skillsMenu() {
  paused = true;
  sheet(`<h2>Skills</h2><p class="small">${S.sp ? `${S.sp} point${S.sp > 1 ? 's' : ''} to spend. You get one every level.` : 'You get a point every level.'}</p>
    <div class="list">${Object.entries(B.SKILLS).map(([id, s]) => `<div class="it"><div><b>${esc(s.name)} <span class="pips">${'\u25cf'.repeat(S.skills[id])}${'\u25cb'.repeat(B.SKILL_MAX - S.skills[id])}</span></b><small>${esc(s.desc)}</small></div>${S.sp && S.skills[id] < B.SKILL_MAX ? `<button data-m="train" data-v="${id}" data-keep="1">+1</button>` : ''}</div>`).join('')}</div>
    <p class="small">Luck now: ${Math.round(B.goodChance(S) * 100)}% of what happens while you\u2019re away is good.</p>
    <button class="big" data-m="close">Done</button>`).then(r => { if (r.a === 'train') { B.train(S, r.v); sfx.up(); save(); return skillsMenu(); } resume(); });
}
// green: the tin covers Sunday. amber: tin and bank between them do. red: you're short.
function billState() {
  const due = B.due(S); if (!due || S.pot >= due - 0.001) return 'ok';
  return S.bank + S.pot >= due ? (B.daysToBills(S) <= 2 ? 'warn' : '') : 'bad';
}
function billsMenu() {
  paused = true;
  const st = B.STAGES[S.stage], due = B.due(S), days = B.daysToBills(S), short = Math.max(0, due - S.pot - S.bank), state = billState();
  sheet(`<h2>Bills</h2>
    <table class="sums">
      <tr><td>${esc(st.billName)}</td><td>${S.grace ? 'free this week' : money(B.billOf(S))}</td></tr>
      ${B.wages(S) ? `<tr><td>Wages</td><td>${money(B.wages(S))}</td></tr>` : ''}
      <tr class="tot"><td>Due ${esc(B.DAYS[6])}${days > 1 ? `, in ${days} days` : ', tonight'}</td><td>${money(due)}</td></tr>
      <tr><td>In the bills tin</td><td>${money(S.pot)}</td></tr>
      <tr><td>In the bank</td><td>${money(S.bank)}</td></tr></table>
    <p class="${state === 'bad' ? 'bad' : state === 'ok' ? 'g' : ''}">${state === 'ok' ? 'The tin covers it. Spend the bank how you like.' : state === 'bad' ? `You\u2019re ${money(short)} short even with the bank. Sell more before ${esc(B.DAYS[6])} and don\u2019t spend.` : `The tin\u2019s ${money(B.tinShort(S))} short. The bank covers it for now, but spend it and you won\u2019t.`}</p>
    ${S.strikes ? `<p class="bad">You missed last week. Miss this one too and you lose ${esc(st.name.toLowerCase())}.</p>` : S.stage ? `<p class="small">Miss two weeks running and you lose ${esc(st.name.toLowerCase())}.</p>` : ''}
    <p class="small">The tin only pays bills. Stand on it by the counter to put money in. Sunday takes it from the tin first, then the bank.</p>
    <div class="it"><div><b>Put aside from takings</b><small>Every pile you scoop, until Sunday\u2019s covered.</small></div>
      <span class="fl">${B.ASIDE.map(v => `<button class="${S.aside === v ? '' : 'ghost'}" data-m="aside" data-v="${v}" data-keep="1">${Math.round(v * 100)}%</button>`).join('')}</span></div>
    <button class="big" data-m="close">Done</button>`).then(r => {
    if (r.a === 'aside') { S.aside = +r.v; save(); return billsMenu(); }
    resume();
  });
}
const placeName = z => z === 0 ? 'Nan\u2019s barrow' : z === 1 ? 'The stall' : 'The shop';
const starsOf = w => '\u2605'.repeat(B.stars(w)) + '\u2606'.repeat(3 - B.stars(w));
function staffMenu() {
  paused = true;
  const row = w => `<div class="it"><div><b>${esc(w.name)}</b>${w.mgr ? ` <span class="tr m">Manager \u00b7 ${esc(B.MGR[w.mgr].name)}</span>` : ''} ${traitChips(w)}<small><span class="stars">${starsOf(w)}</span> ${w.mgr ? '' : esc(B.ROLES[w.role || 'all'].name) + ' \u00b7 '}${money(B.wageOf(S, w))} a week${w.sick ? ' \u00b7 off sick' : ''}${B.stars(w) >= 3 && !w.mgr && !B.mgrOf(S, B.zoneOf(S, w)) ? ' \u00b7 <b class="g">ready to manage</b>' : ''}</small></div><button data-m="who" data-v="${w.id}" data-keep="1">Manage</button></div>`;
  const places = [];
  for (let z = S.stage; z >= 0; z--) {
    const cap = B.placeCap(S, z), team = B.atPlace(S, z).sort((a, b) => (b.mgr ? 1 : 0) - (a.mgr ? 1 : 0)); if (!cap && !team.length) continue;
    const T = S.sites[z], steps = B.FLOAT_STEPS[z], i = steps ? steps.indexOf(T.target) : -1, m = B.mgrOf(S, z);
    places.push(`<h3>${esc(placeName(z))} <small>${team.length} of ${cap}</small></h3>
      ${m ? `<p class="small g">${esc(m.name)} runs it: takings go straight to the bank.</p>` : ''}
      <div class="list">${team.length ? team.map(row).join('') : '<p class="small">Nobody here.</p>'}</div>
      ${z < S.stage && team.length ? `<div class="it"><div><b>Float ${money(T.float)}</b><small>What they buy ingredients with, topped up to ${money(T.target)} from its takings.${m ? '' : ' The rest waits on its pile for you.'}</small></div>
      <span class="fl"><button class="ghost" data-m="fl" data-v="${z}:-1" data-keep="1" ${i <= 0 ? 'disabled' : ''}>\u2212</button> <button data-m="fl" data-v="${z}:1" data-keep="1" ${i >= steps.length - 1 ? 'disabled' : ''}>+</button></span></div>` : ''}`);
  }
  const vac = B.vacancies(S), gone = [0, 1].filter(z => B.padShown(S, B.PAD['adsite' + z]));
  sheet(`<h2>Staff</h2>${vac ? `<p class="bad">${vac} job${vac > 1 ? 's' : ''} going spare. Stand on the \u201cHire someone\u201d pad to fill ${vac > 1 ? 'them' : 'it'}.</p>` : ''}${gone.map(z => `<p class="bad">Nobody\u2019s minding ${z ? 'the stall' : 'Nan\u2019s barrow'}. Move someone there or use the pad by it.</p>`).join('')}
    <p class="small">Tap Manage to give someone a job, move them to another place or make them a manager. Pay goes with the place: the barrow pays least. A star for days worked, and at three stars they can run a place. Wages come out every Sunday.</p>
    ${places.join('')}
    ${S.street && B.mine(S).length ? `<h3>The High Street</h3><div class="list">${B.mine(S).map(u => { const U = S.street.units[u.id], m = U.mgr; return `<div class="it"><div><b>${esc(u.name)}</b> <small>${U.type ? esc(B.UTYPES[U.type].name) : 'not open yet'}${U.fit ? ' \u00b7 ' + esc(B.FIT[U.fit - 1].name.toLowerCase()) + ' done' : ''}</small><small>${m ? `${esc(m.name)} <span class="tr m">${esc(B.MGR[m.mgr].name)}</span> ${traitChips(m)} ${money(B.mgrWage(m))} a week` : '<b class="bad">Needs a manager</b>'}${U.crew ? ` \u00b7 ${U.crew} crew at ${money(B.crewWage())} each` : ''}</small></div>${m ? `<button data-m="sm" data-v="${u.id}" data-keep="1">Manage</button>` : ''}</div>`; }).join('')}</div>` : ''}
    <button class="big" data-m="close">Done</button>`).then(async r => {
    if (r.a === 'fl') { const [z, d] = r.v.split(':').map(Number), steps = B.FLOAT_STEPS[z], i = Math.max(0, steps.indexOf(S.sites[z].target)); B.setFloat(S, z, steps[Math.max(0, Math.min(steps.length - 1, i + d))]); save(); return staffMenu(); }
    if (r.a === 'who') return workerSheet(S.staff.find(x => x.id === r.v));
    if (r.a === 'sm') return streetMgrSheet(r.v);
    resume();
  });
}
function streetMgrSheet(uid) {
  const u = B.UNIT[uid], U = S.street.units[uid], m = U.mgr; if (!m) return staffMenu();
  const free = B.mine(S).filter(x => x.id !== uid && !S.street.units[x.id].mgr && S.street.units[x.id].type);
  sheet(`<h2>${esc(m.name)}</h2><p><span class="tr m">${esc(B.MGR[m.mgr].name)} manager</span> ${traitChips(m)}</p>
    <p class="small">${esc(B.MGR[m.mgr].desc)}. Runs ${esc(u.name)} for ${money(B.mgrWage(m))} a week. ${m.traits.map(t => esc(B.TRAITS[t].desc)).join(', ')}.</p>
    ${free.length ? `<h3>Move to</h3><div class="fl wrap">${free.map(x => `<button data-m="mv" data-v="${x.id}" data-keep="1">${esc(x.name)}</button>`).join('')}</div>` : ''}
    <button class="wide ghost" data-m="fire" data-keep="1">Let ${esc(m.name)} go</button>
    <button class="big" data-m="back" data-keep="1">Back</button>`).then(async r => {
    if (r.a === 'mv') { S.street.units[r.v].mgr = m; U.mgr = null; diary(m.name + ' moved to ' + B.UNIT[r.v].name + '.', true); save(); return staffMenu(); }
    if (r.a === 'fire') { const q = await sheet(`<h2>Let ${esc(m.name)} go?</h2><p>${esc(u.name)} shuts until someone else runs it.</p><button class="wide" data-m="no">Keep them</button><button class="wide ghost" data-m="yes">Let them go</button>`); if (q.a === 'yes') { U.mgr = null; diary('Let ' + m.name + ' go from ' + u.name + '.', false); save(); return staffMenu(); } return streetMgrSheet(uid); }
    return staffMenu();
  });
}
function workerSheet(w) {
  if (!w) return staffMenu();
  const z = B.zoneOf(S, w), st = B.stars(w), m = B.mgrOf(S, z), next = B.STAR_DAYS[st];
  const moves = [];
  for (let to = S.stage; to >= 0; to--) { const cap = B.placeCap(S, to); if (!cap) continue; const full = B.atPlace(S, to).length >= cap, here = to === z;
    moves.push(`<button class="${here ? '' : 'ghost'}" data-m="mv" data-v="${to}" data-keep="1" ${here || full || (w.mgr && B.mgrOf(S, to)) ? 'disabled' : ''}>${esc(placeName(to))}${full && !here ? ' (full)' : ''}</button>`); }
  const mgrPart = w.mgr ? `<p><b>Manager \u00b7 ${esc(B.MGR[w.mgr].name)}</b>. ${esc(B.MGR[w.mgr].desc)}. They run ${esc(placeName(z).toLowerCase())} and bank its takings for you.</p><button class="wide ghost" data-m="down" data-keep="1">Step them down</button>`
    : st < 3 ? `<p class="small">Three stars and they can manage a place. ${next - (w.days || 0)} more day${next - (w.days || 0) === 1 ? '' : 's'} to the next star.</p>`
    : m ? `<p class="small">${esc(m.name)} already manages ${esc(placeName(z).toLowerCase())}. Move ${esc(w.name)} to another place to manage it.</p>`
    : `<p class="small">Ready to run ${esc(placeName(z).toLowerCase())}. A manager costs half as much again, banks the takings, keeps it nearly as busy as where you are, and brings their own style:</p><div class="list">${Object.entries(B.MGR).map(([k, d]) => `<div class="it"><div><b>${esc(d.name)}</b><small>${esc(d.desc)}</small></div><button data-m="up" data-v="${k}" data-keep="1">Promote</button></div>`).join('')}</div>`;
  sheet(`<h2>${esc(w.name)}</h2><p>${traitChips(w)} <span class="stars">${starsOf(w)}</span></p>
    <p class="small">${w.traits.map(t => esc(B.TRAITS[t].desc)).join(', ')}. ${w.days || 0} day${w.days === 1 ? '' : 's'} worked. ${money(B.wageOf(S, w))} a week at ${esc(placeName(z).toLowerCase())}.</p>
    ${w.mgr ? '' : `<h3>Job</h3><div class="list">${Object.entries(B.ROLES).map(([k, d]) => `<div class="it"><div><b>${esc(d.name)}</b><small>${esc(d.desc)}</small></div><button class="${(w.role || 'all') === k ? '' : 'ghost'}" data-m="role" data-v="${k}" data-keep="1">${(w.role || 'all') === k ? '\u2713' : 'Pick'}</button></div>`).join('')}</div>`}
    <h3>Works at</h3><div class="fl wrap">${moves.join('')}</div>
    <h3>Manager</h3>${mgrPart}
    ${S.street && (w.mgr || st >= 3) && B.mine(S).some(u => !S.street.units[u.id].mgr && S.street.units[u.id].type) ? `<h3>The High Street</h3><p class="small">Run a unit on the high street at street pay (${money(B.mgrWage(w))} a week).${w.mgr ? '' : ' They\u2019ll be a Sharp manager.'}</p><div class="fl wrap">${B.mine(S).filter(u => !S.street.units[u.id].mgr && S.street.units[u.id].type).map(u => `<button data-m="unit" data-v="${u.id}" data-keep="1">${esc(u.name)}</button>`).join('')}</div>` : ''}
    <button class="wide ghost" data-m="fire" data-keep="1">Let ${esc(w.name)} go</button>
    <button class="big" data-m="back" data-keep="1">Back</button>`).then(async r => {
    if (r.a === 'unit') { if (B.placeMgr(S, w, r.v)) { diary(w.name + ' now runs ' + B.UNIT[r.v].name + '.', true); toast(w.name + ' runs ' + B.UNIT[r.v].name + ' now.'); sfx.up(); } save(); return staffMenu(); }
    if (r.a === 'role') { w.role = r.v; save(); return workerSheet(w); }
    if (r.a === 'mv') { const err = B.moveTo(S, w, +r.v); if (err) toast(err); else { diary(w.name + ' moved to ' + placeName(+r.v).toLowerCase() + '.', true); toast(w.name + ' is off to ' + placeName(+r.v).toLowerCase() + '.'); } save(); return workerSheet(w); }
    if (r.a === 'up') { if (B.promote(S, w, r.v)) { sfx.up(); diary(w.name + ' now manages ' + placeName(z).toLowerCase() + ' (' + B.MGR[r.v].name + ').', true); toast(w.name + ' is the manager now.'); } save(); return workerSheet(w); }
    if (r.a === 'down') { B.demote(S, w); diary(w.name + ' stepped down as manager.', false); save(); return workerSheet(w); }
    if (r.a === 'fire') { const q = await sheet(`<h2>Let ${esc(w.name)} go?</h2><p>No pay-off, but the pad to hire again stays built: you won\u2019t get another without paying for it.${w.site != null && B.atPlace(S, w.site).length === 1 ? ' The float comes back to the bank.' : ''}</p><button class="wide" data-m="no">Keep them</button><button class="wide ghost" data-m="yes">Let them go</button>`); if (q.a === 'yes') { if (w.site != null && B.atPlace(S, w.site).length === 1) B.setFloat(S, w.site, 0); S.staff = S.staff.filter(x => x !== w); diary('Let ' + w.name + ' go.', false); save(); return staffMenu(); } return workerSheet(w); }
    return staffMenu();
  });
}
function diaryMenu() {
  paused = true;
  sheet(`<h2>Diary</h2><div class="diary">${S.diary.map(e => `<p class="${e.good ? 'g' : 'b'}"><i>Day ${e.d}</i> ${esc(e.t)}</p>`).join('') || '<p>Nothing yet.</p>'}</div>
    <p class="small">All time: ${S.sold} pies, ${money(Math.round(S.total))} taken.${S.nanLoans ? ' Nan has bailed you out ' + S.nanLoans + ' time' + (S.nanLoans > 1 ? 's' : '') + '.' : ''}</p><button class="big" data-m="close">Close</button>`).then(resume);
}
function settingsMenu() {
  paused = true;
  sheet(`<h2>Settings</h2><button class="wide" data-m="sound">${S.sound ? '\ud83d\udd0a Sound on' : '\ud83d\udd07 Sound off'}</button><button class="wide" data-m="name">Change your name</button><button class="wide" data-m="help">How to play</button><button class="wide ghost" data-m="reset">Start again</button><button class="big" data-m="close">Done</button>`).then(async r => {
    if (r.a === 'sound') { S.sound = !S.sound; save(); return settingsMenu(); }
    if (r.a === 'name') { const q = await sheet(`<h2>Your name</h2><input class="field" maxlength="16" value="${esc(S.name)}"><button class="big" data-m="ok">Save</button>`); if (q.text.trim()) S.name = q.text.trim(); save(); }
    if (r.a === 'help') await sheet(`<h2>How to play</h2><p>Put your thumb down anywhere and drag to walk.</p><p>Stand on a crate for a second to start buying what\u2019s in it. One flour and one filling in an oven make two pies. Pick them up from the oven\u2019s right tray, stand by the counter to put them out, and scoop the money off the pile.</p><p>Stand on a green pad for two seconds and money starts pouring in. When it\u2019s paid, it\u2019s built. Walking past costs nothing.</p><p>Bills come out every Sunday, from the blue bills tin first, then the bank. Stand on the tin to put money by, or tap the bar at the top to see what\u2019s due. If a pad would leave you short, it stops and warns you. Can\u2019t pay two weeks running and you lose the place.</p><p>Got a stack you can\u2019t use? Stand on the bin.</p><button class="big" data-m="ok">Got it</button>`);
    if (r.a === 'reset') { const q = await sheet(`<h2>Start again?</h2><p>Everything goes: the money, the shop, the skills.</p><button class="wide" data-m="no">Keep going</button><button class="wide ghost" data-m="yes">Wipe it and start again</button>`); if (q.a === 'yes') { localStorage.removeItem(KEY); S = null; return titleScreen(); } }
    resume();
  });
}
function resume() { paused = false; lastT = performance.now(); hud(); }

// ---------- story ----------
const STORY = {
  intro: [
    ['nan', 'Your grandad pushed this barrow round Kettlewick for forty years. Best pies in the county.'],
    ['nan', 'Then Crustco came. Forty shops across the north, all the same, all frozen. The market went quiet.'],
    ['mayor', 'The council is selling the market hall to Crustco. Nobody buys pies off a cart any more. That\u2019s progress.'],
    ['nan', 'Is it now. Thirty quid, my oven and the corner by the clock. Go on, love. Prove him wrong.'],
  ],
  rival: [['crane', 'Giles Crane. Crustco, regional. Cute barrow.'], ['crane', 'I give it a month. Nothing personal. It\u2019s just numbers.']],
  stall: [['mo', 'Mo, market inspector. Pitch fee\u2019s due every Sunday. First week\u2019s on me. Miss two after that and it goes to someone who\u2019ll pay.'], ['crane', 'A market stall. How quaint. We\u2019re opening a drive-through on the ring road.'], ['nan', 'Ignore him. Get some help on, love. You can\u2019t carry the whole market on two arms.']],
  shop: [['nan', 'The old cobbler\u2019s. Your grandad had his boots mended here.'], ['crane', 'I was about to buy this unit. You do know rent comes every week, whether people want pies or not?'], ['mayor', 'People are talking about you at the council. Keep it up and we may need a word.']],
  van: [['mayor', 'The high street\u2019s going up for sale, unit by unit. Crustco want all of it.'], ['nan', 'Then you\u2019d best get there first. You\u2019ve got the van.'], ['lad', 'The van\u2019s parked at the top of Cobbler\u2019s Lane. Stand by it to drive over. The shop keeps trading while you\u2019re gone.']],
  street: [
    ['crane', 'Welcome to the high street. Two of these units are ours already. The rest will be by Easter.'],
    ['frankie', 'Frankie Doyle, Kettlewick Gazette. Is it true you started out on a pie barrow by the clock?'],
    ['choice', [
      { t: 'Nan\u2019s barrow, and proud of it', fx: S => { S.rep = Math.min(100, S.rep + 3); }, then: [['frankie', 'Lovely. That\u2019s the headline sorted.']] },
      { t: 'Ask what Crustco are paying the council', fx: S => { S.story.asked = 1; }, then: [['frankie', 'Now that\u2019s a good question. Leave it with me.']] },
    ]],
    ['nan', 'Buy a unit, choose what it sells and put someone good in charge. You can\u2019t stand behind eight counters, love.'],
    ['nan', 'Pop in now and then. Takings go up when the boss is in, and somebody has to sort the leaks.'],
    ['nan', 'And mind the empty ones. If Crustco put in for a unit, you\u2019ve three days to beat them to it.'],
  ],
  unit1: [['asha', 'Asha Begum, councillor for this ward. Nice to see a local name over a shop door again.'], ['asha', 'Pryce won\u2019t like it. He\u2019s been very friendly with Crustco lately.'], ['nan', 'Every unit you open is a few more jobs round here. People remember that.']],
  crustbid: [['crane', 'We\u2019ve put in for {u}. Three days, then it\u2019s ours.'], ['nan', 'Unless you pay for it first. Go and stand on it.']],
  crusttook: [['crane', 'Signed and sealed. Nothing personal.'], ['nan', 'Let him have that one. Watch the others like a hawk.']],
  crustout: [['crane', 'Head office say {u} \u201cdoesn\u2019t fit the portfolio\u201d. Enjoy it while it lasts.'], ['nan', 'That\u2019s them blinking first. Get in there.']],
  okafor: [
    ['okafor', 'Forty-one years I\u2019ve cut hair on this street. My knees have had enough.'],
    ['okafor', 'Crane offered me a fortune for the lease. I\u2019d rather it went to the grandson of a man whose hair I cut every other Friday.'],
    ['choice', [
      { t: 'I\u2019ll take it, and keep your chair in the window', fx: S => { okaforFree(S); S.rep = Math.min(100, S.rep + 2); }, then: [['okafor', 'Good lad. Half price, and I\u2019ve told Crane to whistle.']] },
      { t: 'I can\u2019t afford it just yet', fx: S => okaforFree(S), then: [['okafor', 'Then I\u2019ll hold it for you. Half price, whenever you\u2019re ready.']] },
    ]],
  ],
  gazette: [
    ['frankie', 'Front page interview. Three shops on the high street in no time. What\u2019s the secret?'],
    ['choice', [
      { t: 'Nan\u2019s recipe and getting up at five', fx: S => { S.rep = Math.min(100, S.rep + 5); }, then: [['frankie', 'Readers love a nan.'], ['nan', 'I\u2019ll want a copy for the fridge.']] },
      { t: 'Crustco pies taste of the box they come in', fx: S => { S.street.civic += 5; S.street.angry = 1; }, then: [['frankie', 'Ooh. Can I quote you?'], ['crane', 'I read the Gazette. Expect us.']] },
      { t: 'Jobs for people from round here', fx: S => { S.rep = Math.min(100, S.rep + 3); S.street.civic += 3; }, then: [['asha', 'That\u2019s the line. Keep saying it.']] },
    ]],
  ],
  holt: [
    ['holt', 'Vivienne Holt. I run Crustco. Giles tells me you\u2019re a nuisance.'],
    ['holt', 'A quarter of a million for the lot. The barrow, the stall, the shop, the units. Walk away rich.'],
    ['choice', [
      { t: 'Not for sale', fx: S => { S.rep = Math.min(100, S.rep + 4); S.street.angry = 1; }, then: [['holt', 'Then we\u2019ll do this the expensive way.'], ['nan', 'Your grandad told them no as well. Twice.']] },
      { t: 'Ask why Mayor Pryce is always at your parties', fx: S => { S.story.asked = 1; }, then: [['holt', 'I have no idea what you mean.'], ['frankie', 'I do. Give me a week.']] },
    ]],
  ],
  charity: [['asha', 'The charity shop\u2019s moving to the new precinct. Their old unit by the Town Hall is up for lease.'], ['nan', 'Best spot on the street after the flagship. Crane will be after it.'], ['fx', S => { const U = S.street.units.u8; U.owner = 'empty'; U.type = null; }]],
  scandal: [
    ['frankie', 'Front page tomorrow. Mayor Pryce signed the market hall over to Crustco. For one pound. I\u2019ve got the papers.'],
    ['asha', 'There\u2019ll be an election. Someone has to stand against him.'],
    ['asha', 'I think it should be you. You\u2019ve put more into this town than he ever has.'],
    ['nan', 'Mayor. Your grandad would\u2019ve laughed his head off. Then he\u2019d have voted twice.'],
    ['lad', 'Stand for mayor on the Town Hall steps once the mayor\u2019s chain reaches 60%. Units, civic projects and your good name all count.'],
  ],
  campaign: [
    ['asha', 'Seven days. Leaflet the town every day, hold a rally on the steps, and keep the shops busy. People notice a busy shop.'],
    ['asha', 'The hustings are on day three. Think about what you\u2019ll say.'],
    ['mayor', 'You sell pies. I run a town. People know the difference.'],
    ['crane', 'Head office have asked me to help with Mr Pryce\u2019s campaign. Nothing personal.'],
  ],
  hustings: [
    ['mayor', 'My opponent wants to run Kettlewick like a pie shop. So go on. What would you actually do?'],
    ['choice', [
      { t: 'Get the market hall back for the traders', fx: S => { S.street.camp.boost += 6; }, then: [['asha', 'The room liked that. A lot.']] },
      { t: 'Cut the rates for local shops', fx: S => { S.street.camp.boost += 4; }, then: [['frankie', 'Popular with the shopkeepers, anyway.']] },
      { t: 'Free pies for everyone', fx: S => { S.street.camp.boost -= 3; }, then: [['mayor', 'Bribery, ladies and gentlemen.'], ['nan', 'Bit much, love.']] },
    ]],
  ],
  dirty: [['crane', 'Funny story in the Gazette today. A pie shop, a rat and a health inspector.'], ['fx', S => { if (S.rep < 70) S.street.camp.boost -= 5; }], ['frankie', 'Not my story, for the record. Crustco paid for that page.']],
  won: [
    ['mayor', 'I... congratulate my opponent.'],
    ['nan', 'Come here. Let me put this on you.'],
    ['nan', 'Your grandad pushed that barrow for forty years so you could do this. Look at you.'],
    ['crane', 'Head office are reviewing our position in Kettlewick. I may be reviewed with it.'],
    ['asha', 'Right then, Mayor {name}. First job: the market hall goes back to the traders.'],
    ['lad', 'You\u2019re the Mayor of Kettlewick. Rent on your units is halved and Crustco are packing up, one unit at a time. Keep trading: the town\u2019s yours.'],
  ],
  lostvote: [['mayor', 'The people have spoken. Pies are not policy.'], ['asha', '{u}% of the vote. Close. We go again in two weeks.'], ['nan', 'Your grandad lost the lot twice and built it back both times. Chin up.']],
  lost: [['crane', 'Told you. Nothing personal.'], ['nan', 'Chin up. Your grandad lost the lot twice and built it back both times.']],
};
const WHO = { nan: 'Nan', crane: 'Giles Crane', mayor: 'Mayor Pryce', mo: 'Mo', lad: () => S.name || 'You', frankie: 'Frankie Doyle, the Gazette', asha: 'Councillor Asha Begum', okafor: 'Mr Okafor', holt: 'Vivienne Holt, Crustco' };
// a story is lines of [who, text]. ['choice', [{ t, fx, then }]] asks; ['fx', fn] just happens. {name} and {u} fill in.
const fill = t => t.replace(/\{name\}/g, S.name || 'love').replace(/\{u\}/g, S.story.ctx || 'that unit');
async function storyLines(lines) {
  for (const L of lines) {
    if (L[0] === 'fx') { L[1](S); continue; }
    if (L[0] === 'choice') {
      const r = await sheet(`<div class="story choice"><p class="small">What do you say?</p>${L[1].map((c, i) => `<button class="wide" data-m="c" data-v="${i}">${esc(fill(c.t))}</button>`).join('')}</div>`, 'storyw');
      const c = L[1][+r.v] || L[1][0]; if (c.fx) c.fx(S); if (c.then) await storyLines(c.then); continue;
    }
    const [who, t] = L;
    const p = sheet(`<div class="story"><div class="por"></div><div><b>${esc(typeof WHO[who] === 'function' ? WHO[who]() : WHO[who])}</b><p>${esc(fill(t))}</p></div></div><button class="big" data-m="next">Next</button>`, 'storyw');
    const por = document.querySelector('.storyw .por'); if (por) por.appendChild(portrait(who, who === 'crane' || who === 'holt' ? 'smug' : 'happy'));
    await p;
  }
}
async function story(key) {
  await storyLines(STORY[key]);
  S.story[key] = 1; save();
}

// ---------- title and start ----------
function titleScreen() {
  view.name = 'title';
  ui.innerHTML = `<div class="title"><h1>Barrow<small>to</small>Mayor</h1><p>From a pie barrow on a wet corner to the mayor\u2019s chain.</p>
    <button class="big" data-a="${S ? 'continue' : 'new'}">${S ? 'Carry on' : 'Start'}</button></div>`;
}
async function newGame() {
  S = B.fix(B.newSave()); S.forecast = 'cloud'; view.name = 'story'; ui.innerHTML = '';
  await story('intro');
  const r = await sheet(`<h2>What do they call you?</h2><p>The name on the barrow.</p><input class="field" maxlength="16" placeholder="Your name"><button class="big" data-m="ok">That\u2019s me</button>`);
  S.name = (r.text || '').trim() || 'Danny';
  diary('Took Nan\u2019s barrow out for the first time.', true);
  save(); playScreen(); lastT = performance.now();
}
async function awayCheck() {
  if (!S) return;
  const hours = (Date.now() - (S.lastSeen || Date.now())) / 3600000;
  if (hours < 1) { S.lastSeen = Date.now(); return; }
  paused = true;
  const o = B.away(S, Math.min(48, hours), rnd);
  S.lastSeen = Date.now();
  o.events.forEach(e => diary(e.t, e.good)); if (o.sold) diary('Staff sold ' + o.sold + ' pies while you were out.', true);
  save();
  if (o.events.length || o.sold) {
    const h = Math.round(hours);
    await sheet(`<h2>While you were away</h2><p class="small">${h > 47 ? 'Two days and more' : h + ' hour' + (h === 1 ? '' : 's')}. Luck: ${Math.round(B.goodChance(S) * 100)}% good.</p>
      ${o.sold ? `<p class="g">\ud83e\uddd1\u200d\ud83c\udf73 Your staff kept going and sold ${o.sold} pies: +${money(Math.round(o.take))}</p>` : S.staff.length ? '' : '<p class="small">Nobody was minding the place. Staff keep it going while you\u2019re away.</p>'}
      <div class="diary">${o.events.map(e => `<p class="${e.good ? 'g' : 'b'}">${e.good ? '\ud83c\udf40' : '\u26c8\ufe0f'} ${esc(e.t)}</p>`).join('')}</div>
      <button class="big" data-m="ok">Right then</button>`);
  }
  resume();
}

// ---------- input ----------
ui.addEventListener('click', e => {
  const b = e.target.closest('[data-a]'); if (!b) return;
  const a = b.dataset.a; sfx.tap();
  if (a === 'new') return newGame();
  if (a === 'continue') { playScreen(); return awayCheck(); }
  if (a === 'skills') return skillsMenu();
  if (a === 'staff') return staffMenu();
  if (a === 'bills') return billsMenu();
  if (a === 'diary') return diaryMenu();
  if (a === 'settings') return settingsMenu();
});
// floating joystick: thumb down anywhere that isn't a button
cv.addEventListener('pointerdown', e => { if (view.name !== 'play' || paused) return; joy = { x: e.clientX, y: e.clientY, kx: e.clientX, ky: e.clientY, id: e.pointerId }; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
cv.addEventListener('pointermove', e => {
  if (!joy || e.pointerId !== joy.id) return;
  let dx = e.clientX - joy.x, dy = e.clientY - joy.y; const d = Math.hypot(dx, dy), m = 46;
  if (d > m) { joy.x += dx - dx / d * m; joy.y += dy - dy / d * m; dx = e.clientX - joy.x; dy = e.clientY - joy.y; }
  joy.kx = e.clientX; joy.ky = e.clientY;
  const dd = Math.max(1, Math.hypot(dx, dy)), kk = Math.min(1, dd / m); mv = dd > 5 ? [dx / dd * kk, dy / dd * kk] : [0, 0];
});
const up = e => { if (joy && (!e || e.pointerId === joy.id)) { joy = null; mv = [0, 0]; } };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
// keyboard, for testing on a computer
const keys = {};
addEventListener('keydown', e => { keys[e.key] = 1; }); addEventListener('keyup', e => { keys[e.key] = 0; });

// ---------- the loop ----------
function frame(now) {
  const dt = Math.min(0.05, (now - lastT) / 1000); lastT = now;
  const t = now / 1000;
  if (S && view.name === 'play') {
    if (!paused) {
      const ev = [];
      let m = mv; if (keys.ArrowLeft || keys.ArrowRight || keys.ArrowUp || keys.ArrowDown) m = [(keys.ArrowRight ? 1 : 0) - (keys.ArrowLeft ? 1 : 0), (keys.ArrowDown ? 1 : 0) - (keys.ArrowUp ? 1 : 0)];
      B.step(S, dt, ev, true);
      if (S.where === 'street' && S.street) B.streetPlayer(S, dt, (m[0] || m[1]) ? m : null, ev); else B.player(S, dt, (m[0] || m[1]) ? m : null, ev);
      handle(ev);
      crossT -= dt; brokeT -= dt; fullT -= dt; lockT -= dt; if (nanT > 0) { nanT -= dt; if (nanT <= 0) nanTip(); }
      nanTip();
      saveT += dt; if (saveT > 5) { saveT = 0; save(); }
      beats(dt);
    }
    render(paused ? 0 : dt, t); hud();
  } else drawTitleBg(dt, t);
  requestAnimationFrame(frame);
}
function drawTitleBg(dt, t) {
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  const grd = g.createLinearGradient(0, 0, 0, ch); grd.addColorStop(0, '#3b2a4a'); grd.addColorStop(1, '#c9763a'); g.fillStyle = grd; g.fillRect(0, 0, cw, ch);
  for (let i = 0; i < 14; i++) { const x = (i * 97 + t * 20) % (cw + 80) - 40, y = (i * 173) % ch; item(B.PIE_IDS[i % 5], x, y, 2.4); }
}
document.addEventListener('visibilitychange', () => { if (document.hidden) save(); else { lastT = performance.now(); if (view.name === 'play' && !paused) awayCheck(); } });
addEventListener('resize', resize);
load(); resize(); titleScreen(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
window.__bar = { get S() { return S; }, set S(v) { S = v; }, B, save, playScreen, awayCheck, get view() { return view; }, setMove: v => { mv = v; } };
})();
