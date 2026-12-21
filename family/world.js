// Walk about: the town in 3D. Her character walks, runs and jumps with a thumb stick, the family follow her,
// and walking up to a door takes everyone inside (the same shop screens as before). Blocky shapes so an older
// iPad keeps up. Needs window.THREE (three.min.js, loaded only when this opens) and is driven by app.js through
// Walk.start(ctx) and Walk.stop().
(function (root) {
'use strict';
const W = {};
let T, R = null;   // THREE, and the running world

// ---------- the town, in metres (the 2D town map divided by 10) ----------
const SC = 0.1;
const TRAMP_AT = ['toys', 'super', 'clothes', 'burger', 'homeshop'];
const HEIGHT = { home: 15, super: 7, toys: 7, hospital: 11, school: 9 };

// ---------- people, out of boxes ----------
const SIZE = { baby: 0.55, toddler: 0.85, child: 1.2, teen: 1.55, adult: 1.72, elder: 1.62, forever: 1.58 };
const mats = {};
function mat(col) { return mats[col] || (mats[col] = new T.MeshLambertMaterial({ color: col })); }
function box(w, h, d, col, x, y, z) { const m = new T.Mesh(new T.BoxGeometry(w, h, d), mat(col)); m.position.set(x || 0, y || 0, z || 0); return m; }
function ball(r, col, x, y, z) { const m = new T.Mesh(new T.SphereGeometry(r, 10, 8), mat(col)); m.position.set(x || 0, y || 0, z || 0); return m; }
// p: { stage, skin, hair, hairStyle, top, topStyle, bottom, bottomStyle, shoes }
function person(p) {
  const g = new T.Group(), h = SIZE[p.stage] || 1.7, s = h / 1.72;
  const baby = p.stage === 'baby', leg = baby ? 0 : (p.stage === 'toddler' ? 0.28 : 0.78) * s, body = (baby ? 0.3 : p.stage === 'toddler' ? 0.3 : 0.56) * s;
  const head = (baby ? 0.3 : p.stage === 'toddler' ? 0.3 : p.stage === 'child' ? 0.3 : 0.32) * (baby || p.stage === 'toddler' ? 1 : s * 1.08);
  const bw = 0.42 * s * (baby ? 1.3 : 1), parts = {};
  // legs swing from the hips
  const dress = p.topStyle === 'dress' || p.bottomStyle === 'skirt';
  for (const side of [-1, 1]) {
    const hip = new T.Group(); hip.position.set(side * bw * 0.25, leg, 0);
    const shortLeg = p.bottomStyle === 'shorts' || p.bottomStyle === 'skirt' || p.topStyle === 'dress';
    const legCol = shortLeg ? p.skin : p.bottom;
    if (leg) {
      hip.add(box(bw * 0.38, leg * 0.9, bw * 0.4, legCol, 0, -leg * 0.45, 0));
      if (shortLeg && p.bottomStyle === 'shorts') hip.add(box(bw * 0.42, leg * 0.4, bw * 0.44, p.bottom, 0, -leg * 0.2, 0));
      if (p.bottomStyle === 'flares') hip.add(box(bw * 0.5, leg * 0.25, bw * 0.5, p.bottom, 0, -leg * 0.85, 0));
      hip.add(box(bw * 0.42, leg * 0.12, bw * 0.56, p.shoes || '#3b3640', 0, -leg * 0.95, bw * 0.06));
    }
    g.add(hip); parts[side < 0 ? 'legL' : 'legR'] = hip;
  }
  const torso = box(bw, body, bw * 0.6, p.top, 0, leg + body / 2, 0); g.add(torso);
  if (dress && leg) { const sk = new T.Mesh(new T.CylinderGeometry(bw * 0.45, bw * 0.75, leg * 0.5, 8), mat(p.topStyle === 'dress' ? p.top : p.bottom)); sk.position.set(0, leg * 0.8, 0); g.add(sk); }
  if (p.topStyle === 'crop') g.add(box(bw * 0.98, body * 0.18, bw * 0.58, p.skin, 0, leg + body * 0.1, 0));
  if (p.topStyle === 'jumper') for (let i = 1; i < 4; i++) g.add(box(bw * 1.02, body * 0.08, bw * 0.62, '#ffffff', 0, leg + body * i / 4, 0));
  // arms swing from the shoulders
  for (const side of [-1, 1]) {
    const sh = new T.Group(); sh.position.set(side * (bw / 2 + bw * 0.14), leg + body * 0.95, 0);
    const bare = p.topStyle === 'vest' || p.topStyle === 'crop';
    sh.add(box(bw * 0.26, body * 0.85, bw * 0.3, bare ? p.skin : p.top, 0, -body * 0.42, 0));
    sh.add(box(bw * 0.27, body * 0.16, bw * 0.3, p.skin, 0, -body * 0.9, 0));
    g.add(sh); parts[side < 0 ? 'armL' : 'armR'] = sh;
  }
  // head, face and hair
  const hd = new T.Group(); hd.position.set(0, leg + body + head * 0.55, 0); g.add(hd);
  hd.add(box(head, head, head * 0.92, p.skin, 0, 0, 0));
  for (const side of [-1, 1]) hd.add(box(head * 0.12, head * 0.16, 0.02, '#2a1633', side * head * 0.2, head * 0.06, head * 0.47));
  hd.add(box(head * 0.28, head * 0.05, 0.02, '#c2456a', 0, -head * 0.2, head * 0.47));
  const hc = p.hair, hs = baby ? 'tuft' : p.hairStyle;
  if (hs === 'tuft') hd.add(box(head * 0.3, head * 0.12, head * 0.3, hc, 0, head * 0.55, 0));
  else {
    hd.add(box(head * 1.08, head * 0.28, head * 1.0, hc, 0, head * 0.45, -head * 0.02));                    // the top
    hd.add(box(head * 1.08, head * 0.7, head * 0.2, hc, 0, head * 0.12, -head * 0.45));                       // the back
    if (hs !== 'short' && hs !== 'spiky') for (const side of [-1, 1]) hd.add(box(head * 0.14, head * 0.62, head * 0.9, hc, side * head * 0.54, head * 0.1, -head * 0.04));
    if (hs === 'long') hd.add(box(head * 1.1, head * 1.4, head * 0.25, hc, 0, -head * 0.45, -head * 0.42));
    if (hs === 'ponytail') hd.add(box(head * 0.28, head * 0.9, head * 0.28, hc, 0, -head * 0.15, -head * 0.68));
    if (hs === 'bunches') for (const side of [-1, 1]) hd.add(ball(head * 0.24, hc, side * head * 0.7, -head * 0.05, -head * 0.1));
    if (hs === 'bun') hd.add(ball(head * 0.26, hc, 0, head * 0.72, -head * 0.15));
    if (hs === 'curly' || hs === 'afro') hd.add(ball(head * (hs === 'afro' ? 0.82 : 0.7), hc, 0, head * 0.22, -head * 0.12));
    if (hs === 'spiky') for (let i = -1; i <= 1; i++) { const c = new T.Mesh(new T.ConeGeometry(head * 0.16, head * 0.4, 5), mat(hc)); c.position.set(i * head * 0.32, head * 0.72, 0); hd.add(c); }
  }
  // a soft shadow underneath, so it's clear where you'll land
  const sh = new T.Mesh(new T.CircleGeometry(bw * 0.8, 16), new T.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false }));
  sh.rotation.x = -Math.PI / 2; g.add(sh); parts.shadow = sh;
  g.userData = { parts, h, leg, body };
  return g;
}
function animate(g, phase, speed, air) {
  const P = g.userData.parts, a = air ? 0.6 : Math.sin(phase) * Math.min(0.9, speed * 0.12);
  if (P.legL) { P.legL.rotation.x = air ? -0.5 : a; P.legR.rotation.x = air ? 0.3 : -a; }
  P.armL.rotation.x = air ? -2.4 : -a; P.armR.rotation.x = air ? -2.4 : a;
}

// ---------- the world ----------
function label(text, icon, col) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = col || '#ffffff'; x.fillRect(0, 0, 512, 128); x.strokeStyle = 'rgba(0,0,0,.25)'; x.lineWidth = 10; x.strokeRect(5, 5, 502, 118);
  x.fillStyle = '#3a2442'; x.font = 'bold 60px system-ui, -apple-system, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  let t = (icon ? icon + ' ' : '') + text; while (x.measureText(t).width > 480 && t.length > 4) t = t.slice(0, -2);
  x.fillText(t, 256, 68);
  const tex = new T.CanvasTexture(c); return new T.Mesh(new T.PlaneGeometry(6, 1.5), new T.MeshBasicMaterial({ map: tex }));
}
function tree(x, z, s) {
  const g = new T.Group();
  g.add(box(0.5 * s, 2 * s, 0.5 * s, '#8a5a3b', 0, s, 0));
  const top = new T.Mesh(new T.ConeGeometry(1.6 * s, 3.2 * s, 7), mat('#3fa356')); top.position.y = 3.4 * s; g.add(top);
  g.position.set(x, 0, z); return g;
}
function build(ctx) {
  const scene = new T.Scene(), night = ctx.night;
  // night is a soft dusk, not dark: it's a game for a child
  scene.background = new T.Color(night ? '#4a5a96' : '#9fd8ff');
  scene.fog = new T.Fog(scene.background, 60, 150);
  scene.add(new T.HemisphereLight(night ? 0xc8d0ff : 0xffffff, night ? 0x6070a0 : 0x8fbf7a, night ? 0.7 : 0.6));
  scene.add(new T.AmbientLight(0xffffff, night ? 0.25 : 0.2));
  const sun = new T.DirectionalLight(night ? 0xd0d8ff : 0xffffff, night ? 0.35 : 0.5); sun.position.set(40, 80, 30); scene.add(sun);
  const fill = new T.DirectionalLight(0xffffff, night ? 0.2 : 0.15); fill.position.set(-30, 40, -50); scene.add(fill);
  const solids = [];   // boxes you bump into and can stand on: { x0, x1, z0, z1, top }
  const add = (m, solid) => { scene.add(m); if (solid) solids.push(solid); return m; };
  const TW = ctx.town.W * SC;
  // grass, roads, pavements
  const grass = new T.Mesh(new T.PlaneGeometry(TW + 40, TW + 40), mat(night ? '#5f9a6a' : '#8fdc8f')); grass.rotation.x = -Math.PI / 2; grass.position.set(TW / 2, 0, TW / 2); scene.add(grass);
  const RW = ctx.town.RW * SC * 2;
  for (const r of ctx.town.ROADS_X) { const m = new T.Mesh(new T.PlaneGeometry(RW + 3, TW), mat('#d9d4cc')); m.rotation.x = -Math.PI / 2; m.position.set(r * SC, 0.01, TW / 2); scene.add(m); const k = new T.Mesh(new T.PlaneGeometry(RW, TW), mat('#5b5f6b')); k.rotation.x = -Math.PI / 2; k.position.set(r * SC, 0.02, TW / 2); scene.add(k); }
  for (const r of ctx.town.ROADS_Y) { const m = new T.Mesh(new T.PlaneGeometry(TW, RW + 3), mat('#d9d4cc')); m.rotation.x = -Math.PI / 2; m.position.set(TW / 2, 0.011, r * SC); scene.add(m); const k = new T.Mesh(new T.PlaneGeometry(TW, RW), mat('#5b5f6b')); k.rotation.x = -Math.PI / 2; k.position.set(TW / 2, 0.021, r * SC); scene.add(k); }
  for (const r of ctx.town.ROADS_X) for (let z = 2; z < TW; z += 6) { const d = new T.Mesh(new T.PlaneGeometry(0.3, 2.4), mat('#ffffff')); d.rotation.x = -Math.PI / 2; d.position.set(r * SC, 0.03, z); scene.add(d); }
  for (const r of ctx.town.ROADS_Y) for (let x = 2; x < TW; x += 6) { const d = new T.Mesh(new T.PlaneGeometry(2.4, 0.3), mat('#ffffff')); d.rotation.x = -Math.PI / 2; d.position.set(x, 0.031, r * SC); scene.add(d); }
  // buildings, each with a door facing its road
  const doors = [];
  for (const q of ctx.places) {
    const cx = q.x * SC, cz = q.y * SC, w = (q.w || 280) * SC * 0.85, d = 200 * SC * 0.85;
    const dx = q.park[0] * SC - cx, dz = q.park[1] * SC - cz, alongX = Math.abs(dx) > Math.abs(dz);
    const face = alongX ? [Math.sign(dx), 0] : [0, Math.sign(dz)];
    const door = [cx + face[0] * (w / 2 + 0.05), cz + face[1] * (d / 2 + 0.05)];
    if (q.green) { park(scene, solids, cx, cz, w, d, ctx); doors.push({ id: q.id, name: ctx.signName(q.id), icon: q.icon, x: cx + face[0] * (w / 2 - 2), z: cz + face[1] * (d / 2 - 2), r: 4, gate: 1 }); continue; }
    const h = HEIGHT[q.id] || 6.5;
    add(box(w, h, d, q.col, cx, h / 2, cz), { x0: cx - w / 2, x1: cx + w / 2, z0: cz - d / 2, z1: cz + d / 2, top: h });
    add(box(w + 0.6, 0.5, d + 0.6, q.roof, cx, h + 0.25, cz), { x0: cx - w / 2 - 0.3, x1: cx + w / 2 + 0.3, z0: cz - d / 2 - 0.3, z1: cz + d / 2 + 0.3, top: h + 0.5 });
    // windows: a row per floor
    const floors = Math.max(1, Math.floor(h / 3.2)), across = Math.floor((alongX ? d : w) / 3.2);
    for (let f = 0; f < floors; f++) for (let i = 0; i < across; i++) {
      const off = -((alongX ? d : w) / 2) + 1.6 + i * 3.2, y = 1.9 + f * 3.2;
      if (f === 0 && Math.abs(off) < 2) continue;
      const win = box(alongX ? 0.06 : 1.4, 1.3, alongX ? 1.4 : 0.06, night ? '#ffe9a0' : '#cfefff');
      win.position.set(alongX ? cx + face[0] * (w / 2 + 0.02) : cx + off, y, alongX ? cz + off : cz + face[1] * (d / 2 + 0.02)); scene.add(win);
    }
    const dr = box(alongX ? 0.08 : 2.2, 2.6, alongX ? 2.2 : 0.08, '#6b3f2a'); dr.position.set(door[0], 1.3, door[1]); scene.add(dr);
    const sg = label(ctx.signName(q.id), q.icon); sg.position.set(door[0] + face[0] * 0.08, Math.min(h - 0.9, 4.2), door[1] + face[1] * 0.08);
    sg.rotation.y = Math.atan2(face[0], face[1]); scene.add(sg);
    doors.push({ id: q.id, name: ctx.signName(q.id), icon: q.icon, x: door[0] + face[0] * 1.2, z: door[1] + face[1] * 1.2, r: 2.4, face });
  }
  // trees along the edges and between blocks
  const rnd = mulberry(7);
  for (let i = 0; i < 70; i++) {
    const x = rnd() * TW, z = rnd() * TW;
    if (ctx.town.ROADS_X.some(r => Math.abs(x - r * SC) < RW)) continue;
    if (ctx.town.ROADS_Y.some(r => Math.abs(z - r * SC) < RW)) continue;
    if (solids.some(s => x > s.x0 - 3 && x < s.x1 + 3 && z > s.z0 - 3 && z < s.z1 + 3)) continue;
    if (ctx.places.some(q => q.green && Math.abs(x - q.x * SC) < 16 && Math.abs(z - q.y * SC) < 12)) continue;
    if (doors.some(d => Math.hypot(x - d.x, z - d.z) < 6)) continue;
    const s = 0.8 + rnd() * 0.6; scene.add(tree(x, z, s)); solids.push({ x0: x - 0.4, x1: x + 0.4, z0: z - 0.4, z1: z + 0.4, top: 2 * s });
  }
  // a fence round the town
  for (const [x, z, w, d] of [[TW / 2, -1, TW + 2, 0.4], [TW / 2, TW + 1, TW + 2, 0.4], [-1, TW / 2, 0.4, TW + 2], [TW + 1, TW / 2, 0.4, TW + 2]])
    add(box(w, 1.2, d, '#c89a6a', x, 0.6, z), { x0: x - w / 2, x1: x + w / 2, z0: z - d / 2, z1: z + d / 2, top: 99 });
  // trampolines by a few shops, so you can bounce up on to the roofs
  const tramps = [];
  for (const id of TRAMP_AT) {
    const q = ctx.places.find(p => p.id === id); if (!q) continue;
    const cx = q.x * SC, cz = q.y * SC, w = (q.w || 280) * SC * 0.85;
    tramps.push(trampoline(scene, cx - w / 2 - 2.2, cz));   // round the side, away from the door
  }
  return { scene, solids, doors, tramps, TW };
}
function trampoline(scene, x, z) {
  const g = new T.Group();
  const ring = new T.Mesh(new T.CylinderGeometry(1.3, 1.3, 0.25, 16), mat('#2f80ed')); ring.position.y = 0.28; g.add(ring);
  const mesh = new T.Mesh(new T.CylinderGeometry(1.1, 1.1, 0.27, 16), mat('#2a2a35')); mesh.position.y = 0.29; g.add(mesh);
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.add(box(0.12, 0.3, 0.12, '#888', Math.cos(a) * 1.15, 0.15, Math.sin(a) * 1.15)); }
  g.position.set(x, 0, z); scene.add(g);
  return { x, z, r: 1.2, top: 0.42, g };
}
function park(scene, solids, cx, cz, w, d, ctx) {
  const lawn = new T.Mesh(new T.PlaneGeometry(w, d), mat('#6cc97a')); lawn.rotation.x = -Math.PI / 2; lawn.position.set(cx, 0.015, cz); scene.add(lawn);
  const pond = new T.Mesh(new T.CircleGeometry(3.2, 20), mat('#6fd3ff')); pond.rotation.x = -Math.PI / 2; pond.position.set(cx + w / 2 - 5, 0.03, cz + d / 2 - 5); scene.add(pond);
  for (let i = 0; i < 3; i++) { const dk = new T.Group(); dk.add(box(0.4, 0.3, 0.6, '#ffffff', 0, 0.15, 0)); dk.add(box(0.25, 0.25, 0.25, '#ffffff', 0, 0.4, 0.25)); dk.add(box(0.1, 0.06, 0.16, '#ffb02e', 0, 0.38, 0.42)); dk.position.set(cx + w / 2 - 5 + Math.cos(i * 2) * 1.6, 0.03, cz + d / 2 - 5 + Math.sin(i * 2) * 1.6); dk.userData.duck = i; scene.add(dk); }
  // climbing blocks: step, step, step, platform
  const steps = [[cx - 6, cz - 3, 0.5], [cx - 4, cz - 3, 1.0], [cx - 2, cz - 3, 1.5], [cx + 0.5, cz - 3, 2.0], [cx + 3, cz - 3, 2.5]];
  const cols = ['#ff5c5c', '#ffd23f', '#3ec4a0', '#5b8def', '#c56cf0'];
  steps.forEach(([x, z, h], i) => { const m = box(1.8, h, 1.8, cols[i], x, h / 2, z); scene.add(m); solids.push({ x0: x - 0.9, x1: x + 0.9, z0: z - 0.9, z1: z + 0.9, top: h }); });
  // a slide off the top block
  const sl = box(1.2, 0.15, 4.5, '#ffd23f', cx + 3, 1.3, cz + 0.2); sl.rotation.x = -0.5; scene.add(sl);
  // swings
  const sw = new T.Group(); sw.add(box(0.15, 2.6, 0.15, '#8a5a3b', -1.5, 1.3, 0)); sw.add(box(0.15, 2.6, 0.15, '#8a5a3b', 1.5, 1.3, 0)); sw.add(box(3.2, 0.15, 0.15, '#8a5a3b', 0, 2.6, 0));
  for (const x of [-0.7, 0.7]) { sw.add(box(0.03, 1.9, 0.03, '#555', x - 0.25, 1.65, 0)); sw.add(box(0.03, 1.9, 0.03, '#555', x + 0.25, 1.65, 0)); sw.add(box(0.6, 0.08, 0.3, '#ff5c5c', x, 0.7, 0)); }
  sw.position.set(cx - 5, 0, cz + 4); scene.add(sw);
  for (let i = 0; i < 6; i++) scene.add(tree(cx - w / 2 + 2 + (i % 3) * (w / 3), cz + (i < 3 ? -d / 2 + 1.5 : d / 2 - 1.5), 1));
}
function mulberry(a) { return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// coins to find: on the ground, up the park blocks and on the roofs (bounce up from a trampoline)
function coinSpots(ctx, world) {
  const out = [], TW = world.TW;
  const pk = ctx.places.find(q => q.green); if (pk) { const cx = pk.x * SC, cz = pk.y * SC; out.push([cx + 3, 3.4, cz - 3], [cx - 6, 1.3, cz + 6], [cx + 6, 1.3, cz + 6]); }
  for (const id of TRAMP_AT) {
    const q = ctx.places.find(p => p.id === id); if (!q) continue;
    out.push([q.x * SC, (HEIGHT[id] || 6.5) + 1.4, q.y * SC]);
  }
  const rnd = mulberry(11);
  for (let i = 0; i < 16; i++) {
    const r = ctx.town.ROADS_X[i % 3] * SC + (rnd() < 0.5 ? -1 : 1) * (ctx.town.RW * SC + 0.6);
    out.push(i % 2 ? [r, 1, 8 + rnd() * (TW - 16)] : [8 + rnd() * (TW - 16), 1, ctx.town.ROADS_Y[i % 3] * SC + (rnd() < 0.5 ? -1 : 1) * (ctx.town.RW * SC + 0.6)]);
  }
  return out;
}

// ---------- start and stop ----------
W.start = (ctx) => {
  T = root.THREE;
  const el = ctx.el, cv = document.createElement('canvas'); cv.className = 'w3d'; el.prepend(cv);
  const lowEnd = (navigator.hardwareConcurrency || 4) <= 4;
  const ren = new T.WebGLRenderer({ canvas: cv, antialias: !lowEnd, powerPreference: 'high-performance' });
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, lowEnd ? 1.25 : 1.75));
  const world = build(ctx), scene = world.scene;
  const cam = new T.PerspectiveCamera(60, 1, 0.1, 400);
  // her and whoever came along
  const lead = ctx.people[0], me = person(lead.look); scene.add(me);
  const babies = ctx.people.filter(p => p.look.stage === 'baby'), walkers = ctx.people.slice(1).filter(p => p.look.stage !== 'baby');
  for (const b of babies.slice(0, 2)) { const m = person(b.look); m.scale.setScalar(0.8); m.position.set(0, me.userData.leg + me.userData.body * 0.35, 0.28); me.add(m); }
  const follow = walkers.map(p => { const m = person(p.look); scene.add(m); return { m, ph: Math.random() * 6 }; });
  const pos = new T.Vector3(ctx.at[0], 0, ctx.at[1]);
  R = { ren, scene, cam, cv, world, me, follow, pos, vel: new T.Vector3(), yaw: ctx.yaw || 0, face: ctx.yaw || 0, ground: 0, air: false, ph: 0, trail: [], stick: [0, 0], run: false, jumpQ: 0, run3: true, ctx, coins: [], spin: 0, last: performance.now(), near: null };
  for (let i = 0; i < 40; i++) R.trail.push([pos.x, 0, pos.z + i * 0.05]);
  // coins
  const got = new Set(ctx.coinsGot || []);
  const coinGeo = new T.CylinderGeometry(0.42, 0.42, 0.1, 18), coinMat = new T.MeshLambertMaterial({ color: '#ffd23f', emissive: '#7a5a00' });
  coinSpots(ctx, world).forEach((c, i) => { if (got.has(i)) return; const m = new T.Mesh(coinGeo, coinMat); m.rotation.x = Math.PI / 2; m.position.set(c[0], c[1], c[2]); scene.add(m); R.coins.push({ i, m }); });
  const resize = () => { const b = el.getBoundingClientRect(); ren.setSize(b.width, b.height, false); cv.style.width = b.width + 'px'; cv.style.height = b.height + 'px'; cam.aspect = b.width / Math.max(1, b.height); cam.updateProjectionMatrix(); };
  resize(); R.resize = resize; addEventListener('resize', resize);
  input(el);
  R.run3 = true; requestAnimationFrame(loop);
  return W;
};
W.stop = () => {
  if (!R) return null;
  R.run3 = false; removeEventListener('resize', R.resize); removeEventListener('keydown', R.kd); removeEventListener('keyup', R.ku);
  const out = { at: [R.pos.x, R.pos.z], yaw: R.yaw };
  try { R.ren.forceContextLoss(); } catch (e) {} R.ren.dispose(); R.cv.remove(); R = null; return out;
};
W.state = () => R && { x: R.pos.x, y: R.pos.y, z: R.pos.z, air: R.air, near: R.near && R.near.id, coins: R.coins.length };
W.setStick = (x, y) => { if (R) R.stick = [x, y]; };
W.jump = () => { if (R) R.jumpQ = 0.25; };
W.coinAt = () => R && R.coins.length ? R.coins.map(c => c.m.position.toArray()) : [];
W.look = y => { if (R) R.yaw = y; };
W.teleport = (x, z) => { if (R) { R.pos.set(x, 0, z); R.vel.set(0, 0, 0); } };

// ---------- thumbs ----------
function input(el) {
  const stickEl = el.querySelector('.stick'), knob = el.querySelector('.knob');
  let joy = null, look = null;
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (x < b.width * 0.5 && !joy) {
      joy = { id: e.pointerId, x, y }; stickEl.style.left = x + 'px'; stickEl.style.top = y + 'px'; stickEl.classList.add('on'); knob.style.transform = '';
    } else if (!look) look = { id: e.pointerId, x };
    try { el.setPointerCapture(e.pointerId); } catch (er) {}
  });
  el.addEventListener('pointermove', e => {
    if (!R) return;
    const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (joy && e.pointerId === joy.id) {
      let dx = x - joy.x, dy = y - joy.y; const d = Math.hypot(dx, dy), m = 56;
      if (d > m) { dx *= m / d; dy *= m / d; }
      knob.style.transform = `translate(${dx}px,${dy}px)`; R.stick = [dx / m, dy / m];
    } else if (look && e.pointerId === look.id) { R.yaw -= (x - look.x) * 0.008; look.x = x; }
  });
  const up = e => {
    if (joy && e.pointerId === joy.id) { joy = null; stickEl.classList.remove('on'); if (R) R.stick = [0, 0]; }
    if (look && e.pointerId === look.id) look = null;
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  const keys = {};
  R.kd = e => { keys[e.key] = 1; if (e.key === ' ') W.jump(); kstick(); }; R.ku = e => { keys[e.key] = 0; kstick(); };
  const kstick = () => { if (!R) return; const x = (keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), y = (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0); if (x || y || !joy) R.stick = [x, y]; R.run = !!keys.Shift; };
  addEventListener('keydown', R.kd); addEventListener('keyup', R.ku);
}

// ---------- the loop ----------
const GRAV = 20, JUMP = 7, BOUNCE = 17.5, WALK = 4.2, RUN = 8, RAD = 0.35, STEP = 0.45;
function groundAt(x, z, y) {
  let g = 0;
  for (const s of R.world.solids) if (x > s.x0 - RAD * 0.5 && x < s.x1 + RAD * 0.5 && z > s.z0 - RAD * 0.5 && z < s.z1 + RAD * 0.5 && s.top <= y + STEP && s.top > g) g = s.top;
  for (const t of R.world.tramps) if (Math.hypot(x - t.x, z - t.z) < t.r && t.top <= y + STEP && t.top > g) g = t.top;
  return g;
}
function blocked(x, z, y) {
  for (const s of R.world.solids) if (s.top > y + STEP && y < s.top && x > s.x0 - RAD && x < s.x1 + RAD && z > s.z0 - RAD && z < s.z1 + RAD) return true;
  return false;
}
function loop(now) {
  if (!R || !R.run3) return;
  const dt = Math.min(0.05, (now - R.last) / 1000); R.last = now;
  const p = R.pos, v = R.vel, [sx, sy] = R.stick, mag = Math.min(1, Math.hypot(sx, sy));
  // camera-relative steering: up on the stick walks away from the camera. Push right out to run.
  const running = R.run || mag > 0.85 || R.ctx.runOn();
  const sp = mag < 0.12 ? 0 : (running ? RUN : WALK * Math.min(1, mag * 1.4));
  if (sp) {
    const fx = Math.sin(R.yaw), fz = Math.cos(R.yaw), rx = -Math.cos(R.yaw), rz = Math.sin(R.yaw);
    const mx = fx * -sy + rx * sx, mz = fz * -sy + rz * sx; const ml = Math.hypot(mx, mz) || 1;
    v.x = mx / ml * sp; v.z = mz / ml * sp; R.face = Math.atan2(v.x, v.z);
  } else { v.x *= 0.7; v.z *= 0.7; }
  // jump, or bounce off a trampoline
  R.jumpQ -= dt;
  const onTramp = !R.air && R.world.tramps.find(t => Math.hypot(p.x - t.x, p.z - t.z) < t.r && Math.abs(p.y - t.top) < 0.05);
  if (onTramp) { v.y = BOUNCE; R.air = true; R.ctx.sound('boing'); }
  else if (R.jumpQ > 0 && !R.air) { v.y = JUMP; R.air = true; R.jumpQ = 0; R.ctx.sound('jump'); }
  // move, sliding along walls
  const nx = p.x + v.x * dt, nz = p.z + v.z * dt;
  if (!blocked(nx, p.z, p.y)) p.x = nx; if (!blocked(p.x, nz, p.y)) p.z = nz;
  v.y -= GRAV * dt; p.y += v.y * dt;
  const g = groundAt(p.x, p.z, p.y - v.y * dt);
  if (p.y <= g) { if (R.air && v.y < -12) R.ctx.sound('land'); p.y = g; v.y = 0; R.air = false; } else if (p.y > g + 0.05) R.air = true;
  // her
  const me = R.me; me.position.copy(p);
  let dy = R.face - me.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); me.rotation.y += dy * Math.min(1, dt * 12);
  const hs = Math.hypot(v.x, v.z); R.ph += dt * hs * 2.2; animate(me, R.ph, hs, R.air);
  me.userData.parts.shadow.position.y = (groundAt(p.x, p.z, p.y) - p.y) + 0.02;
  // the trail the family follow
  const last = R.trail[0]; if (Math.hypot(p.x - last[0], p.z - last[2]) > 0.15 || Math.abs(p.y - last[1]) > 0.1) { R.trail.unshift([p.x, p.y, p.z]); if (R.trail.length > 400) R.trail.pop(); }
  R.follow.forEach((f, i) => {
    const want = (i + 1) * 1.3; let acc = 0, k = 0;
    for (k = 1; k < R.trail.length; k++) { acc += Math.hypot(R.trail[k][0] - R.trail[k - 1][0], R.trail[k][2] - R.trail[k - 1][2]); if (acc >= want) break; }
    const t = R.trail[Math.min(k, R.trail.length - 1)], m = f.m, ox = m.position.x, oz = m.position.z;
    m.position.set(m.position.x + (t[0] - m.position.x) * Math.min(1, dt * 8), t[1], m.position.z + (t[2] - m.position.z) * Math.min(1, dt * 8));
    const mv = Math.hypot(m.position.x - ox, m.position.z - oz) / dt;
    if (mv > 0.3) m.rotation.y = Math.atan2(m.position.x - ox, m.position.z - oz);
    f.ph += dt * mv * 2.6; animate(m, f.ph, mv, t[1] > 0.3 && t[1] > groundAt(t[0], t[2], t[1]) + 0.2);
    m.userData.parts.shadow.position.y = (groundAt(m.position.x, m.position.z, m.position.y) - m.position.y) + 0.02;
  });
  // coins
  R.spin += dt * 3;
  for (let i = R.coins.length - 1; i >= 0; i--) {
    const c = R.coins[i]; c.m.rotation.z = R.spin;
    if (Math.hypot(p.x - c.m.position.x, p.z - c.m.position.z) < 0.9 && Math.abs(p.y + 0.8 - c.m.position.y) < 1.2) { R.scene.remove(c.m); R.coins.splice(i, 1); R.ctx.coin(c.i); }
  }
  // ducks bob
  R.scene.children.forEach(o => { if (o.userData.duck != null) o.position.y = 0.03 + Math.sin(now / 400 + o.userData.duck) * 0.04; });
  // a door close by?
  const near = R.world.doors.find(d => Math.hypot(p.x - d.x, p.z - d.z) < d.r && p.y < 1);
  if (near !== R.near) { R.near = near; R.ctx.nearDoor(near); }
  // camera: behind and above, pulled in if a building's in the way
  const dist = 7.5, hgt = 3.6;
  let cx = p.x - Math.sin(R.yaw) * dist, cz = p.z - Math.cos(R.yaw) * dist, cy = p.y + hgt;
  for (let s = 1; s <= 10; s++) {
    const t = s / 10, x = p.x + (cx - p.x) * t, z = p.z + (cz - p.z) * t, y = p.y + 1.5 + (cy - p.y - 1.5) * t;
    if (R.world.solids.some(b => b.top < 99 && x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1 && y < b.top)) { const t2 = Math.max(0.15, (s - 1) / 10); cx = p.x + (cx - p.x) * t2; cz = p.z + (cz - p.z) * t2; cy = p.y + 1.5 + (cy - p.y - 1.5) * t2; break; }
  }
  R.cam.position.set(cx, cy, cz); R.cam.lookAt(p.x, p.y + 1.3, p.z);
  R.ren.render(R.scene, R.cam);
  requestAnimationFrame(loop);
}

// shared with house3d.js so the house uses the same people
W.kit = () => { T = root.THREE; return { person, animate, box, ball, mat, tree }; };
root.Walk = W;
})(this);
