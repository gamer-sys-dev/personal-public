// The house in 3D: a doll's house with the front wall off. The same rooms, people and actions as the flat
// house in app.js (rt holds everyone's floor f and position x in house units). This file only draws and
// handles thumbs: app.js keeps running the people. Needs THREE and Walk.kit() (world.js).
(function (root) {
'use strict';
const H3 = {};
let T, K, R = null;
const SX = 0.02, FY = 3.2, DEP = 7, WALLZ = 3.4;     // metres per house unit, storey height, house depth, how far rooms' side walls come forward
const wx = x => x * SX, fy = f => f * FY;
H3.SX = SX; H3.DEP = DEP;

// ---------- building it ----------
function plane(w, h, col) { return new T.Mesh(new T.PlaneGeometry(w, h), K.mat(col)); }
function text(str, w, h, bg, fg) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * h / w); const x = c.getContext('2d');
  x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height);
  x.fillStyle = fg; x.font = `bold ${Math.round(c.height * 0.55)}px system-ui, -apple-system, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  let t = str; while (x.measureText(t).width > c.width - 24 && t.length > 4) t = t.slice(0, -2);
  x.fillText(t, c.width / 2, c.height * 0.55);
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c) }));
}
// toys and things she's bought: the same little drawings as the flat house, on a card that always faces you
const artCache = {};
function artSprite(svg, size) {
  let tex = artCache[svg];
  if (!tex) {
    const c = document.createElement('canvas'); c.width = c.height = 128; tex = artCache[svg] = new T.CanvasTexture(c);
    const img = new Image();
    img.onload = () => { const g = c.getContext('2d'); try { g.drawImage(img, 0, 0, 128, 128); g.getImageData(0, 0, 1, 1); } catch (e) { g.clearRect(0, 0, 128, 128); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(64, 64, 50, 0, 7); g.fill(); } tex.needsUpdate = true; };
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="128" height="128" '));
  }
  const s = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true }));
  s.scale.set(size, size, 1); return s;
}
function bed(x, w, col, cot, big) {
  const g = new T.Group(), len = cot ? 1.3 : big ? 2.3 : 2.0, h = cot ? 0.75 : 0.45;
  g.add(K.box(w, 0.25, len, '#c8936a', 0, h - 0.3, len / 2 + 0.2));                    // base
  g.add(K.box(w * 0.96, 0.18, len * 0.96, '#ffffff', 0, h - 0.08, len / 2 + 0.2));       // mattress
  g.add(K.box(w * 0.96, 0.1, len * 0.6, col, 0, h + 0.04, len * 0.66 + 0.2));            // duvet
  g.add(K.box(w * 0.7, 0.12, 0.35, '#fff7fb', 0, h + 0.06, 0.45));                       // pillow
  g.add(K.box(w + 0.1, cot ? 1.1 : big ? 1.4 : 1.0, 0.12, '#c8936a', 0, (cot ? 1.1 : big ? 1.4 : 1.0) / 2, 0.16)); // headboard
  if (cot) for (let i = 0; i < 6; i++) { g.add(K.box(0.04, 0.5, 0.04, '#ffffff', -w / 2 + 0.05, h + 0.2, 0.3 + i * 0.2)); g.add(K.box(0.04, 0.5, 0.04, '#ffffff', w / 2 - 0.05, h + 0.2, 0.3 + i * 0.2)); }
  g.position.x = x; return g;
}
function chair(x, z, col, rot) { const g = new T.Group(); g.add(K.box(0.45, 0.08, 0.45, col, 0, 0.45, 0)); g.add(K.box(0.45, 0.55, 0.08, col, 0, 0.72, -0.2)); for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(K.box(0.05, 0.45, 0.05, '#8a5a3b', a * 0.18, 0.22, b * 0.18)); g.position.set(x, 0, z); g.rotation.y = rot || 0; return g; }
// where people sit, lie and bathe (z only, x comes from the game), and which way they face
const POSE = {
  dining: { z: 1.35, ry: 0 }, living: { z: 1.0, ry: 0 }, cinema: { z: 4.3, ry: Math.PI }, kitchen: { z: 1.6, ry: 0 }, play: { z: 3, ry: 0 },
};
function furnish(g, r, ctx) {
  const x0 = wx(r.x0), x1 = wx(r.x1), cx = (x0 + x1) / 2, w = x1 - x0, k = r.kind;
  const add = m => { g.add(m); return m; };
  if (k === 'kitchen') {
    add(K.box(w - 1.6, 0.9, 0.7, '#ffffff', cx + 0.3, 0.45, 0.4)); add(K.box(w - 1.6, 0.06, 0.74, '#c8936a', cx + 0.3, 0.92, 0.4));
    add(K.box(0.9, 2.0, 0.8, '#e6f4ff', x0 + 0.6, 1.0, 0.45)); add(K.box(0.05, 0.6, 0.05, '#8899aa', x0 + 0.95, 1.3, 0.86));   // fridge
    add(K.box(0.7, 0.04, 0.6, '#333333', cx + 0.6, 0.96, 0.4)); for (const a of [-0.15, 0.15]) add(K.box(0.18, 0.02, 0.18, '#ff5c5c', cx + 0.6 + a, 0.99, 0.4));
    add(K.box(w - 2, 0.6, 0.4, '#ffd6e6', cx + 0.3, 2.0, 0.22));                                                   // cupboards
  } else if (k === 'dining') {
    const a = wx(r.x0 + 95), b = wx(r.x0 + 95 + 3 * 46), tz = 2.05;
    add(K.box(b - a + 1.2, 0.08, 1.1, '#c8936a', (a + b) / 2, 0.78, tz)); for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) add(K.box(0.07, 0.75, 0.07, '#8a5a3b', (a + b) / 2 + p * ((b - a) / 2 + 0.5), 0.38, tz + q * 0.45));
    for (let i = 0; i < 4; i++) add(chair(wx(r.x0 + 95 + i * 46), 1.3, '#ff9fc4'));
    const hc = new T.Group(); hc.add(K.box(0.5, 0.06, 0.5, '#ffd23f', 0, 0.75, 0)); hc.add(K.box(0.5, 0.5, 0.06, '#ffd23f', 0, 1.0, -0.22)); for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) hc.add(K.box(0.05, 0.75, 0.05, '#ffffff', p * 0.2, 0.37, q * 0.2));
    hc.position.set(wx(r.x1 - 50), 0, 1.35); add(hc);
  } else if (k === 'living') {
    const a = wx(r.x0 + 180), b = wx(r.x0 + 210 + 4 * 60 + 40);
    add(K.box(b - a, 0.45, 0.9, '#7a5cff', (a + b) / 2, 0.22, 0.75)); add(K.box(b - a, 0.6, 0.25, '#6a4cef', (a + b) / 2, 0.75, 0.35));
    add(K.box(0.3, 0.65, 0.9, '#6a4cef', a, 0.33, 0.75)); add(K.box(0.3, 0.65, 0.9, '#6a4cef', b, 0.33, 0.75));
    add(K.box(b - a, 0.02, 2.2, '#ffc6d9', (a + b) / 2, 0.01, 2.4));                                               // rug
    add(K.box(0.15, 1.1, 2.0, '#222233', x1 - 0.15, 1.6, 2.4)); add(K.box(0.02, 0.9, 1.8, ctx.night ? '#5b8def' : '#6fd3ff', x1 - 0.23, 1.6, 2.4)); // telly on the end wall
    add(K.box(0.9, 0.5, 0.6, '#c8936a', x1 - 0.5, 0.25, 2.4));
  } else if (k === 'play') {
    add(K.box(w - 1, 0.02, 3, '#a8e6c8', cx, 0.01, 2.5));
    add(K.box(1.2, 0.6, 0.7, '#ff5c5c', x0 + 1, 0.3, 0.5)); add(K.box(1.25, 0.1, 0.75, '#ffd23f', x0 + 1, 0.62, 0.5));
    const cols = ['#ff5c5c', '#ffd23f', '#3ec4a0', '#5b8def', '#c56cf0']; for (let i = 0; i < 14; i++) add(K.ball(0.12, cols[i % 5], x1 - 1.4 + (i % 5) * 0.22, 0.12 + Math.floor(i / 5) * 0.15, 0.6 + (i % 3) * 0.25));
    add(K.box(0.6, 0.6, 0.6, '#ff8fc1', cx, 0.3, 0.5)); add(K.box(0.6, 0.6, 0.6, '#6fb6ff', cx + 0.7, 0.3, 0.5)); add(K.box(0.6, 0.6, 0.6, '#7bd389', cx + 0.35, 0.9, 0.5));
  } else if (k === 'cinema') {
    add(K.box(w - 1.2, 1.7, 0.08, '#ffffff', cx, 1.55, 0.12)); add(K.box(w - 1.4, 1.5, 0.02, ctx.night ? '#3f6fd8' : '#5b8def', cx, 1.55, 0.17));
    for (let i = 0; i < 6; i++) add(chair(wx(r.x0 + 200 + i * 45), 4.3, '#d93025', Math.PI));
    add(K.box(0.6, 1.0, 0.5, '#ffd23f', x1 - 0.6, 0.5, 4.4)); add(K.box(0.62, 0.15, 0.52, '#ff5c5c', x1 - 0.6, 1.05, 4.4));   // popcorn stand
  } else if (k === 'bath') {
    const bx = wx(ctx.H.bathSpot(r)), big = !!r.big;
    add(K.box(big ? 1.2 : 0.95, 0.55, big ? 2.1 : 1.8, '#ffffff', bx, 0.27, 0.3 + (big ? 1.05 : 0.9)));
    add(K.box(big ? 1.0 : 0.75, 0.05, big ? 1.9 : 1.6, '#9fd8ff', bx, 0.5, 0.3 + (big ? 1.05 : 0.9)));
    const sx = wx(r.x1 - (big ? 100 : 60));
    add(K.box(0.6, 0.85, 0.5, '#ffffff', sx, 0.42, 0.3)); add(K.box(0.5, 0.7, 0.03, '#cfefff', sx, 1.6, 0.06));   // sink and mirror
    add(K.box(w - 0.4, 0.02, 3, '#d6ebff', cx, 0.01, 1.8));
  } else if (k === 'dressing') {
    add(K.box(w - 1, 0.06, 0.06, '#c0c0c8', cx, 1.8, 0.5));
    const cols = ['#ff6f9f', '#b68cff', '#6fd3ff', '#ffd23f', '#3ec4a0', '#ff9f43', '#ffffff', '#f15bb5']; for (let i = 0; i < 8; i++) add(K.box(0.4, 0.8, 0.08, cols[i], x0 + 0.9 + i * ((w - 1.8) / 8), 1.35, 0.5));
    add(K.box(0.8, 1.8, 0.05, '#cfefff', x1 - 0.7, 1.1, 0.08)); add(K.box(1.2, 0.02, 1.2, '#ffd1e3', cx, 0.01, 3));
  }
  if (k === 'bed' || k === 'mum') {
    const o = ctx.owners[r.id] || [];
    if (k === 'mum') { add(bed(wx(r.x0 + 300), 2.0, '#f15bb5', false, true)); add(K.box(1.4, 2.1, 0.6, '#ffffff', x1 - 1.2, 1.05, 0.35)); add(K.box(1.6, 0.02, 2.2, '#ffd1e3', wx(r.x0 + 300), 0.01, 3.6)); }
    else {
      const spots = ctx.H.bedSpots(r, Math.max(1, o.length));
      spots.forEach((s, i) => add(bed(wx(s), o[i] && o[i].baby ? 0.85 : 1.2, (o[i] && o[i].top) || '#ffb3cf', o[i] && o[i].baby)));
      add(K.box(0.8, 0.9, 0.45, '#ffffff', x1 - 0.6, 0.45, 0.3)); add(K.box(1.4, 0.02, 1.4, '#fff2c4', cx, 0.01, 3.4));
    }
  }
}
function car(col) {
  const g = new T.Group();
  g.add(K.box(1.8, 0.6, 3.8, col, 0, 0.55, 0)); g.add(K.box(1.6, 0.55, 2.0, col, 0, 1.12, -0.2)); g.add(K.box(1.5, 0.45, 1.9, '#c7f0ff', 0, 1.12, -0.2));
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { const w = new T.Mesh(new T.CylinderGeometry(0.33, 0.33, 0.25, 12), K.mat('#2a2a35')); w.rotation.z = Math.PI / 2; w.position.set(a * 0.9, 0.33, b * 1.2); g.add(w); }
  g.add(K.box(0.3, 0.15, 0.05, '#fff3a6', -0.55, 0.65, 1.92)); g.add(K.box(0.3, 0.15, 0.05, '#fff3a6', 0.55, 0.65, 1.92));
  return g;
}
function build(ctx) {
  const D = ctx.D, scene = new T.Scene(), night = ctx.night, taps = [], walls = [];
  scene.background = new T.Color(night ? '#4a5a96' : '#9fd8ff');
  scene.add(new T.HemisphereLight(night ? 0xc8d0ff : 0xffffff, night ? 0x6070a0 : 0x8fbf7a, night ? 0.6 : 0.5));
  scene.add(new T.AmbientLight(0xffffff, night ? 0.22 : 0.18));
  const sun = new T.DirectionalLight(0xffffff, night ? 0.3 : 0.4); sun.position.set(10, 30, 25); scene.add(sun);
  const fill = new T.DirectionalLight(0xffffff, 0.2); fill.position.set(-20, 10, 30); scene.add(fill);
  const X0 = wx(D.HX0), X1 = wx(D.HX1), HW = X1 - X0;
  // the garden and the drive
  const grass = plane(120, 80, night ? '#5f9a6a' : '#8fdc8f'); grass.rotation.x = -Math.PI / 2; grass.position.set(X1 / 2, -0.02, 10); scene.add(grass);
  const drive = plane(X0 - 0.4, DEP + 6, '#c9c4bb'); drive.rotation.x = -Math.PI / 2; drive.position.set(X0 / 2, -0.01, DEP / 2 + 2); scene.add(drive);
  for (let i = 0; i < 5; i++) scene.add(K.tree(X1 + 3 + (i % 2) * 3, 1 + i * 2.5, 1));
  for (let i = 0; i < 4; i++) scene.add(K.tree(-3 - (i % 2) * 2.5, 1 + i * 3, 0.9));
  if (ctx.carHome) { const c = car(ctx.carColour); c.position.set(X0 / 2, 0, DEP / 2 + 1); c.traverse(o => { o.userData.tap = { kind: 'car' }; }); scene.add(c); taps.push(c); }
  // each storey: a floor, the rooms with their back walls, side walls part way forward, and the lift
  for (let f = 0; f < 5; f++) {
    const y = fy(f);
    const slab = K.box(HW + 0.4, 0.25, DEP + 0.2, '#e8d7c5', (X0 + X1) / 2, y - 0.125, DEP / 2); slab.userData.tap = { kind: 'floor', f }; scene.add(slab); taps.push(slab);
    const edge = K.box(HW + 0.4, 0.26, 0.1, '#c2457a', (X0 + X1) / 2, y - 0.125, DEP + 0.12); scene.add(edge);
    for (const r of D.ROOMS.filter(q => q.f === f)) {
      const x0 = wx(r.x0), x1 = wx(r.x1), w = x1 - x0, col = ctx.walls[r.id] || D.DEFAULT_WALL[r.kind];
      const g = new T.Group(); g.position.y = y; scene.add(g);
      const fl = plane(w, DEP, { bath: '#ffffff', kitchen: '#fdf6e8', cinema: '#5a4a80' }[r.kind] || '#f3e1c6'); fl.rotation.x = -Math.PI / 2; fl.position.set((x0 + x1) / 2, 0.005, DEP / 2); fl.userData.tap = { kind: 'floor', f }; g.add(fl); taps.push(fl);
      const bw = K.box(w, FY, 0.1, col, (x0 + x1) / 2, FY / 2, 0); g.add(bw);
      if (r.kind !== 'cinema') { const win = K.box(Math.min(1.6, w * 0.3), 1.1, 0.04, night ? '#2b3a70' : '#cfefff', x0 + w * 0.22, 1.8, 0.06); g.add(win); }
      const sg = text(ctx.label(r), Math.min(3, w - 0.6), 0.42, '#ffffff', '#3a2442'); sg.position.set((x0 + x1) / 2, FY - 0.45, 0.07); sg.userData.tap = { kind: 'sign', id: r.id }; g.add(sg); taps.push(sg);
      furnish(g, r, ctx);
      for (const it of ctx.placed.filter(q => q.room === r.id)) {
        const d = D.ALL_ITEMS[it.id]; if (!d) continue;
        const sz = Math.max(0.35, d.size * 0.012), sp = artSprite(ctx.art(d.art), sz);
        sp.position.set(wx(it.x), d.wall ? 1.7 : d.top ? 2.2 : sz / 2, d.wall || d.top ? 0.15 : 2.6);
        sp.userData.tap = { kind: 'item', u: it.u }; g.add(sp); taps.push(sp);
      }
    }
    // side walls between rooms (back part only, so you can always walk through at the front)
    const xs = new Set(); D.ROOMS.filter(q => q.f === f).forEach(r => { xs.add(r.x0); xs.add(r.x1); }); xs.add(D.LIFT0); xs.add(D.LIFT1);
    for (const ux of xs) {
      const x = wx(ux), end = ux <= D.HX0 || ux >= D.HX1;
      const deep = end ? (f === 0 && ux <= D.HX0 ? 4 : DEP) : WALLZ;
      scene.add(K.box(0.14, FY, deep, end ? '#ffb6d3' : '#ffffff', x, y + FY / 2, deep / 2));
      walls.push({ f, x, z1: deep });
    }
    // the lift
    const lx = wx(D.LIFT0), lw = wx(D.LIFT1) - lx;
    scene.add(K.box(lw, FY, 0.1, '#c9c8d3', lx + lw / 2, y + FY / 2, 0));
    scene.add(K.box(lw * 0.8, 2.3, 0.06, '#9aa0b5', lx + lw / 2, y + 1.15, 0.08)); scene.add(K.box(0.02, 2.3, 0.07, '#5b5f6b', lx + lw / 2, y + 1.15, 0.09));
    const lf = text(['G', '1', '2', '3', '4'][f], 0.5, 0.4, '#3a2442', '#ffd23f'); lf.position.set(lx + lw / 2, y + 2.65, 0.1); scene.add(lf);
  }
  // the roof
  const roof = K.box(HW + 1.2, 0.5, DEP + 1, '#c2457a', (X0 + X1) / 2, fy(5) + 0.25, DEP / 2); scene.add(roof);
  return { scene, taps, walls };
}

// ---------- start, stop, redraw ----------
H3.start = ctx => {
  T = root.THREE; K = root.Walk.kit();
  const el = ctx.el, cv = document.createElement('canvas'); cv.className = 'w3d'; el.prepend(cv);
  const lowEnd = (navigator.hardwareConcurrency || 4) <= 4;
  const ren = new T.WebGLRenderer({ canvas: cv, antialias: !lowEnd });
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, lowEnd ? 1.25 : 1.75));
  const cam = new T.PerspectiveCamera(55, 1, 0.1, 300);
  R = { ctx, el, cv, ren, cam, folk: {}, yaw: 0, dist: ctx.dist || 8, tgt: null, stick: [0, 0], run: true, last: performance.now(), manual: false, liftOn: null };
  rebuild();
  const resize = () => { const b = el.getBoundingClientRect(); ren.setSize(b.width, b.height, false); cv.style.width = b.width + 'px'; cv.style.height = b.height + 'px'; cam.aspect = b.width / Math.max(1, b.height); cam.updateProjectionMatrix(); };
  resize(); R.resize = resize; addEventListener('resize', resize);
  input(el);
  requestAnimationFrame(loop);
  return H3;
};
function rebuild() {
  if (!R) return;
  const old = R.world; if (old) old.scene.traverse(o => { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); });
  R.world = build(R.ctx.data());
  for (const id in R.folk) R.world.scene.add(R.folk[id].m);
}
H3.rebuild = rebuild;
H3.stop = () => {
  if (!R) return;
  R.run = false; removeEventListener('resize', R.resize); removeEventListener('keydown', R.kd); removeEventListener('keyup', R.ku);
  try { R.ren.forceContextLoss(); } catch (e) {} R.ren.dispose(); R.cv.remove();
  const d = R.dist; R = null; return d;
};
H3.zoom = k => { if (R) R.dist = Math.max(3.5, Math.min(16, R.dist / k)); return R && R.dist; };
H3.focus = () => { if (R) R.snap = 1; };
H3.screen = id => R && R.scr && R.scr[id];
H3.state = () => R && { yaw: R.yaw, dist: R.dist, folk: Object.keys(R.folk).length, cam: R.cam.position.toArray().map(v => +v.toFixed(2)) };
H3.setStick = (x, y) => { if (R) R.stick = [x, y]; };
H3.tapAt = (x, y) => tap(x, y);

// ---------- thumbs: left is a stick for whoever is picked, right turns the view, a quick tap picks or sends ----------
function input(el) {
  const stickEl = el.querySelector('.stick'), knob = el.querySelector('.knob');
  const downs = {};
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    downs[e.pointerId] = { x, y, sx: x, sy: y, t: performance.now(), left: x < b.width * 0.45, moved: false };
    try { el.setPointerCapture(e.pointerId); } catch (er) {}
  });
  el.addEventListener('pointermove', e => {
    const d = downs[e.pointerId]; if (!d || !R) return;
    const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (!d.moved && Math.hypot(x - d.sx, y - d.sy) > 12) {
      d.moved = true;
      if (d.left && !R.joy) { R.joy = e.pointerId; stickEl.style.left = d.sx + 'px'; stickEl.style.top = d.sy + 'px'; stickEl.classList.add('on'); }
    }
    if (!d.moved) return;
    if (R.joy === e.pointerId) {
      let dx = x - d.sx, dy = y - d.sy; const m = 56, l = Math.hypot(dx, dy);
      if (l > m) { dx *= m / l; dy *= m / l; }
      knob.style.transform = `translate(${dx}px,${dy}px)`; R.stick = [dx / m, dy / m];
    } else { R.yaw = Math.max(-1.1, Math.min(1.1, R.yaw - (x - d.x) * 0.006)); }
    d.x = x; d.y = y;
  });
  const up = e => {
    const d = downs[e.pointerId]; delete downs[e.pointerId];
    if (!R || !d) return;
    if (R.joy === e.pointerId) { R.joy = null; R.stick = [0, 0]; stickEl.classList.remove('on'); knob.style.transform = ''; }
    else if (!d.moved && e.type === 'pointerup' && performance.now() - d.t < 600) tap(d.sx, d.sy);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  // keys for testing on a computer
  const keys = {};
  const ks = () => { if (!R || R.joy) return; R.stick = [(keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0)]; };
  R.kd = e => { keys[e.key] = 1; ks(); }; R.ku = e => { keys[e.key] = 0; ks(); };
  addEventListener('keydown', R.kd); addEventListener('keyup', R.ku);
}
const ray = () => new T.Raycaster();
function tap(sx, sy) {
  if (!R) return;
  const b = R.el.getBoundingClientRect(), v = new T.Vector2(sx / b.width * 2 - 1, -(sy / b.height) * 2 + 1), rc = ray();
  rc.setFromCamera(v, R.cam);
  // people first, and generously: a finger near someone picks them (babies are tiny)
  let best = null;
  for (const id in R.scr || {}) {
    const s = R.scr[id]; if (!s) continue;
    const ax = s.x, ay = s.y, bx = s.fx, by = s.fy, l2 = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
    const t = Math.max(0, Math.min(1, ((sx - ax) * (bx - ax) + (sy - ay) * (by - ay)) / l2));
    const d = Math.hypot(sx - (ax + t * (bx - ax)), sy - (ay + t * (by - ay)));
    if (d < 34 && (!best || d < best.d)) best = { id, d };
  }
  if (best) { R.ctx.tapPerson(best.id); return; }
  const hits = rc.intersectObjects(R.world.taps, true);
  const h = hits.find(x => tagOf(x.object));
  if (!h) return;
  const t = tagOf(h.object);
  if (t.kind === 'floor') {
    let f = t.f; if (f == null) f = Math.max(0, Math.min(4, Math.round(h.point.y / FY)));
    R.ctx.tapFloor(f, h.point.x / SX, Math.max(0.5, Math.min(DEP - 0.3, h.point.z)));
  } else R.ctx.tapThing(t);
}
function tagOf(o) { while (o) { if (o.userData && o.userData.tap) return o.userData.tap; o = o.parent; } return null; }

// ---------- every frame ----------
function loop(now) {
  if (!R || !R.run) return;
  const dt = Math.min(0.05, (now - R.last) / 1000); R.last = now;
  const ctx = R.ctx, list = ctx.list(), seen = {};
  const sel = ctx.selected();
  // whoever's picked walks with the stick, relative to the camera
  const [sx, sy] = R.stick, mag = Math.min(1, Math.hypot(sx, sy));
  if (sel && mag > 0.15) {
    const r = sel.r;
    if (!r.carriedBy && !r.inLift) {
      if (!R.manual) { R.manual = true; ctx.manualStart(sel.id); }
      const fx = -Math.sin(R.yaw), fz = -Math.cos(R.yaw), rx = Math.cos(R.yaw), rz = -Math.sin(R.yaw);
      let mx = fx * -sy + rx * sx, mz = fz * -sy + rz * sx; const l = Math.hypot(mx, mz) || 1;
      const sp = ctx.speed(sel.id) * SX * Math.max(0.4, mag);
      mx = mx / l * sp * dt; mz = mz / l * sp * dt;
      const D = ctx.D, minX = (r.f === 0 ? 20 : D.HX0 + 20) * SX, maxX = (D.HX1 - 20) * SX;
      let nx = Math.max(minX, Math.min(maxX, wx(r.x) + mx)), nz = Math.max(0.5, Math.min(DEP - 0.3, (r.z ?? 4.5) + mz));
      // side walls stop you at the back half of a room
      for (const w of R.world.walls) if (w.f === r.f && nz < w.z1 + 0.3 && Math.sign(wx(r.x) - w.x) !== Math.sign(nx - w.x)) { nx = wx(r.x); break; }
      if (Math.abs(nx - wx(r.x)) > 1e-4) r.dir = Math.sign(nx - wx(r.x));
      r.x = nx / SX; r.z = nz; r.face = Math.atan2(mx, mz); r.mv = sp;
    }
  } else if (R.manual) { R.manual = false; ctx.manualEnd(); }
  // standing in the lift? show the floor buttons
  const inLift = sel && !sel.r.q.length && !sel.r.carriedBy && sel.r.x > ctx.D.LIFT0 && sel.r.x < ctx.D.LIFT1 ? sel.r.f : null;
  if (inLift !== R.liftOn) { R.liftOn = inLift; ctx.lift(inLift); }
  // people
  for (const p of list) {
    seen[p.id] = 1;
    let F = R.folk[p.id];
    if (!F || F.key !== p.key) { if (F) R.world.scene.remove(F.m); F = R.folk[p.id] = { m: K.person(p.look), key: p.key, ph: Math.random() * 6, px: null, pz: null }; R.world.scene.add(F.m); }
    place(F, p, dt, list);
  }
  for (const id in R.folk) if (!seen[id]) { R.world.scene.remove(R.folk[id].m); delete R.folk[id]; }
  // camera: in front of the house, following whoever's picked (or whoever's busy carrying them)
  const fol = ctx.following() || sel;
  const F = fol && R.folk[fol.id];
  if (F) {
    const p = F.m.position, want = new T.Vector3(p.x, fy(fol.r.f), Math.min(p.z, DEP - 1));
    if (!R.tgt || R.snap) { R.tgt = want.clone(); R.snap = 0; } else R.tgt.lerp(want, Math.min(1, dt * 3));
  } else if (!R.tgt) R.tgt = new T.Vector3(wx(ctx.D.HX0 + 300), 0, 3);
  const t = R.tgt, d = R.dist;
  const cy = Math.min(t.y + 1.2 + d * 0.22, t.y + FY - 0.35);
  R.cam.position.set(t.x + Math.sin(R.yaw) * d, cy, t.z + Math.cos(R.yaw) * d + 1.5);
  R.cam.lookAt(t.x, t.y + 1.0, t.z);
  R.ren.render(R.world.scene, R.cam);
  // where everyone's head is on screen, for the name tags and bubbles in app.js
  const b = R.el.getBoundingClientRect(), scr = {}, v = new T.Vector3();
  for (const id in R.folk) {
    const m = R.folk[id].m; if (!m.visible) { scr[id] = null; continue; }
    v.set(0, m.userData.h + 0.15, 0); if (m.userData.lying) v.set(0, 0.6, 0); m.localToWorld(v); v.project(R.cam);
    const o = v.z < 1 ? { x: (v.x + 1) / 2 * b.width, y: (1 - v.y) / 2 * b.height } : null;
    if (o) { v.set(0, 0.05, 0); m.localToWorld(v); v.project(R.cam); o.fx = (v.x + 1) / 2 * b.width; o.fy = (1 - v.y) / 2 * b.height; }
    scr[id] = o;
  }
  R.scr = scr; ctx.after();
  requestAnimationFrame(loop);
}
// put one person where the game says they are, in the pose they're in
function place(F, p, dt, list) {
  const m = F.m, r = p.r, P = m.userData.parts, D = R.ctx.D;
  m.visible = !r.inLift;
  P.legL && (P.legL.rotation.x = 0, P.legR.rotation.x = 0); P.armL.rotation.x = 0; P.armR.rotation.x = 0;
  m.rotation.set(0, 0, 0); m.userData.lying = false;
  const room = D.roomAt(r.f, r.x), kind = room && room.kind;
  let x = wx(r.x), y = fy(r.f), z = r.z ?? (4.2 + (list.indexOf(p) % 3) * 0.6), ry = r.face ?? 0, moving = false;
  if (r.carriedBy && R.folk[r.carriedBy]) {
    const c = R.folk[r.carriedBy].m, a = c.rotation.y;
    m.position.set(c.position.x + Math.sin(a) * 0.3, c.position.y + c.userData.leg + c.userData.body * 0.3, c.position.z + Math.cos(a) * 0.3);
    m.rotation.y = a; m.scale.setScalar(0.85); P.shadow.visible = false; return;
  }
  m.scale.setScalar(1); P.shadow.visible = true;
  // walking somewhere by itself drifts towards the front where there's room to pass
  const walking = r.q.length && r.q[0].t === 'walk';
  if (walking) { const lane = r.tz ?? (4.4 + (list.indexOf(p) % 3) * 0.55); r.z = z + (lane - z) * Math.min(1, dt * 3); z = r.z; ry = r.dir > 0 ? Math.PI / 2 : -Math.PI / 2; moving = true; }
  if (r.mv) { moving = true; r.mv = 0; }
  if (r.pose === 'lie' || r.pose === 'bath') {
    m.rotation.x = -Math.PI / 2; m.userData.lying = true;
    if (r.pose === 'lie') { y += (p.baby ? 0.9 : 0.72); z = p.baby ? 1.45 : (kind === 'mum' ? 2.3 : 2.0); x = wx(r.x + 12); }
    else { y += 0.5; z = room && room.big ? 2.0 : 1.8; }
    P.shadow.visible = false; ry = 0;
  } else if (r.pose === 'sit' || r.pose === 'chair') {
    const ps = POSE[kind] || { z: 1.5, ry: 0 };
    z = ps.z; ry = ps.ry; y += r.pose === 'chair' ? 0.8 - m.userData.leg : 0.47 - m.userData.leg;
    if (P.legL) { P.legL.rotation.x = -Math.PI / 2; P.legR.rotation.x = -Math.PI / 2; }
    P.shadow.visible = false;
  } else if (!walking && !r.face && r.face !== 0) ry = 0;
  if (r.hop) y += Math.abs(Math.sin(r.hop * 9)) * 0.35;
  m.position.set(x, y, z);
  let dy = ry - (F.ry ?? ry); dy = Math.atan2(Math.sin(dy), Math.cos(dy)); F.ry = (F.ry ?? ry) + dy * Math.min(1, dt * 10);
  m.rotation.y = r.pose === 'lie' || r.pose === 'bath' ? 0 : F.ry;
  if (moving) { F.ph += dt * 9; K.animate(m, F.ph, 4, false); }
  P.shadow.position.y = 0.02;
}

root.House3D = H3;
})(this);
