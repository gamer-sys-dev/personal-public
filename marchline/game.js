// Marchline: everything you see. Rules are in rules.js (ML).
(function () {
'use strict';
const KEY = 'marchline.v1';
const cv = document.getElementById('cv');
let cx = cv.getContext('2d');
const ui = document.getElementById('ui');
let W = 0, H = 0, DPR = 1;
let save = load();
let mode = 'camp';           // camp, run
let run = null, view = null; // view holds what the run screen draws
let last = performance.now(), T = 0;
let shake = 0;
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch (e) {} };

function load() {
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s && s.v === 1) return Object.assign(ML.newSave(), s); } catch (e) {}
  return ML.newSave();
}
function store() { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) {} }

function resize() {
  DPR = Math.min(2, window.devicePixelRatio || 1);
  W = window.innerWidth; H = window.innerHeight;
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  cv.style.width = W + 'px'; cv.style.height = H + 'px';
  cx.setTransform(DPR, 0, 0, DPR, 0, 0);
}
window.addEventListener('resize', resize);
resize();

// ---------- colours ----------
const BLUE = { limb: '#21407f', fill: '#3d7bf0', hi: '#9cc2ff', dark: '#0d1b3a' };
const RED = { limb: '#7a1d1d', fill: '#e04a3a', hi: '#ffb19f', dark: '#2b0707' };
const GOLD = '#f2c14e';

// ---------- the road camera ----------
let RW = 130;              // half the road's width in world units
let D0 = 260;
let F = 1, HOR = 0, HC = 1, camX = 0;
// Hold the line uses a wider, flatter road so the two halves read clearly
function camera(wide) {
  RW = wide ? 200 : 130; D0 = wide ? 470 : 260;
  HOR = H * (W > H ? 0.36 : 0.3);
  F = Math.min(W * (wide ? 0.5 : 0.47), H * (wide ? 0.6 : 0.55)) * D0 / RW;
  HC = (H * (wide ? 0.84 : 0.8) - HOR) * D0 / F;
}
// world (x, height y, dz ahead) to screen
function P(x, y, dz) {
  const s = F / Math.max(1, dz + D0);
  return { x: W / 2 + (x - camX) * s, y: HOR + (HC - y) * s, s };
}

// ---------- a stick man ----------
// x, y is where the feet meet the ground; h is height in pixels.
function man(x, y, h, team, kind, ph, opt) {
  opt = opt || {};
  const c = team, lw = Math.max(1.2, h * 0.085), fall = opt.fall || 0;
  cx.save();
  cx.translate(x, y);
  if (!opt.noShadow) {
    cx.fillStyle = 'rgba(0,0,0,' + (0.28 * (1 - Math.min(1, fall))) + ')';
    cx.beginPath(); cx.ellipse(0, 0, h * 0.24, h * 0.07, 0, 0, Math.PI * 2); cx.fill();
  }
  if (fall) { cx.rotate(fall * (opt.dir || 1) * 1.45); cx.globalAlpha = Math.max(0, 1 - Math.max(0, fall - 1)); }
  const sw = Math.sin(ph), bob = Math.abs(Math.cos(ph)) * h * 0.035;
  const hipY = -h * 0.44 - bob, neckY = -h * 0.79 - bob, headR = h * 0.115;
  const legA = sw * 0.55 * (opt.still ? 0.2 : 1), arm = -sw * 0.6 * (opt.still ? 0.2 : 1);
  const leg = h * 0.44, uarm = h * 0.33;
  const lean = (opt.lean || 0) * h * 0.06;
  const pts = {
    hip: [lean * 0.4, hipY], neck: [lean, neckY],
    f1: [Math.sin(legA) * leg + lean * 0.4, hipY + Math.cos(legA) * leg],
    f2: [Math.sin(-legA) * leg + lean * 0.4, hipY + Math.cos(-legA) * leg],
    k1: [Math.sin(legA) * leg * 0.5 + h * 0.03 + lean * 0.4, hipY + Math.cos(legA) * leg * 0.5],
    k2: [Math.sin(-legA) * leg * 0.5 + h * 0.03 + lean * 0.4, hipY + Math.cos(-legA) * leg * 0.5],
  };
  const sh = [lean, neckY + h * 0.06];
  const a1 = opt.attack ? -1.9 + Math.sin(opt.attack) * 0.9 : arm, a2 = -arm;
  pts.h1 = [sh[0] + Math.sin(a1) * uarm, sh[1] + Math.cos(a1) * uarm];
  pts.h2 = [sh[0] + Math.sin(a2) * uarm, sh[1] + Math.cos(a2) * uarm];
  const strokes = [[pts.hip, pts.k1, pts.f1], [pts.hip, pts.k2, pts.f2], [pts.hip, pts.neck], [sh, pts.h1], [sh, pts.h2]];
  const rk = opt.rank || 0, look = RANK_LOOK[rk];
  if (look && look.glow && !fall) {
    const gr = cx.createRadialGradient(0, -h * 0.5, 1, 0, -h * 0.5, h * 0.75);
    gr.addColorStop(0, look.glow); gr.addColorStop(1, 'rgba(255,220,120,0)');
    cx.fillStyle = gr; cx.beginPath(); cx.arc(0, -h * 0.5, h * 0.75, 0, 7); cx.fill();
  }
  if (look && look.cape) {
    const wave = Math.sin(ph * 0.5 + 1) * h * 0.05;
    cx.fillStyle = look.cape; cx.beginPath(); cx.moveTo(sh[0] - h * 0.07, sh[1]); cx.lineTo(sh[0] + h * 0.07, sh[1]);
    cx.lineTo(pts.hip[0] + h * 0.16 + wave, hipY + h * 0.16); cx.lineTo(pts.hip[0] - h * 0.12 + wave, hipY + h * 0.2); cx.fill();
  }
  // outline pass then colour pass, so they read on any ground
  for (const pass of [0, 1]) {
    cx.strokeStyle = pass ? c.limb : c.dark; cx.lineWidth = pass ? lw : lw + Math.max(1.2, h * 0.05);
    cx.lineCap = 'round'; cx.lineJoin = 'round';
    for (const s of strokes) { cx.beginPath(); cx.moveTo(s[0][0], s[0][1]); for (let i = 1; i < s.length; i++) cx.lineTo(s[i][0], s[i][1]); cx.stroke(); }
  }
  // weapon
  if (kind === 'bow') {
    cx.strokeStyle = '#6b4321'; cx.lineWidth = Math.max(1, lw * 0.6);
    cx.beginPath(); cx.arc(pts.h2[0] + h * 0.02, pts.h2[1], h * 0.22, -1.2, 1.2); cx.stroke();
    cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.lineWidth = Math.max(0.5, lw * 0.25);
    cx.beginPath(); cx.moveTo(pts.h2[0] + h * 0.02 + Math.cos(-1.2) * h * 0.22, pts.h2[1] + Math.sin(-1.2) * h * 0.22); cx.lineTo(pts.h2[0] + h * 0.02 + Math.cos(1.2) * h * 0.22, pts.h2[1] + Math.sin(1.2) * h * 0.22); cx.stroke();
  } else if (kind !== 'none') {
    const big = kind === 'brute';
    cx.strokeStyle = big ? '#4a2c14' : '#c9d2dc'; cx.lineWidth = Math.max(1, lw * (big ? 1.1 : 0.55));
    const a = (opt.attack ? -2.6 + Math.sin(opt.attack) * 1.2 : -2.5 + arm * 0.3);
    cx.beginPath(); cx.moveTo(pts.h1[0], pts.h1[1]); cx.lineTo(pts.h1[0] + Math.sin(a) * h * (big ? 0.42 : 0.36), pts.h1[1] + Math.cos(a) * h * (big ? 0.42 : 0.36)); cx.stroke();
  }
  // head
  const hx = lean, hy = neckY - headR * 0.95;
  cx.fillStyle = c.dark; cx.beginPath(); cx.arc(hx, hy, headR + Math.max(0.8, h * 0.025), 0, Math.PI * 2); cx.fill();
  const g = cx.createRadialGradient(hx - headR * 0.4, hy - headR * 0.4, headR * 0.1, hx, hy, headR);
  g.addColorStop(0, c.hi); g.addColorStop(1, c.fill);
  cx.fillStyle = g; cx.beginPath(); cx.arc(hx, hy, headR, 0, Math.PI * 2); cx.fill();
  if (rk > 0 && kind !== 'bow') {
    // helmet, plume or crown by rank
    cx.fillStyle = look.helm; cx.beginPath(); cx.arc(hx, hy - headR * 0.1, headR * 1.08, Math.PI, 0); cx.fill();
    if (look.plume) { cx.fillStyle = look.plume; cx.beginPath(); cx.ellipse(hx - headR * 0.3, hy - headR * (1.35 + look.tall * 0.4), headR * 0.9, headR * (0.35 + look.tall * 0.25), -0.5 - look.tall * 0.3, 0, Math.PI * 2); cx.fill(); }
    if (look.wings) { cx.fillStyle = '#fff'; for (const sg of [-1, 1]) { cx.beginPath(); cx.moveTo(hx + sg * headR, hy - headR * 0.4); cx.lineTo(hx + sg * headR * 2, hy - headR * 1.5); cx.lineTo(hx + sg * headR * 1.1, hy - headR * 1.0); cx.fill(); } }
    if (look.crown) { cx.fillStyle = look.crown; cx.beginPath(); cx.moveTo(hx - headR, hy - headR * 0.9); for (let k = 0; k <= 4; k++) { cx.lineTo(hx - headR + k * headR / 2, hy - headR * (k % 2 ? 1.3 : 1.9)); } cx.lineTo(hx + headR, hy - headR * 0.9); cx.fill(); }
    if (look.shield) { cx.fillStyle = look.shield; cx.beginPath(); cx.arc(pts.h2[0], pts.h2[1], h * 0.12, 0, 7); cx.fill(); cx.strokeStyle = GOLD; cx.lineWidth = Math.max(1, h * 0.025); cx.stroke(); }
    if (look.sash) { cx.strokeStyle = look.sash; cx.lineWidth = Math.max(1, lw * 0.7); cx.beginPath(); cx.moveTo(sh[0] - h * 0.05, sh[1]); cx.lineTo(pts.hip[0] + h * 0.05, hipY); cx.stroke(); }
  } else if (kind === 'brute') {
    cx.fillStyle = '#3a3a3a'; cx.beginPath(); cx.arc(hx, hy - headR * 0.1, headR * 1.08, Math.PI, 0); cx.fill();
    cx.fillStyle = '#ddd'; cx.beginPath(); cx.moveTo(hx - headR, hy - headR * 0.4); cx.lineTo(hx - headR * 1.5, hy - headR * 1.4); cx.lineTo(hx - headR * 0.6, hy - headR * 0.8); cx.fill();
    cx.beginPath(); cx.moveTo(hx + headR, hy - headR * 0.4); cx.lineTo(hx + headR * 1.5, hy - headR * 1.4); cx.lineTo(hx + headR * 0.6, hy - headR * 0.8); cx.fill();
  } else if (kind === 'bow') {
    cx.fillStyle = '#2f6b3a'; cx.beginPath(); cx.moveTo(hx - headR * 1.1, hy - headR * 0.2); cx.lineTo(hx, hy - headR * 1.9); cx.lineTo(hx + headR * 1.1, hy - headR * 0.2); cx.fill();
  } else if (team === BLUE) {
    cx.fillStyle = '#9aa7b5'; cx.beginPath(); cx.arc(hx, hy - headR * 0.15, headR * 1.02, Math.PI * 1.05, -0.05); cx.fill();
  }
  cx.restore();
}

// what each rank wears: helmet, plume, cape, glow
const RANK_LOOK = [
  null,
  { helm: GOLD, plume: '#c2411c', tall: 0 },
  { helm: '#c9d2dc', plume: '#2f6fe0', tall: 0, sash: '#fff' },
  { helm: '#e8edf2', plume: '#ffffff', tall: 1, shield: '#2f6fe0' },
  { helm: GOLD, plume: '#c2411c', tall: 1, cape: '#b3261e', shield: '#b3261e' },
  { helm: GOLD, wings: 1, tall: 0, cape: '#b3261e', glow: 'rgba(255,220,120,.35)' },
  { helm: GOLD, crown: GOLD, tall: 0, cape: '#6b2fb3', glow: 'rgba(255,200,90,.5)' },
  { helm: '#fff4c2', crown: '#fff4c2', tall: 0, cape: '#f2e6c4', glow: 'rgba(255,245,200,.75)' },
];
const rankScale = r => 1 + 0.04 * r;
// sunflower spiral: slot i of a crowd, in world units
const GA = Math.PI * (3 - Math.sqrt(5));
function slot(i, sp) { const r = sp * Math.sqrt(i + 0.5), a = i * GA; return [Math.cos(a) * r, Math.sin(a) * r * 0.75]; }

// ---------- scenery ----------
let hills = null;
function makeHills() {
  const r = ML.rng(7), lay = [];
  for (let L = 0; L < 3; L++) {
    const pts = []; let y = 0;
    for (let i = 0; i <= 40; i++) { y += (r() - 0.5) * 0.5; y *= 0.85; pts.push(y); }
    lay.push(pts);
  }
  hills = lay;
}
makeHills();
function sky() {
  const g = cx.createLinearGradient(0, 0, 0, HOR);
  g.addColorStop(0, '#2b4c8c'); g.addColorStop(0.55, '#6f93c9'); g.addColorStop(1, '#f3c98b');
  cx.fillStyle = g; cx.fillRect(0, 0, W, HOR + 2);
  // sun
  const sx = W * 0.72, sy = HOR * 0.62;
  const sg = cx.createRadialGradient(sx, sy, 2, sx, sy, HOR * 0.9);
  sg.addColorStop(0, 'rgba(255,246,214,1)'); sg.addColorStop(0.08, 'rgba(255,236,180,.9)'); sg.addColorStop(0.3, 'rgba(255,200,120,.25)'); sg.addColorStop(1, 'rgba(255,200,120,0)');
  cx.fillStyle = sg; cx.fillRect(0, 0, W, HOR);
  // clouds
  cx.fillStyle = 'rgba(255,255,255,.35)';
  for (let i = 0; i < 5; i++) {
    const x = ((i * 0.27 + T * 0.004 * (1 + i * 0.2)) % 1.3 - 0.15) * W, y = HOR * (0.18 + 0.12 * (i % 3));
    for (let k = 0; k < 4; k++) { cx.beginPath(); cx.ellipse(x + k * 22, y + (k % 2) * 4, 28, 9, 0, 0, Math.PI * 2); cx.fill(); }
  }
  // three layers of hills, the far ones hazy
  const cols = ['#8fa3c4', '#6f8a8f', '#4d6b4a'];
  hills.forEach((pts, L) => {
    const amp = HOR * (0.22 - L * 0.05), base = HOR + 2, par = camX * 0.05 * (L + 1);
    cx.fillStyle = cols[L]; cx.beginPath(); cx.moveTo(-10, base);
    for (let i = 0; i <= 40; i++) { const x = i / 40 * (W + 80) - 40 - par; cx.lineTo(x, base - amp * (0.5 + pts[i]) - L * 2); }
    cx.lineTo(W + 10, base); cx.fill();
  });
}
// ground in bands so motion reads
function ground(z, roadEnd) {
  const g = cx.createLinearGradient(0, HOR, 0, H);
  g.addColorStop(0, '#7f9a5a'); g.addColorStop(1, '#3f6b2e');
  cx.fillStyle = g; cx.fillRect(0, HOR, W, H - HOR);
  const BAND = 70, far = 3400;
  let k0 = Math.floor((z - 200) / BAND);
  const bands = [];
  for (let k = k0; ; k++) { const wz = k * BAND, dz = wz - z; if (dz > far) break; if (dz + BAND < -200) continue; bands.push([k, dz]); }
  for (let i = bands.length - 1; i >= 0; i--) {
    const [k, dz] = bands[i];
    const a = P(0, 0, Math.max(-200, dz)), b = P(0, 0, dz + BAND);
    if (a.y < HOR) continue;
    const y0 = b.y, y1 = a.y;
    if (k % 2) { cx.fillStyle = 'rgba(255,255,255,.045)'; cx.fillRect(0, y0, W, y1 - y0 + 0.5); }
    // road, which stops at the fort
    if (roadEnd !== undefined && dz > roadEnd) continue;
    const L0 = P(-RW, 0, dz + BAND), R0 = P(RW, 0, dz + BAND), L1 = P(-RW, 0, Math.max(-200, dz)), R1 = P(RW, 0, Math.max(-200, dz));
    cx.fillStyle = k % 2 ? '#a58d6a' : '#9b8462';
    cx.beginPath(); cx.moveTo(L0.x, y0); cx.lineTo(R0.x, y0); cx.lineTo(R1.x, y1); cx.lineTo(L1.x, y1); cx.fill();
    // stone kerbs
    const kw = 9;
    cx.fillStyle = k % 2 ? '#d9d2c3' : '#8a8173';
    for (const sgn of [-1, 1]) {
      const p0 = P(sgn * RW, 0, dz + BAND), p1 = P(sgn * (RW + kw), 0, dz + BAND), p2 = P(sgn * (RW + kw), 0, Math.max(-200, dz)), p3 = P(sgn * RW, 0, Math.max(-200, dz));
      cx.beginPath(); cx.moveTo(p0.x, y0); cx.lineTo(p1.x, y0); cx.lineTo(p2.x, y1); cx.lineTo(p3.x, y1); cx.fill();
    }
    // centre dashes
    if (k % 3 === 0) {
      const c0 = P(-2.5, 0, dz + BAND), c1 = P(2.5, 0, dz + BAND), c2 = P(2.5, 0, Math.max(-200, dz)), c3 = P(-2.5, 0, Math.max(-200, dz));
      cx.fillStyle = 'rgba(255,240,210,.35)';
      cx.beginPath(); cx.moveTo(c0.x, y0); cx.lineTo(c1.x, y0); cx.lineTo(c2.x, y1); cx.lineTo(c3.x, y1); cx.fill();
    }
  }
  // haze where the road meets the hills
  const fg = cx.createLinearGradient(0, HOR, 0, HOR + H * 0.12);
  fg.addColorStop(0, 'rgba(243,214,160,.75)'); fg.addColorStop(1, 'rgba(243,214,160,0)');
  cx.fillStyle = fg; cx.fillRect(0, HOR, W, H * 0.12);
}
// props beside the road: trees, rocks, banners. Each has a fixed world spot.
function propsNear(z) {
  const out = [], STEP = 90;
  for (let k = Math.floor((z - 200) / STEP); k * STEP - z < 3200; k++) {
    const r = ML.rng(k * 977 + 3);
    for (const sgn of [-1, 1]) {
      if (r() < 0.25) continue;
      const kind = r() < 0.55 ? 'pine' : r() < 0.6 ? 'oak' : r() < 0.7 ? 'rock' : 'bush';
      out.push({ x: sgn * (RW + 40 + r() * 260), wz: k * STEP + r() * STEP, kind, sz: 0.8 + r() * 0.6, sgn });
    }
  }
  return out;
}
function drawProp(p, z) {
  const dz = p.wz - z; if (dz < -220) return;
  const q = P(p.x, 0, dz); if (q.y < HOR - 2) return;
  const s = q.s * p.sz, fog = Math.min(1, Math.max(0, (dz - 1800) / 1400));
  cx.save(); cx.translate(q.x, q.y);
  cx.fillStyle = 'rgba(0,0,0,.22)'; cx.beginPath(); cx.ellipse(0, 0, 26 * s, 7 * s, 0, 0, 7); cx.fill();
  if (p.kind === 'pine') {
    cx.fillStyle = '#5b3b22'; cx.fillRect(-3 * s, -16 * s, 6 * s, 16 * s);
    const greens = ['#24502f', '#2d6a3a', '#3a8048'];
    for (let i = 0; i < 3; i++) { cx.fillStyle = greens[i]; cx.beginPath(); cx.moveTo(-26 * s + i * 5 * s, (-12 - i * 22) * s); cx.lineTo(0, (-58 - i * 22) * s); cx.lineTo(26 * s - i * 5 * s, (-12 - i * 22) * s); cx.fill(); }
  } else if (p.kind === 'oak') {
    cx.fillStyle = '#5b3b22'; cx.fillRect(-4 * s, -30 * s, 8 * s, 30 * s);
    const c = [['#2f6b34', 0, -52, 30], ['#3d8442', -14, -44, 20], ['#4b9a4d', 10, -60, 18]];
    for (const [col, ox, oy, r] of c) { cx.fillStyle = col; cx.beginPath(); cx.arc(ox * s, oy * s, r * s, 0, 7); cx.fill(); }
  } else if (p.kind === 'rock') {
    cx.fillStyle = '#7c7f85'; cx.beginPath(); cx.moveTo(-20 * s, 0); cx.lineTo(-14 * s, -16 * s); cx.lineTo(4 * s, -22 * s); cx.lineTo(20 * s, -8 * s); cx.lineTo(18 * s, 0); cx.fill();
    cx.fillStyle = '#a3a7ad'; cx.beginPath(); cx.moveTo(-14 * s, -16 * s); cx.lineTo(4 * s, -22 * s); cx.lineTo(0, -10 * s); cx.fill();
  } else {
    cx.fillStyle = '#3c7a3c'; cx.beginPath(); cx.arc(-8 * s, -8 * s, 11 * s, 0, 7); cx.arc(8 * s, -9 * s, 12 * s, 0, 7); cx.fill();
    cx.fillStyle = '#e45f7d'; cx.beginPath(); cx.arc(-4 * s, -14 * s, 2 * s, 0, 7); cx.arc(9 * s, -16 * s, 2 * s, 0, 7); cx.fill();
  }
  if (fog > 0) { cx.globalCompositeOperation = 'source-atop'; cx.fillStyle = 'rgba(200,190,170,' + fog * 0.7 + ')'; cx.fillRect(-40 * s, -140 * s, 80 * s, 150 * s); }
  cx.restore();
}

// ---------- text helpers ----------
function txt(s, x, y, size, col, opt) {
  opt = opt || {};
  cx.font = (opt.w || 900) + ' ' + size + 'px system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
  cx.textAlign = opt.align || 'center'; cx.textBaseline = 'middle';
  if (opt.stroke !== false) { cx.lineJoin = 'round'; cx.lineWidth = Math.max(2, size * 0.18); cx.strokeStyle = opt.stroke || 'rgba(0,0,0,.65)'; cx.strokeText(s, x, y); }
  cx.fillStyle = col; cx.fillText(s, x, y);
}
function rrect(x, y, w, h, r) { cx.beginPath(); cx.moveTo(x + r, y); cx.arcTo(x + w, y, x + w, y + h, r); cx.arcTo(x + w, y + h, x, y + h, r); cx.arcTo(x, y + h, x, y, r); cx.arcTo(x, y, x + w, y, r); cx.closePath(); }
function badge(x, y, n, col, sz) {
  sz = sz || 18; const s = String(n);
  cx.font = '900 ' + sz + 'px system-ui, sans-serif';
  const w = Math.max(sz * 1.6, cx.measureText(s).width + sz * 0.9);
  cx.fillStyle = 'rgba(0,0,0,.35)'; rrect(x - w / 2 + 1, y - sz * 0.7 + 2, w, sz * 1.4, sz * 0.7); cx.fill();
  cx.fillStyle = col; rrect(x - w / 2, y - sz * 0.7, w, sz * 1.4, sz * 0.7); cx.fill();
  cx.strokeStyle = 'rgba(255,255,255,.7)'; cx.lineWidth = 1.5; cx.stroke();
  txt(s, x, y + 1, sz, '#fff', { stroke: 'rgba(0,0,0,.35)' });
}

// ---------- particles ----------
let parts = [], floats = [], ghosts = [], arrows = [];
function burst(x, y, n, col, spd, life, grav) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, v = spd * (0.3 + Math.random());
    parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spd * 0.4, life, t: 0, col, r: 1.5 + Math.random() * 2.5, g: grav === undefined ? 400 : grav });
  }
}
function floatText(s, x, y, col, size) { floats.push({ s, x, y, col, t: 0, size: size || 30 }); }
function drawParts(dt) {
  cx.save(); cx.globalCompositeOperation = 'lighter';
  parts = parts.filter(p => (p.t += dt) < p.life);
  for (const p of parts) {
    p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
    const a = 1 - p.t / p.life;
    cx.fillStyle = p.col; cx.globalAlpha = a; cx.beginPath(); cx.arc(p.x, p.y, p.r * (0.6 + a * 0.6), 0, 7); cx.fill();
  }
  cx.restore();
  floats = floats.filter(f => (f.t += dt) < 1.3);
  for (const f of floats) {
    const a = f.t < 1 ? 1 : 1 - (f.t - 1) / 0.3, k = Math.min(1, f.t * 6);
    cx.globalAlpha = a; txt(f.s, f.x, f.y - f.t * 60, f.size * (0.6 + 0.4 * k), f.col); cx.globalAlpha = 1;
  }
}

// ---------- the run ----------
function gateLabel(g) {
  if (g.k === 'add') return ['+' + g.v, 'MEN'];
  if (g.k === 'mul') return ['\u00d7' + g.v, 'EVERYONE'];
  if (g.k === 'bow') return ['+' + g.v, 'ARCHERS'];
  if (g.k === 'vet') return ['\u2b06', 'PROMOTE'];
  if (g.k === 'sub') return ['\u2212' + g.v, 'MEN'];
  if (g.k === 'div') return ['\u00f7' + g.v, 'EVERYONE'];
}
const isGood = g => g.k === 'add' || g.k === 'mul' || g.k === 'bow' || g.k === 'vet';

function startRun(order) {
  save.seen.order = 1;
  const seed = (Date.now() ^ (save.runs * 2654435761)) >>> 0;
  run = new ML.Run(save, order, seed);
  view = { crowd: [], shown: run.count(), from: run.count(), to: run.count(), tw: 1, started: false, endT: 0, banked: false, squads: new Map(), hint: !save.seen.steer, props: null, propsAt: -1e9, wallShake: 0 };
  parts = []; floats = []; ghosts = []; arrows = [];
  mode = 'run'; ui.innerHTML = '';
  syncCrowd(true);
}
// the figures on screen follow the real numbers
// how many figures of each rank to draw: every rank present shows at least one
function crowdKinds(n) {
  const a = run.army, tot = Math.max(1, run.count());
  const nb = Math.round(a.bows / tot * n), per = [];
  let used = nb;
  for (let i = ML.TOP; i >= 1; i--) { const k = a.r[i] ? Math.max(1, Math.round(a.r[i] / tot * n)) : 0; per[i] = Math.min(k, Math.max(0, n - used)); used += per[i]; }
  return { per, nb };
}
const MAXF = 140;
function syncCrowd(instant) {
  const n = Math.min(MAXF, Math.max(0, Math.round(view.shown)));
  const c = view.crowd;
  while (c.length > n) {
    const f = c.pop();
    ghosts.push({ x: f.x + colX(), wz: run.z + 30 + f.z, team: BLUE, kind: f.kind, rank: f.rank, t: 0, dir: Math.random() < 0.5 ? -1 : 1 });
  }
  while (c.length < n) {
    const i = c.length, [ox, oz] = slot(i, view.sp || 9.5);
    c.push({ ox, oz, x: instant ? ox : 0, z: instant ? oz : 0, ph: Math.random() * 6.28, kind: 'man' });
  }
  // kinds: veterans at the front, archers at the back
  const { per, nb } = crowdKinds(c.length);
  const order = c.map((f, i) => i).sort((p, q) => c[q].oz - c[p].oz);
  let j = 0;
  for (let r = ML.TOP; r >= 1; r--) for (let k = 0; k < (per[r] || 0); k++, j++) { const f = c[order[j]]; f.kind = 'man'; f.rank = r; }
  for (; j < c.length; j++) { const f = c[order[j]]; f.rank = 0; f.kind = run.mode === 'hold' || j >= c.length - nb ? 'bow' : 'man'; }
}
const colX = () => run.x * RW * (run.mode === 'hold' ? 1 : 0.62);

function squadView(e) {
  let v = view.squads.get(e);
  if (!v) {
    const unit = e.kind === 'brute' ? 3 : 1;
    v = { fig: [], unit, start: e.pow };
    view.squads.set(e, v);
  }
  const n = Math.min(70, Math.ceil(Math.max(0, e.shownPow !== undefined ? e.shownPow : e.pow) / v.unit));
  const sx = e.side * RW * 0.5;
  while (v.fig.length > n) {
    const f = v.fig.pop();
    ghosts.push({ x: sx + f.ox, wz: e.d + f.oz, team: RED, kind: e.kind, t: 0, dir: Math.random() < 0.5 ? -1 : 1 });
  }
  while (v.fig.length < n) { const [ox, oz] = slot(v.fig.length, e.kind === 'brute' ? 13 : 9.5); v.fig.push({ ox, oz, ph: Math.random() * 6 }); }
  return v;
}

function handleLog() {
  for (const l of run.log) {
    const cp = P(colX(), 30, 0);
    if (l.k === 'gate') {
      const good = l.d >= 0;
      const lab = l.d === 0 ? (l.res.k === 'vet' ? 'Promoted!' : '+0') : (l.d > 0 ? '+' + l.d : String(l.d));
      floatText(lab, cp.x, cp.y - 50, good ? '#bfe0ff' : '#ffb3a6', 38);
      burst(cp.x, cp.y - 20, 28, good ? '#5aa9ff' : '#ff5a44', 260, 0.7);
      buzz(good ? 12 : 30);
      if (!good) shake = Math.max(shake, 6);
      l.e.flash = 1;
      view.from = view.shown; view.to = run.count(); view.tw = 0; view.twT = 0.35;
    } else if (l.k === 'clash') {
      view.from = view.shown; view.to = run.count(); view.tw = 0; view.twT = ML.CLASH_T;
      l.e.clashT = 0; l.e.fromPow = l.e.pow;
      shake = Math.max(shake, 10); buzz([25, 40, 25]);
      floatText(l.d === 0 ? '0' : String(l.d), cp.x, cp.y - 60, '#ffb3a6', 34);
    } else if (l.k === 'chest') {
      floatText('+' + l.v + ' coins', cp.x + 40, cp.y - 90, GOLD, 26);
      burst(cp.x + 30, cp.y - 30, 24, GOLD, 220, 0.9);
      buzz(15);
    } else if (l.k === 'shot') {
      // the squad fell to arrows before it reached you
    } else if (l.k === 'dodge') {
    } else if (l.k === 'fort') {
      view.fortT = 0;
    } else if (l.k === 'defenders') {
      view.from = view.shown; view.to = run.count(); view.tw = 0; view.twT = 1.2;
      shake = 12; buzz([30, 40, 30, 40, 30]);
    } else if (l.k === 'volley') {
      // arrows from the wall's archers into the column
      const wa = view.wallArchers || [];
      for (let i = 0; i < Math.min(6, 1 + l.n); i++) {
        const a = wa[Math.floor(Math.random() * wa.length)]; if (!a) break;
        const t = P(colX() + (Math.random() - 0.5) * 80, 0, 30 + view.push + (Math.random() - 0.3) * 40);
        arrows.push({ x0: a.x, y0: a.y, x1: t.x, y1: t.y, t: 0, d: 0.35, up: -30, red: 1 });
      }
    } else if (l.k === 'won') {
      view.endT = 0.01; buzz([40, 60, 80]); shake = 14;
    } else if (l.k === 'lost') {
      view.from = view.shown; view.to = 0; view.tw = 0; view.twT = 0.8;
      view.endT = 0.01; buzz(120);
    }
  }
  run.log.length = 0;
}

function drawGate(e, z) {
  const dz = e.d - z; if (dz < -120 || dz > 3400) return;
  const hgt = 74, post = 7;
  for (let i = 0; i < 2; i++) {
    const g = e.g[i], x0 = i ? 4 : -RW + 4, x1 = i ? RW - 4 : -4;
    const a = P(x0, 0, dz), b = P(x1, 0, dz), top = P(x0, hgt, dz);
    const w = b.x - a.x, h = a.y - top.y;
    if (a.y < HOR) continue;
    const show = run.shown(g, dz) || e.took !== undefined;
    let fillA, fillB, glow;
    const taken = e.took === i, passed = e.took !== undefined;
    if (!show) { fillA = 'rgba(120,120,135,.55)'; fillB = 'rgba(70,70,85,.55)'; glow = 'rgba(180,180,200,.5)'; }
    else if (isGood(g)) { fillA = 'rgba(90,170,255,.62)'; fillB = 'rgba(30,90,220,.5)'; glow = '#5aa9ff'; }
    else { fillA = 'rgba(255,110,90,.62)'; fillB = 'rgba(200,30,30,.5)'; glow = '#ff5a44'; }
    if (g.myst && !(run.order === 'scouts') && !passed) { fillA = 'rgba(190,120,255,.6)'; fillB = 'rgba(110,40,200,.5)'; glow = '#b77bff'; }
    cx.save();
    if (passed) cx.globalAlpha = taken ? Math.max(0, 1 + dz / 120) : Math.max(0, 0.5 + dz / 240);
    const gr = cx.createLinearGradient(0, top.y, 0, a.y);
    gr.addColorStop(0, fillA); gr.addColorStop(1, fillB);
    if (dz < 1600) { cx.shadowColor = glow; cx.shadowBlur = 18 * Math.min(1, a.s); }
    cx.fillStyle = gr; cx.fillRect(a.x, top.y, w, h);
    cx.shadowBlur = 0;
    // shine
    cx.fillStyle = 'rgba(255,255,255,.18)'; cx.beginPath(); cx.moveTo(a.x, top.y); cx.lineTo(a.x + w * 0.35, top.y); cx.lineTo(a.x + w * 0.15, a.y); cx.lineTo(a.x, a.y); cx.fill();
    cx.strokeStyle = 'rgba(255,255,255,.75)'; cx.lineWidth = Math.max(1, 2 * a.s); cx.strokeRect(a.x, top.y, w, h);
    // posts and lintel
    const pw = post * a.s;
    cx.fillStyle = '#5a3d24';
    cx.fillRect(a.x - pw / 2, top.y - pw, pw, h + pw); cx.fillRect(b.x - pw / 2, top.y - pw, pw, h + pw);
    cx.fillStyle = '#7a5434'; cx.fillRect(a.x - pw, top.y - pw * 1.6, w + pw * 2, pw * 1.4);
    // label
    let lab = show ? gateLabel(g) : ['?', ''];
    if (g.myst && run.order !== 'scouts' && !passed) lab = ['?', 'MYSTERY'];
    if (g.myst && run.order === 'scouts') lab = run.applyGate(g, true).k === 'sub' ? ['\u2212', 'TRAP'] : ['+', 'GIFT'];
    const fs = Math.max(8, h * 0.42);
    txt(lab[0], a.x + w / 2, top.y + h * 0.42, fs, '#fff');
    if (lab[1] && h > 26) txt(lab[1], a.x + w / 2, top.y + h * 0.78, Math.max(7, h * 0.13), 'rgba(255,255,255,.92)', { w: 800 });
    cx.restore();
  }
}

function drawChest(x, y, s) {
  cx.fillStyle = 'rgba(0,0,0,.25)'; cx.beginPath(); cx.ellipse(x, y, 16 * s, 5 * s, 0, 0, 7); cx.fill();
  cx.fillStyle = '#7a4a22'; cx.fillRect(x - 14 * s, y - 16 * s, 28 * s, 16 * s);
  cx.fillStyle = '#9c6332'; cx.beginPath(); cx.moveTo(x - 14 * s, y - 16 * s); cx.quadraticCurveTo(x, y - 28 * s, x + 14 * s, y - 16 * s); cx.fill();
  cx.fillStyle = GOLD; cx.fillRect(x - 2 * s, y - 14 * s, 4 * s, 6 * s);
  cx.fillRect(x - 14 * s, y - 16 * s, 28 * s, 2 * s);
  const tw = 0.5 + 0.5 * Math.sin(T * 5 + x);
  cx.fillStyle = 'rgba(255,240,160,' + tw + ')'; cx.beginPath(); cx.arc(x + 8 * s, y - 22 * s, 2.5 * s, 0, 7); cx.fill();
}

// the fort at the end of the road
function drawFort(z, list) {
  const dz = run.end + 120 - z; if (dz > 3400) return;
  const f = run.fort, wallH = 90, broken = run.state === 'won';
  const L = P(-RW - 90, 0, dz), R = P(RW + 90, 0, dz), top = P(0, wallH, dz);
  const s = L.s, h = L.y - top.y;
  list.push({ dz: dz + 1, draw: () => {
    cx.save();
    const sh = view.wallShake > 0 ? (Math.random() - 0.5) * view.wallShake : 0;
    cx.translate(sh, 0);
    // towers behind
    const towers = Math.min(4, 2 + Math.floor(run.stage / 5));
    for (let i = 0; i < towers; i++) {
      const tx = -RW - 60 + i * (2 * RW + 120) / (towers - 1);
      const b = P(tx, 0, dz + 20), t2 = P(tx, wallH * 1.55, dz + 20), tw = 34 * b.s;
      cx.fillStyle = '#8d8a86'; cx.fillRect(b.x - tw, t2.y, tw * 2, b.y - t2.y);
      cx.fillStyle = '#6f6c69'; cx.fillRect(b.x + tw * 0.3, t2.y, tw * 0.7, b.y - t2.y);
      for (let k = -1; k <= 1; k++) { cx.fillStyle = '#8d8a86'; cx.fillRect(b.x + k * tw * 0.7 - tw * 0.25, t2.y - tw * 0.4, tw * 0.5, tw * 0.45); }
      cx.fillStyle = '#b8352a'; cx.beginPath(); cx.moveTo(b.x - tw * 1.1, t2.y - tw * 0.4); cx.lineTo(b.x, t2.y - tw * 1.6); cx.lineTo(b.x + tw * 1.1, t2.y - tw * 0.4); cx.fill();
      // flag
      const fl = Math.sin(T * 4 + i) * tw * 0.2;
      cx.strokeStyle = '#3a2a1a'; cx.lineWidth = Math.max(1, b.s * 2); cx.beginPath(); cx.moveTo(b.x, t2.y - tw * 1.6); cx.lineTo(b.x, t2.y - tw * 2.6); cx.stroke();
      cx.fillStyle = broken ? '#3d7bf0' : '#c0392b'; cx.beginPath(); cx.moveTo(b.x, t2.y - tw * 2.6); cx.quadraticCurveTo(b.x + tw * 0.6, t2.y - tw * 2.4 + fl, b.x + tw * 1.2, t2.y - tw * 2.3); cx.lineTo(b.x, t2.y - tw * 2.0); cx.fill();
    }
    // wall
    const wg = cx.createLinearGradient(0, top.y, 0, L.y);
    wg.addColorStop(0, '#b3aea6'); wg.addColorStop(1, '#7d7871');
    cx.fillStyle = wg; cx.fillRect(L.x, top.y, R.x - L.x, h);
    cx.strokeStyle = 'rgba(0,0,0,.18)'; cx.lineWidth = 1;
    for (let r = 1; r < 6; r++) { const y = top.y + h * r / 6; cx.beginPath(); cx.moveTo(L.x, y); cx.lineTo(R.x, y); cx.stroke();
      for (let c = 0; c < 14; c++) { const x = L.x + (R.x - L.x) * (c + (r % 2) * 0.5) / 14; cx.beginPath(); cx.moveTo(x, y - h / 6); cx.lineTo(x, y); cx.stroke(); } }
    // battlements
    cx.fillStyle = '#a7a29a';
    const nb = 16, bw = (R.x - L.x) / nb;
    for (let i = 0; i < nb; i += 2) cx.fillRect(L.x + i * bw, top.y - bw * 0.6, bw, bw * 0.6);
    // the wall's archers: they only start shooting once the defenders are down
    view.wallArchers = [];
    if (!broken) {
      const na = Math.min(9, 3 + Math.floor(run.stage / 2));
      for (let i = 0; i < na; i++) {
        const wx = -RW * 0.85 + i * RW * 1.7 / Math.max(1, na - 1), q = P(wx, wallH, dz + 6);
        const live = run.state === 'storm' && run.sphase === 'wall';
        man(q.x + sh, q.y, 24 * q.s, RED, 'bow', T * 2 + i, { still: true, noShadow: true, lean: live ? Math.sin(T * 9 + i) * 0.6 : 0 });
        view.wallArchers.push({ x: q.x + sh, y: q.y - 16 * q.s });
      }
    }
    // gate
    const gw = 46 * s, gh = h * 0.62;
    cx.fillStyle = '#2a1a0f'; cx.beginPath(); cx.moveTo(W / 2 - camX * s - gw, L.y); cx.lineTo(W / 2 - camX * s - gw, L.y - gh + gw); cx.arc(W / 2 - camX * s, L.y - gh + gw, gw, Math.PI, 0); cx.lineTo(W / 2 - camX * s + gw, L.y); cx.fill();
    if (!broken) {
      cx.fillStyle = '#6b4522'; cx.fillRect(W / 2 - camX * s - gw * 0.85, L.y - gh * 0.85, gw * 1.7, gh * 0.85);
      cx.strokeStyle = '#3d2814'; cx.lineWidth = Math.max(1, 2 * s);
      for (let i = 1; i < 5; i++) { const x = W / 2 - camX * s - gw * 0.85 + gw * 1.7 * i / 5; cx.beginPath(); cx.moveTo(x, L.y - gh * 0.85); cx.lineTo(x, L.y); cx.stroke(); }
    }
    // cracks as the wall weakens
    const dmg = 1 - f.wall / f.wallMax;
    if (dmg > 0.05) {
      cx.strokeStyle = 'rgba(30,20,10,.75)'; cx.lineWidth = Math.max(1, 2.2 * s);
      const r = ML.rng(5);
      for (let i = 0; i < Math.ceil(dmg * 10); i++) {
        let x = L.x + (R.x - L.x) * (0.15 + r() * 0.7), y = top.y + h * r() * 0.5;
        cx.beginPath(); cx.moveTo(x, y);
        for (let k = 0; k < 4; k++) { x += (r() - 0.5) * 30 * s; y += 12 * s + r() * 10 * s; cx.lineTo(x, y); }
        cx.stroke();
      }
    }
    if (broken) {
      const bx = W / 2 - camX * s, bw = gw * 2.2;
      cx.fillStyle = '#9b8462'; cx.beginPath(); cx.moveTo(bx - bw, L.y); cx.lineTo(bx - bw * 0.8, top.y - bw * 0.3); cx.lineTo(bx - bw * 0.3, top.y + h * 0.25); cx.lineTo(bx + bw * 0.2, top.y - bw * 0.2); cx.lineTo(bx + bw, L.y); cx.fill();
    }
    if (broken) { cx.fillStyle = 'rgba(160,150,140,.9)'; for (let i = 0; i < 18; i++) { const r = ML.rng(i + 50); cx.beginPath(); cx.arc(W / 2 - camX * s + (r() - 0.5) * gw * 4, L.y - r() * 20 * s, (5 + r() * 9) * s, 0, 7); cx.fill(); } }
    cx.restore();
    // health of the wall
    if (dz < 1400) {
      const bw2 = Math.min(W * 0.6, 260), bx = W / 2 - bw2 / 2, by = Math.max(14 + 70, top.y - 54 * s - 26);
      cx.fillStyle = 'rgba(0,0,0,.55)'; rrect(bx - 3, by - 3, bw2 + 6, 18, 9); cx.fill();
      cx.fillStyle = '#5c1d16'; rrect(bx, by, bw2, 12, 6); cx.fill();
      cx.fillStyle = '#ff6a4a'; rrect(bx, by, Math.max(0, bw2 * f.wall / f.wallMax), 12, 6); cx.fill();
      txt('FORT ' + run.stage + '  \u2022  WALL ' + Math.ceil(f.wall), W / 2, by - 12, 13, '#fff', { w: 800 });
    }
  } });
  // defenders
  if (f.def > 0 || view.fortDefShown > 0) {
    if (view.fortDefShown === undefined) view.fortDefShown = f.defMax;
    const fake = view.fortSquad || (view.fortSquad = { d: run.end + 40, side: 0, pow: f.defMax, kind: run.stage >= 6 ? 'brute' : 'foot' });
    if (run.state === 'march') view.fortDefShown = Math.min(view.fortDefShown, f.def);
    fake.shownPow = view.fortDefShown / (run.foeMult || 1);
    squadFigures(fake, z, list);
  }
}

function squadFigures(e, z, list) {
  const v = squadView(e), dz0 = e.d - z;
  if (dz0 > 3400 || dz0 < -150) return;
  const sx = e.side * RW * 0.5;
  const fighting = e.clashT !== undefined && e.clashT < ML.CLASH_T + 0.2;
  for (const f of v.fig) {
    const dz = dz0 + f.oz + (fighting ? -10 : 0), q = P(sx + f.ox, 0, dz);
    if (q.y < HOR) continue;
    list.push({ dz, draw: () => man(q.x, q.y, 24 * q.s * (e.kind === 'brute' ? 1.3 : 1), RED, e.kind === 'brute' ? 'brute' : 'spear', fighting ? T * 14 + f.ph : T * 3 + f.ph, { still: !fighting, attack: fighting ? T * 16 + f.ph : 0 }) });
  }
  if (v.fig.length && dz0 < 2600) {
    const q = P(sx, 0, dz0 - 30), pw = Math.ceil(Math.max(0, e.shownPow !== undefined ? e.shownPow : e.pow) * (run.foeMult || 1));
    const rad = 9.5 * Math.sqrt(v.fig.length) * (e.kind === 'brute' ? 1.3 : 1);
    const top = P(sx, 40 + rad * 0.2, dz0);
    list.push({ dz: dz0 - 200, draw: () => { if (pw > 0) badge(top.x, top.y - 14 * q.s, pw, '#c0392b', Math.max(11, 16 * Math.min(1.3, q.s))); } });
  }
  if (e.chest && !e.got && !e.gone) {
    const cxp = sx + e.side * 70, q = P(cxp, 0, dz0 + 30);
    list.push({ dz: dz0 + 30, draw: () => drawChest(q.x, q.y, q.s) });
  }
}

function drawRun(dt) {
  camera();
  const z = run.z;
  camX += (colX() * 0.55 - camX) * Math.min(1, dt * 4);
  cx.save();
  if (shake > 0) { cx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake = Math.max(0, shake - dt * 30); }
  sky(); ground(z, run.end + 120 - z);
  const list = [];
  if (!view.props || Math.abs(view.propsAt - z) > 300) { view.props = propsNear(z); view.propsAt = z; }
  for (const p of view.props) { const dz = p.wz - z; if (dz > -220 && dz < 3200) list.push({ dz, draw: () => drawProp(p, z) }); }
  for (const e of run.ev) {
    if (e.t === 'gate') { const dz = e.d - z; if (dz > -130 && dz < 3400) list.push({ dz: dz - 0.5, draw: () => drawGate(e, z) }); }
    else if (e.t === 'squad') {
      if (e.gone && !view.squads.has(e)) continue;
      if (e.clashT !== undefined) { e.clashT += dt; e.shownPow = Math.max(0, e.fromPow * (1 - e.clashT / ML.CLASH_T)); }
      else if (e.gone) e.shownPow = 0;
      if (e.dodged && e.d - z < -150) continue;
      squadFigures(e, z, list);
    }
  }
  drawFort(z, list);
  // the column
  const cxw = colX(), marching = run.busy <= 0 && run.state === 'march';
  view.push = (view.push || 0) + (((run.state === 'storm' && run.sphase === 'wall') || run.state === 'won' ? 62 : 0) - (view.push || 0)) * Math.min(1, dt * 2);
  for (const f of view.crowd) {
    f.x += (f.ox - f.x) * Math.min(1, dt * 6); f.z += (f.oz - f.z) * Math.min(1, dt * 6);
    const dz = 30 + view.push + f.z, q = P(cxw + f.x, 0, dz);
    const fighting = run.busy > 0 || run.state === 'storm';
    list.push({ dz, draw: () => man(q.x, q.y, 24 * q.s * rankScale(f.rank || 0), BLUE, f.kind, marching ? T * 11 + f.ph : T * 3 + f.ph, { rank: f.rank, still: !marching && !fighting, attack: fighting && f.kind !== 'bow' ? T * 15 + f.ph : 0, lean: marching ? 1 : 0 }) });
  }
  for (const g of ghosts) {
    const dz = g.wz - z, q = P(g.x, 0, dz);
    list.push({ dz, draw: () => man(q.x, q.y, 24 * q.s, g.team, g.kind === 'brute' ? 'brute' : g.kind, 0, { fall: g.t * 2.2, dir: g.dir, still: true, rank: g.rank }) });
  }
  list.sort((a, b) => b.dz - a.dz);
  for (const it of list) it.draw();
  ghosts = ghosts.filter(g => (g.t += dt) < 0.9);
  // arrows from the column to their target
  if (run.army.bows > 0 && run.state === 'march') {
    const tgt = run.ev.find(e => e.t === 'squad' && !e.done && e.d - z < ML.RANGE + 60 * run.tier.archery && e.d > z);
    if (tgt && Math.random() < Math.min(0.9, run.army.bows * dt * 3)) {
      const s0 = P(cxw + (Math.random() - 0.5) * 40, 20, 10), s1 = P(tgt.side * RW * 0.5 + (Math.random() - 0.5) * 50, 10, tgt.d - z);
      arrows.push({ x0: s0.x, y0: s0.y, x1: s1.x, y1: s1.y, t: 0, d: 0.45 });
    } else if (!tgt && run.fort.def > 0 && run.end - z < ML.RANGE + 60 * run.tier.archery && Math.random() < Math.min(0.9, run.army.bows * dt * 3)) {
      const s0 = P(cxw + (Math.random() - 0.5) * 40, 20, 10), s1 = P((Math.random() - 0.5) * 90, 10, run.end + 40 - z);
      arrows.push({ x0: s0.x, y0: s0.y, x1: s1.x, y1: s1.y, t: 0, d: 0.45 });
    }
  }
  // in the race, your archers shoot at the archers on the wall
  if (run.army.bows > 0 && run.state === 'storm' && run.sphase === 'wall' && run.busy <= 0 && view.wallArchers && view.wallArchers.length && Math.random() < Math.min(0.9, run.army.bows * dt * 3)) {
    const a = view.wallArchers[Math.floor(Math.random() * view.wallArchers.length)], s0 = P(cxw + (Math.random() - 0.5) * 60, 20, 20 + view.push);
    arrows.push({ x0: s0.x, y0: s0.y, x1: a.x + (Math.random() - 0.5) * 10, y1: a.y, t: 0, d: 0.4, up: 40 });
  }
  cx.strokeStyle = '#3a2a1a'; cx.lineCap = 'round';
  arrows = arrows.filter(a => (a.t += dt) < a.d);
  for (const a of arrows) {
    const arc = a.up !== undefined ? a.up : 60;
    const k = a.t / a.d, x = a.x0 + (a.x1 - a.x0) * k, y = a.y0 + (a.y1 - a.y0) * k - Math.sin(k * Math.PI) * arc;
    const k2 = Math.max(0, k - 0.08), x2 = a.x0 + (a.x1 - a.x0) * k2, y2 = a.y0 + (a.y1 - a.y0) * k2 - Math.sin(k2 * Math.PI) * arc;
    cx.strokeStyle = a.red ? '#5a1010' : '#3a2a1a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x2, y2); cx.lineTo(x, y); cx.stroke();
    if (a.t + dt >= a.d) burst(a.x1, a.y1 - 10, 3, '#ffcf8a', 90, 0.3);
  }
  // clash sparks
  if (run.busy > 0 && run.state === 'march') {
    const q = P(cxw, 18, 60);
    if (Math.random() < 0.8) burst(q.x + (Math.random() - 0.5) * 80 * q.s, q.y, 3, Math.random() < 0.5 ? '#fff4c2' : '#ff8a3d', 220, 0.35);
  }
  // the storm at the fort
  if (run.state === 'storm' || (run.state === 'won' && view.endT < 1)) {
    if (view.fortDefShown > 0) view.fortDefShown = Math.max(run.fort.def, view.fortDefShown - run.fort.defMax * dt / 1.2);
    if (run.sphase === 'wall' && run.busy <= 0) {
      view.wallShake = 4; if (Math.random() < 0.3) { const q = P((Math.random() - 0.5) * RW * 1.6, 20 + Math.random() * 50, run.end + 115 - z); burst(q.x, q.y, 6, '#d8cbb3', 160, 0.6); }
      if (Math.random() < dt * 3) buzz(10);
    } else view.wallShake = Math.max(0, view.wallShake - dt * 10);
    const q = P(cxw, 18, 70);
    if (Math.random() < 0.7) burst(q.x + (Math.random() - 0.5) * 120 * q.s, q.y, 2, '#fff4c2', 200, 0.3);
  }
  // the ram, and the race against the wall
  if (run.state === 'storm' && run.sphase === 'wall' || run.state === 'won' && view.endT < 1.6) {
    view.ramK = Math.max(0, (view.ramK || 0) - dt * 6);
    const wallDz = run.end + 120 - z, reach = wallDz - 6 - (1 - Math.sin(Math.min(1, view.ramK) * Math.PI / 2)) * 34 - Math.sin(T * 5) * 3;
    const back = P(cxw - 6, 16, 40 + view.push), head = P(cxw, 18, reach);
    cx.lineCap = 'round';
    cx.strokeStyle = '#3d2814'; cx.lineWidth = 16 * head.s + 4; cx.beginPath(); cx.moveTo(back.x, back.y); cx.lineTo(head.x, head.y); cx.stroke();
    cx.strokeStyle = '#7a5434'; cx.lineWidth = 16 * head.s; cx.beginPath(); cx.moveTo(back.x, back.y); cx.lineTo(head.x, head.y); cx.stroke();
    cx.fillStyle = '#4a4a50'; cx.beginPath(); cx.arc(head.x, head.y, 11 * head.s, 0, 7); cx.fill();
    cx.fillStyle = '#8a8a92'; cx.beginPath(); cx.arc(head.x - 3 * head.s, head.y - 3 * head.s, 4 * head.s, 0, 7); cx.fill();
    if (run.state === 'storm' && run.busy <= 0) {
      const t = run.wallT || 0, m = run.speedMult(), next = m === 2 ? ML.FAST[0] : m === 1.5 ? ML.FAST[1] : 0;
      const pulse = 1 + 0.08 * Math.sin(T * 12);
      txt('TAP TO RAM!', W / 2, H * 0.8, 30 * pulse, '#fff');
      const lab = '\u00d7' + m + ' COINS' + (next ? '  \u2022  ' + Math.max(0, next - t).toFixed(1) + 's' : '');
      cx.font = '900 15px system-ui, sans-serif';
      const w = cx.measureText(lab).width + 24;
      cx.fillStyle = m === 2 ? '#e0a92e' : m === 1.5 ? '#6a8fd8' : 'rgba(0,0,0,.5)'; rrect(W / 2 - w / 2, H * 0.8 + 24, w, 28, 14); cx.fill();
      txt(lab, W / 2, H * 0.8 + 39, 15, '#fff', { stroke: 'rgba(0,0,0,.3)' });
    }
  }
  // count badge over the column
  if (view.crowd.length || view.shown > 0) {
    const n = Math.max(0, Math.round(view.shown));
    const rad = 9.5 * Math.sqrt(Math.max(1, view.crowd.length));
    const q = P(cxw, 0, 30 + view.push + rad * 0.75), by = Math.max(70, q.y - 30 * q.s - 18);
    badge(q.x, by, n, '#2563d9', 20);
    const a = run.army;
    let top = 0; for (let i = ML.TOP; i >= 1; i--) if (a.r[i]) { top = i; break; }
    if (top || a.bows) {
      const s = (top ? '\u2605 ' + ML.RANKS[top].name + ' \u00d7' + a.r[top] + '  ' : '') + (a.bows ? '\u27b6' + a.bows : '');
      txt(s.trim(), q.x, by + 22, 12, '#fff', { w: 800 });
    }
  }
  drawParts(dt);
  cx.restore();
  drawHUD();
  if (view.hint) {
    const a = 0.75 + 0.25 * Math.sin(T * 3);
    cx.globalAlpha = a; txt('\u2194  Drag to steer', W / 2, H * 0.9, 22, '#fff'); cx.globalAlpha = 1;
    if (!view.started) txt('Touch to march', W / 2, H * 0.9 + 30, 15, 'rgba(255,255,255,.85)', { w: 700 });
  }
}

function drawHUD() {
  const pad = 12, top = Math.max(pad, (window.visualViewport ? 0 : 0) + 10);
  // progress up the road
  const pw = Math.min(W - 150, 280), px = W / 2 - pw / 2, py = top + 8;
  cx.fillStyle = 'rgba(0,0,0,.35)'; rrect(px, py, pw, 10, 5); cx.fill();
  cx.fillStyle = '#ffe08a'; rrect(px, py, pw * Math.min(1, run.z / run.end), 10, 5); cx.fill();
  // little marks for squads
  for (const e of run.ev) if (e.t === 'squad') { cx.fillStyle = e.done ? 'rgba(255,255,255,.4)' : '#e04a3a'; cx.beginPath(); cx.arc(px + pw * e.d / run.end, py + 5, 3, 0, 7); cx.fill(); }
  cx.fillStyle = '#8d8a86'; cx.fillRect(px + pw - 3, py - 4, 7, 18);
  txt('Fort ' + run.stage, pad, top + 13, 16, '#fff', { align: 'left' });
  txt('\u25cf ' + Math.round(run.coins), W - pad, top + 13, 16, GOLD, { align: 'right' });
  if (run.order) txt(ML.ORDERS[run.order].name, pad, top + 34, 12, 'rgba(255,255,255,.85)', { align: 'left', w: 700 });
  // quit
  view.quit = { x: W - 44, y: top + 26, w: 40, h: 34 };
  if (run.state === 'march' || run.state === 'storm') { cx.fillStyle = 'rgba(0,0,0,.3)'; rrect(W - 40, top + 28, 30, 26, 8); cx.fill(); txt('\u2715', W - 25, top + 41, 14, '#fff', { stroke: false }); }
}



// ---------- Hold the line: drawing ----------
function startHold() {
  if (!save.seen.hold) { save.seen.hold = 1; save.hold = Math.max(save.hold || 1, ML.holdStart(save)); store(); }
  const seed = (Date.now() ^ (save.runs * 2654435761)) >>> 0;
  run = new ML.Hold(save, seed);
  view = { crowd: [], shown: run.count(), from: run.count(), to: run.count(), tw: 1, started: false, endT: 0, banked: false, squads: new Map(), hint: !save.seen.holdTap, props: null, push: 0, sp: 9, banner: null };
  parts = []; floats = []; ghosts = []; arrows = [];
  mode = 'run'; ui.innerHTML = '';
  syncCrowd(true);
}
const BOOST_ICON = { fire: '\ud83d\udd25', volley: '\u27b6', ballista: '\u2694', promote: '\u2b06', levy: '+' };
const HFOE_LOOK = { foot: [1, 'spear'], runner: [0.9, 'none'], shield: [1.1, 'spear'], brute: [1.4, 'brute'], giant: [3, 'brute'], boss: [4.4, 'brute'] };
const HMAN = 1.35;            // figures are drawn a little bigger on the wide road
function bar(x, y, w, f, col) {
  cx.fillStyle = 'rgba(0,0,0,.55)'; rrect(x - w / 2 - 2, y - 2, w + 4, 8, 4); cx.fill();
  cx.fillStyle = col; rrect(x - w / 2, y, Math.max(0, w * f), 4, 2); cx.fill();
}
// a strip of ground across a column, from near to far
function strip(a, b, d0, d1, col) {
  const p0 = P(a * RW, 0, d0), p1 = P(b * RW, 0, d0), p2 = P(b * RW, 0, d1), p3 = P(a * RW, 0, d1);
  cx.fillStyle = col; cx.beginPath(); cx.moveTo(p0.x, p0.y); cx.lineTo(p1.x, p1.y); cx.lineTo(p2.x, p2.y); cx.lineTo(p3.x, p3.y); cx.fill();
}
// a boost stands still in its column: a banner on two posts with its prize
function drawBoost(b, dz, front) {
  const c = ML.HCOL.boost, x0 = (c.a + 0.02) * RW, x1 = (c.b - 0.02) * RW, hgt = front ? 125 : 95;
  const a = P(x0, 0, dz), e = P(x1, 0, dz), top = P(x0, hgt, dz);
  const w = e.x - a.x, h = a.y - top.y, info = ML.HBOOSTS[b.id];
  cx.save();
  if (!front) cx.globalAlpha = 0.55;
  const gr = cx.createLinearGradient(0, top.y, 0, a.y);
  gr.addColorStop(0, 'rgba(255,214,90,.8)'); gr.addColorStop(1, 'rgba(200,130,20,.7)');
  if (front) { cx.shadowColor = '#ffd34d'; cx.shadowBlur = 18 * a.s; }
  cx.fillStyle = gr; cx.fillRect(a.x, top.y, w, h); cx.shadowBlur = 0;
  if (b.flash) { cx.fillStyle = 'rgba(255,255,255,' + b.flash * 0.35 + ')'; cx.fillRect(a.x, top.y, w, h); }
  cx.strokeStyle = 'rgba(255,255,255,.8)'; cx.lineWidth = Math.max(1, 2 * a.s); cx.strokeRect(a.x, top.y, w, h);
  const pw = 7 * a.s;
  cx.fillStyle = '#5a3d24'; cx.fillRect(a.x - pw / 2, top.y - pw, pw, h + pw); cx.fillRect(e.x - pw / 2, top.y - pw, pw, h + pw);
  cx.fillStyle = '#7a5434'; cx.fillRect(a.x - pw, top.y - pw * 1.6, w + pw * 2, pw * 1.4);
  const pop = 1 + (b.flash || 0) * 0.1;
  txt(BOOST_ICON[b.id], a.x + w / 2, top.y + h * 0.3, Math.max(9, h * 0.3 * pop), '#fff');
  txt(info.name.toUpperCase(), a.x + w / 2, top.y + h * 0.62, Math.max(8, Math.min(w * 0.1, h * 0.14)), '#fff', { w: 900 });
  if (front) {
    txt(Math.ceil(b.hp / Math.max(1, b.max) * 100) + '%', a.x + w / 2, top.y + h * 0.84, Math.max(7, h * 0.13), '#fff7d6', { w: 800 });
    bar(a.x + w / 2, top.y - pw * 3.2, w * 0.9, 1 - b.hp / b.max, '#ffd34d');
  }
  cx.restore();
}
// the champion waits on a plinth as a stone statue until you break him free
function drawPlinth(h) {
  const c = ML.HCOL.champ, dz = ML.H.CHAMP_D, q = P(c.x * RW, 0, dz), s = q.s, pl = h.plinth;
  const pw = 0.2 * RW * s, ph = 26 * s;
  cx.fillStyle = 'rgba(0,0,0,.25)'; cx.beginPath(); cx.ellipse(q.x, q.y, pw * 1.1, 8 * s, 0, 0, 7); cx.fill();
  cx.fillStyle = '#8d8a84'; cx.fillRect(q.x - pw, q.y - ph, pw * 2, ph);
  cx.fillStyle = '#b5b1a8'; cx.fillRect(q.x - pw * 1.1, q.y - ph - 6 * s, pw * 2.2, 7 * s);
  if (!h.champ) {
    const look = h.top + 1 > ML.TOP ? ML.TOP : h.top;
    man(q.x, q.y - ph - 6 * s, 24 * s * 4.6, STONE, 'man', 0, { still: true, noShadow: true, rank: look });
    if (pl.flash) { cx.fillStyle = 'rgba(255,255,255,' + pl.flash * 0.3 + ')'; cx.beginPath(); cx.arc(q.x, q.y - ph - 40 * s, 40 * s, 0, 7); cx.fill(); }
    const f = 1 - pl.hp / pl.max;
    // cracks spread as he breaks free
    if (f > 0.15) { cx.strokeStyle = 'rgba(255,230,150,' + Math.min(1, f) + ')'; cx.lineWidth = Math.max(1, 2 * s); cx.beginPath(); for (let i = 0; i < Math.floor(f * 8); i++) { const yy = q.y - ph - (12 + i * 9) * s; cx.moveTo(q.x - 6 * s, yy); cx.lineTo(q.x + 5 * s, yy - 6 * s); } cx.stroke(); }
    bar(q.x, q.y - ph - 130 * s - 14, Math.max(60, pw * 2.4), f, '#ffe08a');
    txt(h.nc ? 'CHAMPION ' + (h.nc + 1) : 'CHAMPION', q.x, q.y - ph - 130 * s - 28, Math.max(10, 15 * s), '#ffe9b0', { w: 900 });
  } else {
    txt('IN THE FIGHT', q.x, q.y - ph - 26 * s, Math.max(9, 12 * s), '#ffe9b0', { w: 900 });
  }
}
const STONE = { limb: '#6f6c66', fill: '#9a968e', hi: '#d6d2c8', dark: '#3a3834' };
function drawChamp(ch, top) {
  const q = P(ch.x * RW, 0, ch.d), ht = 24 * q.s * 4.2 * HMAN;
  const fighting = !ch.walk && run.obj.some(o => !o.dead && o.d <= ch.d + 26);
  cx.save();
  cx.shadowColor = 'rgba(255,220,120,.9)'; cx.shadowBlur = 24;
  man(q.x, q.y, ht, BLUE, 'man', T * (ch.walk ? 9 : 3), { rank: top, still: !ch.walk, attack: fighting ? T * 9 : 0 });
  cx.restore();
  if (ch.flash && fighting) { cx.fillStyle = 'rgba(255,90,60,' + ch.flash * 0.25 + ')'; cx.beginPath(); cx.arc(q.x, q.y - ht * 0.5, ht * 0.3, 0, 7); cx.fill(); }
  bar(q.x, q.y - ht * 1.12, Math.max(50, ht * 0.7), ch.hp / ch.max, '#5aa9ff');
}
function drawHold(dt) {
  camera(true);
  const h = run;
  camX = 0;
  cx.save();
  if (shake > 0) { cx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake); shake = Math.max(0, shake - dt * 30); }
  sky(); ground(0);
  // the two halves: still ground on the left, the horde's half on the right
  const C = ML.HCOL, far = ML.H.FAR + 300;
  strip(C.champ.a, C.champ.b, -60, far, 'rgba(255,214,120,.10)');
  strip(C.boost.a, C.boost.b, -60, far, 'rgba(255,214,120,.16)');
  strip(C.horde.a, C.horde.b, -60, far, 'rgba(120,20,10,.12)');
  const cc = C[h.col];
  strip(cc.a, cc.b, -60, Math.min(far, h.range), h.col === 'horde' ? 'rgba(255,255,255,.10)' : 'rgba(255,240,170,.16)');
  const list = [];
  if (!view.props) view.props = propsNear(0);
  for (const p of view.props) list.push({ dz: p.wz, draw: () => drawProp(p, 0) });
  // a low stone wall splits the road down the middle; a dashed line splits the still half
  for (let d = -40; d < far; d += 46) {
    const q0 = P(-0.02 * RW, 0, d), q1 = P(0.02 * RW, 0, d), tp = P(0, 14, d);
    list.push({ dz: d, draw: () => { cx.fillStyle = '#8a8173'; cx.fillRect(q0.x, tp.y, q1.x - q0.x, q0.y - tp.y); cx.fillStyle = '#c9c1b2'; cx.fillRect(q0.x, tp.y, q1.x - q0.x, Math.max(1, (q0.y - tp.y) * 0.3)); } });
  }
  for (let d = -40; d < far; d += 90) { const a = P(-0.49 * RW, 0, d), b = P(-0.49 * RW, 0, d + 45); list.push({ dz: d - 5, draw: () => { cx.strokeStyle = 'rgba(255,240,200,.45)'; cx.lineWidth = Math.max(1, 3 * a.s); cx.beginPath(); cx.moveTo(a.x, a.y); cx.lineTo(b.x, b.y); cx.stroke(); } }); }
  // stakes along the line when the palisade is built
  if (h.tier.palisade) for (let i = 1; i <= 7; i++) { const x = (C.horde.a + (C.horde.b - C.horde.a) * i / 8) * RW, q = P(x, 0, 90), t = P(x, 22, 90); list.push({ dz: 90, draw: () => { cx.strokeStyle = '#6b4321'; cx.lineWidth = Math.max(2, 5 * q.s); cx.beginPath(); cx.moveTo(q.x, q.y); cx.lineTo(t.x + 6 * q.s, t.y); cx.stroke(); } }); }
  // the boost queue: the front one and the two behind it
  view.bq = (view.bq || 0) + ((h.nb - (view.bq || 0)) * Math.min(1, dt * 6));
  const slide = (h.nb - view.bq) * 170;
  for (let k = 2; k >= 0; k--) {
    const id = h.queue[(h.nb + k) % h.queue.length], dz = ML.H.BOOST_D + k * 170 + slide;
    const b = k ? { id, hp: 1, max: 1 } : h.boost;
    list.push({ dz, draw: () => drawBoost(b, dz, !k) });
  }
  list.push({ dz: ML.H.CHAMP_D, draw: () => drawPlinth(h) });
  let top = 0; for (let i = ML.TOP; i >= 1; i--) if (h.army.r[i]) { top = i; break; }
  if (h.champ) { const ch = h.champ; list.push({ dz: ch.d, draw: () => drawChamp(ch, Math.max(top, h.top)) }); }
  for (const o of h.obj) {
    if (o.dead || o.d > 3200) continue;
    const look = HFOE_LOOK[o.kind], q = P(o.x * RW, 0, o.d);
    if (q.y < HOR) continue;
    if (o.ph === undefined) o.ph = Math.random() * 6;
    const held = h.champ && !h.champ.walk && o.d <= h.champ.d + 24;
    list.push({ dz: o.d, draw: () => {
      const ht = 24 * q.s * look[0] * HMAN;
      man(q.x, q.y, ht, RED, look[1], held ? T * 3 + o.ph : T * (o.kind === 'runner' ? 16 : 9) + o.ph, { lean: 1, still: held, attack: held ? T * 10 + o.ph : 0 });
      if (o.kind === 'shield') { cx.fillStyle = '#6b6f78'; cx.beginPath(); cx.ellipse(q.x + ht * 0.12, q.y - ht * 0.45, ht * 0.2, ht * 0.26, 0, 0, 7); cx.fill(); cx.strokeStyle = '#2b0707'; cx.lineWidth = Math.max(1, ht * 0.03); cx.stroke(); }
      if (o.flash) { cx.fillStyle = 'rgba(255,255,255,' + o.flash * 0.6 + ')'; cx.beginPath(); cx.arc(q.x, q.y - ht * 0.55, ht * 0.35, 0, 7); cx.fill(); }
      if (o.big || o.kind === 'brute') bar(q.x, q.y - ht * 1.15, Math.max(24, ht * 0.9), o.hp / o.max, '#ff5a44');
    } });
  }
  // your line
  const cxw = colX(), b = h.band();
  view.sp = Math.max(4, b * RW * 1.0 / Math.sqrt(Math.max(1, view.crowd.length)));
  view.crowd.forEach((f, i) => {
    const [ox, oz] = slot(i, view.sp); f.ox = ox; f.oz = oz * 0.8;
    f.x += (f.ox - f.x) * Math.min(1, dt * 6); f.z += (f.oz - f.z) * Math.min(1, dt * 6);
    const dz = 10 + f.z + b * RW * 0.6, q = P(cxw + f.x, 0, dz);
    f.sx = q.x; f.sy = q.y - 18 * q.s;
    const moving = Math.abs(h.x - h.tx) > 0.05;
    list.push({ dz, draw: () => man(q.x, q.y, 24 * q.s * HMAN * rankScale(f.rank || 0), BLUE, f.kind, T * (moving ? 12 : 3) + f.ph, { rank: f.rank, still: !moving, attack: f.kind === 'bow' || moving ? 0 : T * 12 + f.ph }) });
  });
  for (const g of ghosts) { const q = P(g.x, 0, g.wz); list.push({ dz: g.wz, draw: () => man(q.x, q.y, 24 * q.s * HMAN * (g.sc || 1), g.team, g.kind === 'brute' ? 'brute' : g.kind, 0, { fall: g.t * 2.2, dir: g.dir, still: true, rank: g.rank }) }); }
  list.sort((a, c) => c.dz - a.dz);
  for (const it of list) it.draw();
  ghosts = ghosts.filter(g => (g.t += dt) < 0.9);
  // arrows from the line into whatever your column is hitting
  if (h.aim && h.aim.length && view.crowd.length && h.state === 'hold') {
    const rate = Math.min(40, 6 + view.crowd.length * 0.5);
    for (let k = 0; k < rate * dt * 2; k++) {
      if (Math.random() > rate * dt) continue;
      const lane = h.aim[Math.floor(Math.random() * h.aim.length)], f = view.crowd[Math.floor(Math.random() * view.crowd.length)];
      if (!f || f.sx === undefined) continue;
      let tgt, kind = 'foe';
      if (lane.t === 'boost') { tgt = P((C.boost.x + (Math.random() - 0.5) * 0.3) * RW, 30 + Math.random() * 50, ML.H.BOOST_D); kind = 'boost'; }
      else if (lane.t === 'champ') { tgt = P((C.champ.x + (Math.random() - 0.5) * 0.12) * RW, 40 + Math.random() * 70, ML.H.CHAMP_D); kind = 'champ'; }
      else tgt = P(lane.o.x * RW + (Math.random() - 0.5) * 20, 14 * (lane.o.big ? 3 : 1), lane.o.d);
      arrows.push({ x0: f.sx, y0: f.sy, x1: tgt.x, y1: tgt.y, t: 0, d: 0.28, up: 20, hold: kind });
    }
  }
  cx.lineCap = 'round';
  arrows = arrows.filter(a => (a.t += dt) < a.d);
  for (const a of arrows) {
    const k = a.t / a.d, x = a.x0 + (a.x1 - a.x0) * k, y = a.y0 + (a.y1 - a.y0) * k - Math.sin(k * Math.PI) * a.up;
    const k2 = Math.max(0, k - 0.12), x2 = a.x0 + (a.x1 - a.x0) * k2, y2 = a.y0 + (a.y1 - a.y0) * k2 - Math.sin(k2 * Math.PI) * a.up;
    cx.strokeStyle = h.ups.fire ? '#ff8a3d' : '#3a2a1a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(x2, y2); cx.lineTo(x, y); cx.stroke();
    if (a.t + dt >= a.d && Math.random() < 0.4) burst(a.x1, a.y1, 2, a.hold === 'boost' ? '#ffe08a' : a.hold === 'champ' ? '#d6d2c8' : h.ups.fire ? '#ff9a4a' : '#ffcf8a', 80, 0.25);
  }
  // the badge over your line
  if (view.crowd.length) {
    const q = P(cxw, 0, 10 + b * RW * 1.6), by = Math.max(70, q.y - 30 * q.s - 18);
    badge(q.x, by, Math.round(view.shown), '#2563d9', 20);
    if (top) txt('\u2605 ' + ML.RANKS[top].name + ' \u00d7' + h.army.r[top], q.x, by + 22, 12, '#fff', { w: 800 });
  }
  drawParts(dt);
  // column names along the bottom, so it's always clear where you are
  const ly = H - 16;
  for (const id of ML.HCOL_IDS) {
    const c = C[id], q = P(c.x * RW, 0, -30), on = h.col === id;
    const lab = { champ: 'CHAMPION', boost: 'BOOSTS', horde: 'HORDE' }[id];
    cx.font = '900 12px system-ui, sans-serif'; const w = cx.measureText(lab).width + 18;
    q.x = Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, q.x));
    cx.fillStyle = on ? (id === 'horde' ? '#e04a3a' : '#e0a21c') : 'rgba(0,0,0,.4)'; rrect(q.x - w / 2, ly - 11, w, 22, 11); cx.fill();
    txt(lab, q.x, ly, 12, '#fff', { stroke: false });
  }
  if (view.banner) {
    view.banner.t += dt; const bn = view.banner, al = bn.t < 1.6 ? 1 : Math.max(0, 1 - (bn.t - 1.6) / 0.5);
    cx.globalAlpha = al; txt(bn.s, W / 2, H * 0.4, 28, bn.c); if (bn.sub) txt(bn.sub, W / 2, H * 0.4 + 30, 15, '#fff', { w: 700 }); cx.globalAlpha = 1;
    if (al <= 0) view.banner = null;
  }
  cx.restore();
  // HUD
  const pad = 12, tp = 10, pw = Math.min(W - 150, 280), px = W / 2 - pw / 2, py = tp + 8;
  cx.fillStyle = 'rgba(0,0,0,.35)'; rrect(px, py, pw, 10, 5); cx.fill();
  cx.fillStyle = '#ff7a5a'; rrect(px, py, pw * Math.min(1, h.t / h.len), 10, 5); cx.fill();
  txt('\u2620', px + pw + 8, py + 5, 14, '#fff', { stroke: false });
  txt('Night ' + h.night, pad, tp + 13, 16, '#fff', { align: 'left' });
  txt('\u25cf ' + Math.round(h.coins), W - pad, tp + 13, 16, GOLD, { align: 'right' });
  const ups = Object.keys(h.ups).filter(u => u !== 'levy').map(u => BOOST_ICON[u] + (h.ups[u] > 1 ? h.ups[u] : '')).join(' ');
  if (ups) txt(ups, pad, tp + 36, 14, '#fff', { align: 'left', w: 700 });
  const boss = h.obj.find(o => !o.dead && o.kind === 'boss');
  if (boss) {
    const bw = Math.min(W - 40, 320);
    txt('THE WARLORD', W / 2, tp + 40, 14, '#ffd0c4', { w: 900 });
    bar(W / 2, tp + 52, bw, boss.hp / boss.max, '#ff3b2a');
  }
  view.quit = { x: W - 44, y: tp + 26, w: 40, h: 34 };
  if (h.state === 'hold') { cx.fillStyle = 'rgba(0,0,0,.3)'; rrect(W - 40, tp + 28, 30, 26, 8); cx.fill(); txt('\u2715', W - 25, tp + 41, 14, '#fff', { stroke: false }); }
  if (view.hint) {
    const a = 0.75 + 0.25 * Math.sin(T * 3);
    cx.globalAlpha = a; txt('Tap a column to move there', W / 2, H * 0.62, 20, '#fff'); cx.globalAlpha = 1;
    txt('Boosts and the champion stand still. The horde does not.', W / 2, H * 0.62 + 26, 13, 'rgba(255,255,255,.92)', { w: 700 });
  }
}
// which column a tap lands in: work out the spot on the road under the finger
function holdColAt(px, py) {
  camera(true);
  const s = Math.max(F / (ML.H.FAR + D0), (py - HOR) / HC);
  return ML.colAt((px - W / 2) / s / RW);
}
function handleHoldLog() {
  const h = run;
  for (const l of h.log) {
    const cp = P(colX(), 30, 30);
    if (l.k === 'kill') {
      const o = l.o, look = HFOE_LOOK[o.kind];
      ghosts.push({ x: o.x * RW, wz: o.d, team: RED, kind: look[1], sc: look[0], t: 0, dir: Math.random() < 0.5 ? -1 : 1 });
      if (o.big) { const q = P(o.x * RW, 40, o.d); burst(q.x, q.y, 50, '#ffd34d', 300, 1); shake = 14; buzz([40, 50, 80]); floatText('+' + Math.round(o.coin * h.coinMult) + ' coins', q.x, q.y - 40, GOLD, 26); }
    } else if (l.k === 'breach') {
      shake = Math.max(shake, l.o.big ? 16 : 7); buzz(l.o.big ? 120 : 30);
      if (l.n) floatText('\u2212' + l.n, cp.x, cp.y - 50, '#ffb3a6', 30);
      burst(cp.x, cp.y, 14, '#ff5a44', 220, 0.5);
      view.from = view.shown; view.to = h.count(); view.tw = 0; view.twT = 0.3;
    } else if (l.k === 'boost') {
      const q = P(ML.HCOL.boost.x * RW, 50, ML.H.BOOST_D); burst(q.x, q.y, 36, GOLD, 280, 0.9); buzz(20);
      view.banner = { s: ML.HBOOSTS[l.u].name + '!', sub: l.u === 'levy' ? '+' + l.d + ' archers' : ML.HBOOSTS[l.u].desc, c: '#ffe08a', t: 0 };
      view.from = view.shown; view.to = h.count(); view.tw = 0; view.twT = 0.4;
    } else if (l.k === 'champ') {
      const q = P(ML.HCOL.champ.x * RW, 60, ML.H.CHAMP_D); burst(q.x, q.y, 70, '#d6d2c8', 340, 1.1); burst(q.x, q.y, 40, GOLD, 260, 1); shake = 12; buzz([30, 40, 90]);
      view.banner = { s: 'THE CHAMPION WAKES', sub: 'He holds the horde while he stands. Not the warlord.', c: '#ffe08a', t: 0 };
    } else if (l.k === 'champdown') {
      const c = l.c, q = P(c.x * RW, 40, c.d); burst(q.x, q.y, 40, '#5aa9ff', 260, 0.9); shake = 10; buzz(80);
      ghosts.push({ x: c.x * RW, wz: c.d, team: BLUE, kind: 'man', sc: 4.2, rank: h.top, t: 0, dir: -1 });
      view.banner = { s: 'The champion falls', c: '#bfe0ff', t: 0 };
    } else if (l.k === 'boss') {
      view.banner = { s: 'THE WARLORD COMES', sub: 'If he reaches the line, the night is lost', c: '#ff8a7a', t: 0 }; shake = 10; buzz([60, 40, 60]);
    } else if (l.k === 'rally') {
      view.banner = { s: 'He calls his guard', c: '#ffb3a6', t: 0 }; shake = Math.max(shake, 5);
    } else if (l.k === 'enrage') {
      view.banner = { s: 'THE WARLORD RAGES', sub: 'He charges', c: '#ff5a44', t: 0 }; shake = 14; buzz([80, 40, 80]);
    } else if (l.k === 'won') { view.endT = 0.01; buzz([40, 60, 80]); }
    else if (l.k === 'lost') { if (l.why) view.why = l.why; view.from = view.shown; view.to = 0; view.tw = 0; view.twT = 0.6; view.endT = 0.01; buzz(120); }
  }
  h.log.length = 0;
}

// ---------- end of a run ----------
function endRun() {
  if (view.banked) return;
  view.banked = true;
  const won = run.state === 'won', stage = run.stage;
  const coins = ML.bank(save, run);
  store();
  if (run.mode === 'hold') {
    sheet(`
    <h2 class="${won ? 'win' : 'lose'}">${won ? 'Night ' + run.night + ' held' : 'The line broke'}</h2>
    <p class="sub">${won ? 'The warlord is down. Night ' + save.hold + ' will be worse.' : (view.why === 'quit' ? 'You pulled back.' : view.why === 'boss' ? 'The warlord reached the line.' : 'They reached the line.') + ' The line falls back to night ' + save.hold + '. Coins kept: ' + Math.round(ML.H.KEEP * 100) + '%.'}</p>
    <p class="sub">${won ? (save.holdStreak > 1 ? save.holdStreak + ' nights held in a row. Next night pays +' + Math.round(ML.streakBonus(save) * 100) + '%.' : 'Hold the next one too and the coins start to climb.') : 'Your streak is gone.'}</p>
    <div class="stats">
      <div><b>${run.peak}</b><span>Most archers</span></div>
      <div><b>${won ? run.count() : 0}</b><span>Still standing</span></div>
      <div><b>${run.kills}</b><span>Enemies felled</span></div>
    </div>
    <div class="coinline">+${coins} <i class="coin"></i></div>
    <button class="big" data-a="camp">Back to camp</button>`, true);
    return;
  }
  const a = run.army;
  const why = { gate: 'A red gate took the last of them.', squad: 'A squad was too strong.', fort: 'The defenders held.', wall: 'The wall held. They fell beneath it.', quit: 'You turned back.' };
  const unlock = won && ML.PLOT_AT.includes(save.stage) ? '<p class="new">A new building plot is cleared at the camp.</p>' : '';
  sheet(`
    <h2 class="${won ? 'win' : 'lose'}">${won ? 'Fort ' + stage + ' taken' : 'Driven back'}</h2>
    <p class="sub">${won ? 'The banner is yours. Fort ' + save.stage + ' is next.' : (why[view.why] || 'The column broke.') + ' Coins kept from the road: 60%.'}</p>
    <div class="stats">
      <div><b>${run.peak}</b><span>Most men</span></div>
      <div><b>${won ? run.count() : 0}</b><span>Came home</span></div>
      <div><b>${Math.round(run.kills)}</b><span>Enemies felled</span></div>
    </div>
    ${won ? `<p class="speed">Wall down in ${run.wallT.toFixed(1)}s${run.speed2 > 1 ? ': coins \u00d7' + run.speed2 : '. Under ' + ML.FAST[1] + 's pays \u00d71.5, under ' + ML.FAST[0] + 's \u00d72.'}</p>` : ''}
    <div class="coinline">+${coins} <i class="coin"></i></div>
    ${unlock}
    <button class="big" data-a="camp">Back to camp</button>
  `, true);
}

// ---------- the camp ----------
const PLOT_POS = [[0.27, 0], [0.73, 0], [0.27, 0.5], [0.73, 0.5], [0.27, 1], [0.73, 1]];
let campMen = null;
function plotRect(i) {
  const top = H * 0.31, bot = H - 104;
  const p = PLOT_POS[i], h = Math.min(W * 0.42 * 0.7, 140, (bot - top) / 3.3), w = h / 0.7;
  const y = top + h / 2 + (bot - top - h) * p[1];
  return { x: W * p[0] - w / 2, y: y - h / 2, w, h, cx: W * p[0], cy: y };
}
function drawCamp(dt) {
  camera();
  // sky and hills behind the camp
  const g = cx.createLinearGradient(0, 0, 0, H * 0.25);
  g.addColorStop(0, '#2b4c8c'); g.addColorStop(1, '#f1c88d');
  cx.fillStyle = g; cx.fillRect(0, 0, W, H * 0.25);
  const save0 = HOR; HOR = H * 0.24; camX = 0;
  hills.forEach((pts, L) => {
    const amp = HOR * (0.5 - L * 0.1), base = HOR + 2;
    cx.fillStyle = ['#8fa3c4', '#6f8a8f', '#4d6b4a'][L]; cx.beginPath(); cx.moveTo(-10, base);
    for (let i = 0; i <= 40; i++) cx.lineTo(i / 40 * (W + 80) - 40, base - amp * (0.5 + pts[i]) - L * 3);
    cx.lineTo(W + 10, base); cx.fill();
  });
  HOR = save0;
  const gg = cx.createLinearGradient(0, H * 0.24, 0, H);
  gg.addColorStop(0, '#7c9a55'); gg.addColorStop(1, '#4b7a37');
  cx.fillStyle = gg; cx.fillRect(0, H * 0.24, W, H);
  // grass tufts
  const r = ML.rng(11);
  cx.strokeStyle = 'rgba(40,80,30,.45)'; cx.lineWidth = 1.5;
  for (let i = 0; i < 90; i++) { const x = r() * W, y = H * 0.26 + r() * H * 0.74; cx.beginPath(); cx.moveTo(x, y); cx.lineTo(x - 2, y - 6); cx.moveTo(x, y); cx.lineTo(x + 2, y - 7); cx.stroke(); }
  // palisade along the back
  const py = H * 0.27;
  for (let x = -5; x < W + 10; x += 13) {
    cx.fillStyle = '#7a5434'; cx.fillRect(x, py - 30, 11, 34);
    cx.fillStyle = '#93673f'; cx.beginPath(); cx.moveTo(x, py - 30); cx.lineTo(x + 5.5, py - 38); cx.lineTo(x + 11, py - 30); cx.fill();
  }
  // path
  cx.fillStyle = 'rgba(170,140,100,.55)';
  cx.beginPath(); cx.moveTo(W * 0.44, py + 4); cx.lineTo(W * 0.56, py + 4); cx.lineTo(W * 0.62, H); cx.lineTo(W * 0.38, H); cx.fill();
  // fire in the middle
  const fx = W * 0.5, fy = Math.min(H * 0.27 + 26, plotRect(0).y + plotRect(0).h * 0.3);
  const lg = cx.createRadialGradient(fx, fy, 4, fx, fy, 90); lg.addColorStop(0, 'rgba(255,190,90,.35)'); lg.addColorStop(1, 'rgba(255,190,90,0)');
  cx.fillStyle = lg; cx.beginPath(); cx.arc(fx, fy, 90, 0, 7); cx.fill();
  cx.strokeStyle = '#5a3d24'; cx.lineWidth = 6; cx.lineCap = 'round';
  cx.beginPath(); cx.moveTo(fx - 16, fy + 6); cx.lineTo(fx + 14, fy - 2); cx.moveTo(fx + 16, fy + 6); cx.lineTo(fx - 14, fy - 2); cx.stroke();
  for (let i = 0; i < 6; i++) { cx.fillStyle = '#8b8b8b'; cx.beginPath(); cx.arc(fx + Math.cos(i) * 20, fy + 4 + Math.sin(i) * 7, 4, 0, 7); cx.fill(); }
  if (Math.random() < 0.3) burst(fx + (Math.random() - 0.5) * 10, fy - 14, 1, '#ffb347', 30, 1.2, -60);
  for (let i = 0; i < 3; i++) {
    const fl = cx.createRadialGradient(fx, fy, 1, fx, fy, 30);
    fl.addColorStop(0, 'rgba(255,220,120,.9)'); fl.addColorStop(1, 'rgba(255,120,40,0)');
    cx.fillStyle = fl; cx.beginPath(); cx.arc(fx, fy - 6 - Math.sin(T * 8 + i) * 3, 16 + Math.sin(T * 6 + i * 2) * 3, 0, 7); cx.fill();
  }
  // plots
  const n = ML.plots(save.stage);
  const order = [0, 1, 2, 3, 4, 5].sort((a, b) => PLOT_POS[a][1] - PLOT_POS[b][1]);
  for (const i of order) {
    const rc = plotRect(i), p = save.plots[i];
    if (i >= n) {
      cx.fillStyle = 'rgba(40,60,30,.35)'; rrect(rc.x, rc.y + rc.h * 0.25, rc.w, rc.h * 0.75, 14); cx.fill();
      drawBush(rc.cx - rc.w * 0.25, rc.y + rc.h * 0.8, 1); drawBush(rc.cx + rc.w * 0.2, rc.y + rc.h * 0.7, 0.8);
      txt('\ud83d\udd12 Fort ' + ML.PLOT_AT[i - 3], rc.cx, rc.y + rc.h * 0.62, 12, 'rgba(255,255,255,.9)', { w: 800 });
      continue;
    }
    // dirt plot
    cx.fillStyle = 'rgba(0,0,0,.15)'; rrect(rc.x + 3, rc.y + rc.h * 0.25 + 4, rc.w, rc.h * 0.75, 14); cx.fill();
    cx.fillStyle = '#a88a62'; rrect(rc.x, rc.y + rc.h * 0.25, rc.w, rc.h * 0.75, 14); cx.fill();
    cx.strokeStyle = 'rgba(80,60,30,.5)'; cx.lineWidth = 2; cx.stroke();
    if (p) drawBuilding(p.b, p.t, rc);
    else {
      const a = 0.6 + 0.4 * Math.sin(T * 3 + i);
      cx.globalAlpha = a; txt('+', rc.cx, rc.y + rc.h * 0.58, 34, '#fff'); cx.globalAlpha = 1;
      txt('Build', rc.cx, rc.y + rc.h * 0.85, 12, 'rgba(255,255,255,.9)', { w: 800 });
    }
  }
  // soldiers drilling around the camp, one per building tier
  const total = Math.min(16, save.plots.reduce((s, p) => s + (p ? p.t : 0), 0) + 3);
  if (!campMen || campMen.length !== total || campMen.rank !== save.rank) {
    campMen = []; const r2 = ML.rng(total);
    campMen.rank = save.rank;
    for (let i = 0; i < total; i++) campMen.push({ x: W * (0.1 + r2() * 0.8), y: H * (0.34 + r2() * 0.55), tx: 0, ty: 0, ph: r2() * 6, wait: r2() * 3, kind: r2() < 0.2 ? 'bow' : 'man', rank: r2() < 0.5 ? Math.floor(r2() * (save.rank + 1)) : 0 });
  }
  campMen.sort((a, b) => a.y - b.y);
  for (const m of campMen) {
    if (m.wait > 0) { m.wait -= dt; }
    else {
      if (!m.tx) { m.tx = W * (0.08 + Math.random() * 0.84); m.ty = H * (0.34 + Math.random() * 0.55); }
      const dx = m.tx - m.x, dy = m.ty - m.y, d = Math.hypot(dx, dy);
      if (d < 3) { m.tx = 0; m.wait = 1 + Math.random() * 4; }
      else { m.x += dx / d * 26 * dt; m.y += dy / d * 26 * dt; m.ph += dt * 9; }
    }
    man(m.x, m.y, (26 + (m.y / H) * 14) * rankScale(m.rank || 0), BLUE, m.kind, m.ph, { still: m.wait > 0, rank: m.kind === 'bow' ? 0 : m.rank });
  }
  drawParts(dt);
}
function drawBush(x, y, s) { cx.fillStyle = '#3c7a3c'; cx.beginPath(); cx.arc(x - 8 * s, y - 8 * s, 11 * s, 0, 7); cx.arc(x + 8 * s, y - 9 * s, 12 * s, 0, 7); cx.fill(); }

// every building drawn in code; tier makes it bigger and grander
function drawBuilding(id, t, rc, icon) {
  const x = rc.cx, y = rc.y + rc.h * 0.88, s = rc.w / 170 * (0.82 + Math.min(t, 5) * 0.06);
  if (t > 5 && !icon) {
    // grand tiers glow
    const gl = cx.createRadialGradient(x, y - rc.h * 0.3, 4, x, y - rc.h * 0.3, rc.w * 0.6);
    gl.addColorStop(0, 'rgba(255,215,120,' + (0.08 * (t - 5) + 0.05 * Math.sin(T * 2)) + ')'); gl.addColorStop(1, 'rgba(255,215,120,0)');
    cx.fillStyle = gl; cx.beginPath(); cx.arc(x, y - rc.h * 0.3, rc.w * 0.6, 0, 7); cx.fill();
  }
  cx.save(); cx.translate(x, y); cx.scale(s, s);
  cx.fillStyle = 'rgba(0,0,0,.22)'; cx.beginPath(); cx.ellipse(0, 2, 70, 12, 0, 0, 7); cx.fill();
  const wall = (w, h, col, roof, rh) => {
    cx.fillStyle = col; cx.fillRect(-w / 2, -h, w, h);
    cx.fillStyle = 'rgba(0,0,0,.12)'; cx.fillRect(w * 0.15, -h, w * 0.35, h);
    cx.fillStyle = roof; cx.beginPath(); cx.moveTo(-w / 2 - 8, -h); cx.lineTo(0, -h - rh); cx.lineTo(w / 2 + 8, -h); cx.fill();
    cx.fillStyle = 'rgba(255,255,255,.12)'; cx.beginPath(); cx.moveTo(-w / 2 - 8, -h); cx.lineTo(0, -h - rh); cx.lineTo(-w * 0.1, -h); cx.fill();
  };
  const door = (w, h) => { cx.fillStyle = '#3d2814'; cx.beginPath(); cx.moveTo(-w / 2, 0); cx.lineTo(-w / 2, -h + w / 2); cx.arc(0, -h + w / 2, w / 2, Math.PI, 0); cx.lineTo(w / 2, 0); cx.fill(); };
  if (id === 'barracks') { wall(110, 42, '#c9a878', '#8c3b2e', 30); door(16, 26); for (const k of [-36, 30]) { cx.fillStyle = '#ffe9a8'; cx.fillRect(k, -32, 10, 10); } }
  else if (id === 'forge') {
    wall(84, 40, '#8f8a83', '#4a4744', 24); cx.fillStyle = '#6b6662'; cx.fillRect(18, -84, 14, 40);
    for (let i = 0; i < 3; i++) { cx.fillStyle = 'rgba(120,120,120,' + (0.5 - i * 0.12) + ')'; cx.beginPath(); cx.arc(25 + Math.sin(T * 2 + i) * 6, -92 - i * 14 - (T * 12 % 14), 7 + i * 3, 0, 7); cx.fill(); }
    const gl = 0.6 + 0.4 * Math.sin(T * 7); cx.fillStyle = 'rgba(255,140,40,' + gl + ')'; cx.fillRect(-14, -26, 28, 26);
    cx.fillStyle = '#333'; cx.fillRect(-48, -14, 22, 8); cx.fillRect(-42, -6, 10, 6);
  }
  else if (id === 'archery') {
    for (const k of [-40, 0, 40]) {
      cx.fillStyle = '#6b4321'; cx.fillRect(k - 2, -30, 4, 30);
      const cols = ['#fff', '#e04a3a', '#fff', '#e04a3a', GOLD];
      cols.forEach((c, i) => { cx.fillStyle = c; cx.beginPath(); cx.arc(k, -40, 18 - i * 3.6, 0, 7); cx.fill(); });
      cx.strokeStyle = '#3a2a1a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(k + 3, -42); cx.lineTo(k + 14, -48); cx.stroke();
    }
  }
  else if (id === 'drill') {
    cx.strokeStyle = '#7a5434'; cx.lineWidth = 4;
    cx.beginPath(); cx.moveTo(-64, -14); cx.lineTo(64, -14); cx.moveTo(-64, -26); cx.lineTo(64, -26); cx.stroke();
    for (let k = -64; k <= 64; k += 32) { cx.fillStyle = '#5a3d24'; cx.fillRect(k - 3, -34, 6, 34); }
    cx.fillStyle = '#c9a878'; cx.fillRect(-4, -60, 8, 40); cx.fillRect(-18, -54, 36, 6);
    cx.fillStyle = '#d8b98a'; cx.beginPath(); cx.arc(0, -66, 9, 0, 7); cx.fill();
    cx.fillStyle = GOLD; cx.beginPath(); cx.arc(0, -68, 9.5, Math.PI, 0); cx.fill();
  }
  else if (id === 'shrine') {
    const gl = 0.5 + 0.5 * Math.sin(T * 2.4);
    const rg = cx.createRadialGradient(0, -50, 4, 0, -50, 60); rg.addColorStop(0, 'rgba(160,210,255,' + (0.6 * gl) + ')'); rg.addColorStop(1, 'rgba(160,210,255,0)');
    cx.fillStyle = rg; cx.beginPath(); cx.arc(0, -50, 60, 0, 7); cx.fill();
    cx.fillStyle = '#e8e2d6'; cx.fillRect(-46, -10, 92, 10);
    for (const k of [-36, -12, 12, 36]) { cx.fillStyle = '#f2ede4'; cx.fillRect(k - 5, -52, 10, 42); }
    cx.fillStyle = '#d6cfc2'; cx.beginPath(); cx.moveTo(-52, -52); cx.lineTo(0, -76); cx.lineTo(52, -52); cx.fill();
    cx.fillStyle = '#7ec0ff'; cx.beginPath(); cx.arc(0, -32, 7, 0, 7); cx.fill();
  }
  else if (id === 'tower') {
    cx.fillStyle = '#8d8a86'; cx.fillRect(-20, -100, 40, 100); cx.fillStyle = '#6f6c69'; cx.fillRect(6, -100, 14, 100);
    for (const k of [-20, -6, 8]) { cx.fillStyle = '#8d8a86'; cx.fillRect(k, -110, 10, 10); }
    cx.fillStyle = '#3d2814'; cx.fillRect(-6, -70, 12, 16);
    cx.strokeStyle = '#3a2a1a'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(0, -110); cx.lineTo(0, -140); cx.stroke();
    cx.fillStyle = '#3d7bf0'; cx.beginPath(); cx.moveTo(0, -140); cx.lineTo(22, -134 + Math.sin(T * 4) * 2); cx.lineTo(0, -128); cx.fill();
    man(12, -100, 18, BLUE, 'man', 0, { still: true, noShadow: true });
  }
  else if (id === 'siege') {
    cx.fillStyle = '#6b4321'; cx.fillRect(-50, -18, 100, 10);
    for (const k of [-38, 38]) { cx.fillStyle = '#3d2814'; cx.beginPath(); cx.arc(k, -6, 10, 0, 7); cx.fill(); cx.fillStyle = '#8a6a44'; cx.beginPath(); cx.arc(k, -6, 4, 0, 7); cx.fill(); }
    cx.fillStyle = '#5a3d24'; cx.beginPath(); cx.moveTo(-20, -18); cx.lineTo(0, -54); cx.lineTo(20, -18); cx.fill();
    const a = -0.9 + Math.sin(T * 1.5) * 0.25;
    cx.save(); cx.translate(0, -50); cx.rotate(a); cx.fillStyle = '#8a6a44'; cx.fillRect(-4, -60, 8, 70); cx.fillStyle = '#555'; cx.beginPath(); cx.arc(0, -62, 8, 0, 7); cx.fill(); cx.restore();
  }
  else if (id === 'treasury') {
    wall(80, 46, '#e3d7bf', '#2f5d8c', 22); door(18, 30);
    for (let i = 0; i < 6; i++) { cx.fillStyle = i % 2 ? '#e0a92e' : GOLD; cx.beginPath(); cx.ellipse(-56 + i * 3, -4 - i * 4, 10, 4, 0, 0, 7); cx.fill(); }
    const tw = 0.5 + 0.5 * Math.sin(T * 5); cx.fillStyle = 'rgba(255,250,200,' + tw + ')'; cx.beginPath(); cx.arc(-50, -30, 3, 0, 7); cx.fill();
  }
  else if (id === 'palisade') {
    for (let k = -60; k <= 60; k += 12) { cx.fillStyle = '#7a5434'; cx.beginPath(); cx.moveTo(k - 5, 0); cx.lineTo(k - 5, -30 - (k % 24 ? 4 : 0)); cx.lineTo(k, -40 - (k % 24 ? 4 : 0)); cx.lineTo(k + 5, -30 - (k % 24 ? 4 : 0)); cx.lineTo(k + 5, 0); cx.fill(); }
    cx.fillStyle = '#5a3d24'; cx.fillRect(-64, -18, 128, 5);
    for (const k of [-36, 0, 36]) { cx.fillStyle = '#2f6fe0'; cx.beginPath(); cx.ellipse(k, -14, 10, 13, 0, 0, 7); cx.fill(); cx.strokeStyle = GOLD; cx.lineWidth = 2; cx.stroke(); }
  }
  else if (id === 'infirmary') {
    cx.fillStyle = '#efe9dc'; cx.beginPath(); cx.moveTo(-60, 0); cx.lineTo(0, -56); cx.lineTo(60, 0); cx.fill();
    cx.fillStyle = 'rgba(0,0,0,.1)'; cx.beginPath(); cx.moveTo(0, -56); cx.lineTo(60, 0); cx.lineTo(10, 0); cx.fill();
    cx.fillStyle = '#5a3d24'; cx.beginPath(); cx.moveTo(-12, 0); cx.lineTo(0, -22); cx.lineTo(12, 0); cx.fill();
    cx.fillStyle = '#3f9b4f'; cx.beginPath(); cx.ellipse(0, -36, 6, 10, 0.6, 0, 7); cx.fill();
  }
  cx.restore();
  if (icon) return;
  // tier pips
  // five pips: gold for tiers 1 to 5, then each turns fiery for tiers 6 to 10
  for (let i = 0; i < 5; i++) {
    const px = rc.cx - 26 + i * 13, py = rc.y + rc.h + 4;
    cx.fillStyle = t > i + 5 ? '#ff6a2a' : i < t ? GOLD : 'rgba(0,0,0,.35)'; cx.beginPath(); cx.arc(px, py, 4.5, 0, 7); cx.fill();
    if (t > i + 5) { cx.strokeStyle = '#ffe08a'; cx.lineWidth = 1.5; cx.stroke(); }
  }
  txt(ML.BUILD[id].name, rc.cx, rc.y + rc.h * 0.25 + 2, 12, '#fff', { w: 800 });
}

// little picture of a building for cards: the same drawing on a small canvas
function iconCanvas(id) {
  const c = document.createElement('canvas'), w = 120, h = 86;
  c.width = w * 2; c.height = h * 2; c.className = 'bicon';
  const ctx = c.getContext('2d'); ctx.scale(2, 2);
  const old = cx; cx = ctx;
  try { drawBuilding(id, 3, { x: 0, y: 0, w: 120, h: 80, cx: 60, cy: 40 }, true); } finally { cx = old; }
  return c;
}

// ---------- DOM screens ----------
function campUI() {
  mode = 'camp';
  const n = ML.plots(save.stage), used = save.plots.slice(0, n).filter(Boolean).length;
  ui.innerHTML = `
    <div class="bar">
      <div class="title">MARCHLINE</div>
      <div class="coins">${save.coins} <i class="coin"></i></div>
    </div>
    <div class="info">Fort ${save.stage} <span>\u2022 ${used}/${n} plots \u2022 up to ${ML.RANKS[save.rank].name}</span></div>
    <div class="side">
      <button class="ghost rk${ML.canRank(save, save.rank + 1) ? ' ready' : ''}" data-a="ranks">\u2605</button>
      <button class="ghost" data-a="help">?</button>
    </div>
    <div class="foot">
      <button class="march" data-a="orders"><small>March on</small>Fort ${save.stage}</button>
      ${ML.holdOpen(save) ? `<button class="march hold" data-a="hold"><small>Hold the line${save.holdStreak ? ' \u00b7 ' + save.holdStreak + ' in a row' : ''}</small>Night ${save.seen.hold ? save.hold : ML.holdStart(save)}</button>` : `<button class="march hold" disabled><small>Hold the line</small>\ud83d\udd12 Fort ${ML.HOLD_AT}</button>`}
    </div>`;
  if (!save.seen.intro) help();
}
function holdHelp() {
  sheet(`
    <h2>Hold the line</h2>
    <p>The road is split in two. On the right, the horde marches at you. On the left, nothing moves: a queue of <b>boosts</b> and a stone <b>champion</b>.</p>
    <p><b>Tap a column</b> to move your archers there. Every arrow goes into that column. Shoot a boost down to win it (reinforcements, fire arrows, a second volley, promotions, a ballista). Each one costs more than the last, and you can see the next two coming.</p>
    <p>Break the champion free and he strides out to hold the horde back while he stands. His price is set by how strong your line is when you start on him, so he's cheapest early, when every arrow is also needed for boosts.</p>
    <p>A giant comes halfway and the <b>warlord</b> comes last. Both are sized to your line. The warlord walks straight through the champion, calls up guards and charges when he's hurt. <b>If he reaches your line, the night is lost.</b></p>
    <p>Lose a night and the line falls back one night and you keep ${Math.round(ML.H.KEEP * 100)}% of the coins. Every night held in a row adds 10% to the coins, up to double.</p>
    <button class="big" data-a="holdgo">To the line</button>`);
}
function help() {
  save.seen.intro = 1; store();
  sheet(`
    <h2>How it works</h2>
    <p>Your column marches up the road by itself. <b>Drag left or right</b> to steer.</p>
    <p><span class="pill blue">Blue gates</span> add men, multiply them, bring archers or veterans. <span class="pill red">Red gates</span> cost men. When both are red, pick the lesser harm. Gates far off are grey until you're close enough to read them. <span class="pill purple">Mystery</span> gates are a gamble.</p>
    <p><b>\u2b06 Promote</b> gates lift soldiers a rank: recruit, veteran, sergeant and on up to legend. The \u2605 Hall of Ranks at the camp decides how high they can climb.</p>
    <p>Red squads fight whoever walks into them: bigger number wins, and you lose as many as they had. Squads on one side can be dodged, but they guard chests.</p>
    <p>At the end, beat the defenders, then it's a race: <b>tap to swing the ram</b> while the archers on the wall shoot your men. The faster the wall falls, the more coins: under ${ML.FAST[0]}s doubles them.</p>
    <p>Every run pays coins, even a loss. Build at the camp, but plots are few, so every building is something else you didn't build. Before each march you choose orders, and each one has a price.</p>
    <button class="big" data-a="close">Got it</button>`);
}
function sheet(html, solid) {
  const old = ui.querySelector('.sheet-wrap'); if (old) old.remove();
  const d = document.createElement('div');
  d.className = 'sheet-wrap' + (solid ? ' solid' : '');
  d.innerHTML = '<div class="sheet">' + html + '</div>';
  ui.appendChild(d);
  requestAnimationFrame(() => d.classList.add('in'));
  return d;
}
function closeSheet() { const d = ui.querySelector('.sheet-wrap'); if (d) d.remove(); }

function plotSheet(i) {
  const p = save.plots[i];
  if (p) {
    const b = ML.BUILD[p.b], next = p.t < ML.MAX_TIER ? ML.cost(p.t + 1) : 0, refund = Math.floor(ML.spent(p.t) / 2);
    const d = sheet(`
      <div class="bhead"><span class="ic"></span><div><h2>${b.name} <small>tier ${p.t}</small></h2><p class="sub">${b.desc}</p></div></div>
      <p class="now">Now: ${b.fx(p.t)}</p>
      ${ML.holdOpen(save) ? `<p class="now hfx">On the line: ${ML.HOLD_FX[p.b](p.t)}</p>` : ''}
      ${p.t >= ML.MAX_TIER ? '<p class="next">Fully built.</p>' : !ML.canTier(save, p.t + 1) ? `<p class="next">Next: ${b.fx(p.t + 1)}</p><button class="big" disabled>Tier ${p.t + 1} opens at Fort ${ML.TIER_FORT[p.t + 1]}</button>` : `<p class="next">Next: ${b.fx(p.t + 1)}</p><button class="big" data-a="up" data-i="${i}" ${save.coins < next ? 'disabled' : ''}>Upgrade \u2022 ${next} <i class="coin"></i></button>`}
      <button class="warn" data-a="demo" data-i="${i}">Pull it down (get ${refund} back)</button>
      <button class="plain" data-a="close">Close</button>`);
    d.querySelector('.ic').appendChild(iconCanvas(p.b));
    return;
  }
  const have = new Set(save.plots.filter(Boolean).map(p => p.b));
  const c1 = ML.cost(1);
  const d = sheet(`<h2>Build here</h2><p class="sub">One building per plot. Choose carefully: there are more buildings than plots.</p><div class="blist">${ML.BUILD_IDS.filter(id => !have.has(id)).map(id => `
    <button class="bcard" data-a="build" data-i="${i}" data-b="${id}" ${save.coins < c1 ? 'disabled' : ''}><span class="ic" data-ic="${id}"></span><span class="bt"><b>${ML.BUILD[id].name}</b><span>${ML.BUILD[id].desc}</span><em>${ML.BUILD[id].fx(1)}</em>${ML.holdOpen(save) ? `<em class="hfx">On the line: ${ML.HOLD_FX[id](1)}</em>` : ''}</span><span class="pr">${c1} <i class="coin"></i></span></button>`).join('')}</div>
    <button class="plain" data-a="close">Close</button>`);
  d.querySelectorAll('[data-ic]').forEach(el => el.appendChild(iconCanvas(el.dataset.ic)));
}

// the Hall of Ranks: unlock how high promote gates can lift a soldier
function rankIcon(r) {
  const c = document.createElement('canvas'); c.width = 96; c.height = 112; c.className = 'rkicon';
  const ctx = c.getContext('2d'); ctx.scale(2, 2);
  const old = cx; cx = ctx;
  try { man(24, 53, 40 * rankScale(r) * 0.92, BLUE, 'man', 0.6, { still: true, rank: r }); } finally { cx = old; }
  return c;
}
function ranksSheet() {
  const rows = ML.RANKS.map((k, i) => {
    const have = i <= save.rank, next = i === save.rank + 1;
    let right;
    if (have) right = '<span class="got">\u2713</span>';
    else if (next && save.stage < k.fort) right = `<span class="lock">Fort ${k.fort}</span>`;
    else if (next) right = `<button class="buy" data-a="rank" ${save.coins < k.cost ? 'disabled' : ''}>${k.cost} <i class="coin"></i></button>`;
    else right = `<span class="lock">Fort ${k.fort}</span>`;
    return `<div class="rkrow${have ? ' have' : ''}"><span class="ic" data-rk="${i}"></span><span class="bt"><b>${k.name}</b><span>Worth ${k.pow} recruits</span></span>${right}</div>`;
  }).join('');
  const d = sheet(`<h2>Hall of Ranks</h2><p class="sub">A promote gate lifts four in ten of every rank one step. Each rank you unlock here lets them climb higher.</p><div class="rklist">${rows}</div><button class="plain" data-a="close">Close</button>`);
  d.querySelectorAll('[data-rk]').forEach(el => el.appendChild(rankIcon(+el.dataset.rk)));
}
function ordersSheet() {
  const offer = ML.offerOrders(save.runs + save.stage * 31);
  sheet(`<h2>Orders for Fort ${save.stage}</h2><p class="sub">Pick one. Each has a price, and you won't know the road until you're on it.</p>
    <div class="olist">${offer.map(id => `<button class="ocard" data-a="go" data-o="${id}"><b>${ML.ORDERS[id].name}</b><span class="up">\u25b2 ${ML.ORDERS[id].up}</span><span class="down">\u25bc ${ML.ORDERS[id].down}</span></button>`).join('')}</div>
    <button class="plain" data-a="close">Not yet</button>`);
}

ui.addEventListener('click', ev => {
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled) return;
  const a = b.dataset.a, i = +b.dataset.i;
  if (a === 'close') closeSheet();
  else if (a === 'help') help();
  else if (a === 'ranks') ranksSheet();
  else if (a === 'rank') {
    const k = save.rank + 1; if (!ML.canRank(save, k)) return;
    save.coins -= ML.RANKS[k].cost; save.rank = k; store(); campUI(); ranksSheet(); buzz([20, 40, 20]);
    burst(W / 2, H * 0.5, 60, GOLD, 320, 1.1);
  }
  else if (a === 'orders') ordersSheet();
  else if (a === 'hold') {
    if (!save.seen.holdHelp3) { save.seen.holdHelp3 = 1; store(); holdHelp(); } else startHold();
  }
  else if (a === 'holdgo') { closeSheet(); startHold(); }
  else if (a === 'go') { closeSheet(); startRun(b.dataset.o); }
  else if (a === 'camp') { run = null; campUI(); }
  else if (a === 'build') {
    const c = ML.cost(1); if (save.coins < c) return;
    save.coins -= c; save.plots[i] = { b: b.dataset.b, t: 1 }; store(); campUI();
    const rc = plotRect(i); burst(rc.cx, rc.cy, 40, GOLD, 260, 0.9); buzz(20);
  } else if (a === 'up') {
    const p = save.plots[i], c = ML.cost(p.t + 1); if (save.coins < c || p.t >= ML.MAX_TIER || !ML.canTier(save, p.t + 1)) return;
    save.coins -= c; p.t++; store(); campUI(); plotSheet(i);
    const rc = plotRect(i); burst(rc.cx, rc.cy, 40, GOLD, 260, 0.9); buzz(20);
  } else if (a === 'demo') {
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Tap again to pull it down'; return; }
    const p = save.plots[i]; save.coins += Math.floor(ML.spent(p.t) / 2); save.plots[i] = null; store(); campUI();
    const rc = plotRect(i); burst(rc.cx, rc.cy, 30, '#bbb', 200, 0.8);
  } else if (a === 'quit') {
    closeSheet(); if (run && run.state !== 'won' && run.state !== 'lost') { run.state = 'lost'; view.why = 'quit'; view.endT = 0.6; if (run.mode === 'hold') view.endT = 1.6; }
  }
});

// ---------- touch ----------
let drag = null;
cv.addEventListener('pointerdown', e => {
  if (mode === 'camp') {
    if (ui.querySelector('.sheet-wrap')) return;
    const n = ML.plots(save.stage);
    for (let i = 0; i < 6; i++) { const r = plotRect(i); if (e.clientX > r.x && e.clientX < r.x + r.w && e.clientY > r.y && e.clientY < r.y + r.h) { if (i < n) plotSheet(i); return; } }
    return;
  }
  if (!run) return;
  const q = view.quit;
  if (q && e.clientX > q.x && e.clientY > q.y && e.clientY < q.y + q.h && run.state !== 'won' && run.state !== 'lost') {
    sheet('<h2>Turn back?</h2><p class="sub">You keep 60% of the coins earned so far.</p><button class="warn" data-a="quit">Turn back</button><button class="plain" data-a="close">Keep marching</button>');
    return;
  }
  view.started = true;
  if (run.mode === 'hold') {
    if (run.state === 'hold') { run.aimAt(holdColAt(e.clientX, e.clientY)); if (view.hint) { view.hint = false; save.seen.holdTap = 1; store(); } }
    drag = { x: e.clientX, tx: run.tx, id: e.pointerId, hold: 1 };
    try { cv.setPointerCapture(e.pointerId); } catch (er) {}
    return;
  }
  if (run.state === 'storm') {
    const hit = run.ram();
    if (hit) {
      view.ramK = 1; shake = Math.max(shake, 5); buzz(8);
      const q = P(colX(), 30, run.end + 112 - run.z);
      burst(q.x, q.y, 12, '#e8dcc4', 240, 0.5); burst(q.x, q.y, 5, '#fff4c2', 300, 0.3);
      floatText('-' + Math.round(hit), q.x + (Math.random() - 0.5) * 60, q.y - 20, '#ffe08a', 22);
    }
  }
  drag = { x: e.clientX, tx: run.tx, id: e.pointerId };
  try { cv.setPointerCapture(e.pointerId); } catch (er) {}
});
cv.addEventListener('pointermove', e => {
  if (!drag || !run || e.pointerId !== drag.id) return;
  if (drag.hold) { if (run.state === 'hold') run.aimAt(holdColAt(e.clientX, e.clientY)); return; }
  const nx = drag.tx + (e.clientX - drag.x) / (W * 0.33);
  run.tx = Math.max(-1, Math.min(1, nx));
  if (Math.abs(e.clientX - drag.x) > 30 && view.hint) { view.hint = false; save.seen.steer = 1; store(); }
});
const up = e => { if (drag && e.pointerId === drag.id) drag = null; };
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

// ---------- the loop ----------
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt;
  cx.clearRect(0, 0, W, H);
  if (mode === 'run' && run && run.mode === 'hold') {
    if (view.started && !ui.querySelector('.sheet-wrap')) run.step(dt);
    handleHoldLog();
    if (view.tw < 1) { view.tw = Math.min(1, view.tw + dt / (view.twT || 0.4)); view.shown = view.from + (view.to - view.from) * view.tw; }
    else view.shown = run.count();
    syncCrowd();
    drawHold(dt);
    if (view.endT > 0) { view.endT += dt; if (view.endT > 1.6 && !view.banked) endRun(); }
    if (run.state === 'won' && Math.random() < 0.5 && view.endT < 1.6) burst(Math.random() * W, H * 0.2, 4, ['#ffd34d', '#5aa9ff', '#fff', '#ff7a7a'][Math.floor(Math.random() * 4)], 180, 1.2, 160);
  } else if (mode === 'run' && run) {
    if (view.started && !ui.querySelector('.sheet-wrap')) run.step(dt);
    handleLog();
    if (view.tw < 1) { view.tw = Math.min(1, view.tw + dt / (view.twT || 0.4)); view.shown = view.from + (view.to - view.from) * view.tw; }
    else view.shown = run.count();
    syncCrowd();
    drawRun(dt);
    if (view.endT > 0) { view.endT += dt; if (run.state === 'lost' && !view.why) view.why = run.lastWhy; if (view.endT > 1.6 && !view.banked) endRun(); }
    if (run.state === 'won' && Math.random() < 0.5 && view.endT < 1.6) burst(Math.random() * W, H * 0.2, 4, ['#ffd34d', '#5aa9ff', '#fff', '#ff7a7a'][Math.floor(Math.random() * 4)], 180, 1.2, 160);
  } else drawCamp(dt);
  requestAnimationFrame(frame);
}
// remember why a run was lost, for the result screen
const _step = ML.Run.prototype.step;
ML.Run.prototype.step = function (dt, tx) {
  _step.call(this, dt, tx);
  for (const l of this.log) if (l.k === 'lost') this.lastWhy = l.why;
};
campUI();
requestAnimationFrame(frame);
window.__ml = { get save() { return save; }, get run() { return run; }, startRun, startHold, campUI, store };
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
