// Draws the whole house side-on as two SVG layers: behind the people and in front of them.
(function (root) {
'use strict';
const D = root.Data;
const { FH, ROOF, HX0, HX1, LIFT0, LIFT1, WW, WH, floorY } = D;
const L = 'stroke="#3a2442" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const L2 = 'stroke="#3a2442" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const top = f => floorY(f) - FH + 16;      // ceiling of floor f

// feet positions of the beds in a kid's room
function bedSpots(r, n) {
  const out = [], max = Math.max(1, Math.floor((r.x1 - r.x0 - 30) / 140));
  for (let i = 0; i < Math.min(Math.max(1, n), max); i++) out.push(r.x0 + 150 + i * 140);
  return out;
}
const bathSpot = r => r.x0 + (r.big ? 190 : 150);

function windowSvg(x, y, w, h, night) {
  const sky = night ? '#1d2552' : '#9fd8ff';
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${sky}" stroke="#fff" stroke-width="8"/><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="none" ${L}/>`;
  if (night) s += `<circle cx="${x + w * 0.7}" cy="${y + h * 0.3}" r="${h * 0.12}" fill="#fff6c8"/><circle cx="${x + w * 0.25}" cy="${y + h * 0.6}" r="2" fill="#fff"/><circle cx="${x + w * 0.45}" cy="${y + h * 0.2}" r="2" fill="#fff"/>`;
  else s += `<ellipse cx="${x + w * 0.35}" cy="${y + h * 0.4}" rx="${w * 0.18}" ry="${h * 0.08}" fill="#fff" opacity=".9"/>`;
  s += `<path d="M${x + w / 2} ${y} V${y + h} M${x} ${y + h / 2} H${x + w}" stroke="#fff" stroke-width="5"/>`;
  s += `<path d="M${x - 10} ${y - 6} Q${x + w * 0.2} ${y + h * 0.5} ${x - 4} ${y + h + 6}" fill="#ff8fc1" opacity=".85"/><path d="M${x + w + 10} ${y - 6} Q${x + w * 0.8} ${y + h * 0.5} ${x + w + 4} ${y + h + 6}" fill="#ff8fc1" opacity=".85"/>`;
  return s;
}
function bedBack(x, fy, col, cot, big) {
  // x is where the feet end; the bed runs left from there
  if (cot) {
    const x0 = x - 95;
    return `<rect x="${x0}" y="${fy - 110}" width="105" height="104" rx="6" fill="#fff" ${L}/><rect x="${x0 + 8}" y="${fy - 70}" width="89" height="18" rx="6" fill="${col}"/>`;
  }
  const len = big ? 230 : 140, x0 = x - len + 10;
  return `<rect x="${x0 - 8}" y="${fy - (big ? 150 : 120)}" width="${big ? 26 : 18}" height="${big ? 150 : 120}" rx="8" fill="${big ? '#c9a227' : '#a06a42'}" ${L}/>` +
    `<rect x="${x0}" y="${fy - 62}" width="${len}" height="40" rx="10" fill="#fff" ${L}/>` +
    `<rect x="${x0 + 10}" y="${fy - 80}" width="${big ? 70 : 46}" height="24" rx="10" fill="#fff" ${L}/>` + (big ? `<rect x="${x0 + 10}" y="${fy - 98}" width="70" height="24" rx="10" fill="#ffe3ef" ${L}/>` : '') +
    `<rect x="${x0}" y="${fy - 24}" width="${len}" height="24" fill="#a06a42" ${L}/>`;
}
function bedFront(x, fy, col, cot, big) {
  if (cot) {
    const x0 = x - 95;
    let bars = ''; for (let i = 1; i < 9; i++) bars += `<path d="M${x0 + i * 11.6} ${fy - 104} V${fy - 8}" stroke="#fff" stroke-width="5"/><path d="M${x0 + i * 11.6} ${fy - 104} V${fy - 8}" stroke="#3a2442" stroke-width="1" opacity=".3"/>`;
    return `<rect x="${x0}" y="${fy - 52}" width="105" height="46" rx="4" fill="${col}" opacity=".85"/>${bars}<rect x="${x0}" y="${fy - 112}" width="105" height="10" rx="5" fill="#fff" ${L}/><rect x="${x0}" y="${fy - 12}" width="105" height="10" rx="5" fill="#fff" ${L}/>`;
  }
  const len = big ? 230 : 140, x0 = x - len + 10, dx = big ? 86 : 52;
  return `<path d="M${x0 + dx} ${fy - 64} H${x0 + len + 6} V${fy - 18} H${x0 + dx - 4} Z" fill="${col}" ${L}/><path d="M${x0 + dx} ${fy - 64} Q${x0 + dx + 20} ${fy - 50} ${x0 + dx} ${fy - 36}" fill="none" stroke="#fff" stroke-width="4" opacity=".7"/>` +
    `<rect x="${x0 + len - 4}" y="${fy - (big ? 92 : 80)}" width="${big ? 22 : 16}" height="${big ? 92 : 80}" rx="7" fill="${big ? '#c9a227' : '#a06a42'}" ${L}/>`;
}
function bathBack(r, fy) {
  const x = bathSpot(r), len = r.big ? 210 : 150, x0 = x - len + 20;
  let s = `<rect x="${x0 - 6}" y="${fy - 150}" width="${len + 12}" height="66" fill="#bfe6ff" opacity=".6"/>`;
  for (let i = 0; i < len; i += 22) for (let j = 0; j < 66; j += 22) s += `<rect x="${x0 - 6 + i}" y="${fy - 150 + j}" width="22" height="22" fill="none" stroke="#fff" stroke-width="2"/>`;
  s += `<path d="M${x0 + len - 30} ${fy - 150} V${fy - 120} H${x0 + len - 50}" fill="none" stroke="#c7d6e2" stroke-width="6"/>`;
  s += `<rect x="${x0}" y="${fy - 74}" width="${len}" height="12" rx="6" fill="#fff" ${L}/>`;
  // sink and mirror
  const sx = r.x1 - (r.big ? 100 : 60);
  s += `<rect x="${sx - 26}" y="${fy - 200}" width="52" height="60" rx="26" fill="#d6ebff" ${L}/><rect x="${sx - 30}" y="${fy - 100}" width="60" height="16" rx="6" fill="#fff" ${L}/><rect x="${sx - 8}" y="${fy - 84}" width="16" height="84" fill="#fff" ${L}/>`;
  if (r.big) s += `<path d="M${r.x1 - 30} ${fy} q-10 -40 0 -80 q10 40 0 80" fill="#3ec47a" ${L2}/>`;
  return s;
}
function bathFront(r, fy) {
  const x = bathSpot(r), len = r.big ? 210 : 150, x0 = x - len + 20;
  return `<path d="M${x0} ${fy - 68} H${x0 + len} V${fy - 30} Q${x0 + len} ${fy - 10} ${x0 + len - 20} ${fy - 10} H${x0 + 20} Q${x0} ${fy - 10} ${x0} ${fy - 30} Z" fill="${r.big ? '#fff6fb' : '#fff'}" ${L}/>` +
    `<path d="M${x0 + 16} ${fy - 10} v10 M${x0 + len - 16} ${fy - 10} v10" ${L} stroke-width="6"/>` + (r.big ? `<path d="M${x0 + 10} ${fy - 56} H${x0 + len - 10}" stroke="#c9a227" stroke-width="4"/>` : '');
}

function roomBack(r, st) {
  const fy = floorY(r.f), ty = top(r.f), w = r.x1 - r.x0, night = st.night;
  const wall = (st.walls && st.walls[r.id]) || D.DEFAULT_WALL[r.kind];
  let s = `<rect x="${r.x0}" y="${ty}" width="${w}" height="${fy - ty}" fill="${wall}"/>`;
  // a soft pattern on the wall
  s += `<rect x="${r.x0}" y="${ty}" width="${w}" height="${fy - ty}" fill="url(#dots)" opacity=".5"/>`;
  // floor
  const fl = r.kind === 'bath' ? '#e8f2ff' : r.kind === 'kitchen' ? '#f3e1c4' : r.kind === 'cinema' ? '#5a2e3e' : '#d9a066';
  s += `<rect x="${r.x0}" y="${fy - 16}" width="${w}" height="16" fill="${fl}"/><rect x="${r.x0}" y="${fy - 22}" width="${w}" height="7" fill="#fff" opacity=".8"/>`;
  if (night) s += `<rect x="${r.x0}" y="${ty}" width="${w}" height="${fy - ty}" fill="#ffd27a" opacity=".08"/>`;
  const k = r.kind;
  if (k === 'kitchen') {
    s += `<rect x="${r.x0 + 16}" y="${fy - 190}" width="70" height="190" rx="8" fill="#fff" ${L}/><path d="M${r.x0 + 16} ${fy - 120} H${r.x0 + 86}" ${L}/><rect x="${r.x0 + 72}" y="${fy - 170}" width="6" height="30" rx="3" fill="#c7d6e2"/><rect x="${r.x0 + 72}" y="${fy - 104}" width="6" height="40" rx="3" fill="#c7d6e2"/>`;
    s += `<text x="${r.x0 + 51}" y="${fy - 150}" font-size="26" text-anchor="middle">\u2744\ufe0f</text>`;
    s += `<rect x="${r.x0 + 96}" y="${fy - 96}" width="${w - 110}" height="96" fill="#ffb6d3" ${L}/><rect x="${r.x0 + 92}" y="${fy - 104}" width="${w - 102}" height="12" rx="4" fill="#fff" ${L}/>`;
    for (let x = r.x0 + 104; x < r.x1 - 30; x += 56) s += `<rect x="${x}" y="${fy - 84}" width="48" height="76" rx="4" fill="#ffc8de" ${L2}/><circle cx="${x + 40}" cy="${fy - 46}" r="3" fill="#3a2442"/>`;
    s += `<rect x="${r.x0 + 150}" y="${fy - 112}" width="70" height="10" rx="3" fill="#3b3640"/><circle cx="${r.x0 + 168}" cy="${fy - 114}" r="5" fill="#ff5c5c"/><circle cx="${r.x0 + 202}" cy="${fy - 114}" r="5" fill="#ff5c5c"/>`;
    for (let x = r.x0 + 110; x < r.x1 - 30; x += 70) s += `<rect x="${x}" y="${ty + 20}" width="60" height="64" rx="4" fill="#ffc8de" ${L2}/>`;
    s += windowSvg(r.x1 - 110, ty + 100, 80, 60, night);
  } else if (k === 'dining') {
    s += windowSvg(r.x0 + 110, ty + 40, 110, 90, night);
    for (let i = 0; i < 4; i++) { const x = r.x0 + 82 + i * 46; s += `<rect x="${x}" y="${fy - 120}" width="26" height="70" rx="8" fill="#a06a42" ${L2}/>`; }
    s += `<path d="M${r.x1 - 60} ${fy} V${fy - 80} M${r.x1 - 40} ${fy} V${fy - 80}" ${L} stroke-width="5"/><rect x="${r.x1 - 68}" y="${fy - 90}" width="36" height="14" rx="5" fill="#ff8fc1" ${L}/>`;
    s += `<path d="M${(r.x0 + r.x1) / 2} ${ty} v24" ${L}/><path d="M${(r.x0 + r.x1) / 2 - 26} ${ty + 46} q26 -30 52 0 z" fill="#ffd23f" ${L}/>`;
  } else if (k === 'living') {
    s += windowSvg(r.x0 + 40, ty + 50, 120, 110, night);
    s += `<rect x="${r.x0 + 180}" y="${fy - 130}" width="320" height="80" rx="24" fill="#8c7bff" ${L}/><rect x="${r.x0 + 170}" y="${fy - 70}" width="340" height="50" rx="14" fill="#7a68f0" ${L}/><rect x="${r.x0 + 160}" y="${fy - 100}" width="34" height="84" rx="12" fill="#6b58e6" ${L}/><rect x="${r.x0 + 486}" y="${fy - 100}" width="34" height="84" rx="12" fill="#6b58e6" ${L}/>`;
    s += `<ellipse cx="${r.x0 + 340}" cy="${fy - 8}" rx="190" ry="10" fill="#ffb6d3" opacity=".8"/>`;
    const tx = r.x1 - 90;
    s += `<rect x="${tx - 56}" y="${fy - 210}" width="112" height="72" rx="6" fill="#2b2024" ${L}/><rect x="${tx - 50}" y="${fy - 204}" width="100" height="60" rx="3" fill="${night ? '#5a6bd6' : '#6fd3ff'}" class="tv"/><rect x="${tx - 50}" y="${fy - 60}" width="100" height="60" rx="6" fill="#a06a42" ${L}/>`;
    s += `<path d="M${r.x0 + 560} ${fy} q-12 -50 0 -100 q12 50 0 100" fill="#3ec47a" ${L2}/><rect x="${r.x0 + 548}" y="${fy - 30}" width="24" height="30" fill="#c9733e" ${L2}/>`;
  } else if (k === 'bath') {
    s += windowSvg(r.x0 + 30, ty + 30, 60, 50, night) + bathBack(r, fy);
  } else if (k === 'bed' || k === 'mum') {
    const big = k === 'mum';
    s += windowSvg(big ? r.x0 + 360 : r.x1 - 100, ty + 40, big ? 160 : 70, big ? 120 : 80, night);
    if (big) {
      s += `<path d="M${r.x0 + 200} ${ty} v20" ${L}/><path d="M${r.x0 + 170} ${ty + 30} h60 l-10 26 h-40 z" fill="#fff4c2" ${L}/>${[0, 1, 2, 3].map(i => `<circle cx="${r.x0 + 178 + i * 15}" cy="${ty + 64}" r="4" fill="#c7f0ff"/>`).join('')}`;
      s += bedBack(r.x0 + 300, fy, '#c56cf0', false, true);
      s += `<rect x="${r.x1 - 130}" y="${fy - 90}" width="100" height="90" rx="6" fill="#fff" ${L}/><ellipse cx="${r.x1 - 80}" cy="${fy - 150}" rx="34" ry="46" fill="#d6ebff" stroke="#c9a227" stroke-width="6"/>`;
      s += `<rect x="${r.x0 + 30}" y="${fy - 50}" width="40" height="50" rx="6" fill="#fff" ${L}/><path d="M${r.x0 + 50} ${fy - 50} v-30" ${L}/><path d="M${r.x0 + 36} ${fy - 80} h28 l-6 -24 h-16 z" fill="#ffd23f" ${L}/>`;
    } else {
      const kids = (st.owners[r.id] || []), spots = bedSpots(r, kids.length);
      spots.forEach((x, i) => { const p = kids[i]; s += bedBack(x, fy, (p && p.top) || '#ffb3cf', p && p.baby, false); });
      if (r.x1 - r.x0 >= 400) s += `<rect x="${r.x1 - 120}" y="${fy - 170}" width="70" height="170" rx="6" fill="#fff" ${L}/><path d="M${r.x1 - 85} ${fy - 170} V${fy}" ${L}/>`;
    }
  } else if (k === 'play') {
    s += windowSvg(r.x0 + 30, ty + 40, 80, 70, night);
    s += `<rect x="${r.x1 - 120}" y="${fy - 180}" width="96" height="180" fill="#ffd23f" ${L}/>${[0, 1, 2].map(i => `<path d="M${r.x1 - 120} ${fy - 120 + i * 56} h96" ${L}/>`).join('')}`;
    s += `<g transform="translate(${r.x1 - 116},${fy - 178}) scale(.4)">${D.ART.teddy()}</g><g transform="translate(${r.x1 - 74},${fy - 176}) scale(.4)">${D.ART.robot()}</g><g transform="translate(${r.x1 - 112},${fy - 120}) scale(.4)">${D.ART.ball()}</g><g transform="translate(${r.x1 - 70},${fy - 120}) scale(.4)">${D.ART.bricks()}</g>`;
    s += `<path d="M${r.x0 + 130} ${fy - 130} L${r.x0 + 230} ${fy - 10}" stroke="#ff5c5c" stroke-width="16" stroke-linecap="round"/><path d="M${r.x0 + 120} ${fy} V${fy - 140} M${r.x0 + 140} ${fy} V${fy - 140}" ${L} stroke-width="6"/>`;
  } else if (k === 'cinema') {
    s += `<rect x="${r.x0 + 160}" y="${ty + 20}" width="330" height="170" rx="8" fill="${night ? '#6e7bff' : '#87a8ff'}" stroke="#2b2024" stroke-width="10"/><text x="${r.x0 + 325}" y="${ty + 120}" font-size="54" text-anchor="middle">\ud83e\udd84</text>`;
    s += `<rect x="${r.x0 + 20}" y="${ty}" width="40" height="${fy - ty}" fill="#b3261e"/><rect x="${r.x1 - 60}" y="${ty}" width="40" height="${fy - ty}" fill="#b3261e"/>`;
    s += `<rect x="${r.x0 + 180}" y="${fy - 70}" width="290" height="56" rx="20" fill="#b3261e" ${L}/>`;
  } else if (k === 'dressing') {
    s += `<path d="M${r.x0 + 20} ${ty + 50} H${r.x1 - 120}" stroke="#c9a227" stroke-width="6"/>`;
    const cols = ['#ff6f9f', '#b68cff', '#6fd3ff', '#ffd23f', '#3ec4a0', '#ff9f43'];
    for (let i = 0; i < 6; i++) s += `<g transform="translate(${r.x0 + 26 + i * 30},${ty + 40}) scale(.55)">${D.ART.hanger(cols[i])}</g>`;
    s += `<rect x="${r.x1 - 100}" y="${fy - 230}" width="70" height="200" rx="35" fill="#d6ebff" stroke="#c9a227" stroke-width="8"/>`;
    for (let i = 0; i < 5; i++) s += `<path d="M${r.x0 + 30 + i * 30} ${fy - 10} q8 -14 20 0 z" fill="${cols[i]}" ${L2}/>`;
  }
  // toys and decor that have been put in this room
  for (const it of st.placed.filter(q => q.room === r.id && isUp(q))) s += itemSvg(it, r);
  // sign over the door frame
  const lab = r.label || r.name;
  s += `<g class="sign"><rect x="${r.x0 + w / 2 - 70}" y="${ty + 2}" width="140" height="24" rx="12" fill="#fff" opacity=".85"/><text x="${r.x0 + w / 2}" y="${ty + 19}" font-size="15" font-weight="800" text-anchor="middle" fill="#3a2442">${esc(lab)}</text></g>`;
  return s;
}
function isUp(it) { const d = D.ALL_ITEMS[it.id]; return d && (d.top || d.wall); }
function itemSvg(it, r) {
  const d = D.ALL_ITEMS[it.id]; if (!d) return '';
  const fy = floorY(r.f), sz = d.size, x = Math.max(r.x0 + sz / 2 + 4, Math.min(r.x1 - sz / 2 - 4, it.x));
  const y = d.top ? top(r.f) + 4 : d.wall ? fy - 220 : fy - 6 - sz;
  return `<g class="item" transform="translate(${x - sz / 2},${y}) scale(${sz / 100})">${D.ART[d.art]()}</g>`;
}
function roomFront(r, st) {
  const fy = floorY(r.f), k = r.kind;
  if (k === 'bath') return bathFront(r, fy);
  if (k === 'dining') return `<rect x="${r.x0 + 60}" y="${fy - 74}" width="210" height="14" rx="6" fill="#c98a55" ${L}/><path d="M${r.x0 + 76} ${fy - 60} V${fy} M${r.x0 + 254} ${fy - 60} V${fy}" ${L} stroke-width="7"/>`;
  if (k === 'mum') return bedFront(r.x0 + 300, fy, '#c56cf0', false, true);
  if (k === 'bed') {
    const kids = (st.owners[r.id] || []), spots = bedSpots(r, kids.length);
    return spots.map((x, i) => { const p = kids[i]; return bedFront(x, fy, (p && p.top) || '#ffb3cf', p && p.baby, false); }).join('');
  }
  if (k === 'play') { let s = ''; for (let i = 0; i < 26; i++) s += `<circle cx="${r.x0 + 30 + (i * 37) % 110}" cy="${fy - 8 - (i % 3) * 9}" r="9" fill="${['#ff5c5c', '#ffd23f', '#2f80ed', '#3ec4a0'][i % 4]}" ${L2}/>`; return `<rect x="${r.x0 + 20}" y="${fy - 40}" width="130" height="40" rx="8" fill="#fff" opacity=".5" ${L}/>` + s; }
  return '';
}

function back(st) {
  const night = st.night;
  let s = `<defs><pattern id="dots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="14" cy="14" r="2.4" fill="#fff"/></pattern>
    <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${night ? '#141a3d' : '#7cc6ff'}"/><stop offset="1" stop-color="${night ? '#3b3f82' : '#d9f0ff'}"/></linearGradient></defs>`;
  s += `<rect width="${WW}" height="${WH}" fill="url(#sky)"/>`;
  if (night) for (let i = 0; i < 40; i++) s += `<circle cx="${(i * 197) % WW}" cy="${(i * 89) % 900}" r="${1 + (i % 3)}" fill="#fff" opacity=".8"/>`;
  else s += `<circle cx="160" cy="140" r="60" fill="#fff3a6"/>` + [0, 1].map(i => `<g opacity=".95"><ellipse cx="${300 + i * 1100}" cy="${120 + i * 60}" rx="80" ry="26" fill="#fff"/><ellipse cx="${350 + i * 1100}" cy="${100 + i * 60}" rx="50" ry="30" fill="#fff"/></g>`).join('');
  if (night) s += `<circle cx="160" cy="140" r="46" fill="#fff6c8"/><circle cx="180" cy="128" r="40" fill="#141a3d" opacity=".9"/>`;
  // ground
  const gy = floorY(0);
  s += `<rect x="0" y="${gy}" width="${WW}" height="${WH - gy}" fill="${night ? '#2f5a3a' : '#7bd389'}"/><rect x="0" y="${gy}" width="${WW}" height="12" fill="${night ? '#3e7a4c' : '#9be59f'}"/>`;
  // roof and outer walls
  const ry = top(4) - 16;
  s += `<path d="M${HX0 - 40} ${ry} L${(HX0 + HX1) / 2} ${ry - ROOF + 30} L${HX1 + 40} ${ry} Z" fill="#c2457a" ${L}/><rect x="${HX1 - 260}" y="${ry - 150}" width="50" height="100" fill="#a8452a" ${L}/>`;
  s += `<circle cx="${(HX0 + HX1) / 2}" cy="${ry - 70}" r="34" fill="${night ? '#ffd27a' : '#9fd8ff'}" stroke="#fff" stroke-width="8"/>`;
  s += `<rect x="${HX0 - 12}" y="${ry}" width="${HX1 - HX0 + 24}" height="${gy - ry}" fill="#f3d9c4" ${L}/>`;
  // floors (slabs)
  for (let f = 0; f < 5; f++) s += `<rect x="${HX0 - 12}" y="${top(f) - 16}" width="${HX1 - HX0 + 24}" height="16" fill="#e8c3a6"/>`;
  for (const r of D.ROOMS) s += roomBack(Object.assign({}, r, { label: st.labels[r.id] }), st);
  // walls between rooms
  for (const r of D.ROOMS) s += `<rect x="${r.x1 - 3}" y="${top(r.f)}" width="6" height="${FH - 16}" fill="#e8c3a6"/>`;
  // the lift
  s += `<rect x="${LIFT0}" y="${top(4)}" width="${LIFT1 - LIFT0}" height="${gy - top(4)}" fill="#c7c2d6"/>`;
  for (let f = 0; f < 5; f++) {
    const fy = floorY(f), x = LIFT0 + 14;
    s += `<rect x="${x}" y="${fy - 180}" width="${LIFT1 - LIFT0 - 28}" height="180" rx="6" fill="#e9e6f2" ${L}/><path d="M${(LIFT0 + LIFT1) / 2} ${fy - 180} V${fy}" ${L}/>`;
    s += `<rect x="${(LIFT0 + LIFT1) / 2 - 22}" y="${fy - 226}" width="44" height="30" rx="8" fill="#3a2442"/><text x="${(LIFT0 + LIFT1) / 2}" y="${fy - 204}" font-size="18" font-weight="900" text-anchor="middle" fill="#ffd23f">${f === 0 ? 'G' : f}</text>`;
    s += `<rect x="${LIFT0}" y="${fy - 16}" width="${LIFT1 - LIFT0}" height="16" fill="#b5afc6"/>`;
  }
  // front door, path, garden and the car
  s += `<rect x="${HX0 - 12}" y="${gy - 180}" width="14" height="180" fill="#c2457a"/><rect x="${HX0 - 60}" y="${gy - 6}" width="70" height="10" fill="#c9b9a6"/>`;
  s += `<path d="M60 ${gy} q-14 -90 34 -170 q48 80 34 170 z" fill="#3ec47a" ${L}/><rect x="86" y="${gy - 40}" width="16" height="40" fill="#8b5e45" ${L2}/>`;
  for (let i = 0; i < 6; i++) s += `<circle cx="${30 + i * 50}" cy="${gy + 30 + (i % 2) * 20}" r="7" fill="${['#ff8fc1', '#ffd23f', '#fff'][i % 3]}"/>`;
  if (st.carHome) s += carSide(150, gy, st.carColour);
  return s;
}
function carSide(x, gy, col) {
  col = col || '#ff4f8b';
  return `<g class="car"><path d="M${x - 120} ${gy - 30} Q${x - 120} ${gy - 66} ${x - 86} ${gy - 70} L${x - 56} ${gy - 116} H${x + 50} L${x + 92} ${gy - 70} Q${x + 124} ${gy - 66} ${x + 124} ${gy - 34} V${gy - 22} H${x - 120} Z" fill="${col}" ${L}/>` +
    `<path d="M${x - 46} ${gy - 106} H${x - 4} V${gy - 74} H${x - 70} Z M${x + 6} ${gy - 106} H${x + 44} L${x + 72} ${gy - 74} H${x + 6} Z" fill="#c7f0ff" ${L2}/>` +
    `<circle cx="${x - 70}" cy="${gy - 18}" r="20" fill="#3a2442"/><circle cx="${x - 70}" cy="${gy - 18}" r="8" fill="#c7c2d6"/><circle cx="${x + 76}" cy="${gy - 18}" r="20" fill="#3a2442"/><circle cx="${x + 76}" cy="${gy - 18}" r="8" fill="#c7c2d6"/><circle cx="${x + 118}" cy="${gy - 52}" r="6" fill="#fff3a6"/></g>`;
}
function front(st) {
  let s = '';
  for (const r of D.ROOMS) s += roomFront(r, st);
  // floor toys go in front so beds and sofas never hide them
  for (const r of D.ROOMS) for (const it of st.placed.filter(q => q.room === r.id && !isUp(q))) s += itemSvg(it, r);
  return s;
}
root.House = { back, front, bedSpots, bathSpot, top, carSide };
})(this);
