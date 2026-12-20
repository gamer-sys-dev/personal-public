// Draws people as SVG text at every stage of life. Shapes only, no images.
(function (root) {
'use strict';
const f = n => Math.round(n * 10) / 10;

const SKINS = ['#fde3d2', '#f6cba9', '#e3aa7d', '#c68655', '#94603a', '#5e3b25'];
const HAIRS = [
  ['black', '#2b2024'], ['darkbrown', '#4e3226'], ['brown', '#7a4a2a'], ['auburn', '#a8452a'], ['ginger', '#dd7a32'],
  ['blonde', '#e9c46a'], ['platinum', '#f3e6bd'], ['pink', '#ff8fc1'], ['purple', '#a77bf0'], ['blue', '#6fb6ff']
].map(([id, hex]) => ({ id, hex }));
const CLOTHES = ['#ff6f9f', '#ffb3cf', '#f15bb5', '#b68cff', '#7a5cff', '#5b8def', '#6fd3ff', '#3ec4a0', '#7bd389', '#ffd23f',
  '#ff9f43', '#ff5c5c', '#ffffff', '#c9c8d3', '#3b3640', '#2e4a8c', '#8b5e45', '#f6e7c8'];
const HAIR_STYLES = [['short', 'Short'], ['bob', 'Bob'], ['long', 'Long'], ['ponytail', 'Ponytail'], ['bunches', 'Bunches'], ['curly', 'Curly'], ['bun', 'Bun'], ['spiky', 'Spiky'], ['afro', 'Afro puff']];
const TOPS = [['tee', 'T-shirt'], ['dress', 'Dress'], ['hoodie', 'Hoodie'], ['jumper', 'Stripy jumper'], ['cardigan', 'Cardigan'], ['sparkle', 'Sparkly top'], ['crop', 'Crop top'], ['vest', 'Strappy top'], ['nytee', 'New York top'], ['chunky', 'Chunky jumper'], ['denim', 'Denim jacket']];
const BOTTOMS = [['trousers', 'Trousers'], ['skirt', 'Skirt'], ['shorts', 'Shorts'], ['leggings', 'Leggings'], ['jeans', 'Jeans'], ['flares', 'Flared jeans'], ['joggers', 'Joggers']];
const EXTRAS = [['none', 'Nothing'], ['bow', 'Bow'], ['glasses', 'Glasses'], ['cap', 'Cap'], ['headband', 'Headband'], ['crown', 'Crown'], ['flower', 'Flower'], ['earmuffs', 'Earmuffs'], ['santa', 'Santa hat']];

// sizes for each stage (feet on the ground at y = 292)
const STAGES = {
  baby: { label: 'Baby', head: 34, bw: 62, bh: 46, leg: 0 },
  toddler: { label: 'Toddler', head: 35, bw: 50, bh: 44, leg: 26 },
  child: { label: 'Child', head: 37, bw: 54, bh: 60, leg: 52 },
  teen: { label: 'Teenager', head: 37, bw: 56, bh: 76, leg: 76 },
  adult: { label: 'Grown up', head: 37, bw: 60, bh: 82, leg: 86 },
  elder: { label: 'Grandparent', head: 37, bw: 64, bh: 80, leg: 80 },
  forever: { label: '100 and forever', head: 37, bw: 64, bh: 80, leg: 80 }
};
function stageOf(age, isMum) {
  if (isMum) return 'adult';
  if (age < 1) return 'baby';
  if (age < 4) return 'toddler';
  if (age < 13) return 'child';
  if (age < 20) return 'teen';
  if (age < 65) return 'adult';
  if (age < 100) return 'elder';
  return 'forever';
}

function rgb(h) { const n = parseInt(h.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function mix(a, b, t) { const x = rgb(a), y = rgb(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const dark = (c, t) => mix(c, '#2a1633', t || 0.35);
const hairHex = id => (HAIRS.find(h => h.id === id) || HAIRS[2]).hex;

// mood: 'happy', 'ok', 'grumpy', 'sleepy'
function draw(p, opts) {
  opts = opts || {};
  const st = p.stage || stageOf(p.age || 0, p.mum), S = STAGES[st];
  const skin = SKINS[p.skin ?? 1], skinD = dark(skin, 0.28);
  let hair = hairHex(p.hairColour);
  if (st === 'elder') hair = mix(hair, '#d8d6de', p.age >= 80 ? 0.85 : 0.6);
  if (st === 'forever') hair = '#f2f1f6';
  const top = p.top || '#ff6f9f', bottom = p.bottom || '#5b8def', mood = opts.mood || 'happy';
  const G = 292, legTop = G - S.leg, bodyTop = legTop - S.bh, cx = 100;
  const hr = S.head, hy = bodyTop - hr * 0.78;
  const line = `stroke="#3a2442" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"`;
  let back = '', o = '';

  // ---- hair behind the head ----
  const hs = st === 'baby' ? 'tuft' : (p.hairStyle || 'short');
  const hl = `fill="${hair}" ${line}`;
  if (hs === 'long') back += `<path d="M${f(cx - hr * 1.05)} ${f(hy)}C${f(cx - hr * 1.2)} ${f(hy + hr * 1.6)} ${f(cx - hr * 0.9)} ${f(hy + hr * 2.3)} ${f(cx - hr * 0.6)} ${f(hy + hr * 2.4)}L${f(cx + hr * 0.6)} ${f(hy + hr * 2.4)}C${f(cx + hr * 0.9)} ${f(hy + hr * 2.3)} ${f(cx + hr * 1.2)} ${f(hy + hr * 1.6)} ${f(cx + hr * 1.05)} ${f(hy)}Z" ${hl}/>`;
  if (hs === 'bob') back += `<path d="M${f(cx - hr * 1.12)} ${f(hy - hr * 0.2)}L${f(cx - hr * 1.12)} ${f(hy + hr * 0.85)}Q${f(cx)} ${f(hy + hr * 1.15)} ${f(cx + hr * 1.12)} ${f(hy + hr * 0.85)}L${f(cx + hr * 1.12)} ${f(hy - hr * 0.2)}Z" ${hl}/>`;
  if (hs === 'ponytail') back += `<path d="M${f(cx + hr * 0.7)} ${f(hy - hr * 0.7)}C${f(cx + hr * 1.9)} ${f(hy - hr * 0.6)} ${f(cx + hr * 1.8)} ${f(hy + hr * 1.3)} ${f(cx + hr * 1.3)} ${f(hy + hr * 1.6)}C${f(cx + hr * 1.5)} ${f(hy + hr * 0.8)} ${f(cx + hr * 1.2)} ${f(hy)} ${f(cx + hr * 0.8)} ${f(hy - hr * 0.2)}Z" ${hl}/>`;
  if (hs === 'bunches') back += [-1, 1].map(s => `<ellipse cx="${f(cx + s * hr * 1.25)}" cy="${f(hy + hr * 0.35)}" rx="${f(hr * 0.42)}" ry="${f(hr * 0.62)}" ${hl}/>`).join('');
  if (hs === 'curly' || hs === 'afro') back += `<circle cx="${cx}" cy="${f(hy - hr * 0.1)}" r="${f(hr * (hs === 'afro' ? 1.38 : 1.22))}" ${hl}/>`;
  if (hs === 'bun') back += `<circle cx="${cx}" cy="${f(hy - hr * 1.12)}" r="${f(hr * 0.42)}" ${hl}/>`;

  // ---- legs and shoes ----
  if (S.leg) {
    const lx = S.bw * 0.22, lw = S.bw * 0.2, shoe = p.shoes || '#3b3640';
    const legCol = p.bottomStyle === 'leggings' ? bottom : skin;
    for (const s of [-1, 1]) {
      o += `<rect x="${f(cx + s * lx - lw / 2)}" y="${f(legTop - 4)}" width="${f(lw)}" height="${f(S.leg - 4)}" rx="${f(lw / 2.4)}" fill="${legCol}" ${line}/>`;
      o += `<path d="M${f(cx + s * lx - lw / 2 - 2)} ${G}Q${f(cx + s * lx - lw / 2 - 2)} ${G - 12} ${f(cx + s * lx)} ${G - 12}Q${f(cx + s * lx + lw / 2 + 6)} ${G - 12} ${f(cx + s * lx + lw / 2 + 6)} ${G}Z" fill="${shoe}" ${line}/>`;
    }
    const bs = p.bottomStyle;
    if ((bs === 'trousers' || bs === 'jeans' || bs === 'joggers') && p.topStyle !== 'dress') {
      for (const s of [-1, 1]) o += `<rect x="${f(cx + s * lx - lw / 2 - 2)}" y="${f(legTop - 6)}" width="${f(lw + 4)}" height="${f(S.leg - 10)}" rx="6" fill="${bottom}" ${line}/>`;
      if (bs === 'jeans') for (const s of [-1, 1]) o += `<path d="M${f(cx + s * lx + s * lw * 0.22)} ${f(legTop)}V${f(legTop + S.leg - 18)}" stroke="#ffd27a" stroke-width="1.6" stroke-dasharray="3 3"/>`;
      if (bs === 'joggers') for (const s of [-1, 1]) o += `<rect x="${f(cx + s * lx - lw / 2 - 2)}" y="${f(legTop + S.leg - 22)}" width="${f(lw + 4)}" height="7" rx="3" fill="${dark(bottom, 0.25)}"/><path d="M${f(cx + s * (lx + lw / 2 + 1))} ${f(legTop)}V${f(legTop + S.leg - 24)}" stroke="#fff" stroke-width="2"/>`;
    }
    if (bs === 'flares' && p.topStyle !== 'dress') {
      // flared jeans: narrow at the knee, wide at the ankle
      for (const s of [-1, 1]) { const x0 = cx + s * lx, top = legTop - 6, bot = legTop + S.leg - 8, knee = legTop + S.leg * 0.55;
        o += `<path d="M${f(x0 - lw / 2 - 2)} ${f(top)}L${f(x0 + lw / 2 + 2)} ${f(top)}L${f(x0 + lw / 2 + 1)} ${f(knee)}L${f(x0 + lw / 2 + 9)} ${f(bot)}L${f(x0 - lw / 2 - 9)} ${f(bot)}L${f(x0 - lw / 2 - 1)} ${f(knee)}Z" fill="${bottom}" ${line}/>`; }
    }
    if (p.bottomStyle === 'shorts' && p.topStyle !== 'dress') {
      for (const s of [-1, 1]) o += `<rect x="${f(cx + s * lx - lw / 2 - 3)}" y="${f(legTop - 6)}" width="${f(lw + 6)}" height="${f(S.leg * 0.38)}" rx="6" fill="${bottom}" ${line}/>`;
    }
  }

  // ---- body ----
  const bw = S.bw, bh = S.bh, bx = cx - bw / 2;
  const ts = st === 'baby' ? 'onesie' : (p.topStyle || 'tee');
  // arms (behind the body)
  const armY = bodyTop + 10, armL = Math.max(30, bh * 0.72);
  if (st !== 'baby') for (const s of [-1, 1]) {
    const sleeve = ts === 'sparkle' || ts === 'vest' ? skin : ts === 'nytee' || ts === 'denim' ? (ts === 'denim' ? top : top) : top;
    o += `<path d="M${f(cx + s * bw * 0.42)} ${f(armY)}Q${f(cx + s * (bw * 0.72))} ${f(armY + armL * 0.5)} ${f(cx + s * bw * 0.64)} ${f(armY + armL)}" fill="none" stroke="#3a2442" stroke-width="${f(bw * 0.24 + 2.6)}" stroke-linecap="round"/>`;
    o += `<path d="M${f(cx + s * bw * 0.42)} ${f(armY)}Q${f(cx + s * (bw * 0.72))} ${f(armY + armL * 0.5)} ${f(cx + s * bw * 0.64)} ${f(armY + armL)}" fill="none" stroke="${sleeve}" stroke-width="${f(bw * 0.24)}" stroke-linecap="round"/>`;
    o += `<circle cx="${f(cx + s * bw * 0.64)}" cy="${f(armY + armL + 2)}" r="${f(bw * 0.12)}" fill="${skin}" ${line}/>`;
  }
  if (ts === 'onesie') {
    o += `<path d="M${f(bx)} ${f(bodyTop + 14)}Q${f(bx)} ${f(bodyTop)} ${f(bx + 16)} ${f(bodyTop)}L${f(bx + bw - 16)} ${f(bodyTop)}Q${f(bx + bw)} ${f(bodyTop)} ${f(bx + bw)} ${f(bodyTop + 14)}L${f(bx + bw + 4)} ${f(G - 10)}Q${f(cx)} ${G + 4} ${f(bx - 4)} ${f(G - 10)}Z" fill="${top}" ${line}/>`;
    for (const s of [-1, 1]) o += `<ellipse cx="${f(cx + s * bw * 0.42)}" cy="${G - 4}" rx="11" ry="8" fill="${top}" ${line}/>`;
    for (const s of [-1, 1]) o += `<path d="M${f(cx + s * bw * 0.45)} ${f(bodyTop + 10)}Q${f(cx + s * bw * 0.75)} ${f(bodyTop + 26)} ${f(cx + s * bw * 0.55)} ${f(bodyTop + 38)}" fill="none" stroke="#3a2442" stroke-width="15" stroke-linecap="round"/><path d="M${f(cx + s * bw * 0.45)} ${f(bodyTop + 10)}Q${f(cx + s * bw * 0.75)} ${f(bodyTop + 26)} ${f(cx + s * bw * 0.55)} ${f(bodyTop + 38)}" fill="none" stroke="${top}" stroke-width="10" stroke-linecap="round"/><circle cx="${f(cx + s * bw * 0.55)}" cy="${f(bodyTop + 40)}" r="7" fill="${skin}" ${line}/>`;
    o += `<path d="M${f(cx - 8)} ${f(bodyTop + 22)}a8 8 0 0 0 16 0" fill="none" stroke="${dark(top, 0.3)}" stroke-width="2"/>`;
  } else if (ts === 'dress') {
    const hem = st === 'toddler' ? G - 14 : legTop + S.leg * 0.45;
    o += `<path d="M${f(bx + 6)} ${f(bodyTop + 4)}Q${f(cx)} ${f(bodyTop - 4)} ${f(bx + bw - 6)} ${f(bodyTop + 4)}L${f(bx + bw - 4)} ${f(bodyTop + bh * 0.5)}L${f(bx + bw + bw * 0.32)} ${f(hem)}Q${f(cx)} ${f(hem + 10)} ${f(bx - bw * 0.32)} ${f(hem)}L${f(bx + 4)} ${f(bodyTop + bh * 0.5)}Z" fill="${top}" ${line}/>`;
    o += `<path d="M${f(bx + 4)} ${f(bodyTop + bh * 0.5)}L${f(bx + bw - 4)} ${f(bodyTop + bh * 0.5)}" stroke="${dark(top, 0.25)}" stroke-width="4"/>`;
  } else {
    // skirt under the top
    if (p.bottomStyle === 'skirt' && S.leg) o += `<path d="M${f(bx + 2)} ${f(legTop - 10)}L${f(bx + bw - 2)} ${f(legTop - 10)}L${f(bx + bw + 12)} ${f(legTop + S.leg * 0.35)}Q${f(cx)} ${f(legTop + S.leg * 0.42)} ${f(bx - 12)} ${f(legTop + S.leg * 0.35)}Z" fill="${bottom}" ${line}/>`;
    if (ts === 'crop') {
      // a crop top: tummy showing above the bottoms
      o += `<rect x="${f(bx + 2)}" y="${f(bodyTop + bh * 0.4)}" width="${f(bw - 4)}" height="${f(bh * 0.6)}" rx="${f(bw * 0.3)}" fill="${skin}" ${line}/>`;
      o += `<rect x="${f(bx)}" y="${f(bodyTop)}" width="${f(bw)}" height="${f(bh * 0.62)}" rx="${f(bw * 0.25)}" fill="${top}" ${line}/>`;
    } else if (ts === 'denim') {
      // denim jacket open over a white top
      o += `<rect x="${f(bx)}" y="${f(bodyTop)}" width="${f(bw)}" height="${f(bh)}" rx="${f(bw * 0.3)}" fill="${top}" ${line}/>`;
      o += `<rect x="${f(cx - bw * 0.16)}" y="${f(bodyTop + 2)}" width="${f(bw * 0.32)}" height="${f(bh - 4)}" fill="#fff" ${line}/>`;
      o += [-1, 1].map(s => `<path d="M${f(cx + s * bw * 0.16)} ${f(bodyTop + 2)}L${f(cx + s * bw * 0.34)} ${f(bodyTop + 16)}L${f(cx + s * bw * 0.16)} ${f(bodyTop + 22)}" fill="${dark(top, 0.15)}" ${line}/><rect x="${f(cx + s * bw * 0.3 - 6)}" y="${f(bodyTop + bh * 0.42)}" width="12" height="9" rx="2" fill="none" stroke="${dark(top, 0.35)}" stroke-width="1.6"/>`).join('');
    } else o += `<rect x="${f(bx)}" y="${f(bodyTop)}" width="${f(bw)}" height="${f(bh)}" rx="${f(bw * 0.3)}" fill="${top}" ${line}/>`;
    if (ts === 'vest') o += `<path d="M${f(bx + 4)} ${f(bodyTop + 2)}Q${f(cx)} ${f(bodyTop + 16)} ${f(bx + bw - 4)} ${f(bodyTop + 2)}" fill="${skin}" ${line}/>`;
    if (ts === 'nytee') o += `<text x="${cx}" y="${f(bodyTop + bh * 0.58)}" font-family="system-ui,sans-serif" font-weight="900" font-size="${f(bw * 0.36)}" text-anchor="middle" fill="#fff" stroke="#3a2442" stroke-width="1">NY</text>`;
    if (ts === 'chunky') for (let x = bx + 10; x < bx + bw - 6; x += 12) o += `<path d="M${f(x)} ${f(bodyTop + 8)}q4 6 0 12q-4 6 0 12q4 6 0 12" fill="none" stroke="${dark(top, 0.2)}" stroke-width="2.4"/>`;
    if (ts === 'jumper') for (let y = bodyTop + 16; y < bodyTop + bh - 8; y += 16) o += `<rect x="${f(bx + 2)}" y="${f(y)}" width="${f(bw - 4)}" height="6" fill="#fff" opacity=".75"/>`;
    if (ts === 'hoodie') o += `<path d="M${f(cx - bw * 0.25)} ${f(bodyTop + bh * 0.55)}h${f(bw * 0.5)}v${f(bh * 0.25)}h${f(-bw * 0.5)}Z" fill="${dark(top, 0.15)}" ${line}/><path d="M${f(cx - 6)} ${f(bodyTop + 2)}l0 14M${f(cx + 6)} ${f(bodyTop + 2)}l0 14" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/>`;
    if (ts === 'cardigan') o += `<path d="M${cx} ${f(bodyTop + 2)}L${cx} ${f(bodyTop + bh - 2)}" stroke="#3a2442" stroke-width="2.4"/>` + [0.3, 0.55, 0.8].map(t => `<circle cx="${cx + 7}" cy="${f(bodyTop + bh * t)}" r="3" fill="#fff" stroke="#3a2442" stroke-width="1.5"/>`).join('');
    if (ts === 'sparkle') for (let i = 0; i < 9; i++) o += `<circle cx="${f(bx + 8 + ((i * 37) % (bw - 16)))}" cy="${f(bodyTop + 10 + ((i * 23) % (bh - 20)))}" r="2.2" fill="#fff"/>`;
  }

  // ---- head ----
  o += back.length ? '' : '';
  const head = `<ellipse cx="${cx}" cy="${f(hy)}" rx="${f(hr)}" ry="${f(hr * 0.95)}" fill="${skin}" ${line}/>` +
    [-1, 1].map(s => `<ellipse cx="${f(cx + s * hr)}" cy="${f(hy + 4)}" rx="6" ry="8" fill="${skin}" ${line}/>`).join('');
  // face
  const ey = hy + hr * 0.12, ex = hr * 0.38;
  let face = '';
  if (mood === 'sleepy') face += [-1, 1].map(s => `<path d="M${f(cx + s * ex - 6)} ${f(ey)}q6 5 12 0" fill="none" stroke="#2a1f2d" stroke-width="2.8" stroke-linecap="round"/>`).join('');
  else face += [-1, 1].map(s => `<ellipse cx="${f(cx + s * ex)}" cy="${f(ey)}" rx="${f(hr * 0.13)}" ry="${f(hr * 0.16)}" fill="#2a1f2d"/><circle cx="${f(cx + s * ex - 1.8)}" cy="${f(ey - 2.5)}" r="2" fill="#fff"/>`).join('');
  if (mood === 'grumpy') face += [-1, 1].map(s => `<path d="M${f(cx + s * ex - 7)} ${f(ey - 11 + (s > 0 ? 3 : 0))}L${f(cx + s * ex + 7)} ${f(ey - 11 + (s < 0 ? 3 : 0))}" stroke="#2a1f2d" stroke-width="2.6" stroke-linecap="round"/>`).join('');
  face += [-1, 1].map(s => `<ellipse cx="${f(cx + s * hr * 0.6)}" cy="${f(ey + 10)}" rx="7" ry="4" fill="#ff7fa8" opacity=".45"/>`).join('');
  const my = ey + hr * 0.38;
  if (mood === 'happy') face += `<path d="M${cx - 8} ${f(my)}Q${cx} ${f(my + 9)} ${cx + 8} ${f(my)}" fill="#7a2f45" ${line}/>`;
  else if (mood === 'grumpy') face += `<path d="M${cx - 7} ${f(my + 5)}Q${cx} ${f(my - 2)} ${cx + 7} ${f(my + 5)}" fill="none" ${line}/>`;
  else if (mood === 'sleepy') face += `<ellipse cx="${cx}" cy="${f(my + 2)}" rx="3.5" ry="4.5" fill="#7a2f45"/>`;
  else face += `<path d="M${cx - 6} ${f(my + 2)}L${cx + 6} ${f(my + 2)}" ${line}/>`;
  if (st === 'baby' && p.dummy) face += `<circle cx="${cx}" cy="${f(my + 3)}" r="7" fill="#9be7ff" ${line}/><circle cx="${cx}" cy="${f(my + 3)}" r="2.5" fill="#fff"/>`;
  if (st === 'elder' || st === 'forever') face += [-1, 1].map(s => `<path d="M${f(cx + s * (ex + 10))} ${f(ey - 2)}l${s * 5} -3M${f(cx + s * (ex + 10))} ${f(ey + 2)}l${s * 5} 1" stroke="${skinD}" stroke-width="1.6" stroke-linecap="round"/>`).join('');

  // ---- hair on top ----
  let front = '';
  const fringe = `<path d="M${f(cx - hr * 1.02)} ${f(hy + 2)}C${f(cx - hr * 1.05)} ${f(hy - hr * 1.25)} ${f(cx + hr * 1.05)} ${f(hy - hr * 1.25)} ${f(cx + hr * 1.02)} ${f(hy + 2)}Q${f(cx + hr * 0.6)} ${f(hy - hr * 0.5)} ${f(cx + hr * 0.1)} ${f(hy - hr * 0.42)}Q${f(cx - hr * 0.3)} ${f(hy - hr * 0.62)} ${f(cx - hr * 1.02)} ${f(hy + 2)}Z" ${hl}/>`;
  if (hs === 'tuft') front += `<path d="M${cx - 4} ${f(hy - hr * 0.9)}C${cx - 10} ${f(hy - hr * 1.4)} ${cx + 12} ${f(hy - hr * 1.5)} ${cx + 6} ${f(hy - hr * 1.05)}" fill="none" stroke="${hair}" stroke-width="5" stroke-linecap="round"/>`;
  else if (hs === 'spiky') front += `<path d="M${f(cx - hr * 1.02)} ${f(hy)}L${f(cx - hr * 0.9)} ${f(hy - hr * 1.2)}L${f(cx - hr * 0.5)} ${f(hy - hr * 0.8)}L${f(cx - hr * 0.2)} ${f(hy - hr * 1.4)}L${f(cx + hr * 0.15)} ${f(hy - hr * 0.85)}L${f(cx + hr * 0.5)} ${f(hy - hr * 1.35)}L${f(cx + hr * 0.75)} ${f(hy - hr * 0.8)}L${f(cx + hr * 1.05)} ${f(hy - hr * 1.05)}L${f(cx + hr * 1.02)} ${f(hy)}Q${f(cx)} ${f(hy - hr * 0.55)} ${f(cx - hr * 1.02)} ${f(hy)}Z" ${hl}/>`;
  else if (hs === 'curly' || hs === 'afro') {
    const n = 9; for (let i = 0; i < n; i++) { const a = Math.PI + (i / (n - 1)) * Math.PI; front += `<circle cx="${f(cx + Math.cos(a) * hr * 0.95)}" cy="${f(hy - hr * 0.1 + Math.sin(a) * hr * 0.95)}" r="${f(hr * 0.3)}" fill="${hair}"/>`; }
    if (hs === 'afro') front += `<circle cx="${cx}" cy="${f(hy - hr * 1.35)}" r="${f(hr * 0.6)}" ${hl}/>`;
  } else if (hs === 'short' && p.boy) front += `<path d="M${f(cx - hr * 1.02)} ${f(hy - 2)}C${f(cx - hr * 1.05)} ${f(hy - hr * 1.3)} ${f(cx + hr * 1.05)} ${f(hy - hr * 1.3)} ${f(cx + hr * 1.02)} ${f(hy - 2)}Q${f(cx + hr * 0.4)} ${f(hy - hr * 0.75)} ${f(cx - hr * 1.02)} ${f(hy - 2)}Z" ${hl}/>`;
  else front += fringe;

  // ---- extras ----
  let ex2 = '';
  const ac = p.extraColour || '#ff4f8b';
  switch (p.extra) {
    case 'bow': ex2 = `<g transform="translate(${f(cx + hr * 0.6)} ${f(hy - hr * 0.85)}) rotate(20)"><path d="M0 0L-14 -9L-14 9ZM0 0L14 -9L14 9Z" fill="${ac}" ${line}/><circle r="4" fill="${ac}" ${line}/></g>`; break;
    case 'glasses': ex2 = [-1, 1].map(s => `<circle cx="${f(cx + s * ex)}" cy="${f(ey)}" r="${f(hr * 0.25)}" fill="#fff" fill-opacity=".2" stroke="#3a2442" stroke-width="2.6"/>`).join('') + `<path d="M${f(cx - ex + hr * 0.25)} ${f(ey)}L${f(cx + ex - hr * 0.25)} ${f(ey)}" stroke="#3a2442" stroke-width="2.6"/>`; break;
    case 'cap': ex2 = `<path d="M${f(cx - hr * 1.02)} ${f(hy - hr * 0.2)}C${f(cx - hr)} ${f(hy - hr * 1.35)} ${f(cx + hr)} ${f(hy - hr * 1.35)} ${f(cx + hr * 1.02)} ${f(hy - hr * 0.2)}Z" fill="${ac}" ${line}/><path d="M${f(cx + hr * 0.4)} ${f(hy - hr * 0.25)}Q${f(cx + hr * 1.4)} ${f(hy - hr * 0.3)} ${f(cx + hr * 1.6)} ${f(hy - hr * 0.05)}L${f(cx + hr * 0.6)} ${f(hy - hr * 0.05)}Z" fill="${dark(ac, 0.2)}" ${line}/>`; break;
    case 'headband': ex2 = `<path d="M${f(cx - hr * 0.98)} ${f(hy - hr * 0.3)}Q${cx} ${f(hy - hr * 1.35)} ${f(cx + hr * 0.98)} ${f(hy - hr * 0.3)}" fill="none" stroke="#3a2442" stroke-width="9" stroke-linecap="round"/><path d="M${f(cx - hr * 0.98)} ${f(hy - hr * 0.3)}Q${cx} ${f(hy - hr * 1.35)} ${f(cx + hr * 0.98)} ${f(hy - hr * 0.3)}" fill="none" stroke="${ac}" stroke-width="5" stroke-linecap="round"/>`; break;
    case 'crown': ex2 = `<path d="M${f(cx - hr * 0.6)} ${f(hy - hr * 0.85)}L${f(cx - hr * 0.7)} ${f(hy - hr * 1.5)}L${f(cx - hr * 0.3)} ${f(hy - hr * 1.15)}L${cx} ${f(hy - hr * 1.6)}L${f(cx + hr * 0.3)} ${f(hy - hr * 1.15)}L${f(cx + hr * 0.7)} ${f(hy - hr * 1.5)}L${f(cx + hr * 0.6)} ${f(hy - hr * 0.85)}Z" fill="#ffd54f" stroke="#c98f12" stroke-width="2.4" stroke-linejoin="round"/>`; break;
    case 'flower': { const fx = cx - hr * 0.7, fy = hy - hr * 0.75; ex2 = [0, 1, 2, 3, 4].map(i => { const a = i / 5 * Math.PI * 2; return `<circle cx="${f(fx + Math.cos(a) * 6)}" cy="${f(fy + Math.sin(a) * 6)}" r="5.5" fill="${ac}" stroke="#3a2442" stroke-width="1.5"/>`; }).join('') + `<circle cx="${f(fx)}" cy="${f(fy)}" r="4" fill="#ffd54f"/>`; break; }
    case 'earmuffs': ex2 = `<path d="M${f(cx - hr)} ${f(hy)}Q${cx} ${f(hy - hr * 1.7)} ${f(cx + hr)} ${f(hy)}" fill="none" stroke="#3a2442" stroke-width="5"/>` + [-1, 1].map(s => `<circle cx="${f(cx + s * hr)}" cy="${f(hy + 2)}" r="11" fill="${ac}" ${line}/>`).join(''); break;
    case 'santa': ex2 = `<path d="M${f(cx - hr * 1.05)} ${f(hy - hr * 0.5)}C${f(cx - hr * 0.8)} ${f(hy - hr * 1.6)} ${f(cx + hr * 0.6)} ${f(hy - hr * 1.9)} ${f(cx + hr * 1.5)} ${f(hy - hr * 0.9)}L${f(cx + hr * 1.05)} ${f(hy - hr * 0.5)}Z" fill="#e0384f" ${line}/><rect x="${f(cx - hr * 1.15)}" y="${f(hy - hr * 0.62)}" width="${f(hr * 2.3)}" height="12" rx="6" fill="#fff" ${line}/><circle cx="${f(cx + hr * 1.5)}" cy="${f(hy - hr * 0.85)}" r="7" fill="#fff" ${line}/>`; break;
  }
  // walking stick when very old
  let stick = '';
  if ((st === 'elder' && p.age >= 85) || st === 'forever') stick = `<path d="M${f(cx + bw * 0.66)} ${f(armY + armL)}L${f(cx + bw * 0.72)} ${G}M${f(cx + bw * 0.66)} ${f(armY + armL)}q-2 -14 -14 -10" fill="none" stroke="#7a4f36" stroke-width="5" stroke-linecap="round"/>`;

  const label = opts.cls ? `class="${opts.cls}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 300" ${label} aria-hidden="true"><ellipse cx="100" cy="293" rx="${f(S.bw * 0.75)}" ry="6" fill="#3a1d4a" opacity=".12"/>${back}${o}${head}${face}${front}${ex2}${stick}</svg>`;
}

root.People = { draw, stageOf, STAGES, SKINS, HAIRS, CLOTHES, HAIR_STYLES, TOPS, BOTTOMS, EXTRAS };
})(typeof window !== 'undefined' ? window : globalThis);
