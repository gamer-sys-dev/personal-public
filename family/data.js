// The house plan, the town, the shops and everything you can buy. No DOM here.
(function (root) {
'use strict';

// ---------- the house: a side-on cut through five storeys ----------
const FH = 300;            // height of one storey in world units
const ROOF = 190;          // room above the top floor for the roof
const HX0 = 320, HX1 = 1720, LIFT0 = 960, LIFT1 = 1080, LIFTX = 1020;
const WW = 1780, WH = ROOF + 5 * FH + 130;
const floorY = f => ROOF + (5 - f) * FH;           // where feet stand on floor f (0 is the ground floor)
const ROOMS = [
  { id: 'kitchen', f: 0, x0: 320, x1: 640, kind: 'kitchen', name: 'Kitchen' },
  { id: 'dining', f: 0, x0: 640, x1: 960, kind: 'dining', name: 'Dining room' },
  { id: 'living', f: 0, x0: 1080, x1: 1720, kind: 'living', name: 'Living room' },
  { id: 'bath1', f: 1, x0: 320, x1: 540, kind: 'bath', name: 'Bathroom' },
  { id: 'bed1', f: 1, x0: 540, x1: 960, kind: 'bed', name: 'Bedroom 1' },
  { id: 'bed2', f: 1, x0: 1080, x1: 1400, kind: 'bed', name: 'Bedroom 2' },
  { id: 'play', f: 1, x0: 1400, x1: 1720, kind: 'play', name: 'Playroom' },
  { id: 'bed3', f: 2, x0: 320, x1: 640, kind: 'bed', name: 'Bedroom 3' },
  { id: 'bed4', f: 2, x0: 640, x1: 960, kind: 'bed', name: 'Bedroom 4' },
  { id: 'bath2', f: 2, x0: 1080, x1: 1300, kind: 'bath', name: 'Bathroom' },
  { id: 'bed5', f: 2, x0: 1300, x1: 1720, kind: 'bed', name: 'Bedroom 5' },
  { id: 'bed6', f: 3, x0: 320, x1: 640, kind: 'bed', name: 'Bedroom 6' },
  { id: 'bed7', f: 3, x0: 640, x1: 960, kind: 'bed', name: 'Bedroom 7' },
  { id: 'cinema', f: 3, x0: 1080, x1: 1720, kind: 'cinema', name: 'Cinema room' },
  { id: 'mum', f: 4, x0: 320, x1: 960, kind: 'mum', name: 'My room' },
  { id: 'ensuite', f: 4, x0: 1080, x1: 1400, kind: 'bath', name: 'My bathroom', big: true },
  { id: 'dressing', f: 4, x0: 1400, x1: 1720, kind: 'dressing', name: 'Dressing room' },
];
const KID_ROOMS = ['bed1', 'bed2', 'bed3', 'bed4', 'bed5', 'bed6', 'bed7'];
const WALLS = ['#ffe3ef', '#ffd1e3', '#f6d6ff', '#e2dcff', '#d6ebff', '#d4f5ee', '#e4f7d2', '#fff2c4', '#ffe0c8', '#ffffff', '#ffb6d3', '#c8b6ff', '#9fd8ff', '#a8e6c8'];
const DEFAULT_WALL = { kitchen: '#fff2c4', dining: '#ffe0c8', living: '#e2dcff', bath: '#d6ebff', bed: '#ffe3ef', play: '#e4f7d2', cinema: '#3d3566', mum: '#f6d6ff', dressing: '#ffd1e3' };
function roomAt(f, x) { return ROOMS.find(r => r.f === f && x >= r.x0 && x < r.x1) || null; }

// spots in a room, as world x
const spot = {
  bath: r => r.x0 + 30 + (r.x1 - r.x0) * 0.62,                 // feet end of the bath
  bed: (r, i, n) => r.kind === 'mum' ? r.x0 + 300 : r.x0 + 190 + i * Math.min(160, (r.x1 - r.x0 - 200) / Math.max(1, n - 1 || 1)),
  seat: (r, i) => r.kind === 'dining' ? r.x0 + 95 + (i % 4) * 46 : r.kind === 'kitchen' ? r.x0 + 200 + (i % 3) * 40 : r.x0 + 210 + (i % 5) * 52,
};

// ---------- the town: a grid of roads, seen from above ----------
const TOWN = { W: 1900, H: 1900, ROADS_X: [330, 950, 1570], ROADS_Y: [330, 950, 1570], RW: 46 };
// each place sits beside a road; park is where the car stops
const PLACES = [
  { id: 'home', name: 'Home', x: 150, y: 640, park: [330, 640], col: '#ff7fb0', roof: '#c2457a', icon: '\ud83c\udfe0' },
  { id: 'toys', name: 'Toy Superstore', x: 640, y: 1260, park: [640, 1570], col: '#ff5a5f', roof: '#1f6fd1', icon: '\ud83e\uddf8', w: 360 },
  { id: 'super', name: 'Supermarket', x: 640, y: 660, park: [640, 950], col: '#2f80ed', roof: '#1a4fa0', icon: '\ud83d\uded2', w: 360 },
  { id: 'burger', name: 'Burger Place', x: 1260, y: 1260, park: [1260, 1570], col: '#ffcd3c', roof: '#d93025', icon: '\ud83c\udf54' },
  { id: 'clothes', name: 'Clothes Shop', x: 1260, y: 660, park: [1260, 950], col: '#c56cf0', roof: '#7d3cb5', icon: '\ud83d\udc57' },
  { id: 'homeshop', name: 'Home Shop', x: 1260, y: 160, park: [1260, 330], col: '#5ccfa4', roof: '#2f8f6b', icon: '\ud83d\udecb\ufe0f' },
  { id: 'park', name: 'Park', x: 640, y: 160, park: [640, 330], col: '#7bd389', roof: '#3f9a50', icon: '\ud83c\udf33', green: 1 },
  { id: 'school', name: 'School', x: 1740, y: 640, park: [1570, 640], col: '#f2a65a', roof: '#a8582a', icon: '\ud83c\udfeb' },
  { id: 'hospital', name: 'Hospital', x: 1740, y: 1260, park: [1570, 1260], col: '#f4f6fb', roof: '#d93025', icon: '\ud83c\udfe5' },
  { id: 'bargain', name: 'Bargain Store', x: 1740, y: 160, park: [1570, 160], col: '#ffd23f', roof: '#e0392b', icon: '\ud83d\udecd\ufe0f' },
  { id: 'pizza', name: 'Pizza Place', x: 760, y: 1740, park: [950, 1740], col: '#ff5c5c', roof: '#2e7d32', icon: '\ud83c\udf55' },
  { id: 'sweets', name: 'Sweet Shop', x: 150, y: 160, park: [330, 160], col: '#ff8fc1', roof: '#c56cf0', icon: '\ud83c\udf6d' },
  { id: 'cafe', name: 'Caf\u00e9', x: 1740, y: 1740, park: [1570, 1740], col: '#f6e3c8', roof: '#8a5a3b', icon: '\u2615' },
  { id: 'pool', name: 'Swimming Pool', x: 150, y: 1260, park: [330, 1260], col: '#6fd3ff', roof: '#2a7fbf', icon: '\ud83c\udfca' },
];

// ---------- things to buy ----------
// draw functions return SVG in a 100 x 100 box, standing on y = 100
const S1 = 'stroke="#3a2442" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const ART = {
  teddy: c => `<circle cx="30" cy="30" r="11" fill="${c || '#b07a4a'}" ${S1}/><circle cx="70" cy="30" r="11" fill="${c || '#b07a4a'}" ${S1}/><ellipse cx="50" cy="75" rx="27" ry="25" fill="${c || '#b07a4a'}" ${S1}/><circle cx="50" cy="42" r="22" fill="${c || '#b07a4a'}" ${S1}/><ellipse cx="50" cy="50" rx="9" ry="7" fill="#f3d6b5"/><circle cx="42" cy="38" r="3" fill="#3a2442"/><circle cx="58" cy="38" r="3" fill="#3a2442"/><circle cx="50" cy="48" r="3" fill="#3a2442"/>`,
  doll: () => `<path d="M30 98 L38 60 H62 L70 98 Z" fill="#ff8fc1" ${S1}/><circle cx="50" cy="40" r="18" fill="#f6cba9" ${S1}/><path d="M32 38 Q34 16 50 18 Q66 16 68 38 Q70 60 62 66 L60 40 Q50 30 40 40 L38 66 Q30 60 32 38 Z" fill="#e9c46a" ${S1}/><circle cx="44" cy="42" r="2.5" fill="#3a2442"/><circle cx="56" cy="42" r="2.5" fill="#3a2442"/>`,
  robot: () => `<rect x="28" y="44" width="44" height="40" rx="6" fill="#9fb6c8" ${S1}/><rect x="34" y="16" width="32" height="26" rx="6" fill="#c7d6e2" ${S1}/><circle cx="43" cy="29" r="4" fill="#6fd3ff" ${S1}/><circle cx="57" cy="29" r="4" fill="#6fd3ff" ${S1}/><path d="M50 16V6" ${S1}/><circle cx="50" cy="6" r="4" fill="#ff5c5c"/><rect x="34" y="84" width="10" height="14" fill="#7c8f9e" ${S1}/><rect x="56" y="84" width="10" height="14" fill="#7c8f9e" ${S1}/><rect x="40" y="54" width="20" height="10" rx="3" fill="#ffd23f"/>`,
  ball: () => `<circle cx="50" cy="72" r="26" fill="#ff5c5c" ${S1}/><path d="M24 72 Q50 58 76 72" fill="none" stroke="#fff" stroke-width="7"/><path d="M50 46 Q40 72 50 98" fill="none" stroke="#ffd23f" stroke-width="6"/>`,
  train: () => `<rect x="10" y="60" width="44" height="28" rx="4" fill="#2f80ed" ${S1}/><rect x="40" y="40" width="22" height="22" fill="#ff5c5c" ${S1}/><rect x="56" y="64" width="34" height="24" rx="4" fill="#3ec4a0" ${S1}/><rect x="16" y="46" width="10" height="16" fill="#3a2442"/><circle cx="22" cy="92" r="7" fill="#3a2442"/><circle cx="44" cy="92" r="7" fill="#3a2442"/><circle cx="66" cy="92" r="7" fill="#3a2442"/><circle cx="84" cy="92" r="7" fill="#3a2442"/>`,
  unicorn: () => `<ellipse cx="50" cy="68" rx="30" ry="18" fill="#fff" ${S1}/><path d="M70 60 Q78 30 70 24 Q58 26 62 56 Z" fill="#fff" ${S1}/><path d="M70 24 L80 6 L74 26 Z" fill="#ffd23f" ${S1}/><path d="M62 26 Q50 30 56 50 Q46 40 48 26 Z" fill="#c56cf0"/><rect x="28" y="80" width="8" height="18" fill="#fff" ${S1}/><rect x="62" y="80" width="8" height="18" fill="#fff" ${S1}/><path d="M20 64 Q8 70 14 84" fill="none" stroke="#ff8fc1" stroke-width="7" stroke-linecap="round"/><circle cx="72" cy="36" r="2.5" fill="#3a2442"/>`,
  dollhouse: () => `<path d="M12 46 L50 12 L88 46 Z" fill="#ff8fc1" ${S1}/><rect x="18" y="46" width="64" height="52" fill="#fff3d6" ${S1}/><path d="M50 46V98M18 72H82" ${S1}/><rect x="26" y="52" width="16" height="14" fill="#9fd8ff"/><rect x="58" y="78" width="14" height="20" fill="#c56cf0"/>`,
  bike: () => `<circle cx="24" cy="76" r="18" fill="none" ${S1} stroke-width="5"/><circle cx="76" cy="76" r="18" fill="none" ${S1} stroke-width="5"/><path d="M24 76 L44 50 L70 50 L76 76 M44 50 L52 76 L70 50" fill="none" stroke="#ff5c5c" stroke-width="5" stroke-linejoin="round"/><path d="M40 44 H50 M66 40 L70 50" ${S1}/>`,
  scooter: () => `<path d="M20 88 H74 L80 30" fill="none" stroke="#3ec4a0" stroke-width="7" stroke-linecap="round"/><path d="M70 30 H90" ${S1} stroke-width="6"/><circle cx="22" cy="90" r="8" fill="#3a2442"/><circle cx="76" cy="90" r="8" fill="#3a2442"/>`,
  trampoline: () => `<ellipse cx="50" cy="62" rx="44" ry="12" fill="#2f80ed" ${S1}/><path d="M14 66 L18 98 M86 66 L82 98 M50 74 V98" ${S1} stroke-width="4"/><ellipse cx="50" cy="60" rx="34" ry="7" fill="#3a2442" opacity=".5"/>`,
  console: () => `<rect x="10" y="56" width="80" height="34" rx="16" fill="#3b3640" ${S1}/><circle cx="28" cy="73" r="7" fill="#6fd3ff"/><circle cx="72" cy="68" r="4" fill="#ff5c5c"/><circle cx="80" cy="76" r="4" fill="#ffd23f"/><rect x="40" y="68" width="20" height="8" rx="3" fill="#fff"/>`,
  bricks: () => `<rect x="12" y="72" width="34" height="24" fill="#ff5c5c" ${S1}/><rect x="46" y="72" width="34" height="24" fill="#2f80ed" ${S1}/><rect x="28" y="48" width="34" height="24" fill="#ffd23f" ${S1}/><rect x="56" y="48" width="22" height="24" fill="#3ec4a0" ${S1}/><circle cx="36" cy="46" r="4" fill="#ffd23f" ${S1}/><circle cx="52" cy="46" r="4" fill="#ffd23f" ${S1}/>`,
  kite: () => `<path d="M50 8 L78 40 L50 80 L22 40 Z" fill="#ff8fc1" ${S1}/><path d="M50 8V80M22 40H78" ${S1}/><path d="M50 80 Q40 88 52 92 Q62 96 50 100" fill="none" ${S1}/>`,
  rocking: () => `<path d="M10 90 Q50 104 90 90" fill="none" stroke="#8b5e45" stroke-width="7" stroke-linecap="round"/><ellipse cx="50" cy="58" rx="28" ry="14" fill="#f6e7c8" ${S1}/><path d="M72 52 Q86 30 76 22 Q64 24 66 50 Z" fill="#f6e7c8" ${S1}/><path d="M30 68 L24 90 M70 68 L76 90" ${S1} stroke-width="5"/><path d="M66 24 Q56 34 62 46" fill="none" stroke="#a8452a" stroke-width="6"/>`,
  slime: () => `<rect x="30" y="40" width="40" height="58" rx="8" fill="#7bd389" ${S1}/><rect x="28" y="30" width="44" height="14" rx="4" fill="#c56cf0" ${S1}/><path d="M36 60 Q50 50 64 60 Q60 80 50 76 Q40 82 36 60 Z" fill="#c2f5a0"/>`,
  kitchenset: () => `<rect x="14" y="36" width="72" height="62" rx="6" fill="#ffb3cf" ${S1}/><circle cx="34" cy="46" r="8" fill="#3a2442"/><circle cx="62" cy="46" r="8" fill="#3a2442"/><rect x="22" y="62" width="56" height="28" rx="4" fill="#fff" ${S1}/>`,
  piano: () => `<rect x="8" y="50" width="84" height="26" rx="4" fill="#fff" ${S1}/>${[0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="${17 + i * 10}" y="50" width="6" height="14" fill="#3a2442"/>`).join('')}<path d="M16 76 V98 M84 76 V98" ${S1} stroke-width="5"/>`,
  artset: () => `<rect x="14" y="56" width="72" height="40" rx="4" fill="#ffd23f" ${S1}/>${['#ff5c5c', '#2f80ed', '#3ec4a0', '#c56cf0', '#ff9f43'].map((c, i) => `<rect x="${22 + i * 12}" y="30" width="8" height="34" rx="2" fill="${c}" ${S1} stroke-width="2"/>`).join('')}`,
  puppy: () => `<ellipse cx="50" cy="74" rx="28" ry="20" fill="#f6e7c8" ${S1}/><circle cx="50" cy="46" r="20" fill="#f6e7c8" ${S1}/><ellipse cx="32" cy="44" rx="7" ry="14" fill="#8b5e45" ${S1}/><ellipse cx="68" cy="44" rx="7" ry="14" fill="#8b5e45" ${S1}/><circle cx="43" cy="44" r="3" fill="#3a2442"/><circle cx="57" cy="44" r="3" fill="#3a2442"/><ellipse cx="50" cy="54" rx="5" ry="4" fill="#3a2442"/>`,
  bunny: () => `<ellipse cx="40" cy="20" rx="7" ry="18" fill="#fff" ${S1}/><ellipse cx="60" cy="20" rx="7" ry="18" fill="#fff" ${S1}/><ellipse cx="50" cy="76" rx="24" ry="22" fill="#fff" ${S1}/><circle cx="50" cy="46" r="16" fill="#fff" ${S1}/><circle cx="44" cy="44" r="2.5" fill="#3a2442"/><circle cx="56" cy="44" r="2.5" fill="#3a2442"/><circle cx="50" cy="51" r="3" fill="#ff8fc1"/>`,
  castle: () => `<rect x="14" y="44" width="72" height="54" fill="#d6ebff" ${S1}/><rect x="8" y="30" width="20" height="68" fill="#c8b6ff" ${S1}/><rect x="72" y="30" width="20" height="68" fill="#c8b6ff" ${S1}/><path d="M8 30 L18 12 L28 30 M72 30 L82 12 L92 30" fill="#ff8fc1" ${S1}/><path d="M42 98 V72 Q50 62 58 72 V98" fill="#8b5e45" ${S1}/>`,
  // home shop
  plant: () => `<path d="M34 72 H66 L62 98 H38 Z" fill="#c9733e" ${S1}/><path d="M50 72 Q30 50 22 30 Q44 36 50 62 Q52 30 70 18 Q66 48 50 72 Z" fill="#3ec47a" ${S1}/>`,
  lamp: () => `<path d="M30 40 H70 L60 10 H40 Z" fill="#ffd23f" ${S1}/><path d="M50 40 V92" ${S1} stroke-width="5"/><rect x="34" y="90" width="32" height="8" rx="3" fill="#3a2442"/>`,
  rug: () => `<ellipse cx="50" cy="94" rx="48" ry="7" fill="#ff8fc1" ${S1}/><ellipse cx="50" cy="94" rx="32" ry="4" fill="#ffd1e3"/>`,
  fishtank: () => `<rect x="10" y="30" width="80" height="50" rx="4" fill="#9fd8ff" ${S1}/><path d="M30 54 l10 -6 v12 z M60 44 l-10 -5 v10 z" fill="#ff9f43"/><circle cx="70" cy="60" r="3" fill="#fff"/><rect x="14" y="80" width="72" height="18" fill="#8b5e45" ${S1}/>`,
  bookcase: () => `<rect x="14" y="10" width="72" height="88" fill="#a06a42" ${S1}/>${[0, 1, 2].map(r => [0, 1, 2, 3, 4].map(i => `<rect x="${20 + i * 12}" y="${16 + r * 28}" width="9" height="22" fill="${['#ff5c5c', '#2f80ed', '#3ec4a0', '#ffd23f', '#c56cf0'][(i + r) % 5]}"/>`).join('')).join('')}`,
  beanbag: () => `<path d="M14 98 Q8 56 50 50 Q92 56 86 98 Z" fill="#c56cf0" ${S1}/>`,
  lights: () => `<path d="M4 20 Q50 46 96 20" fill="none" ${S1} stroke-width="2"/>${[12, 26, 40, 54, 68, 82].map((x, i) => `<circle cx="${x}" cy="${26 + Math.sin(i) * 4 + (i > 1 && i < 4 ? 8 : 0)}" r="5" fill="${['#ffd23f', '#ff8fc1', '#6fd3ff'][i % 3]}"/>`).join('')}`,
  painting: () => `<rect x="14" y="14" width="72" height="56" fill="#fff" stroke="#c9a227" stroke-width="7"/><path d="M18 64 L40 36 L56 54 L66 44 L82 64 Z" fill="#3ec47a"/><circle cx="68" cy="28" r="7" fill="#ffd23f"/>`,
  grandpiano: () => `<path d="M8 50 H70 Q94 50 94 66 V74 H8 Z" fill="#2b2024" ${S1}/><rect x="8" y="58" width="44" height="8" fill="#fff"/><path d="M14 74 V98 M86 74 V98" ${S1} stroke-width="5"/>`,
  disco: () => `<path d="M50 0 V20" ${S1}/><circle cx="50" cy="36" r="17" fill="#c7d6e2" ${S1}/><path d="M36 30 H64 M34 40 H66 M44 20 V52 M56 20 V52" stroke="#fff" stroke-width="2"/>`,
  sofa2: () => `<rect x="8" y="50" width="84" height="34" rx="12" fill="#ff8fc1" ${S1}/><rect x="4" y="62" width="16" height="30" rx="6" fill="#ff6f9f" ${S1}/><rect x="80" y="62" width="16" height="30" rx="6" fill="#ff6f9f" ${S1}/>`,
  clock: () => `<circle cx="50" cy="40" r="26" fill="#fff" stroke="#c9733e" stroke-width="6"/><path d="M50 40 V24 M50 40 H62" ${S1}/>`,
  // groceries and food (shown in the shop only)
  shopping: () => `<path d="M20 40 H80 L74 96 H26 Z" fill="#7bd389" ${S1}/><path d="M34 40 Q34 18 50 18 Q66 18 66 40" fill="none" ${S1}/><circle cx="40" cy="36" r="9" fill="#ff5c5c"/><rect x="52" y="22" width="12" height="22" fill="#ffd23f" ${S1} stroke-width="2"/>`,
  milk: () => `<rect x="36" y="30" width="28" height="66" rx="10" fill="#fff" ${S1}/><rect x="40" y="16" width="20" height="16" rx="5" fill="#ff8fc1" ${S1}/><path d="M36 56 H64" stroke="#6fd3ff" stroke-width="4"/>`,
  bubbles: () => `<rect x="34" y="40" width="32" height="56" rx="8" fill="#c56cf0" ${S1}/><circle cx="40" cy="26" r="9" fill="#d6ebff" ${S1} stroke-width="2"/><circle cx="60" cy="18" r="7" fill="#d6ebff" ${S1} stroke-width="2"/><circle cx="62" cy="34" r="5" fill="#d6ebff" ${S1} stroke-width="2"/>`,
  cake: () => `<rect x="18" y="50" width="64" height="44" rx="6" fill="#ffc6d9" ${S1}/><path d="M18 62 Q26 70 34 62 T50 62 T66 62 T82 62" fill="#fff" ${S1}/>${[34, 50, 66].map(x => `<rect x="${x - 3}" y="32" width="6" height="18" fill="#6fb6ff" ${S1} stroke-width="2"/><path d="M${x} 20 q5 6 0 12 q-5 -6 0 -12z" fill="#ffb300"/>`).join('')}`,
  lolly: () => `<rect x="34" y="20" width="32" height="50" rx="14" fill="#ff5c5c" ${S1}/><rect x="34" y="20" width="32" height="18" rx="10" fill="#ffd23f"/><path d="M50 70 V96" stroke="#c9a46b" stroke-width="7" stroke-linecap="round"/>`,
  fruit: () => `<ellipse cx="50" cy="84" rx="38" ry="14" fill="#c9733e" ${S1}/><circle cx="34" cy="68" r="12" fill="#ff5c5c" ${S1}/><circle cx="56" cy="64" r="13" fill="#ff9f43" ${S1}/><circle cx="72" cy="72" r="10" fill="#7bd389" ${S1}/>`,
  // burger place
  kidsmeal: () => `<path d="M20 44 H80 L74 98 H26 Z" fill="#d93025" ${S1}/><path d="M30 44 Q30 22 50 22 Q70 22 70 44" fill="none" stroke="#ffcd3c" stroke-width="7"/><path d="M38 64 Q50 78 62 64" fill="none" stroke="#ffcd3c" stroke-width="6" stroke-linecap="round"/>`,
  burger: () => `<path d="M16 54 Q16 24 50 24 Q84 24 84 54 Z" fill="#e8a24c" ${S1}/><rect x="14" y="54" width="72" height="10" fill="#7bd389" ${S1}/><rect x="16" y="64" width="68" height="12" rx="4" fill="#7a3f22" ${S1}/><path d="M16 76 H84 Q84 94 50 94 Q16 94 16 76 Z" fill="#e8a24c" ${S1}/>`,
  shake: () => `<path d="M30 30 H70 L64 96 H36 Z" fill="#ff8fc1" ${S1}/><path d="M28 30 Q50 14 72 30 Z" fill="#fff" ${S1}/><path d="M56 22 L66 2" stroke="#ff5c5c" stroke-width="5" stroke-linecap="round"/>`,
  icecream: () => `<path d="M34 50 L50 96 L66 50 Z" fill="#e8a24c" ${S1}/><circle cx="50" cy="40" r="18" fill="#ffd1e3" ${S1}/><circle cx="50" cy="20" r="6" fill="#ff5c5c"/>`,
  fries: () => `<path d="M26 44 H74 L68 96 H32 Z" fill="#d93025" ${S1}/>${[32, 40, 48, 56, 64].map((x, i) => `<rect x="${x}" y="${18 + (i % 2) * 8}" width="6" height="30" fill="#ffcd3c" ${S1} stroke-width="2"/>`).join('')}`,
  // clothes (a hanger with the shape)
  squishcat: () => `<ellipse cx="50" cy="66" rx="34" ry="30" fill="#ffd1e3" ${S1}/><path d="M24 48 L28 22 L42 40 Z M76 48 L72 22 L58 40 Z" fill="#ffd1e3" ${S1}/><circle cx="40" cy="62" r="4" fill="#3a2442"/><circle cx="60" cy="62" r="4" fill="#3a2442"/><path d="M45 72 q5 5 10 0" fill="none" ${S1}/><ellipse cx="32" cy="74" rx="6" ry="3" fill="#ff8fc1"/><ellipse cx="68" cy="74" rx="6" ry="3" fill="#ff8fc1"/>`,
  squishdonut: () => `<ellipse cx="50" cy="66" rx="38" ry="28" fill="#e8a24c" ${S1}/><path d="M16 62 Q20 36 50 36 Q80 36 84 62 Q76 54 66 60 Q56 52 46 60 Q34 52 24 60 Z" fill="#ff8fc1" ${S1}/><ellipse cx="50" cy="62" rx="10" ry="6" fill="#fff6e8" ${S1}/>${[[30, 50, '#6fd3ff'], [64, 46, '#ffd23f'], [42, 44, '#7bd389'], [72, 56, '#fff']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="7" height="3" rx="1.5" fill="${c}" transform="rotate(30 ${x} ${y})"/>`).join('')}`,
  squishberry: () => `<path d="M50 96 Q16 80 18 50 Q22 30 50 34 Q78 30 82 50 Q84 80 50 96 Z" fill="#ff5c5c" ${S1}/><path d="M34 34 L42 20 L50 30 L58 20 L66 34 Z" fill="#7bd389" ${S1}/>${[[36, 54], [56, 50], [46, 70], [64, 70], [32, 72]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="2" ry="3" fill="#ffd23f"/>`).join('')}<circle cx="42" cy="58" r="3" fill="#3a2442"/><circle cx="58" cy="58" r="3" fill="#3a2442"/>`,
  squishavo: () => `<path d="M50 14 Q78 30 78 64 Q78 96 50 96 Q22 96 22 64 Q22 30 50 14 Z" fill="#7bd389" ${S1}/><path d="M50 28 Q68 40 68 64 Q68 86 50 86 Q32 86 32 64 Q32 40 50 28 Z" fill="#e8f5a8"/><circle cx="50" cy="66" r="12" fill="#a0622d" ${S1}/><circle cx="44" cy="48" r="2.6" fill="#3a2442"/><circle cx="56" cy="48" r="2.6" fill="#3a2442"/>`,
  slimejar: c => `<path d="M26 40 H74 V88 Q74 98 64 98 H36 Q26 98 26 88 Z" fill="${c || '#c56cf0'}" ${S1}/><rect x="24" y="28" width="52" height="14" rx="5" fill="#fff" ${S1}/><path d="M32 56 Q50 46 68 56" fill="none" stroke="#fff" stroke-width="4" opacity=".6" stroke-linecap="round"/>`,
  glitterslime: () => ART.slimejar('#b68cff') + [[38, 70], [56, 64], [48, 82], [62, 84], [34, 86]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#fff"/>`).join(''),
  fluffyslime: () => ART.slimejar('#ffb3cf') + `<path d="M30 52 q6 -8 12 0 q6 -8 12 0 q6 -8 12 0 q6 -8 4 0" fill="#fff" opacity=".8"/>`,
  galaxyslime: () => ART.slimejar('#2b2d6b') + [[36, 60], [52, 72], [64, 58], [44, 86], [62, 86]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 2 ? 2 : 3}" fill="${i % 2 ? '#ffd23f' : '#ff8fc1'}"/>`).join(''),
  gooeyslime: () => ART.slimejar('#3ec4a0') + `<path d="M26 44 Q34 58 38 44 Q44 62 50 44 Q58 56 62 44 Q68 60 74 44" fill="#3ec4a0" ${S1}/>`,
  pizza: () => `<circle cx="50" cy="60" r="38" fill="#e8a24c" ${S1}/><circle cx="50" cy="60" r="30" fill="#ffcd3c"/>${[[38, 48], [60, 50], [50, 70], [34, 70], [66, 72]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="6" fill="#d93025"/>`).join('')}<path d="M50 60 L50 22 M50 60 L84 70 M50 60 L22 82" stroke="#c97a2a" stroke-width="2"/>`,
  pizzaslice: () => `<path d="M20 30 Q50 14 80 30 L50 96 Z" fill="#ffcd3c" ${S1}/><path d="M20 30 Q50 14 80 30" fill="none" stroke="#e8a24c" stroke-width="10" stroke-linecap="round"/>${[[42, 46], [58, 50], [50, 68]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#d93025"/>`).join('')}`,
  garlic: () => `<path d="M14 70 Q14 50 50 50 Q86 50 86 70 Q86 86 50 86 Q14 86 14 70 Z" fill="#f2c26b" ${S1}/>${[30, 44, 58, 72].map(x => `<path d="M${x} 52 L${x - 4} 84" stroke="#c98a3a" stroke-width="3"/>`).join('')}<circle cx="38" cy="62" r="2" fill="#3ec47a"/><circle cx="62" cy="66" r="2" fill="#3ec47a"/>`,
  sundae: () => `<path d="M28 52 H72 L62 80 H38 Z" fill="#cdeeff" ${S1}/><rect x="44" y="80" width="12" height="12" fill="#cdeeff" ${S1}/><circle cx="40" cy="44" r="12" fill="#fff6e8" ${S1}/><circle cx="60" cy="44" r="12" fill="#ffb3cf" ${S1}/><circle cx="50" cy="30" r="12" fill="#a0622d" ${S1}/><circle cx="50" cy="15" r="5" fill="#ff5c5c"/>`,
  hotchoc: () => `<path d="M24 38 H70 V82 Q70 94 58 94 H36 Q24 94 24 82 Z" fill="#ff8fc1" ${S1}/><path d="M70 50 Q86 50 86 62 Q86 74 70 74" fill="none" ${S1} stroke-width="6"/><ellipse cx="47" cy="38" rx="23" ry="6" fill="#7a3f22" ${S1}/><circle cx="40" cy="32" r="5" fill="#fff"/><circle cx="52" cy="30" r="5" fill="#ffd1e3"/>`,
  cupcake: () => `<path d="M28 60 H72 L66 96 H34 Z" fill="#6fd3ff" ${S1}/><path d="M24 62 Q20 40 38 40 Q40 22 56 26 Q72 26 70 42 Q82 46 76 62 Z" fill="#ffd1e3" ${S1}/><circle cx="54" cy="20" r="6" fill="#ff5c5c"/>`,
  cakeslice: () => `<path d="M14 60 L80 40 L86 54 V86 L14 92 Z" fill="#ffe4a8" ${S1}/><path d="M14 60 L80 40 L86 54 L14 74 Z" fill="#a0622d"/><path d="M14 60 L80 40" fill="none" ${S1}/><circle cx="74" cy="34" r="7" fill="#ff5c5c" ${S1}/>`,
  pickmix: () => `<path d="M26 34 H74 L68 96 H32 Z" fill="#fff" ${S1}/>${[[38, 46, '#ff5c5c'], [56, 42, '#ffd23f'], [46, 60, '#7bd389'], [62, 64, '#b68cff'], [40, 78, '#6fd3ff'], [58, 82, '#ff8fc1']].map(([x, y, c]) => `<circle cx="${x}" cy="${y}" r="7" fill="${c}" ${S1} stroke-width="2"/>`).join('')}`,
  lollipop: () => `<circle cx="50" cy="36" r="24" fill="#ff8fc1" ${S1}/><path d="M50 36 m0 -16 a16 16 0 1 1 -14 8" fill="none" stroke="#fff" stroke-width="5"/><path d="M50 60 V98" stroke="#fff" stroke-width="6" stroke-linecap="round"/><path d="M50 60 V98" stroke="#3a2442" stroke-width="1.5"/>`,
  chocbar: () => `<rect x="22" y="22" width="56" height="74" rx="4" fill="#7a3f22" ${S1}/>${[0, 1].map(i => [0, 1, 2].map(j => `<rect x="${28 + i * 24}" y="${28 + j * 20}" width="20" height="16" rx="2" fill="#5e2e18"/>`).join('')).join('')}<path d="M22 70 H78 V96 H22 Z" fill="#c56cf0" ${S1}/>`,
  candyfloss: () => `<circle cx="50" cy="36" r="24" fill="#ffb3cf"/><circle cx="36" cy="44" r="16" fill="#ffc6dc"/><circle cx="64" cy="44" r="16" fill="#ffc6dc"/><path d="M40 56 L50 98 L60 56" fill="#fff" ${S1}/>`,
  cushion: () => `<path d="M18 40 Q50 30 82 40 Q90 66 82 92 Q50 84 18 92 Q10 66 18 40 Z" fill="#b68cff" ${S1}/><circle cx="50" cy="64" r="8" fill="#ffd23f" ${S1}/>`,
  candle: () => `<rect x="30" y="50" width="40" height="46" rx="6" fill="#fff6e8" ${S1}/><path d="M50 50 V40" ${S1}/><path d="M50 20 q10 12 0 20 q-10 -8 0 -20z" fill="#ffb300"/>`,
  hanger: c => `<path d="M50 10 Q58 10 58 18 Q58 24 50 28 L12 46 H88 L50 28" fill="none" ${S1}/><path d="M24 46 H76 L80 96 H20 Z" fill="${c || '#ff8fc1'}" ${S1}/>`,
};
// toys and decor go in your bag and then into a room. size is its height in world units
const SHOPS = {
  toys: [
    { id: 'teddy', name: 'Teddy bear', price: 6, art: 'teddy', size: 46 },
    { id: 'bunny', name: 'Fluffy bunny', price: 6, art: 'bunny', size: 50 },
    { id: 'puppy', name: 'Puppy cuddly toy', price: 8, art: 'puppy', size: 46 },
    { id: 'ball', name: 'Bouncy ball', price: 3, art: 'ball', size: 34 },
    { id: 'doll', name: 'Doll', price: 10, art: 'doll', size: 50 },
    { id: 'kite', name: 'Kite', price: 7, art: 'kite', size: 50 },
    { id: 'slime', name: 'Slime kit', price: 5, art: 'slime', size: 36 },
    { id: 'gooey', name: 'Gooey slime', price: 3, art: 'gooeyslime', size: 32 },
    { id: 'glitter', name: 'Glitter slime', price: 4, art: 'glitterslime', size: 32 },
    { id: 'fluffy', name: 'Fluffy slime', price: 4, art: 'fluffyslime', size: 32 },
    { id: 'galaxy', name: 'Galaxy slime', price: 5, art: 'galaxyslime', size: 32 },
    { id: 'sqcat', name: 'Squishy cat', price: 4, art: 'squishcat', size: 34 },
    { id: 'sqdonut', name: 'Squishy doughnut', price: 3, art: 'squishdonut', size: 30 },
    { id: 'sqberry', name: 'Squishy strawberry', price: 3, art: 'squishberry', size: 30 },
    { id: 'sqavo', name: 'Squishy avocado', price: 4, art: 'squishavo', size: 34 },
    { id: 'artset', name: 'Art set', price: 9, art: 'artset', size: 40 },
    { id: 'robot', name: 'Robot', price: 15, art: 'robot', size: 54 },
    { id: 'unicorn', name: 'Unicorn', price: 18, art: 'unicorn', size: 60 },
    { id: 'bricks', name: 'Building bricks', price: 20, art: 'bricks', size: 44 },
    { id: 'train', name: 'Train set', price: 25, art: 'train', size: 44 },
    { id: 'scooter', name: 'Scooter', price: 30, art: 'scooter', size: 70 },
    { id: 'kitchenset', name: 'Toy kitchen', price: 35, art: 'kitchenset', size: 70 },
    { id: 'piano', name: 'Keyboard', price: 40, art: 'piano', size: 60 },
    { id: 'rocking', name: 'Rocking horse', price: 45, art: 'rocking', size: 76 },
    { id: 'dollhouse', name: 'Dolls house', price: 50, art: 'dollhouse', size: 80 },
    { id: 'castle', name: 'Princess castle', price: 60, art: 'castle', size: 90 },
    { id: 'bike', name: 'Bike', price: 70, art: 'bike', size: 70 },
    { id: 'console', name: 'Games console', price: 120, art: 'console', size: 40 },
    { id: 'trampoline', name: 'Trampoline', price: 150, art: 'trampoline', size: 70 },
  ],
  homeshop: [
    { id: 'plant', name: 'Plant', price: 8, art: 'plant', size: 70 },
    { id: 'lamp', name: 'Lamp', price: 12, art: 'lamp', size: 90 },
    { id: 'rug', name: 'Fluffy rug', price: 15, art: 'rug', size: 40, flat: 1 },
    { id: 'clock', name: 'Clock', price: 10, art: 'clock', size: 60, wall: 1 },
    { id: 'painting', name: 'Painting', price: 20, art: 'painting', size: 80, wall: 1 },
    { id: 'lights', name: 'Fairy lights', price: 14, art: 'lights', size: 60, wall: 1, top: 1 },
    { id: 'disco', name: 'Disco ball', price: 25, art: 'disco', size: 70, top: 1 },
    { id: 'beanbag', name: 'Beanbag', price: 22, art: 'beanbag', size: 50 },
    { id: 'bookcase', name: 'Bookcase', price: 30, art: 'bookcase', size: 130 },
    { id: 'fishtank', name: 'Fish tank', price: 40, art: 'fishtank', size: 80 },
    { id: 'sofa2', name: 'Pink sofa', price: 60, art: 'sofa2', size: 80 },
    { id: 'grandpiano', name: 'Grand piano', price: 150, art: 'grandpiano', size: 100 },
  ],
  super: [
    { id: 'shopping', name: 'Big food shop', desc: '12 meals in the fridge', price: 10, art: 'shopping', stock: ['food', 12] },
    { id: 'milk', name: 'Baby milk', desc: '10 bottles', price: 4, art: 'milk', stock: ['milk', 10] },
    { id: 'fruit', name: 'Fruit bowl', desc: '6 healthy snacks', price: 3, art: 'fruit', stock: ['snack', 6] },
    { id: 'bubbles', name: 'Bubble bath', desc: '6 bubbly baths', price: 3, art: 'bubbles', stock: ['bubbles', 6] },
    { id: 'lolly', name: 'Ice lollies', desc: 'one for everyone here, now', price: 2, art: 'lolly', treat: 1 },
    { id: 'cake', name: 'Party cake', desc: 'have a party at home', price: 8, art: 'cake', stock: ['cake', 1] },
  ],
  bargain: [
    { id: 'b_food', name: 'Bargain food shop', desc: '10 meals for the fridge', price: 7, art: 'shopping', stock: ['food', 10] },
    { id: 'b_bubbles', name: 'Bubble bath', desc: '4 bubbly baths', price: 1, art: 'bubbles', stock: ['bubbles', 4] },
    { id: 'b_sweets', name: 'Big bag of sweets', desc: 'a treat for everyone here', price: 1, art: 'pickmix', treat: 1 },
    { id: 'sqdonut', name: 'Squishy doughnut', price: 2, art: 'squishdonut', size: 30 },
    { id: 'gooey', name: 'Gooey slime', price: 2, art: 'gooeyslime', size: 32 },
    { id: 'cushion', name: 'Cushion', price: 4, art: 'cushion', size: 34 },
    { id: 'candle', name: 'Candle', price: 2, art: 'candle', size: 34 },
    { id: 'lights', name: 'Fairy lights', price: 8, art: 'lights', size: 60, wall: 1, top: 1 },
    { id: 'plant', name: 'Plant', price: 5, art: 'plant', size: 70 },
    { id: 'clock', name: 'Clock', price: 6, art: 'clock', size: 60, wall: 1 },
    { id: 'ball', name: 'Bouncy ball', price: 1, art: 'ball', size: 34 },
    { id: 'kite', name: 'Kite', price: 4, art: 'kite', size: 50 },
  ],
  pizza: [
    { id: 'pizzameal', name: 'Pizza to share', desc: 'a whole pizza', price: 5, art: 'pizza', meal: 1 },
    { id: 'slice', name: 'Pizza slice', desc: 'with a drink', price: 3, art: 'pizzaslice', meal: 0.6 },
    { id: 'garlic', name: 'Garlic bread', desc: 'a little snack', price: 2, art: 'garlic', meal: 0.4 },
    { id: 'sundae', name: 'Ice cream sundae', desc: 'from the ice cream machine', price: 3, art: 'sundae', meal: 0.2, fun: 1 },
  ],
  sweets: [
    { id: 'pickmix', name: 'Pick and mix', desc: 'yum', price: 2, art: 'pickmix', meal: 0.1, fun: 1 },
    { id: 'lollipop', name: 'Giant lollipop', desc: 'swirly', price: 1, art: 'lollipop', meal: 0.1, fun: 1 },
    { id: 'chocbar', name: 'Chocolate bar', desc: 'a big one', price: 1, art: 'chocbar', meal: 0.2, fun: 1 },
    { id: 'candyfloss', name: 'Candyfloss', desc: 'fluffy', price: 2, art: 'candyfloss', meal: 0.1, fun: 1 },
  ],
  cafe: [
    { id: 'hotchoc', name: 'Hot chocolate', desc: 'with marshmallows', price: 2, art: 'hotchoc', meal: 0.2, fun: 1 },
    { id: 'cupcake', name: 'Cupcake', desc: 'pink icing', price: 2, art: 'cupcake', meal: 0.3, fun: 1 },
    { id: 'cakeslice', name: 'Chocolate cake', desc: 'a big slice', price: 3, art: 'cakeslice', meal: 0.4, fun: 1 },
    { id: 'babycino', name: 'Babyccino', desc: 'frothy milk', price: 1, art: 'shake', meal: 0.2 },
  ],
  burger: [
    { id: 'kidsmeal', name: 'Kids meal', desc: 'comes with a toy!', price: 4, art: 'kidsmeal', meal: 1, toy: 1 },
    { id: 'burger', name: 'Burger meal', desc: 'burger, fries and a drink', price: 6, art: 'burger', meal: 1 },
    { id: 'fries', name: 'Fries', desc: 'a little snack', price: 2, art: 'fries', meal: 0.4 },
    { id: 'shake', name: 'Milkshake', desc: 'yum', price: 2, art: 'shake', meal: 0.3, fun: 1 },
    { id: 'icecream', name: 'Ice cream', desc: 'with a cherry', price: 2, art: 'icecream', meal: 0.2, fun: 1 },
  ],
};
// clothes shop: styles from people.js. The first few are already in the wardrobe.
const STARTER = ['tee', 'dress', 'hoodie', 'trousers', 'skirt', 'shorts', 'none', 'bow', 'glasses'];
const CLOTHES = [
  { id: 'jumper', kind: 'topStyle', name: 'Stripy jumper', price: 12 },
  { id: 'cardigan', kind: 'topStyle', name: 'Cardigan', price: 14 },
  { id: 'sparkle', kind: 'topStyle', name: 'Sparkly top', price: 20, designer: 1 },
  { id: 'leggings', kind: 'bottomStyle', name: 'Leggings', price: 8 },
  { id: 'crop', kind: 'topStyle', name: 'Crop top', price: 8 },
  { id: 'vest', kind: 'topStyle', name: 'Strappy top', price: 7 },
  { id: 'nytee', kind: 'topStyle', name: 'New York top', price: 10 },
  { id: 'chunky', kind: 'topStyle', name: 'Chunky jumper', price: 14 },
  { id: 'jeans', kind: 'bottomStyle', name: 'Jeans', price: 12 },
  { id: 'joggers', kind: 'bottomStyle', name: 'Joggers', price: 9 },
  { id: 'denim', kind: 'topStyle', name: 'Denim jacket', price: 25, designer: 1 },
  { id: 'flares', kind: 'bottomStyle', name: 'Flared jeans', price: 22, designer: 1 },
  { id: 'cap', kind: 'extra', name: 'Cap', price: 6 },
  { id: 'headband', kind: 'extra', name: 'Headband', price: 5 },
  { id: 'flower', kind: 'extra', name: 'Flower clip', price: 5 },
  { id: 'earmuffs', kind: 'extra', name: 'Earmuffs', price: 8 },
  { id: 'santa', kind: 'extra', name: 'Santa hat', price: 6 },
  { id: 'crown', kind: 'extra', name: 'Crown', price: 30 },
];
const ALL_ITEMS = {};
// anything with a size is a thing for the house: it goes in your bag
for (const k in SHOPS) for (const it of SHOPS[k]) if (it.size && !ALL_ITEMS[it.id]) ALL_ITEMS[it.id] = Object.assign({ shop: k }, it);
// small toys that come free in a kids meal
const MEAL_TOYS = ['teddy', 'ball', 'slime', 'bunny', 'puppy', 'sqdonut', 'sqberry', 'gooey'];

root.Data = { FH, ROOF, HX0, HX1, LIFT0, LIFT1, LIFTX, WW, WH, floorY, ROOMS, KID_ROOMS, WALLS, DEFAULT_WALL, roomAt, spot, TOWN, PLACES, ART, SHOPS, STARTER, CLOTHES, ALL_ITEMS, MEAL_TOYS };
})(this);
