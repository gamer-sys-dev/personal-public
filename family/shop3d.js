// Inside a place in 3D: walk round a shop, take a basket or trolley at the door, pick things off the shelves,
// pay at the till; order at a food counter; play at the park, swim at the pool, learn at school, have a baby
// at the hospital. This file only draws and moves people. When she stands by something it tells app.js
// (ctx.near) and app.js shows the buttons, so buying, paying and the rest are the same code as the flat shops.
(function (root) {
'use strict';
const S3 = {};
let T, K, R = null;

// ---------- small makers ----------
function svgTex(svg, w, h) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const tex = new T.CanvasTexture(c);
  const img = new Image();
  img.onload = () => { const g = c.getContext('2d'); try { g.drawImage(img, 0, 0, w, h); g.getImageData(0, 0, 1, 1); } catch (e) { g.clearRect(0, 0, w, h); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(w / 2, h / 2, Math.min(w, h) * 0.4, 0, 7); g.fill(); } tex.needsUpdate = true; };
  let s = svg.replace(/<svg([^>]*?)\sclass="[^"]*"/, '<svg$1');
  if (!/xmlns=/.test(s)) s = s.replace('<svg', '<svg xmlns="http://www.w3.org/2000/svg"');
  s = s.replace('<svg', `<svg width="${w}" height="${h}"`);
  // the item drawings sometimes repeat an attribute (fine inline, but an image refuses it), so keep the last one
  s = s.replace(/<(\w+)((?:\s+[\w:-]+="[^"]*")+)\s*(\/?)>/g, (m, tag, attrs, sl) => { const o = {}; attrs.replace(/([\w:-]+)="([^"]*)"/g, (q, k, v) => { delete o[k]; o[k] = v; }); return `<${tag}${Object.keys(o).map(k => ` ${k}="${o[k]}"`).join('')}${sl ? '/' : ''}>`; });
  img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(s);
  return tex;
}
function sprite(svg, w, h, px) { const s = new T.Sprite(new T.SpriteMaterial({ map: svgTex(svg, px || 128, Math.round((px || 128) * h / w)), transparent: true })); s.scale.set(w, h, 1); return s; }
function card(svg, w, h) { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: svgTex(svg, 128, Math.round(128 * h / w)), transparent: true, side: T.DoubleSide })); return m; }
function text(str, w, h, bg, fg, bold) {
  const c = document.createElement('canvas'); c.width = 512; c.height = Math.max(32, Math.round(512 * h / w)); const x = c.getContext('2d');
  if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); }
  x.fillStyle = fg || '#3a2442'; x.font = `${bold === false ? '' : 'bold '}${Math.round(c.height * 0.6)}px system-ui, -apple-system, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle';
  let t = str; while (x.measureText(t).width > c.width - 20 && t.length > 4) t = t.slice(0, -2);
  x.fillText(t, c.width / 2, c.height * 0.55);
  return new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: !bg }));
}
const box = (...a) => K.box(...a);

// ---------- building each kind of place ----------
// everything in metres: x 0..W left to right, z 0 (back wall) to D (the door), y up
function room(scene, W, D, wall, floor, outdoor) {
  const fl = new T.Mesh(new T.PlaneGeometry(W, D), K.mat(floor)); fl.rotation.x = -Math.PI / 2; fl.position.set(W / 2, 0, D / 2); scene.add(fl);
  const solids = [];
  if (outdoor) {
    const g = new T.Mesh(new T.PlaneGeometry(W + 80, D + 80), K.mat('#7fcf86')); g.rotation.x = -Math.PI / 2; g.position.set(W / 2, -0.02, D / 2); scene.add(g);
    for (const [x, z, w, d] of [[W / 2, -0.1, W, 0.2], [-0.1, D / 2, 0.2, D], [W + 0.1, D / 2, 0.2, D], [W / 4 - 0.75, D + 0.1, W / 2 - 1.5, 0.2], [3 * W / 4 + 0.75, D + 0.1, W / 2 - 1.5, 0.2]]) scene.add(box(w, 1.0, d, '#c89a6a', x, 0.5, z));
  } else {
    const H = 4;
    scene.add(box(W, H, 0.2, wall, W / 2, H / 2, -0.1));
    scene.add(box(0.2, H, D, wall, -0.1, H / 2, D / 2)); scene.add(box(0.2, H, D, wall, W + 0.1, H / 2, D / 2));
    scene.add(box(W / 2 - 1.2, H, 0.2, wall, (W / 2 - 1.2) / 2, H / 2, D + 0.1)); scene.add(box(W / 2 - 1.2, H, 0.2, wall, W - (W / 2 - 1.2) / 2, H / 2, D + 0.1));
    scene.add(box(2.4, 1.2, 0.2, wall, W / 2, H - 0.6, D + 0.1));
    scene.add(box(W, 0.1, 0.3, '#ffffff', W / 2, 0.05, 0.05));
  }
  // the door you came in by
  const mat = box(2.2, 0.02, 1.2, '#8a5a3b', W / 2, 0.01, D - 0.6); scene.add(mat);
  return solids;
}
function shelfUnit(scene, solids, x, z0, z1, col) {
  const L = z1 - z0, cz = (z0 + z1) / 2;
  scene.add(box(0.5, 2.1, L, '#ffffff', x, 1.05, cz));
  for (const y of [0.15, 0.75, 1.35, 1.95]) scene.add(box(1.3, 0.05, L, col, x, y, cz));
  scene.add(box(1.32, 0.12, L, col, x, 0.06, cz));
  solids.push({ x0: x - 0.65, x1: x + 0.65, z0, z1 });
}
function counter(scene, solids, x0, x1, z, col, top) {
  scene.add(box(x1 - x0, 1.0, 0.9, col, (x0 + x1) / 2, 0.5, z)); scene.add(box(x1 - x0 + 0.1, 0.06, 1.0, top || '#ffffff', (x0 + x1) / 2, 1.03, z));
  solids.push({ x0, x1, z0: z - 0.45, z1: z + 0.45 });
}
function till(scene, x, z) { const g = new T.Group(); g.add(box(0.5, 0.3, 0.4, '#3b3640', 0, 1.2, 0)); g.add(box(0.4, 0.25, 0.04, '#6fd3ff', 0, 1.45, -0.1)); g.position.set(x, 0, z); scene.add(g); }
function table(scene, solids, x, z, col) {
  scene.add(box(1.1, 0.06, 1.1, col, x, 0.75, z)); scene.add(box(0.1, 0.72, 0.1, '#8a5a3b', x, 0.37, z));
  for (const [a, b] of [[-0.85, 0], [0.85, 0], [0, -0.85], [0, 0.85]]) scene.add(box(0.4, 0.45, 0.4, '#ffd23f', x + a, 0.22, z + b));
  solids.push({ x0: x - 0.6, x1: x + 0.6, z0: z - 0.6, z1: z + 0.6 });
}
function swings(scene, solids, x, z) {
  const g = new T.Group();
  g.add(box(0.15, 2.6, 0.15, '#ff5c5c', -1.6, 1.3, 0)); g.add(box(0.15, 2.6, 0.15, '#ff5c5c', 1.6, 1.3, 0)); g.add(box(3.4, 0.15, 0.15, '#ff5c5c', 0, 2.6, 0));
  const seats = [];
  for (const sx of [-0.75, 0.75]) { const s = new T.Group(); s.position.set(sx, 2.55, 0); s.add(box(0.03, 1.8, 0.03, '#555', -0.25, -0.9, 0)); s.add(box(0.03, 1.8, 0.03, '#555', 0.25, -0.9, 0)); s.add(box(0.6, 0.08, 0.3, '#ffd23f', 0, -1.8, 0)); g.add(s); seats.push(s); }
  g.position.set(x, 0, z); scene.add(g); solids.push({ x0: x - 1.75, x1: x - 1.45, z0: z - 0.15, z1: z + 0.15 }, { x0: x + 1.45, x1: x + 1.75, z0: z - 0.15, z1: z + 0.15 });
  return seats;
}
function slide(scene, solids, x, z) {
  scene.add(box(1.2, 2.2, 1.2, '#2f80ed', x, 1.1, z)); const s = box(1.0, 0.12, 4, '#ffd23f', x, 1.15, z + 2.3); s.rotation.x = 0.5; scene.add(s);
  for (let i = 0; i < 5; i++) scene.add(box(0.8, 0.08, 0.15, '#ffffff', x, 0.4 + i * 0.4, z - 0.68));
  solids.push({ x0: x - 0.6, x1: x + 0.6, z0: z - 0.6, z1: z + 0.6 });
}
function build(ctx) {
  const scene = new T.Scene(), id = ctx.id, info = ctx.info, stations = [], movers = {};
  const outdoor = id === 'park';
  scene.background = new T.Color(outdoor ? (ctx.night ? '#4a5a96' : '#9fd8ff') : '#fff7fb');
  scene.add(new T.HemisphereLight(0xffffff, outdoor ? 0x8fbf7a : 0xd8c8d0, 0.55)); scene.add(new T.AmbientLight(0xffffff, 0.22));
  const sun = new T.DirectionalLight(0xffffff, 0.4); sun.position.set(8, 20, 14); scene.add(sun);
  const fill = new T.DirectionalLight(0xffffff, 0.18); fill.position.set(-10, 8, -6); scene.add(fill);
  const big = id === 'toys' || id === 'super';
  const W = outdoor ? 26 : big ? 22 : ctx.kind === 'retail' ? 18 : 15, D = outdoor ? 20 : big ? 18 : ctx.kind === 'retail' ? 16 : 13;
  const floor = { pool: '#e8f7ff', school: '#d9b48a', hospital: '#eef2f8', park: '#7bd389' }[id] || (ctx.kind === 'food' ? '#f3e1c6' : '#f6f1ea');
  const solids = room(scene, W, D, info.bg[0], floor, outdoor);
  // the sign above the door inside, and the way out
  if (!outdoor) { const s = text(ctx.icon + ' ' + ctx.name, 5, 0.8, info.bg[1], '#ffffff'); s.position.set(W / 2, 3.4, D - 0.02); s.rotation.y = Math.PI; scene.add(s); const b = text(ctx.icon + ' ' + ctx.name, 7, 1.0, info.bg[1], '#ffffff'); b.position.set(W / 2, 3.3, 0.02); scene.add(b); }
  stations.push({ type: 'door', x: W / 2, z: D - 0.6, r: 1.3 });

  if (ctx.kind === 'retail') {
    // baskets and trolleys by the door, the till on the right
    const bx = 1.8, bz = D - 2.2;
    for (let i = 0; i < 4; i++) scene.add(basketMesh(i * 0.12, bx, bz));
    solids.push({ x0: bx - 0.35, x1: bx + 0.35, z0: bz - 0.35, z1: bz + 0.35 });
    for (let i = 0; i < 3; i++) { const t = trolleyMesh(); t.position.set(3.6, 0, D - 2.6 + i * 0.35); scene.add(t); }
    solids.push({ x0: 3.2, x1: 4.0, z0: D - 3.1, z1: D - 1.6 });
    stations.push({ type: 'carrier', x: 2.7, z: D - 2.3, r: 1.6 });
    counter(scene, solids, W - 4.2, W - 1.4, D - 3.6, info.bg[1]); till(scene, W - 2.2, D - 3.6);
    stations.push({ type: 'till', x: W - 2.8, z: D - 2.5, r: 1.6 });
    // shelves or rails, each product in its own spot with a price tag
    const items = ctx.items, clothes = id === 'clothes';
    const slots = [];
    if (clothes) {
      // plinths in rows, the designer range at the back under its own sign
      const plain = items.filter(i => !i.designer), des = items.filter(i => i.designer);
      const row = (list, z, gold) => list.forEach((it, i) => { const n = Math.max(1, list.length), x = 2 + (W - 4) * (n === 1 ? 0.5 : i / (n - 1)); slots.push({ it, x, z, side: 1, gold }); });
      const half = Math.ceil(plain.length / 2);
      row(plain.slice(0, half), D - 6.5); row(plain.slice(half), D - 10); row(des, 2.2, true);
      const ds = text('\u2728 ' + ctx.brand + ' \u2728', 6, 0.9, '#3a2442', '#ffd23f'); ds.position.set(W / 2, 3.1, 0.03); scene.add(ds);
      stations.push({ type: 'mirror', x: 1.6, z: 1.6, r: 1.6 });
      scene.add(box(1.4, 2.2, 0.06, '#cfefff', 1.6, 1.2, 0.05)); scene.add(box(1.5, 2.3, 0.04, '#c9a227', 1.6, 1.2, 0.02));
      for (const s of slots) {
        scene.add(box(0.9, 0.3, 0.9, s.gold ? '#c9a227' : '#ffffff', s.x, 0.15, s.z));
        solids.push({ x0: s.x - 0.45, x1: s.x + 0.45, z0: s.z - 0.45, z1: s.z + 0.45 });
        const sp = sprite(s.it.svg, 0.95, 1.43, 160); sp.position.set(s.x, 0.3 + 0.72, s.z); sp.userData.tap = { type: 'item', v: s.it.v }; scene.add(sp); s.mesh = sp;
        const tg = text(s.it.name + ' \u00a3' + s.it.price, 1.4, 0.24, '#ffffff', '#3a2442'); tg.position.set(s.x, 0.18, s.z + 0.46); scene.add(tg); s.tag = tg;
        stations.push({ type: 'item', v: s.it.v, x: s.x, z: s.z + 1.0, r: 1.0 });
      }
    } else {
      const units = big ? [4, 8.5, 13, 17.5] : [4, 9, 14], z0 = 2.4, z1 = D - 5.2, cols = Math.max(2, Math.floor((z1 - z0) / 1.15));
      const shelfCol = info.bg[1];
      units.forEach(x => shelfUnit(scene, solids, x, z0, z1, shelfCol));
      const spots = [];
      for (let c = 0; c < cols; c++) for (const x of units) for (const side of [-1, 1]) spots.push({ x: x + side * 0.42, z: z0 + 0.6 + c * ((z1 - z0 - 1.2) / Math.max(1, cols - 1)), side });
      // spread the products out so each aisle has some
      items.forEach((it, i) => { const s = spots[Math.floor(i * spots.length / items.length)]; if (s) slots.push(Object.assign({ it }, s)); });
      for (const s of slots) {
        const g = new T.Group();
        for (const y of [0.42, 1.02, 1.62]) { const sp = sprite(s.it.svg, 0.5, 0.5); sp.position.set(0, y, 0); sp.userData.tap = { type: 'item', v: s.it.v }; g.add(sp); }
        g.position.set(s.x, 0, s.z); scene.add(g); s.mesh = g;
        const tg = text(s.it.name + ' \u00a3' + s.it.price, 1.1, 0.2, '#ffffff', '#3a2442'); tg.position.set(s.x + s.side * 0.24, 0.3, s.z); tg.rotation.y = s.side * Math.PI / 2; scene.add(tg);
        stations.push({ type: 'item', v: s.it.v, x: s.x + s.side * 1.1, z: s.z, r: 0.75 });
      }
    }
    // a big sign hanging over each aisle
    if (!clothes) { const words = ctx.aisles || []; (big ? [6.25, 10.75, 15.25] : [6.5, 11.5]).forEach((x, i) => { if (!words[i]) return; const a = text(words[i], 2.4, 0.5, info.bg[1], '#ffffff'); a.position.set(x, 3.0, (2.4 + D - 5.2) / 2); scene.add(a); const a2 = a.clone(); a2.rotation.y = Math.PI; scene.add(a2); }); }
    R.slots = slots;
  } else if (ctx.kind === 'food') {
    counter(scene, solids, 1.5, W - 1.5, 2.6, info.bg[1], '#ffffff'); till(scene, W / 2 - 2, 2.6); till(scene, W / 2 + 2, 2.6);
    // the menu up on the wall
    scene.add(box(W - 3, 2.0, 0.08, '#3a2442', W / 2, 2.6, 0.06));
    ctx.items.forEach((it, i) => { const n = ctx.items.length, x = 2.2 + (W - 4.4) * (n === 1 ? 0.5 : i / (n - 1)); const c = card(it.svg, 0.9, 0.9); c.position.set(x, 2.85, 0.12); scene.add(c); const t = text(it.name + ' \u00a3' + it.price, 1.9, 0.3, null, '#ffffff'); t.position.set(x, 2.1, 0.12); scene.add(t); });
    // staff behind the counter
    if (ctx.staff) for (const [x, look] of [[W / 2 - 2, ctx.staff[0]], [W / 2 + 2, ctx.staff[1]]]) { const p = K.person(look); p.position.set(x, 0, 1.4); scene.add(p); }
    stations.push({ type: 'menu', x: W / 2, z: 3.9, r: 4.5, flat: true });
    for (const [x, z] of [[3, 7.5], [7.5, 8.5], [12, 7.5]]) if (x < W - 1.5) table(scene, solids, x, z, info.bg[1]);
    if (ctx.work) { scene.add(box(1.0, 2.2, 0.1, '#8a5a3b', W - 0.15, 1.1, 5.5)); const ws = text('\ud83d\udcbc Staff', 1.2, 0.3, '#ffd23f', '#3a2442'); ws.position.set(W - 0.22, 2.45, 5.5); ws.rotation.y = -Math.PI / 2; scene.add(ws); stations.push({ type: 'work', x: W - 1.2, z: 5.5, r: 1.3 }); }
  } else if (id === 'park') {
    movers.swings = swings(scene, solids, 6, 6);
    slide(scene, solids, 14, 5);
    const pond = new T.Mesh(new T.CircleGeometry(3, 24), K.mat('#6fd3ff')); pond.rotation.x = -Math.PI / 2; pond.position.set(20.5, 0.02, 12); scene.add(pond);
    movers.ducks = [0, 1, 2].map(i => { const d = new T.Group(); d.add(box(0.4, 0.3, 0.6, '#ffffff', 0, 0.15, 0)); d.add(box(0.25, 0.25, 0.25, '#ffffff', 0, 0.4, 0.25)); d.add(box(0.1, 0.06, 0.16, '#ffb02e', 0, 0.38, 0.42)); scene.add(d); return d; });
    scene.add(box(2.6, 0.03, 2.0, '#ff8fc1', 6, 0.02, 13)); scene.add(box(0.6, 0.35, 0.4, '#c8936a', 6.5, 0.18, 13.2));
    for (const [x, z] of [[1.5, 2], [24, 2], [1.5, 17], [11, 16], [24, 18]]) { scene.add(K.tree(x, z, 1)); solids.push({ x0: x - 0.4, x1: x + 0.4, z0: z - 0.4, z1: z + 0.4 }); }
    stations.push({ type: 'fun', v: 'swings', x: 6, z: 7.6, r: 1.8 }, { type: 'fun', v: 'slide', x: 14, z: 8.6, r: 1.8 }, { type: 'fun', v: 'ducks', x: 20.5, z: 12, r: 4 }, { type: 'fun', v: 'picnic', x: 6, z: 13, r: 2 });
  } else if (id === 'pool') {
    const water = new T.Mesh(new T.PlaneGeometry(10, 6.5), K.mat('#4fc3f7')); water.rotation.x = -Math.PI / 2; water.position.set(7.5, 0.03, 5); scene.add(water); movers.water = water;
    for (let i = 0; i < 4; i++) scene.add(box(10, 0.04, 0.06, '#ffffff', 7.5, 0.05, 2.4 + i * 1.7));
    scene.add(box(10.4, 0.15, 0.2, '#ffffff', 7.5, 0.07, 1.65)); scene.add(box(10.4, 0.15, 0.2, '#ffffff', 7.5, 0.07, 8.35));
    const tower = box(1.2, 3, 1.2, '#ff8fc1', 13.6, 1.5, 2); scene.add(tower); solids.push({ x0: 13, x1: 14.2, z0: 1.4, z1: 2.6 });
    const sl = box(0.9, 0.15, 4.5, '#2f80ed', 12.5, 1.6, 4.2); sl.rotation.x = 0.55; sl.rotation.y = 0.5; scene.add(sl);
    stations.push({ type: 'fun', v: 'swim', x: 6, z: 5, r: 3.2, wet: true }, { type: 'fun', v: 'splash', x: 13.6, z: 3.6, r: 1.6 });
    R.water = { x0: 2.5, x1: 12.5, z0: 1.75, z1: 8.25 };
  } else if (id === 'school') {
    scene.add(box(6, 2.2, 0.1, '#3c6b4a', W / 2, 2, 0.08)); scene.add(box(6.3, 2.5, 0.06, '#a06a42', W / 2, 2, 0.04));
    const t = text('A B C   1 2 3', 5, 0.8, null, '#ffffff'); t.position.set(W / 2, 2.3, 0.15); scene.add(t);
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const x = 3 + c * 3, z = 5 + r * 2.8; scene.add(box(1.2, 0.06, 0.7, '#ffd23f', x, 0.7, z)); scene.add(box(0.5, 0.45, 0.5, '#2f80ed', x, 0.22, z + 0.65)); solids.push({ x0: x - 0.6, x1: x + 0.6, z0: z - 0.35, z1: z + 0.35 }); }
    stations.push({ type: 'fun', v: 'learn', x: W / 2, z: 2.2, r: 2.4 });
  } else if (id === 'hospital') {
    counter(scene, solids, 2, 6, D - 4.5, '#d93025');
    for (let i = 0; i < 3; i++) { const x = 9 + i * 2; scene.add(box(1.2, 0.5, 2.1, '#ffffff', x, 0.45, 1.6)); scene.add(box(1.1, 0.12, 1.4, i === 1 ? '#ffb3cf' : '#d6ebff', x, 0.76, 1.9)); solids.push({ x0: x - 0.6, x1: x + 0.6, z0: 0.5, z1: 2.7 }); }
    const cross = new T.Group(); cross.add(box(0.3, 1, 0.05, '#d93025', 0, 0, 0)); cross.add(box(1, 0.3, 0.05, '#d93025', 0, 0, 0)); cross.position.set(4, 2.6, 0.08); scene.add(cross);
    stations.push({ type: 'baby', x: 11, z: 3.4, r: 1.6 });
  }
  return { scene, solids, stations, W, D, movers };
}
function basketMesh(y, x, z) { const g = new T.Group(); g.add(box(0.55, 0.3, 0.4, '#ff4f8b', 0, 0.15 + y, 0)); g.add(box(0.04, 0.25, 0.04, '#3a2442', 0, 0.42 + y, 0)); g.position.set(x || 0, 0, z || 0); return g; }
function trolleyMesh() {
  const g = new T.Group();
  g.add(box(0.6, 0.45, 0.85, '#c9c8d3', 0, 0.75, 0)); g.add(box(0.56, 0.02, 0.8, '#9aa0b5', 0, 0.54, 0));
  g.add(box(0.62, 0.05, 0.05, '#ff4f8b', 0, 1.1, -0.48)); g.add(box(0.04, 0.4, 0.04, '#9aa0b5', -0.28, 0.9, -0.45)); g.add(box(0.04, 0.4, 0.04, '#9aa0b5', 0.28, 0.9, -0.45));
  for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(box(0.06, 0.12, 0.12, '#3b3640', a * 0.25, 0.06, b * 0.35));
  g.add(box(0.04, 0.45, 0.04, '#9aa0b5', -0.25, 0.3, 0.35)); g.add(box(0.04, 0.45, 0.04, '#9aa0b5', 0.25, 0.3, 0.35));
  return g;
}

// ---------- start, stop ----------
S3.start = ctx => {
  T = root.THREE; K = root.Walk.kit();
  const el = ctx.el, cv = document.createElement('canvas'); cv.className = 'w3d'; el.prepend(cv);
  const lowEnd = (navigator.hardwareConcurrency || 4) <= 4;
  const ren = new T.WebGLRenderer({ canvas: cv, antialias: !lowEnd });
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, lowEnd ? 1.25 : 1.75));
  const cam = new T.PerspectiveCamera(60, 1, 0.1, 200);
  R = { ctx, el, cv, ren, cam, run: true, stick: [0, 0], last: performance.now(), near: null, trail: [], tags: {} };
  const w = R.world = build(ctx);
  // her and whoever came in with her
  const lead = ctx.people[0], me = K.person(lead.look); w.scene.add(me);
  for (const b of ctx.people.filter(p => p.look.stage === 'baby').slice(0, 2)) { const m = K.person(b.look); m.scale.setScalar(0.8); m.position.set(0, me.userData.leg + me.userData.body * 0.35, 0.28); me.add(m); }
  R.me = me;
  R.follow = ctx.people.slice(1).filter(p => p.look.stage !== 'baby').map(p => { const m = K.person(p.look); w.scene.add(m); return { m, id: p.id, ph: Math.random() * 6 }; });
  const st = ctx.pos || { x: w.W / 2, z: w.D - 3, yaw: Math.PI };
  R.pos = new T.Vector3(st.x, 0, st.z); R.vy = 0; R.air = false; R.yaw = st.yaw; R.face = st.yaw;
  me.position.copy(R.pos);
  R.follow.forEach((f, i) => f.m.position.set(st.x + (i % 2 ? 0.8 : -0.8), 0, Math.min(w.D - 0.4, st.z + 0.9 + Math.floor(i / 2) * 0.8)));
  for (let i = 0; i < 40; i++) R.trail.push([st.x, 0, st.z + i * 0.05]);
  // name tags
  const tagEl = el.querySelector('.tags');
  for (const p of ctx.people) { const t = document.createElement('div'); t.className = 'ptag'; t.innerHTML = `<b></b>`; t.firstChild.textContent = p.name; tagEl.appendChild(t); R.tags[p.id] = t; }
  S3.carrier(ctx.carrier, ctx.count || 0);
  const resize = () => { const b = el.getBoundingClientRect(); ren.setSize(b.width, b.height, false); cv.style.width = b.width + 'px'; cv.style.height = b.height + 'px'; cam.aspect = b.width / Math.max(1, b.height); cam.updateProjectionMatrix(); };
  resize(); R.resize = resize; addEventListener('resize', resize);
  input(el);
  requestAnimationFrame(loop);
  return S3;
};
S3.stop = () => {
  if (!R) return null;
  R.run = false; removeEventListener('resize', R.resize); removeEventListener('keydown', R.kd); removeEventListener('keyup', R.ku);
  const out = { x: R.pos.x, z: R.pos.z, yaw: R.yaw };
  try { R.ren.forceContextLoss(); } catch (e) {} R.ren.dispose(); R.cv.remove(); R = null; return out;
};
// show what she's carrying: a trolley she pushes, or a basket on her arm, with the shopping in it
S3.carrier = (kind, n) => {
  if (!R) return;
  if (R.cart) { R.me.remove(R.cart); R.cart = null; }
  if (!kind) return;
  const g = kind === 'trolley' ? trolleyMesh() : basketMesh(0);
  if (kind === 'trolley') { g.position.set(0, 0, 0.75); g.rotation.y = Math.PI; } else { g.position.set(0.38, R.me.userData.leg * 0.95, 0.12); }
  const cols = ['#ff5c5c', '#ffd23f', '#3ec4a0', '#5b8def', '#c56cf0', '#ff9f43'];
  for (let i = 0; i < Math.min(n, kind === 'trolley' ? 18 : 6); i++) {
    const b = kind === 'trolley' ? box(0.16, 0.16, 0.16, cols[i % 6], -0.18 + (i % 3) * 0.18, 0.66 + Math.floor(i / 9) * 0.17, -0.3 + (Math.floor(i / 3) % 3) * 0.28) : box(0.12, 0.12, 0.12, cols[i % 6], -0.15 + (i % 3) * 0.15, 0.33, -0.08 + Math.floor(i / 3) * 0.14);
    g.add(b);
  }
  R.me.add(g); R.cart = g;
};
S3.hop = e => {
  if (!R) return;
  R.hopT = 0.6;
  for (const id in R.tags) { const t = R.tags[id], s = document.createElement('i'); s.textContent = e; t.appendChild(s); setTimeout(() => s.remove(), 1600); }
};
S3.jump = () => { if (R && !R.air) { R.vy = 6; R.air = true; R.ctx.sound('jump'); } };
S3.state = () => R && { x: +R.pos.x.toFixed(2), z: +R.pos.z.toFixed(2), y: +R.pos.y.toFixed(2), near: R.near && (R.near.type + (R.near.v ? ':' + R.near.v : '')), W: R.world.W, D: R.world.D };
S3.setStick = (x, y) => { if (R) R.stick = [x, y]; };
S3.teleport = (x, z, yaw) => { if (R) { R.pos.set(x, 0, z); if (yaw != null) R.yaw = yaw; } };
S3.stations = () => R && R.world.stations.map(s => ({ type: s.type, v: s.v, x: s.x, z: s.z }));
S3.refresh = () => { if (R) { R.near = undefined; } };

// ---------- thumbs ----------
function input(el) {
  const stickEl = el.querySelector('.stick'), knob = el.querySelector('.knob');
  const downs = {};
  el.addEventListener('pointerdown', e => {
    if (e.target.closest('button')) return;
    const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    downs[e.pointerId] = { x, y, sx: x, sy: y, t: performance.now(), left: x < b.width * 0.45, moved: false };
    if (x < b.width * 0.45 && !R.joy) { R.joy = e.pointerId; stickEl.style.left = x + 'px'; stickEl.style.top = y + 'px'; stickEl.classList.add('on'); }
    try { el.setPointerCapture(e.pointerId); } catch (er) {}
  });
  el.addEventListener('pointermove', e => {
    const d = downs[e.pointerId]; if (!d || !R) return;
    const b = el.getBoundingClientRect(), x = e.clientX - b.left, y = e.clientY - b.top;
    if (Math.hypot(x - d.sx, y - d.sy) > 10) d.moved = true;
    if (R.joy === e.pointerId) {
      let dx = x - d.sx, dy = y - d.sy; const m = 56, l = Math.hypot(dx, dy);
      if (l > m) { dx *= m / l; dy *= m / l; }
      knob.style.transform = `translate(${dx}px,${dy}px)`; R.stick = [dx / m, dy / m];
    } else if (d.moved) R.yaw -= (x - d.x) * 0.008;
    d.x = x; d.y = y;
  });
  const up = e => {
    const d = downs[e.pointerId]; delete downs[e.pointerId];
    if (!R || !d) return;
    if (R.joy === e.pointerId) { R.joy = null; R.stick = [0, 0]; stickEl.classList.remove('on'); knob.style.transform = ''; }
    if (!d.moved && e.type === 'pointerup' && performance.now() - d.t < 500) tap(d.sx, d.sy);
  };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  const keys = {};
  const ks = () => { if (!R || R.joy) return; R.stick = [(keys.ArrowRight || keys.d ? 1 : 0) - (keys.ArrowLeft || keys.a ? 1 : 0), (keys.ArrowDown || keys.s ? 1 : 0) - (keys.ArrowUp || keys.w ? 1 : 0)]; };
  R.kd = e => { keys[e.key] = 1; if (e.key === ' ') S3.jump(); ks(); }; R.ku = e => { keys[e.key] = 0; ks(); };
  addEventListener('keydown', R.kd); addEventListener('keyup', R.ku);
}
// tapping a thing on a shelf picks it up if she's close enough
function tap(sx, sy) {
  const b = R.el.getBoundingClientRect(), rc = new T.Raycaster();
  rc.setFromCamera(new T.Vector2(sx / b.width * 2 - 1, -(sy / b.height) * 2 + 1), R.cam);
  const hit = rc.intersectObjects(R.world.scene.children, true).find(h => h.object.userData.tap);
  if (!hit) return;
  const t = hit.object.userData.tap, far = Math.hypot(hit.point.x - R.pos.x, hit.point.z - R.pos.z) > 3.2;
  R.ctx.tapItem(t.v, far);
}

// ---------- every frame ----------
const RAD = 0.32;
function blocked(x, z) {
  const w = R.world;
  if (x < RAD || x > w.W - RAD || z < RAD || z > w.D - 0.35) return true;
  for (const s of w.solids) if (x > s.x0 - RAD && x < s.x1 + RAD && z > s.z0 - RAD && z < s.z1 + RAD) return true;
  return false;
}
function loop(now) {
  if (!R || !R.run) return;
  const dt = Math.min(0.05, (now - R.last) / 1000); R.last = now;
  const p = R.pos, [sx, sy] = R.stick, mag = Math.min(1, Math.hypot(sx, sy));
  let speed = 0;
  if (mag > 0.12) {
    const fx = Math.sin(R.yaw), fz = Math.cos(R.yaw), rx = -Math.cos(R.yaw), rz = Math.sin(R.yaw);
    let mx = fx * -sy + rx * sx, mz = fz * -sy + rz * sx; const l = Math.hypot(mx, mz) || 1;
    speed = (mag > 0.85 ? 5.5 : 3.2 * Math.max(0.5, mag)) * (R.wet ? 0.6 : 1);
    mx = mx / l * speed * dt; mz = mz / l * speed * dt;
    if (!blocked(p.x + mx, p.z)) p.x += mx; if (!blocked(p.x, p.z + mz)) p.z += mz;
    R.face = Math.atan2(mx, mz);
  }
  // a little jump, and paddling in the pool
  const w = R.water; R.wet = w && p.x > w.x0 && p.x < w.x1 && p.z > w.z0 && p.z < w.z1;
  const ground = R.wet ? -0.55 : 0;
  if (R.air) { R.vy -= 20 * dt; p.y += R.vy * dt; if (p.y <= ground) { p.y = ground; R.air = false; R.vy = 0; } } else p.y += (ground - p.y) * Math.min(1, dt * 6);
  const me = R.me; me.position.copy(p);
  let dy = R.face - me.rotation.y; dy = Math.atan2(Math.sin(dy), Math.cos(dy)); me.rotation.y += dy * Math.min(1, dt * 12);
  R.ph = (R.ph || 0) + dt * speed * 2.2; K.animate(me, R.ph, speed, R.air);
  me.userData.parts.shadow.visible = !R.wet;
  if (R.hopT > 0) { R.hopT -= dt; }
  // the family follow her trail
  const last = R.trail[0]; if (Math.hypot(p.x - last[0], p.z - last[2]) > 0.12) { R.trail.unshift([p.x, p.y, p.z]); if (R.trail.length > 300) R.trail.pop(); }
  R.follow.forEach((f, i) => {
    const want = (i + 1) * 1.1; let acc = 0, k;
    for (k = 1; k < R.trail.length; k++) { acc += Math.hypot(R.trail[k][0] - R.trail[k - 1][0], R.trail[k][2] - R.trail[k - 1][2]); if (acc >= want) break; }
    const t = R.trail[Math.min(k, R.trail.length - 1)], m = f.m, ox = m.position.x, oz = m.position.z;
    const nx = ox + (t[0] - ox) * Math.min(1, dt * 6), nz = oz + (t[2] - oz) * Math.min(1, dt * 6);
    const wetF = w && nx > w.x0 && nx < w.x1 && nz > w.z0 && nz < w.z1;
    let y = wetF ? -0.55 : 0; if (R.hopT > 0) y += Math.abs(Math.sin(R.hopT * 10 + i)) * 0.4;
    m.position.set(nx, y, nz);
    const mv = Math.hypot(nx - ox, nz - oz) / dt;
    if (mv > 0.3) m.rotation.y = Math.atan2(nx - ox, nz - oz);
    f.ph += dt * mv * 2.6; K.animate(m, f.ph, mv, false);
    m.userData.parts.shadow.visible = !wetF;
  });
  if (R.hopT > 0 && !R.air) me.position.y += Math.abs(Math.sin(R.hopT * 10)) * 0.4;
  // park bits move
  const mv = R.world.movers;
  if (mv.swings) mv.swings.forEach((s, i) => { s.rotation.x = Math.sin(now / 600 + i * 1.7) * 0.5; });
  if (mv.ducks) mv.ducks.forEach((d, i) => { const a = now / 3000 + i * 2.1; d.position.set(20.5 + Math.cos(a) * 1.8, 0.03 + Math.sin(now / 300 + i) * 0.03, 12 + Math.sin(a) * 1.8); d.rotation.y = -a; });
  // what's she next to?
  let near = null, best = 99;
  for (const s of R.world.stations) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < s.r && d < best) { best = d; near = s; } }
  if (near !== R.near) { R.near = near; R.ctx.near(near ? { type: near.type, v: near.v } : null); R.world.stations.forEach(s => { if (s.mesh) s.mesh.scale.setScalar(1); }); }
  // a gentle bounce on the thing she can pick up
  if (near && near.type === 'item' && R.slots) { const s = R.slots.find(q => q.it.v === near.v); if (s && s.mesh) { const k = 1 + Math.abs(Math.sin(now / 250)) * 0.12; s.mesh.scale.set(k, k, k); } R.slots.forEach(q => { if (q !== s && q.mesh) q.mesh.scale.set(1, 1, 1); }); }
  else if (R.slots) R.slots.forEach(q => q.mesh && q.mesh.scale.set(1, 1, 1));
  // camera behind her, kept inside the room
  const dist = 5.2, hgt = 3.1, W = R.world.W, D = R.world.D;
  let cx = p.x - Math.sin(R.yaw) * dist, cz = p.z - Math.cos(R.yaw) * dist;
  cx = Math.max(0.4, Math.min(W - 0.4, cx)); cz = Math.max(0.4, Math.min(D - 0.3, cz));
  R.cam.position.set(cx, Math.max(0.5, p.y) + hgt, cz); R.cam.lookAt(p.x, p.y + 1.1, p.z);
  R.ren.render(R.world.scene, R.cam);
  // name tags over heads
  const b = R.el.getBoundingClientRect(), v = new T.Vector3();
  const place = (id, m) => { const t = R.tags[id]; if (!t) return; v.set(0, m.userData.h + 0.25, 0); m.localToWorld(v); v.project(R.cam); if (v.z > 1) { t.style.display = 'none'; return; } t.style.display = ''; t.style.transform = `translate(${(v.x + 1) / 2 * b.width}px, ${(1 - v.y) / 2 * b.height}px)`; };
  place(R.ctx.people[0].id, me); R.follow.forEach(f => place(f.id, f.m));
  for (const p2 of R.ctx.people) if (p2.look.stage === 'baby' && R.tags[p2.id]) R.tags[p2.id].style.display = 'none';
  requestAnimationFrame(loop);
}

root.Shop3D = S3;
})(this);
