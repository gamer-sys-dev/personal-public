// Ground Up: the places, drawn as they stand. draw(g, chapter, q, o, t) where q[job] is 0 not done, 1 patched, 2 proper.
// The board is 400 x 430. o: { paint: colour, go: 0 to 1 as the van drives off }.
(function (root) {
'use strict';
const TAU = Math.PI * 2; let g, close = 0, pos = {};
const shade = (h, k) => { const n = parseInt(h.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
const box = (x, y, w, h, r, c) => { g.fillStyle = c; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
const disc = (x, y, r, c) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, Math.max(0, r), 0, TAU); g.fill(); };
const oval = (x, y, a, b, c) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, a, b, 0, 0, TAU); g.fill(); };
const line = (c, w, ...p) => { g.strokeStyle = c; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.stroke(); };
const poly = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); g.fill(); };
const text = (s, x, y, z, c) => { g.font = `900 ${z}px system-ui,sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = c; g.fillText(s, x, y); };
const grad = (y0, y1, ...c) => { const q = g.createLinearGradient(0, y0, 0, y1); c.forEach((k, i) => q.addColorStop(i / (c.length - 1), k)); return q; };
const rnd = i => { const x = Math.sin(i * 127.1) * 43758.5; return x - Math.floor(x); };

// ---------- people ----------
const LOOK = { you: { skin: '#d9a47c', hat: '#e0702f', coat: '#4a6b8a' }, tash: { skin: '#8d5a3c', hood: '#8b4f9e', coat: '#8b4f9e', hair: '#2b1d1a' }, bev: { skin: '#eec3a0', bun: '#c9c6c2', coat: '#2f8f86', apron: 1 }, idris: { skin: '#b98055', cap: '#5a5148', coat: '#6d5b3e', beard: '#e6e2da' } };
function head(L, x, y, r) {
  if (L.hood) { disc(x, y - r * .05, r * 1.28, shade(L.hood, -.2)); } if (L.bun) { disc(x, y - r * 1.15, r * .5, L.bun); disc(x, y - r * .1, r * 1.12, L.bun); }
  disc(x, y, r, L.skin); if (L.hair) { g.fillStyle = L.hair; g.beginPath(); g.arc(x, y, r, Math.PI * 1.05, -Math.PI * .05); g.quadraticCurveTo(x, y - r * .2, x - r, y - r * .1); g.fill(); } if (L.bun) { g.fillStyle = L.bun; g.beginPath(); g.arc(x, y, r * 1.02, Math.PI * 1.1, -Math.PI * .1); g.quadraticCurveTo(x, y - r * .6, x - r * .95, y - r * .3); g.fill(); }
  if (L.beard) { g.fillStyle = L.beard; g.beginPath(); g.arc(x, y + r * .1, r * .98, .1, Math.PI - .1); g.quadraticCurveTo(x, y + r * .1, x + r * .96, y + r * .2); g.fill(); }
  if (L.hat) { g.fillStyle = L.hat; g.beginPath(); g.arc(x, y - r * .25, r * 1.04, Math.PI, 0); g.fill(); box(x - r * 1.12, y - r * .45, r * 2.24, r * .4, r * .18, shade(L.hat, -.2)); } if (L.cap) { g.fillStyle = L.cap; g.beginPath(); g.ellipse(x, y - r * .5, r * 1.12, r * .62, 0, Math.PI, 0); g.fill(); box(x - r * .2, y - r * .58, r * 1.7, r * .24, r * .12, shade(L.cap, -.25)); }
}
function person(who, x, y, k, sit) { if (close) return; pos[who] = [x, y - (sit ? 58 : 76) * k]; const L = LOOK[who]; oval(x, y, 15 * k, 4 * k, 'rgba(0,0,0,.3)'); if (sit) { box(x - 13 * k, y - 11 * k, 30 * k, 11 * k, 5 * k, '#2c3542'); box(x - 12 * k, y - 34 * k, 21 * k, 28 * k, 8 * k, L.coat); head(L, x - 1 * k, y - 42 * k, 9 * k); } else { box(x - 8 * k, y - 22 * k, 7 * k, 22 * k, 3, '#2c3542'); box(x + 1 * k, y - 22 * k, 7 * k, 22 * k, 3, '#2c3542'); box(x - 11 * k, y - 50 * k, 22 * k, 33 * k, 8 * k, L.coat); if (L.apron) box(x - 8 * k, y - 42 * k, 16 * k, 27 * k, 3 * k, '#f2ede0'); head(L, x, y - 59 * k, 9.5 * k); } }
function dog(x, y, t, k) { if (close) return; k = k || 1; pos.dog = [x + 10, y - 34 * k]; oval(x, y, 16 * k, 3.5 * k, 'rgba(0,0,0,.3)'); line('#a3713f', 4 * k, [x - 13 * k, y - 14 * k], [x - 20 * k, y - 21 * k + Math.sin(t * 9) * 3]); for (const a of [-9, -4, 6, 10]) box(x + a * k - 2 * k, y - 9 * k, 4 * k, 9 * k, 1, '#8f6236'); box(x - 14 * k, y - 18 * k, 27 * k, 12 * k, 6 * k, '#b9824c'); disc(x + 14 * k, y - 21 * k, 8 * k, '#b9824c'); box(x + 16 * k, y - 22 * k, 10 * k, 7 * k, 3 * k, '#d8b083'); disc(x + 25 * k, y - 20 * k, 1.8 * k, '#221814'); disc(x + 16 * k, y - 23 * k, 1.5 * k, '#221814'); oval(x + 9 * k, y - 22 * k, 3 * k, 6 * k, '#7d5230'); }
// a face for the talking panel
function face(ctx, who, s) {
  g = ctx; const L = LOOK[who], c = s / 2; g.save(); g.beginPath(); g.roundRect(0, 0, s, s, s * .18); g.clip(); g.fillStyle = { you: '#2f5b66', tash: '#c9a7d6', bev: '#f3c98b', idris: '#9db8a5', dog: '#e6c25a' }[who] || '#2f5b66'; g.fillRect(0, 0, s, s);
  if (who === 'dog') { oval(c - s * .24, c - s * .06, s * .1, s * .2, '#7d5230'); oval(c + s * .24, c - s * .06, s * .1, s * .2, '#7d5230'); disc(c, c, s * .26, '#b9824c'); oval(c, c + s * .12, s * .16, s * .12, '#e2bf95'); oval(c, c + s * .06, s * .06, s * .045, '#221814'); for (const k of [-1, 1]) disc(c + k * s * .1, c - s * .05, s * .03, '#221814'); line('#6b4426', s * .018, [c, c + s * .1], [c, c + s * .16], [c - s * .05, c + s * .18]); oval(c + s * .02, c + s * .23, s * .04, s * .06, '#ef7f86'); g.restore(); return; }
  box(c - s * .34, s * .74, s * .68, s * .5, s * .16, L.coat); if (L.apron) box(c - s * .18, s * .8, s * .36, s * .3, s * .03, '#f2ede0'); box(c - s * .08, s * .62, s * .16, s * .18, 0, shade(L.skin, -.15)); head(L, c, c, s * .24);
  for (const k of [-1, 1]) { disc(c + k * s * .085, c + s * .01, s * .024, '#2a1c18'); line(L.beard || (L.bun ? '#a8a39c' : '#3a2620'), s * .02, [c + k * s * .05, c - s * .055], [c + k * s * .125, c - s * .06]); } line(shade(L.skin, -.3), s * .02, [c, c + s * .02], [c + s * .015, c + s * .065]); g.strokeStyle = '#7a3b30'; g.lineWidth = s * .022; g.lineCap = 'round'; g.beginPath(); g.arc(c, c + s * .08, s * .07, .35, Math.PI - .35); g.stroke(); g.restore();
}

// ---------- the arches, a wet night ----------
function bricks(x, y, w, h, c, m) { box(x, y, w, h, 0, m); let i = 0; for (let r = 0; r * 11 < h; r++) for (let q = -(r % 2) * 11; q < w; q += 22, i++) { const a = Math.max(0, q), b = Math.min(w, q + 20.5); if (b > a) { g.fillStyle = shade(c, (rnd(i) - .5) * .16); g.fillRect(x + a, y + r * 11, b - a, Math.min(9.5, h - r * 11)); } } }
function arches(q, t) {
  const lit = q[3]; g.fillStyle = grad(0, 200, '#101b33', '#2b3b5c'); g.fillRect(0, 0, 400, 430);
  for (let i = 0; i < 11; i++) { const h = 30 + rnd(i) * 60; box(i * 40 - 10, 96 - h, 36, h, 0, '#17233d'); for (let k = 0; k < 5; k++) if (rnd(i * 9 + k) > .55) box(i * 40 - 3 + (k % 2) * 13, 100 - h + (k >> 1) * 13, 6, 7, 0, 'rgba(255,214,120,.5)'); }
  bricks(0, 92, 400, 238, '#7b5146', '#4c332e'); box(0, 84, 400, 14, 0, '#8f6a5c'); box(0, 98, 400, 4, 0, 'rgba(0,0,0,.3)');
  // the arch
  const arch = (r, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(130 - r, 332); g.lineTo(130 - r, 222); g.arc(130, 222, r, Math.PI, 0); g.lineTo(130 + r, 332); g.closePath(); g.fill(); }; arch(100, '#a07a69'); for (let i = 0; i <= 14; i++) { const a = Math.PI + i * Math.PI / 14; line('rgba(60,38,32,.6)', 1.5, [130 + Math.cos(a) * 88, 222 + Math.sin(a) * 88], [130 + Math.cos(a) * 100, 222 + Math.sin(a) * 100]); } arch(88, lit ? '#53423c' : '#1c1a20');
  if (lit) { g.save(); g.beginPath(); g.moveTo(42, 332); g.lineTo(42, 222); g.arc(130, 222, 88, Math.PI, 0); g.lineTo(218, 332); g.clip(); const G = g.createRadialGradient(130, 196, 4, 130, 210, 130), k = lit > 1 ? 1 : .6 + (Math.sin(t * 13) * Math.sin(t * 3.1) > .5 ? -.25 : 0); G.addColorStop(0, `rgba(255,214,130,${.85 * k})`); G.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = G; g.fillRect(30, 120, 200, 220); g.restore(); }
  line('#15161a', 2, [130, 136], [130, 176]); poly('#30353a', [118, 184], [142, 184], [136, 174], [124, 174]); disc(130, 187, 5, lit ? '#fff1c0' : '#4d5054');
  g.fillStyle = grad(330, 430, '#3d4650', '#252c35'); g.fillRect(0, 330, 400, 100); box(0, 328, 400, 6, 0, '#5d666f'); for (let i = 0; i < 9; i++) line('rgba(0,0,0,.18)', 1, [i * 50 - 20, 334], [i * 58 - 60, 430]);
  for (const [x, y, w] of [[60, 402, 40], [270, 388, 52], [180, 418, 30]]) { oval(x, y, w, 6, '#4d6078'); oval(x + 6, y - 1, w * .6, 2.5, 'rgba(190,215,240,.3)'); }
  // the tap on the wall
  line(q[1] ? '#b58a4a' : '#5f5a55', 5, [22, 330], [22, 268], [30, 268]); box(26, 262, 13, 10, 3, q[1] ? '#d6a558' : '#6d6761'); line(q[1] ? '#e5484d' : '#54504c', 4, [27, 257], [38, 257]); if (q[1]) { box(28, 312, 22, 18, 3, '#7f98a6'); box(26, 310, 26, 4, 2, '#a9bfca'); line('rgba(150,210,250,.9)', 3, [37, 273], [37, 311]); if (q[1] === 1) for (let i = 0; i < 2; i++) disc(21 - i * 3, 285 + (t * 60 + i * 20) % 45, 2, '#8fd0f5'); } else { poly('#5f5a55', [14, 324], [32, 330], [10, 331]); }
  // rubbish, then a dry spot
  if (!q[0]) { for (const [x, y, r, c] of [[78, 320, 20, '#23262c'], [106, 314, 24, '#2f333b'], [92, 296, 19, '#282b32'], [138, 322, 17, '#353a42']]) { oval(x, y, r, r * .85, c); line('#4a4f58', 2, [x - 3, y - r * .8], [x, y - r * 1.05], [x + 4, y - r * .8]); oval(x - r * .3, y - r * .3, r * .22, r * .12, 'rgba(255,255,255,.14)'); } box(118, 284, 30, 24, 2, '#8a6a48'); box(131, 284, 4, 24, 0, '#b09068'); } else { box(68, 322, 66, 11, 5, '#a3653f'); box(68, 318, 20, 10, 5, '#d8cbb4'); box(88, 319, 46, 11, 4, '#4f7a5c'); if (q[0] === 1) oval(66, 328, 9, 7, '#2a2d34'); }
  // pallets
  const pal = (x, y, a, c) => { g.save(); g.translate(x, y); g.rotate(a); for (let i = 0; i < 4; i++) box(-21, -19 + i * 10, 42, 7, 1, shade(c, i % 2 ? -.08 : 0)); for (const u of [-17, 0, 14]) box(u, -19, 4, 37, 0, shade(c, -.3)); g.restore(); };
  if (!q[2]) { pal(186, 322, 1.35, '#8d7250'); pal(178, 308, 1.8, '#7d6446'); pal(194, 296, 1.15, '#957a56'); } else { pal(192, 311, 0, '#b08d60'); pal(192, 273, q[2] === 1 ? .1 : 0, '#a5835a'); line('#3f7fae', 2, [172, 254], [215, 254]); if (q[2] > 1) box(170, 250, 46, 9, 3, '#3f7fae'); }
  if (q[0]) { person('tash', 154, 333, .92, 1); dog(108, 350, t); } else person('tash', 56, 352, 1);
  if (q[0]) person('you', 232, 394, 1.1); else person('you', 250, 392, 1.1);
  // Bev's
  const P = q[5] ? '#2c8fa8' : '#6d6a62'; box(262, 176, 138, 156, 0, P); box(262, 176, 138, 5, 0, shade(P, .2)); if (!q[5]) for (const [x, y, w] of [[268, 300, 12], [382, 210, 13], [300, 318, 18], [376, 290, 14]]) oval(x, y, w, 7, '#8f8a7e'); if (q[5] === 1) { oval(392, 322, 14, 8, '#6d6a62'); oval(268, 324, 9, 6, '#6d6a62'); }
  box(272, 186, 118, 24, 3, q[5] ? '#f7efd9' : '#8d877a'); text('BEV\u2019S CAF\u00c9', 331, 199, 14, q[5] ? '#1c5d70' : '#5e594f'); for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#f3ede0' : q[5] ? '#e5604d' : '#8c5b52'; g.beginPath(); g.moveTo(270 + i * 15.3, 216); g.lineTo(285.3 + i * 15.3, 216); g.lineTo(286.5 + i * 15.6 - 2, 232); g.arc(277 + i * 15.6, 232, 7.6, 0, Math.PI); g.closePath(); g.fill(); }
  box(276, 242, 66, 52, 3, '#2d2019'); box(279, 245, 60, 46, 2, '#ffcf73'); box(279, 280, 60, 11, 0, '#a86e3a'); if (q[4]) { box(286, 262, 16, 18, 3, '#c9d2d6'); box(284, 259, 20, 4, 2, '#9fb0b7'); } person('bev', 320, 296, .82); box(276, 288, 66, 6, 2, '#6d4a2d'); for (let i = 0; i < 3; i++) { g.globalAlpha = .25; disc(293 + Math.sin(t * 1.4 + i) * 3, 252 - (t * 9 + i * 7) % 20, 3, '#fff'); g.globalAlpha = 1; }
  box(350, 244, 36, 88, 3, shade(P, -.3)); box(355, 250, 26, 30, 2, q[4] ? '#ffcf73' : '#2a2a2c'); disc(380, 292, 2.4, '#ffd23f'); if (!q[4]) { box(346, 306, 26, 26, 2, '#9b7650'); box(370, 310, 24, 22, 2, '#86643f'); box(354, 284, 24, 23, 2, '#a98358'); g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(357, 306, 3, 26); g.fillRect(364, 284, 3, 23); } else if (q[4] === 1) box(388, 312, 18, 20, 2, '#9b7650');
  g.fillStyle = 'rgba(255,200,110,.13)'; poly('rgba(255,200,110,.13)', [276, 332], [342, 332], [366, 400], [246, 400]);
  for (let i = 0; i < 46; i++) { const x = (rnd(i) * 460 - t * 30) % 430, y = (rnd(i + 60) * 430 + t * (330 + rnd(i) * 120)) % 430, X = x < 0 ? x + 430 : x; if (X > 42 && X < 218 && y > 150 && y < 334) continue; line('rgba(180,205,235,.28)', 1.2, [X, y], [X - 3, y + 12]); }
}

// ---------- the yard, a dry morning ----------
const CARC = ['#b5483f', '#3f7f95', '#c7a23c', '#6d8f58', '#8a7fa6'];
function wreck(x, y, c, k) { k = k || 1; box(x - 34 * k, y - 16 * k, 68 * k, 15 * k, 5 * k, c); poly(shade(c, -.12), [x - 21 * k, y - 15 * k], [x - 13 * k, y - 28 * k], [x + 13 * k, y - 28 * k], [x + 22 * k, y - 15 * k]); poly('#26343a', [x - 16 * k, y - 16 * k], [x - 11 * k, y - 25 * k], [x - 1 * k, y - 25 * k], [x - 1 * k, y - 16 * k]); poly('#26343a', [x + 2 * k, y - 16 * k], [x + 2 * k, y - 25 * k], [x + 11 * k, y - 25 * k], [x + 17 * k, y - 16 * k]); for (const s of [-20, 20]) { disc(x + s * k, y - 2 * k, 7 * k, '#1d2124'); disc(x + s * k, y - 2 * k, 3 * k, '#8d979b'); } oval(x + 5 * k, y - 8 * k, 6 * k, 3 * k, 'rgba(110,60,30,.5)'); }
const tyre = (x, y, r) => { oval(x, y, r, r * .42, '#1b1e21'); oval(x, y - 1, r * .5, r * .18, '#3f464a'); };
function van(q, x, y, o, t) {
  const painted = q[13], base = painted ? o.paint || '#4f9fd6' : '#a9a596', dk = shade(base, -.22); g.save(); g.translate(x, y); if (o.go) g.translate(0, Math.sin(t * 24) * .8);
  oval(0, 4, 122, 9, 'rgba(0,0,0,.28)');
  g.fillStyle = base; g.beginPath(); g.moveTo(-112, -14); g.lineTo(-112, -98); g.quadraticCurveTo(-112, -112, -98, -112); g.lineTo(62, -112); g.quadraticCurveTo(74, -112, 81, -100); g.lineTo(98, -64); g.quadraticCurveTo(114, -60, 116, -44); g.lineTo(116, -14); g.closePath(); g.fill();
  g.fillStyle = painted ? '#f6f0e2' : shade(base, .14); g.beginPath(); g.moveTo(-112, -78); g.lineTo(-112, -98); g.quadraticCurveTo(-112, -112, -98, -112); g.lineTo(62, -112); g.quadraticCurveTo(74, -112, 81, -100); g.lineTo(91, -78); g.closePath(); g.fill();
  box(-112, -80, 204, 3, 0, dk); box(-113, -20, 230, 9, 3, painted ? '#d9dfe0' : '#7d7a70');
  poly('#28404a', [44, -100], [66, -100], [84, -64], [44, -64]); poly('rgba(255,255,255,.2)', [50, -98], [58, -98], [70, -66], [60, -66]);
  // the side door, slid open so you can see in
  box(-74, -101, 92, 82, 4, '#1b1714'); if (q[10]) { box(-72, -26, 88, 7, 1, q[10] > 1 ? '#c99a63' : '#a88355'); for (let i = 1; i < 6; i++) box(-72 + i * 15, -26, 1, 7, 0, '#7a5836'); if (q[10] === 1) box(-40, -27, 17, 7, 1, '#7f93a0'); box(-72, -99, 88, 73, 2, '#3a2d24'); } else { poly('#5e4630', [-72, -19], [-72, -27], [-48, -24], [-52, -19]); poly('#5e4630', [-20, -19], [-14, -25], [14, -29], [16, -19]); line('#4a3626', 4, [-44, -20], [-28, -36]); line('#7a5a3a', 1, [-66, -30], [-62, -38]); }
  if (q[12]) { g.save(); const G = g.createRadialGradient(-28, -86, 2, -28, -80, 60); G.addColorStop(0, 'rgba(255,214,130,.75)'); G.addColorStop(1, 'rgba(255,180,90,0)'); g.fillStyle = G; g.fillRect(-72, -99, 88, 73); g.restore(); box(-70, -46, 50, 10, 3, '#d8cbb4'); box(-70, -40, 50, 14, 2, '#8a5f3a'); box(-70, -50, 15, 9, 4, '#f6f0e2'); box(-52, -47, 32, 9, 3, '#c9563f'); box(-12, -52, 26, 26, 2, '#8a5f3a'); box(-8, -60, 13, 8, 3, '#d9dfe0'); line('#d9dfe0', 2, [5, -58], [9, -61]); box(-14, -78, 30, 3, 0, '#8a5f3a'); for (let i = 0; i < 3; i++) box(-11 + i * 8, -86, 5, 8, 1, ['#e2ab33', '#5b9a62', '#cc5a43'][i]); disc(-28, -90, 4, '#fff1c0'); if (q[12] > 1) for (const s of [-74, 8]) { poly('#e8776b', [s, -101], [s + 12, -101], [s + 8, -70], [s, -58]); } }
  box(-120, -103, 47, 84, 4, dk); box(-117, -100, 41, 78, 3, base); box(-111, -96, 29, 22, 3, '#28404a'); if (q[12]) box(-111, -96, 29, 7, 0, '#e8776b'); box(-82, -56, 4, 12, 2, '#2b2f31');
  line(dk, 1.5, [40, -108], [40, -22]); line(dk, 1.5, [88, -62], [86, -22]); box(46, -54, 11, 4, 2, '#2b2f31');
  if (!painted) for (const [a, b, w, h] of [[-96, -30, 13, 7], [60, -30, 14, 8], [102, -34, 9, 8], [24, -100, 8, 5], [-52, -106, 16, 4], [30, -50, 6, 9]]) oval(a, b, w, h, 'rgba(148,82,40,.72)'); else if (painted === 1) { oval(62, -29, 10, 5, '#a9a596'); oval(-98, -27, 9, 5, '#a9a596'); } else box(-112, -48, 38, 4, 0, '#f6f0e2');
  if (painted > 1) box(18, -48, 98, 4, 0, '#f6f0e2');
  const on = q[9]; box(106, -48, 11, 14, 4, on ? '#fff3b8' : '#6b6a63'); box(106, -31, 10, 6, 2, on > 1 ? '#ff9a2b' : '#8a6a3c'); box(-121, -44, 5, 14, 2, on ? '#ff5a4d' : '#6e3a34'); if (on) { const G = g.createLinearGradient(116, 0, 190, 0); G.addColorStop(0, 'rgba(255,243,184,.55)'); G.addColorStop(1, 'rgba(255,243,184,0)'); poly(G, [116, -46], [190, -62], [190, -8], [116, -36]); }
  for (const s of [-78, 70]) { g.fillStyle = '#23201d'; g.beginPath(); g.arc(s, -12, 24, Math.PI, 0); g.fill(); if (q[8]) { disc(s, -7, 18, '#1b1e21'); const h = q[8] === 1 && s > 0; disc(s, -7, 10, h ? '#b5753f' : '#cdd5d8'); g.save(); g.translate(s, -7); g.rotate((o.go || 0) * 40); for (let i = 0; i < 5; i++) disc(Math.cos(i * 1.257) * 6, Math.sin(i * 1.257) * 6, 1.6, '#5a6468'); disc(0, 0, 2.6, '#5a6468'); g.restore(); } else { box(s - 15, -12, 30, 8, 1, '#9c5444'); box(s - 12, -4, 24, 8, 1, '#8a4a3c'); } }
  if (q[15]) { line('#4a5054', 3, [-92, -114], [54, -114]); box(-84, -132, 40, 18, 3, '#9b7650'); box(-40, -138, 28, 24, 3, '#4f7a5c'); box(-8, -129, 46, 15, 6, '#c9563f'); line('#e6dfcf', 1.5, [-86, -124], [-30, -139], [40, -124]); }
  if (o.go || q[15]) { head(LOOK.you, 62, -76, 8); g.save(); g.beginPath(); g.rect(44, -100, 40, 36); g.clip(); g.restore(); }
  g.restore();
}
function yard(q, o, t) {
  g.fillStyle = grad(0, 250, '#8cc4de', '#f3dfb8'); g.fillRect(0, 0, 400, 430); disc(330, 66, 22, '#fff3cf'); for (const [x, y, s] of [[70, 52, 1], [210, 88, .7], [300, 34, .8]]) { const X = (x + t * 3 * s) % 460 - 30; g.globalAlpha = .75; for (const [a, b, r] of [[-20, 4, 12], [0, 0, 17], [20, 5, 12]]) disc(X + a * s, y + b * s, r * s, '#fff'); g.globalAlpha = 1; }
  // a crane, stacks of cars, the fence
  line('#c98a2b', 7, [48, 250], [48, 70], [150, 52]); line('#c98a2b', 3, [48, 96], [96, 62]); line('#444', 1.5, [140, 54], [140, 92]); oval(140, 96, 12, 5, '#454c50');
  for (const [x, n] of [[232, 5], [300, 4], [366, 6]]) for (let i = 0; i < n; i++) wreck(x + (rnd(x + i) - .5) * 10, 250 - i * 25, CARC[(i + (x | 0)) % 5], .92);
  for (let i = 0; i < 27; i++) box(i * 15, 206, 14.5, 112, 0, i % 2 ? '#7e8f92' : '#8c9d9f'); box(0, 204, 400, 5, 0, '#5f6e71'); for (const [x, y, w] of [[60, 300, 24], [250, 310, 34], [340, 212, 20]]) oval(x, y, w, 9, 'rgba(150,84,44,.4)'); box(18, 222, 86, 26, 3, '#f6f0e2'); text('IDRIS & SON', 61, 236, 12, '#7a3b2b');
  g.fillStyle = grad(314, 430, '#b49a78', '#8e7657'); g.fillRect(0, 314, 400, 116); for (let i = 0; i < 40; i++) oval(rnd(i) * 400, 322 + rnd(i + 50) * 104, 3 + rnd(i) * 5, 1.5, 'rgba(70,50,30,.22)');
  // the gates at the right
  if (q[14]) { box(352, 214, 48, 104, 0, '#bfe0ec'); box(352, 290, 48, 28, 0, '#9aa39d'); poly('#6b7a7d', [352, 212], [340, 204], [340, 330], [352, 318]); if (q[14] === 1) wreck(384, 326, CARC[0], .6); } else { box(352, 210, 46, 106, 0, '#5f6e71'); for (let i = 0; i < 4; i++) box(356 + i * 11, 214, 3, 100, 0, '#4b585b'); wreck(362, 338, CARC[4], .8); wreck(372, 316, CARC[1], .8); }
  if (!o.gone) van(q, 190 + (o.go ? o.go * o.go * 420 : 0), 352, o, t);
  if (!q[11] && q[7]) { oval(300, 360, 30, 6, '#5a7f6d'); for (let i = 0; i < 4; i++) { const f = (t * .5 + i / 4) % 1; g.globalAlpha = .5 * (1 - f); disc(300 + Math.sin(i * 3 + t) * 7, 292 - f * 50, 5 + f * 9, '#fff'); g.globalAlpha = 1; } } else if (q[11] === 1) { oval(302, 360, 9, 2.6, '#5a7f6d'); disc(302, 340 + (t * 34) % 20, 1.8, '#5a7f6d'); }
  // what's piled on the van until it's dug out
  if (!q[7]) { for (const [x, y, r] of [[96, 350, 22], [96, 340, 21], [98, 330, 22], [262, 356, 23], [262, 346, 22], [310, 352, 20]]) tyre(x, y, r); box(128, 302, 62, 52, 3, '#c9ccc8'); disc(159, 330, 17, '#7f8b8f'); disc(159, 330, 12, '#2c363a'); box(196, 318, 44, 36, 2, '#8a6a48'); line('#7d8a8e', 6, [120, 300], [236, 262]); line('#a05c3a', 5, [250, 330], [212, 250]); box(140, 226, 48, 18, 3, '#5b6f86'); for (let i = 0; i < 9; i++) line('#5f8f4c', 2.5, [84 + i * 28, 360], [80 + i * 28 + rnd(i) * 10, 342 - rnd(i + 4) * 12]); } else if (q[7] === 1) for (let i = 0; i < 3; i++) line('#5f8f4c', 2.5, [92 + i * 8, 360], [90 + i * 8, 347]);
  if (!q[6]) { wreck(84, 376, CARC[0], 1.25); wreck(196, 388, CARC[2], 1.25); wreck(312, 380, CARC[3], 1.25); wreck(140, 414, CARC[1], 1.25); wreck(262, 418, CARC[4], 1.25); person('idris', 372, 422, 1.1); person('you', 26, 424, 1.1); }
  else if (!o.go) { if (!q[15]) { person('idris', 356, 404, 1.1); if (q[10]) person('tash', 46, 392, 1.08); if (q[12]) person('bev', 318, 412, 1.05); person('you', 126, 404, 1.1); if (q[7]) dog(170, 410, t); if (q[14]) { box(62, 366, 32, 24, 2, '#9b7650'); box(70, 346, 28, 21, 2, '#a98358'); box(76, 346, 4, 21, 0, '#c9b088'); } } else { person('idris', 356, 404, 1.1); person('bev', 322, 410, 1.05); } } else { person('idris', 50, 404, 1.1); person('bev', 84, 410, 1.05); }
}
// the last picture: a house nobody wants
function house(t, o) {
  g.fillStyle = grad(0, 270, '#5b4a7c', '#e58a62', '#ffd59a'); g.fillRect(0, 0, 400, 430); disc(86, 226, 26, '#fff0c4'); oval(60, 300, 170, 52, '#5a6b55'); oval(330, 306, 190, 60, '#4c5d4b'); g.fillStyle = grad(290, 430, '#66774f', '#3d4a35'); g.fillRect(0, 290, 400, 140); poly('#8a7a68', [180, 430], [330, 430], [262, 308], [246, 308]);
  bricks(170, 180, 160, 128, '#9a6350', '#6d463a'); poly('#4a4450', [154, 184], [206, 118], [300, 118], [346, 184]); poly('#241f2a', [238, 152], [262, 138], [286, 150], [280, 172], [246, 174]); line('#5c4632', 8, [262, 300], [260, 200], [264, 120]); line('#5c4632', 5, [261, 180], [240, 130]); line('#5c4632', 5, [262, 160], [290, 116]); for (const [x, y, r] of [[262, 104, 28], [236, 118, 20], [292, 110, 21], [264, 80, 20]]) disc(x + Math.sin(t + x) * 1.2, y, r, '#5f8450'); box(296, 92, 18, 34, 0, '#7d5143');
  for (const [x, y] of [[186, 204], [290, 204], [186, 258]]) { box(x, y, 28, 32, 1, '#1d1a22'); line('#a58a63', 5, [x - 3, y + 6], [x + 31, y + 25]); line('#a58a63', 5, [x - 3, y + 26], [x + 31, y + 10]); } box(284, 252, 28, 56, 1, '#4c3a31'); poly('#1d1a22', [288, 256], [306, 260], [306, 308], [288, 308]);
  line('#d9d2c2', 4, [122, 346], [122, 262]); g.save(); g.translate(122, 262); g.rotate(-.06); box(-36, -4, 72, 40, 3, '#f0e8d6'); text('FOR SALE', 0, 9, 13, '#a8402f'); text('STILL', 0, 25, 11, '#8b8274'); g.restore(); for (let i = 0; i < 22; i++) line('#7f9a5c', 2, [i * 19 + 4, 330 + rnd(i) * 40], [i * 19 + Math.sin(t + i) * 2, 314 + rnd(i) * 36]);
  g.save(); g.translate(96, 408); g.scale(.62, .62); van(o.q, 0, 0, o, t); g.restore();
}
// for the close-ups in fix.js
const tools = { use(ctx) { g = ctx; close = 0; }, van, wreck, bricks, person, dog, head, LOOK, shade, box, disc, oval, line, poly, text, grad, rnd, CARC };
root.SCENE = { W: 400, H: 430, face, tools, who: pos, draw(ctx, ch, q, o, t) { g = ctx; close = o && o.close; for (const k in pos) delete pos[k]; if (ch === 2) house(t, { ...o, q }); else if (ch) yard(q, o || {}, t); else arches(q, t); } };
})(this);
