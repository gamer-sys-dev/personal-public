// Draws squishes as SVG text. No images and no network: everything is shapes.
(function (root) {
'use strict';

const f = n => Math.round(n * 10) / 10;
const TAU = Math.PI * 2;

// at = how many squishes she has made before this unlocks
const COLOURS = [
  ['pink', 'Candy pink', '#f9a8c9', 0], ['hotpink', 'Hot pink', '#f06292', 0],
  ['peach', 'Peach', '#ffc3a0', 0], ['lemon', 'Lemon', '#fff0a0', 0],
  ['mint', 'Mint', '#a8e6cf', 0], ['sky', 'Sky', '#a7d8f5', 0],
  ['lilac', 'Lilac', '#cdb8f4', 0], ['purple', 'Grape', '#9b7ede', 0],
  ['cream', 'Cream', '#fff4df', 0], ['white', 'Snow', '#fbfafc', 0],
  ['grey', 'Cloud', '#c9c8d3', 0], ['brown', 'Caramel', '#d4a27f', 0],
  ['red', 'Berry red', '#e85a6a', 1], ['green', 'Holly', '#5fbf86', 1],
  ['choc', 'Chocolate', '#8b5e45', 2], ['black', 'Liquorice', '#3b3640', 3],
  ['teal', 'Lagoon', '#4fc3c3', 4], ['orange', 'Tangerine', '#ffad60', 6],
  ['blue', 'Ocean', '#5b8def', 7], ['navy', 'Midnight', '#3c4a8c', 7],
  ['rainbow', 'Rainbow', 'rainbow', 8], ['galaxy', 'Galaxy', 'galaxy', 15],
  ['gold', 'Gold', 'gold', 20]
].map(([id, name, hex, at]) => ({ id, name, hex, at }));

const SPECIAL = {
  rainbow: { base: '#e9b3d6', line: '#9a6a9c', stops: ['#ff9bb8', '#ffc97a', '#fff08a', '#a6e8a6', '#94d0f6', '#c7aaf4'] },
  galaxy: { base: '#4a3488', line: '#22183f', stops: ['#5d3fa6', '#3a2a7a', '#1f2a5c'] },
  gold: { base: '#eec05a', line: '#a8741c', stops: ['#fff3b0', '#f5c84e', '#d9982a'] }
};

const BODIES = [
  { id: 'round', name: 'Round', at: 0, cy: 122, rx: 74, ry: 64, n: 2.15, bias: 0.04 },
  { id: 'tall', name: 'Tall', at: 0, cy: 118, rx: 60, ry: 74, n: 2.1, bias: 0.08 },
  { id: 'wide', name: 'Wide', at: 2, cy: 132, rx: 88, ry: 52, n: 2.5, bias: 0 },
  { id: 'pear', name: 'Pear', at: 5, cy: 122, rx: 62, ry: 70, n: 2.1, bias: 0.3 },
  { id: 'cube', name: 'Cube', at: 12, cy: 124, rx: 70, ry: 62, n: 4, bias: 0 }
];
const EARS = [
  ['none', 'No ears', 0], ['cat', 'Cat', 0], ['bear', 'Bear', 0], ['antlers', 'Reindeer', 1],
  ['bunny', 'Bunny', 2], ['unicorn', 'Unicorn', 4], ['floppy', 'Big ears', 7],
  ['antennae', 'Antennae', 10], ['frills', 'Axolotl', 10], ['horns', 'Little horns', 15]
];
const PATTERNS = [
  ['none', 'Plain', 0], ['spots', 'Spots', 0], ['hearts', 'Hearts', 0], ['snow', 'Snowflakes', 1],
  ['stars', 'Stars', 3], ['glitter', 'Glitter', 4], ['stripes', 'Stripes', 6],
  ['confetti', 'Confetti', 8], ['ombre', 'Ombre', 12]
];
const EYES = [
  ['dot', 'Dots', 0], ['sparkle', 'Sparkly', 0], ['happy', 'Happy', 0], ['heart', 'Hearts', 2],
  ['lashes', 'Glam lashes', 3], ['wink', 'Wink', 5], ['star', 'Stars', 8], ['sleepy', 'Sleepy', 10]
];
const MOUTHS = [
  ['smile', 'Smile', 0], ['open', 'Happy', 0], ['o', 'Ooh', 0], ['cat', 'Kitty', 5],
  ['tongue', 'Cheeky', 7], ['fang', 'Fang', 10], ['gloss', 'Lip gloss', 12], ['grin', 'Big grin', 20]
];
const CHEEKS = [
  ['none', 'None', 0], ['blush', 'Blush', 0], ['freckles', 'Freckles', 4],
  ['hearts', 'Hearts', 6], ['sparkle', 'Sparkles', 12]
];
const EXTRAS = [
  ['none', 'Nothing', 0], ['bow', 'Bow', 0], ['flower', 'Flower', 0], ['santa', 'Santa hat', 1],
  ['crown', 'Crown', 3], ['starclip', 'Star clip', 3], ['glasses', 'Glasses', 5],
  ['headphones', 'Headphones', 6], ['tiara', 'Tiara', 7], ['party', 'Party hat', 8],
  ['shades', 'Sunglasses', 12], ['halo', 'Halo', 15]
];
const obj = a => a.map(([id, name, at]) => ({ id, name, at }));

const PARTS = {
  body: BODIES, ears: obj(EARS), color: COLOURS, pattern: obj(PATTERNS),
  eyes: obj(EYES), mouth: obj(MOUTHS), cheeks: obj(CHEEKS), extra: obj(EXTRAS)
};

const DEFAULT = {
  body: 'round', ears: 'cat', color: 'pink', belly: 'none', pattern: 'none', pcolor: 'white',
  eyes: 'sparkle', mouth: 'smile', cheeks: 'blush', extra: 'none', xcolor: 'hotpink'
};

// colour helpers
function rgb(hex) { const n = parseInt(hex.slice(1), 16); return [n >> 16, (n >> 8) & 255, n & 255]; }
function hex(c) { return '#' + c.map(v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join(''); }
function mix(a, b, t) { const x = rgb(a), y = rgb(b); return hex(x.map((v, i) => v + (y[i] - v) * t)); }
function colourOf(id) { const c = COLOURS.find(c => c.id === id) || COLOURS[0]; return c; }
function baseHex(id) { const c = colourOf(id); return SPECIAL[c.hex] ? SPECIAL[c.hex].base : c.hex; }
function lineHex(id) { const c = colourOf(id); return SPECIAL[c.hex] ? SPECIAL[c.hex].line : mix(c.hex, '#2a1633', 0.5); }

function rng(seed) {
  let h = 1779033703;
  for (const ch of String(seed)) { h = Math.imul(h ^ ch.charCodeAt(0), 3432918353); h = (h << 13) | (h >>> 19); }
  return function () {
    h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  };
}

function bodyOf(id) { return Object.assign({ cx: 100 }, BODIES.find(b => b.id === id) || BODIES[0]); }
function pointAt(b, t, inset) {
  const c = Math.cos(t), s = Math.sin(t), e = 2 / b.n;
  let x = b.rx * Math.sign(c) * Math.pow(Math.abs(c), e);
  const y = b.ry * Math.sign(s) * Math.pow(Math.abs(s), e);
  x *= 1 + b.bias * (y / b.ry);
  const k = inset ? 1 - inset / Math.hypot(x, y) : 1;
  return [b.cx + x * k, b.cy + y * k];
}
function bodyPath(b) {
  const p = [];
  for (let i = 0; i < 48; i++) p.push(pointAt(b, i / 48 * TAU));
  const n = p.length;
  let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 0; i < n; i++) {
    const p0 = p[(i - 1 + n) % n], p1 = p[i], p2 = p[(i + 1) % n], p3 = p[(i + 2) % n];
    d += `C${f(p1[0] + (p2[0] - p0[0]) / 6)} ${f(p1[1] + (p2[1] - p0[1]) / 6)} ${f(p2[0] - (p3[0] - p1[0]) / 6)} ${f(p2[1] - (p3[1] - p1[1]) / 6)} ${f(p2[0])} ${f(p2[1])}`;
  }
  return d + 'Z';
}
function heart(x, y, r) {
  return `M${f(x)} ${f(y + r * 0.9)}C${f(x - r * 1.6)} ${f(y - r * 0.1)} ${f(x - r * 0.7)} ${f(y - r * 1.25)} ${f(x)} ${f(y - r * 0.45)}C${f(x + r * 0.7)} ${f(y - r * 1.25)} ${f(x + r * 1.6)} ${f(y - r * 0.1)} ${f(x)} ${f(y + r * 0.9)}Z`;
}
function star(x, y, r, pts, inner, rot) {
  pts = pts || 5; inner = inner || 0.45; rot = rot || 0;
  let d = '';
  for (let i = 0; i < pts * 2; i++) {
    const a = rot - Math.PI / 2 + i * Math.PI / pts, rr = i % 2 ? r * inner : r;
    d += (i ? 'L' : 'M') + f(x + Math.cos(a) * rr) + ' ' + f(y + Math.sin(a) * rr);
  }
  return d + 'Z';
}
const at = (p, rot, s, inner) => `<g transform="translate(${f(p[0])} ${f(p[1])}) rotate(${f(rot)}) scale(${f(s * 100) / 100})">${inner}</g>`;
const deg = t => t * 180 / Math.PI + 90;

// ---------- ears ----------
function ears(sq, b, s, main, line, inner) {
  const st = `stroke="${line}" stroke-width="3" stroke-linejoin="round"`;
  const pair = (spread, inset, draw, tilt) => [-1, 1].map(side => {
    const t = -Math.PI / 2 + side * spread, p = pointAt(b, t, inset * s);
    return at(p, deg(t) * (tilt || 1), s, draw(side));
  }).join('');
  switch (sq.ears) {
    case 'cat': return pair(0.62, 8, () => `<path d="M-17 8L-2 -30Q0 -33 2 -30L17 8Z" fill="${main}" ${st}/><path d="M-9 4L0 -18L9 4Z" fill="${inner}"/>`);
    case 'bear': return pair(0.7, 6, () => `<circle cy="-8" r="16" fill="${main}" ${st}/><circle cy="-7" r="8.5" fill="${inner}"/>`);
    case 'bunny': return pair(0.36, 8, () => `<ellipse cy="-30" rx="12" ry="34" fill="${main}" ${st}/><ellipse cy="-28" rx="5.5" ry="24" fill="${inner}"/>`, 0.8);
    case 'floppy': return pair(0.95, 10, side => `<g transform="rotate(${-side * 8})"><path d="M-14 10C-22 -20 -10 -52 0 -58C10 -52 22 -20 14 10Z" fill="${main}" ${st}/><path d="M-7 4C-12 -18 -6 -40 0 -46C6 -40 12 -18 7 4Z" fill="${inner}"/></g>`);
    case 'antlers': return pair(0.5, 6, side => `<g fill="none" stroke="#7a4f36" stroke-width="6" stroke-linecap="round"><path d="M0 6C${-side * 2} -14 ${side * 6} -26 ${side * 2} -40"/><path d="M${side * 1} -14L${side * 14} -24"/><path d="M${side * 4} -28L${-side * 8} -38"/></g><g fill="none" stroke="#a8724f" stroke-width="2.5" stroke-linecap="round"><path d="M0 6C${-side * 2} -14 ${side * 6} -26 ${side * 2} -40"/></g>`);
    case 'antennae': return pair(0.32, 4, side => `<path d="M0 6Q${side * 8} -16 ${side * 2} -34" fill="none" stroke="${line}" stroke-width="3.5" stroke-linecap="round"/><circle cx="${side * 2}" cy="-38" r="7" fill="${baseHex(sq.xcolor)}" stroke="${lineHex(sq.xcolor)}" stroke-width="2.5"/><circle cx="${side * 2 - 2}" cy="-40" r="2" fill="#fff" opacity=".8"/>`);
    case 'frills': return [-1, 1].map(side => {
      const t = side < 0 ? Math.PI + 0.35 : -0.35, p = pointAt(b, t, 6 * s);
      return at(p, 0, s, [-30, 0, 30].map(a => `<g transform="rotate(${side * 90 + side * a - side * 20})"><path d="M0 0L0 -26" stroke="#ef7fae" stroke-width="9" stroke-linecap="round"/><path d="M0 -6L0 -24" stroke="#ffb3d1" stroke-width="3.5" stroke-linecap="round"/></g>`).join(''));
    }).join('');
    case 'horns': return pair(0.42, 6, () => `<path d="M-9 6Q-6 -18 4 -28Q2 -12 9 6Z" fill="#c2456a" stroke="#7d2340" stroke-width="2.5" stroke-linejoin="round"/>`);
    default: return '';
  }
}
function earsFront(sq, b, s) {
  if (sq.ears !== 'unicorn') return '';
  const p = pointAt(b, -Math.PI / 2, 10 * s);
  return at(p, 0, s, `<path d="M-10 6L0 -38L10 6Z" fill="#ffe08a" stroke="#d9a320" stroke-width="2.5" stroke-linejoin="round"/><path d="M-6 -6L6 -12M-4 -18L4 -23M-8 2L8 -3" stroke="#d9a320" stroke-width="2" stroke-linecap="round"/>`);
}

// ---------- pattern ----------
function pattern(sq, b, uid) {
  if (sq.pattern === 'none' && colourOf(sq.color).id !== 'galaxy') return '';
  const r = rng((sq.id || 'x') + sq.pattern), pc = baseHex(sq.pcolor), pl = lineHex(sq.pcolor);
  const x0 = b.cx - b.rx * 1.35, x1 = b.cx + b.rx * 1.35, y0 = b.cy - b.ry - 6, y1 = b.cy + b.ry + 6;
  const grid = (step, fn) => {
    let o = '', row = 0;
    for (let y = y0 + step / 2; y < y1; y += step, row++)
      for (let x = x0 + (row % 2 ? step / 2 : 0); x < x1; x += step)
        o += fn(x + (r() - 0.5) * step * 0.35, y + (r() - 0.5) * step * 0.35);
    return o;
  };
  let o = '';
  if (colourOf(sq.color).id === 'galaxy') {
    for (let i = 0; i < 26; i++) o += `<circle cx="${f(x0 + r() * (x1 - x0))}" cy="${f(y0 + r() * (y1 - y0))}" r="${f(0.6 + r() * 1.4)}" fill="#fff" opacity="${f(0.4 + r() * 0.6)}"/>`;
    o += `<path d="${star(b.cx + b.rx * 0.45, b.cy + b.ry * 0.45, 5, 4, 0.3)}" fill="#fff" opacity=".85"/>`;
  }
  switch (sq.pattern) {
    case 'spots': o += grid(30, (x, y) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(6 + r() * 4)}" fill="${pc}" opacity=".9"/>`); break;
    case 'hearts': o += grid(30, (x, y) => `<path d="${heart(x, y, 6 + r() * 2)}" fill="${pc}" opacity=".9"/>`); break;
    case 'stars': o += grid(30, (x, y) => `<path d="${star(x, y, 7 + r() * 2, 5, 0.45, r() * 0.6)}" fill="${pc}" opacity=".9"/>`); break;
    case 'snow': o += grid(32, (x, y) => {
      const rr = 6 + r() * 2;
      let d = ''; for (let i = 0; i < 3; i++) { const a = i * Math.PI / 3; d += `M${f(x - Math.cos(a) * rr)} ${f(y - Math.sin(a) * rr)}L${f(x + Math.cos(a) * rr)} ${f(y + Math.sin(a) * rr)}`; }
      return `<path d="${d}" stroke="${pc}" stroke-width="2.2" stroke-linecap="round" opacity=".95"/>`;
    }); break;
    case 'glitter':
      for (let i = 0; i < 90; i++) o += `<circle cx="${f(x0 + r() * (x1 - x0))}" cy="${f(y0 + r() * (y1 - y0))}" r="${f(0.8 + r() * 1.8)}" fill="${r() < 0.35 ? '#fff' : pc}" opacity="${f(0.55 + r() * 0.45)}"/>`;
      for (let i = 0; i < 6; i++) o += `<path d="${star(x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 4 + r() * 2, 4, 0.3)}" fill="#fff" opacity=".9"/>`;
      break;
    case 'stripes':
      for (let y = y0; y < y1; y += 22) o += `<rect x="${f(x0)}" y="${f(y)}" width="${f(x1 - x0)}" height="10" fill="${pc}" opacity=".85"/>`;
      break;
    case 'confetti': {
      const cols = ['#ff6f9f', '#ffd54f', '#6fd3a8', '#6fb6ff', '#b68cff', '#ffffff'];
      o += grid(20, (x, y) => `<rect x="${f(x - 4)}" y="${f(y - 1.8)}" width="8" height="3.6" rx="1.5" fill="${cols[Math.floor(r() * cols.length)]}" transform="rotate(${f(r() * 180)} ${f(x)} ${f(y)})"/>`);
      break;
    }
    case 'ombre':
      o += `<rect x="${f(x0)}" y="${f(y0)}" width="${f(x1 - x0)}" height="${f(y1 - y0)}" fill="url(#om${uid})"/>`;
      break;
  }
  return o;
}

// ---------- face ----------
function eye(x, y, s, style, side, INK) {
  const back = INK === '#fff' ? `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(11 * s)}" ry="${f(12.5 * s)}" fill="#fff"/>` : '';
  const IN = '#2a1f2d';
  const sparkle = () => back + `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(8.5 * s)}" ry="${f(10 * s)}" fill="${IN}"/><ellipse cx="${f(x)}" cy="${f(y + 4.5 * s)}" rx="${f(5.5 * s)}" ry="${f(4 * s)}" fill="#a98bf0" opacity=".75"/><circle cx="${f(x - 3 * s)}" cy="${f(y - 4 * s)}" r="${f(3.2 * s)}" fill="#fff"/><circle cx="${f(x + 3.2 * s)}" cy="${f(y + 3 * s)}" r="${f(1.5 * s)}" fill="#fff"/>`;
  const arc = (up) => `<path d="M${f(x - 7.5 * s)} ${f(y + (up ? 2 : -1) * s)}Q${f(x)} ${f(y + (up ? -8 : 7) * s)} ${f(x + 7.5 * s)} ${f(y + (up ? 2 : -1) * s)}" fill="none" stroke="${INK}" stroke-width="${f(3.2 * s)}" stroke-linecap="round"/>`;
  switch (style) {
    case 'dot': return back + `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(5.5 * s)}" ry="${f(6.5 * s)}" fill="${IN}"/><circle cx="${f(x - 1.8 * s)}" cy="${f(y - 2.3 * s)}" r="${f(1.9 * s)}" fill="#fff"/>`;
    case 'happy': return arc(true);
    case 'sleepy': return arc(false) + [-1, 0, 1].map(i => `<path d="M${f(x + i * 5 * s)} ${f(y + 4.5 * s)}l${f(i * 1.5 * s)} ${f(3.5 * s)}" stroke="${INK}" stroke-width="${f(1.8 * s)}" stroke-linecap="round"/>`).join('');
    case 'heart': return `<path d="${heart(x, y, 8.5 * s)}" fill="#ff4f86"/><circle cx="${f(x - 3.5 * s)}" cy="${f(y - 3 * s)}" r="${f(2 * s)}" fill="#fff" opacity=".85"/>`;
    case 'star': return `<path d="${star(x, y, 11 * s, 5, 0.48)}" fill="#ffcf3f" stroke="#d9971a" stroke-width="${f(1.6 * s)}" stroke-linejoin="round"/><circle cx="${f(x - 2.5 * s)}" cy="${f(y - 2 * s)}" r="${f(1.8 * s)}" fill="#fff"/>`;
    case 'lashes': return `<ellipse cx="${f(x + side * 1 * s)}" cy="${f(y - 4 * s)}" rx="${f(11 * s)}" ry="${f(9 * s)}" fill="#c78be6" opacity=".4"/>` + sparkle() +
      [0, 1, 2].map(i => { const a = -Math.PI / 2 + side * (0.55 + i * 0.38), cx = x + Math.cos(a) * 8.5 * s, cy = y + Math.sin(a) * 10 * s; return `<path d="M${f(cx)} ${f(cy)}l${f(Math.cos(a) * 5 * s)} ${f(Math.sin(a) * 5 * s)}" stroke="${INK}" stroke-width="${f(2.2 * s)}" stroke-linecap="round"/>`; }).join('');
    case 'wink': return side < 0 ? sparkle() : arc(true);
    default: return sparkle();
  }
}
function mouth(x, y, s, style, line, INK) {
  const dark = '#5a2a3e', st = `stroke="${INK}" stroke-width="${f(2.8 * s)}" stroke-linecap="round" stroke-linejoin="round"`;
  const smile = `<path d="M${f(x - 7 * s)} ${f(y)}Q${f(x)} ${f(y + 7 * s)} ${f(x + 7 * s)} ${f(y)}" fill="none" ${st}/>`;
  switch (style) {
    case 'open': return `<path d="M${f(x - 8 * s)} ${f(y - 1 * s)}Q${f(x)} ${f(y + 15 * s)} ${f(x + 8 * s)} ${f(y - 1 * s)}Z" fill="${dark}" ${st}/><ellipse cx="${f(x)}" cy="${f(y + 4.5 * s)}" rx="${f(4 * s)}" ry="${f(2.4 * s)}" fill="#ff8fb0"/>`;
    case 'o': return `<ellipse cx="${f(x)}" cy="${f(y + 2 * s)}" rx="${f(4 * s)}" ry="${f(5 * s)}" fill="${dark}" ${st}/>`;
    case 'cat': return `<path d="M${f(x - 8 * s)} ${f(y - 1 * s)}Q${f(x - 4 * s)} ${f(y + 6 * s)} ${f(x)} ${f(y)}Q${f(x + 4 * s)} ${f(y + 6 * s)} ${f(x + 8 * s)} ${f(y - 1 * s)}" fill="none" ${st}/>`;
    case 'tongue': return `<path d="M${f(x)} ${f(y + 3 * s)}q0 ${f(7 * s)} ${f(4 * s)} ${f(7 * s)}q${f(4 * s)} 0 ${f(4 * s)} ${f(-6.5 * s)}Z" fill="#ff7aa2" stroke="${INK}" stroke-width="${f(2 * s)}" stroke-linejoin="round"/>` + smile;
    case 'fang': return smile + `<path d="M${f(x + 1.5 * s)} ${f(y + 3.2 * s)}L${f(x + 3.5 * s)} ${f(y + 7.5 * s)}L${f(x + 5.5 * s)} ${f(y + 2.4 * s)}Z" fill="#fff" stroke="${INK}" stroke-width="${f(1.3 * s)}" stroke-linejoin="round"/>`;
    case 'gloss': return `<path d="M${f(x - 9 * s)} ${f(y)}Q${f(x - 4.5 * s)} ${f(y - 5.5 * s)} ${f(x)} ${f(y - 1.5 * s)}Q${f(x + 4.5 * s)} ${f(y - 5.5 * s)} ${f(x + 9 * s)} ${f(y)}Q${f(x)} ${f(y + 10 * s)} ${f(x - 9 * s)} ${f(y)}Z" fill="#ff4f8b" stroke="#b81f55" stroke-width="${f(1.4 * s)}"/><path d="M${f(x - 8 * s)} ${f(y)}Q${f(x)} ${f(y + 2 * s)} ${f(x + 8 * s)} ${f(y)}" fill="none" stroke="#b81f55" stroke-width="${f(1.3 * s)}"/><ellipse cx="${f(x + 3 * s)}" cy="${f(y + 3.5 * s)}" rx="${f(2.4 * s)}" ry="${f(1.2 * s)}" fill="#fff" opacity=".8"/>`;
    case 'grin': return `<path d="M${f(x - 11 * s)} ${f(y - 2 * s)}Q${f(x)} ${f(y + 16 * s)} ${f(x + 11 * s)} ${f(y - 2 * s)}Z" fill="${dark}" ${st}/><path d="M${f(x - 9.5 * s)} ${f(y - 1 * s)}Q${f(x)} ${f(y + 3.5 * s)} ${f(x + 9.5 * s)} ${f(y - 1 * s)}Z" fill="#fff"/>`;
    default: return smile;
  }
}
function cheeks(sq, b, s, cy, line) {
  const pts = [-1, 1].map(side => [b.cx + side * b.rx * 0.56, cy]);
  switch (sq.cheeks) {
    case 'blush': return pts.map(p => `<ellipse cx="${f(p[0])}" cy="${f(p[1])}" rx="${f(9 * s)}" ry="${f(5.5 * s)}" fill="#ff6f9f" opacity=".42"/>`).join('');
    case 'freckles': return pts.map(p => [[-4, -1], [0, 2], [4, -1]].map(d => `<circle cx="${f(p[0] + d[0] * s)}" cy="${f(p[1] + d[1] * s)}" r="${f(1.3 * s)}" fill="${line}" opacity=".7"/>`).join('')).join('');
    case 'hearts': return pts.map(p => `<path d="${heart(p[0], p[1], 5 * s)}" fill="#ff6f9f" opacity=".8"/>`).join('');
    case 'sparkle': return pts.map((p, i) => `<path d="${star(p[0] + (i ? 2 : -2) * s, p[1], 6 * s, 4, 0.3)}" fill="#fff6a8" stroke="#e8b23a" stroke-width="${f(1 * s)}"/><path d="${star(p[0] + (i ? -5 : 5) * s, p[1] + 5 * s, 3 * s, 4, 0.3)}" fill="#fff"/>`).join('');
    default: return '';
  }
}

// ---------- extras ----------
function extras(sq, b, s, eyeY, ex) {
  const xc = baseHex(sq.xcolor), xl = lineHex(sq.xcolor);
  const top = pointAt(b, -Math.PI / 2, 4 * s);
  const st = (c, w) => `stroke="${c}" stroke-width="${w || 2.5}" stroke-linejoin="round"`;
  switch (sq.extra) {
    case 'bow': { const t = -Math.PI / 2 - 0.62, p = pointAt(b, t, 2 * s);
      return at(p, deg(t) + 10, s, `<path d="M0 0C-6 -14 -24 -14 -22 0C-24 14 -6 14 0 0Z" fill="${xc}" ${st(xl)}/><path d="M0 0C6 -14 24 -14 22 0C24 14 6 14 0 0Z" fill="${xc}" ${st(xl)}/><circle r="5" fill="${xc}" ${st(xl)}/><path d="M-15 -5Q-11 -2 -15 3M15 -5Q11 -2 15 3" stroke="${xl}" stroke-width="1.6" fill="none" opacity=".6"/>`); }
    case 'flower': { const t = -Math.PI / 2 + 0.6, p = pointAt(b, t, 2 * s), pc = mix(xc, '#ffffff', 0.25);
      return at(p, 0, s, [0, 1, 2, 3, 4].map(i => { const a = i / 5 * TAU; return `<circle cx="${f(Math.cos(a) * 8)}" cy="${f(Math.sin(a) * 8)}" r="7" fill="${pc}" ${st(xl, 2)}/>`; }).join('') + `<circle r="5" fill="#ffd54f" stroke="#d9a320" stroke-width="2"/>`); }
    case 'starclip': { const t = -Math.PI / 2 + 0.62, p = pointAt(b, t, 2 * s);
      return at(p, 12, s, `<path d="${star(0, 0, 13, 5, 0.5)}" fill="#ffd54f" ${st('#d9a320')}/><circle cx="-3" cy="-3" r="2.5" fill="#fff" opacity=".8"/>`); }
    case 'crown': return at([top[0], top[1] + 6 * s], 0, s * 0.95, `<path d="M-26 0L-28 -28L-14 -13L0 -32L14 -13L28 -28L26 0Z" fill="#ffd54f" ${st('#c98f12')}/><rect x="-27" y="-6" width="54" height="8" rx="3" fill="#ffc22e" ${st('#c98f12', 2)}/><circle cy="-2" r="4" fill="#ff4f86"/><circle cx="-15" cy="-2" r="3" fill="#59b7ff"/><circle cx="15" cy="-2" r="3" fill="#59b7ff"/><circle cy="-32" r="3.5" fill="#fff6c2" ${st('#c98f12', 1.5)}/>`);
    case 'tiara': return at([top[0], top[1] + 8 * s], 0, s, `<path d="M-30 2Q0 -10 30 2" fill="none" stroke="#9ea3c4" stroke-width="5" stroke-linecap="round"/><path d="M-19 -3L-13 -19L-7 -5M7 -5L13 -19L19 -3M-7 -5L0 -30L7 -5" fill="#f3f4ff" ${st('#8d92b5', 2.2)}/><circle cy="-10" r="4" fill="${xc}" ${st(xl, 1.5)}/><circle cx="-12" cy="-8" r="2.6" fill="${xc}"/><circle cx="12" cy="-8" r="2.6" fill="${xc}"/>`);
    case 'santa': return at([top[0] - 2 * s, top[1] + 8 * s], 0, s, `<path d="M-30 2C-28 -26 -8 -44 18 -42C32 -40 42 -28 46 -10L38 -10C34 -22 26 -28 18 -28C24 -16 28 -6 30 2Z" fill="#e0384f" ${st('#9e1f33')}/><rect x="-35" y="-6" width="70" height="14" rx="7" fill="#fff" ${st('#d6d0dc', 2)}/><circle cx="43" cy="-8" r="8" fill="#fff" ${st('#d6d0dc', 2)}/>`);
    case 'party': return at([top[0] + 10 * s, top[1] + 6 * s], 14, s, `<path d="M-18 2L0 -46L18 2Z" fill="${xc}" ${st(xl)}/><path d="M-12 -14L8 -22M-15 -4L14 -14M-6 -30L4 -34" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".85"/><circle cy="-48" r="6.5" fill="#fff6a8" ${st('#e8b23a', 2)}/><path d="M-20 2Q0 8 20 2" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`);
    case 'halo': return `<ellipse cx="${f(b.cx)}" cy="${f(b.cy - b.ry - 14 * s)}" rx="${f(28 * s)}" ry="${f(7.5 * s)}" fill="none" stroke="#fff3a6" stroke-width="${f(9 * s)}" opacity=".5"/><ellipse cx="${f(b.cx)}" cy="${f(b.cy - b.ry - 14 * s)}" rx="${f(28 * s)}" ry="${f(7.5 * s)}" fill="none" stroke="#ffcf3f" stroke-width="${f(4.5 * s)}"/>`;
    case 'headphones': {
      const L = pointAt(b, Math.PI + 0.5, 0), R = pointAt(b, -0.5, 0), ty = b.cy - b.ry - 26 * s;
      const cup = (p, side) => at(p, side * 25, s, `<rect x="-9" y="-15" width="18" height="30" rx="8" fill="${xc}" ${st(xl)}/><rect x="-4" y="-9" width="8" height="18" rx="4" fill="${xl}" opacity=".5"/>`);
      return `<path d="M${f(L[0] + 3 * s)} ${f(L[1])}C${f(L[0] - 4 * s)} ${f(ty)} ${f(R[0] + 4 * s)} ${f(ty)} ${f(R[0] - 3 * s)} ${f(R[1])}" fill="none" stroke="${xl}" stroke-width="${f(9 * s)}" stroke-linecap="round"/><path d="M${f(L[0] + 3 * s)} ${f(L[1])}C${f(L[0] - 4 * s)} ${f(ty)} ${f(R[0] + 4 * s)} ${f(ty)} ${f(R[0] - 3 * s)} ${f(R[1])}" fill="none" stroke="${xc}" stroke-width="${f(5 * s)}" stroke-linecap="round"/>` + cup(L, -1) + cup(R, 1);
    }
    case 'glasses': return [-1, 1].map(side => `<circle cx="${f(b.cx + side * ex)}" cy="${f(eyeY)}" r="${f(13 * s)}" fill="#fff" fill-opacity=".22" stroke="${xc}" stroke-width="${f(3.4 * s)}"/>`).join('') + `<path d="M${f(b.cx - ex + 13 * s)} ${f(eyeY - 2 * s)}Q${f(b.cx)} ${f(eyeY - 7 * s)} ${f(b.cx + ex - 13 * s)} ${f(eyeY - 2 * s)}" fill="none" stroke="${xc}" stroke-width="${f(3 * s)}" stroke-linecap="round"/>`;
    case 'shades': return [-1, 1].map(side => { const x = b.cx + side * ex; return `<path d="M${f(x - 13 * s)} ${f(eyeY - 8 * s)}H${f(x + 13 * s)}Q${f(x + 13 * s)} ${f(eyeY + 11 * s)} ${f(x)} ${f(eyeY + 11 * s)}Q${f(x - 13 * s)} ${f(eyeY + 11 * s)} ${f(x - 13 * s)} ${f(eyeY - 8 * s)}Z" fill="#2a1f2d" stroke="${xc}" stroke-width="${f(2.5 * s)}" stroke-linejoin="round"/><path d="M${f(x - 7 * s)} ${f(eyeY - 3 * s)}l${f(6 * s)} ${f(6 * s)}" stroke="#fff" stroke-width="${f(2.2 * s)}" stroke-linecap="round" opacity=".6"/>`; }).join('') + `<path d="M${f(b.cx - ex + 13 * s)} ${f(eyeY - 6 * s)}H${f(b.cx + ex - 13 * s)}" stroke="${xc}" stroke-width="${f(3 * s)}"/>`;
    default: return '';
  }
}

// ---------- the whole squish ----------
let uidN = 0;
function draw(input, opts) {
  opts = opts || {};
  const sq = Object.assign({}, DEFAULT, input);
  const uid = 'q' + (++uidN);
  const b = bodyOf(sq.body), s = Math.min(b.rx, b.ry) / 66;
  const col = colourOf(sq.color), sp = SPECIAL[col.hex];
  const main = sp ? sp.base : col.hex, line = lineHex(sq.color);
  const fill = sp ? `url(#bf${uid})` : main;
  const belly = sq.belly && sq.belly !== 'none' ? baseHex(sq.belly) : null;
  const inner = belly || mix(main, '#ffb7cf', 0.55);
  const d = bodyPath(b);
  const lum = (c => (0.3 * c[0] + 0.59 * c[1] + 0.11 * c[2]) / 255)(rgb(main));
  const ink = lum < 0.42 && !belly ? '#fff' : '#2a1f2d';

  let defs = `<clipPath id="cl${uid}"><path d="${d}"/></clipPath>` +
    `<radialGradient id="hl${uid}" cx="35%" cy="25%" r="70%"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/><stop offset=".8" stop-color="#3a1d4a" stop-opacity="0"/><stop offset="1" stop-color="#3a1d4a" stop-opacity=".16"/></radialGradient>`;
  if (sp) defs += `<linearGradient id="bf${uid}" x1="0" y1="0" x2="${col.id === 'rainbow' ? 1 : 0.3}" y2="1">${sp.stops.map((c, i) => `<stop offset="${f(i / (sp.stops.length - 1))}" stop-color="${c}"/>`).join('')}</linearGradient>`;
  if (sq.pattern === 'ombre') defs += `<linearGradient id="om${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset=".15" stop-color="${baseHex(sq.pcolor)}" stop-opacity="0"/><stop offset="1" stop-color="${baseHex(sq.pcolor)}" stop-opacity=".95"/></linearGradient>`;

  const eyeY = b.cy - b.ry * 0.1, ex = Math.max(20, b.rx * 0.36), mouthY = b.cy + b.ry * 0.2;
  const bodyStroke = `stroke="${line}" stroke-width="3.2"`;

  let out = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-10 -30 220 240" ${opts.cls ? `class="${opts.cls}"` : ''} aria-hidden="true"><defs>${defs}</defs>`;
  out += `<ellipse cx="${b.cx}" cy="${f(b.cy + b.ry + 3)}" rx="${f(b.rx * 0.82)}" ry="7" fill="#5a2d6a" opacity=".14"/>`;
  out += `<g class="sq-body">`;
  out += ears(sq, b, s, main, line, inner);
  out += `<path d="${d}" fill="${fill}"/>`;
  out += `<g clip-path="url(#cl${uid})">${pattern(sq, b, uid)}`;
  if (belly) out += `<ellipse cx="${b.cx}" cy="${f(b.cy + b.ry * 0.52)}" rx="${f(b.rx * 0.58)}" ry="${f(b.ry * 0.5)}" fill="${belly}"/>`;
  out += `<path d="${d}" fill="url(#hl${uid})"/></g>`;
  out += `<path d="${d}" fill="none" ${bodyStroke}/>`;
  out += earsFront(sq, b, s);
  out += cheeks(sq, b, s, eyeY + 15 * s, line);
  out += eye(b.cx - ex, eyeY, s, sq.eyes, -1, ink) + eye(b.cx + ex, eyeY, s, sq.eyes, 1, ink);
  out += mouth(b.cx, mouthY, s, sq.mouth, line, ink);
  out += extras(sq, b, s, eyeY, ex);
  out += `</g></svg>`;
  return out;
}

root.RSGArt = { draw, PARTS, COLOURS, DEFAULT, SPECIAL, baseHex, colourOf };
})(typeof window !== 'undefined' ? window : globalThis);
