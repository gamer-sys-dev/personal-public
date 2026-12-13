// Room backgrounds as SVG (800 by 500). The family stands on the floor in front.
(function (root) {
'use strict';
const L = 'stroke="#3a2442" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"';
const win = (x, y, w, h, night) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${night ? '#2d3a7a' : '#bfe6ff'}" ${L}/>` +
  (night ? `<circle cx="${x + w * 0.7}" cy="${y + h * 0.3}" r="12" fill="#fff6c2"/><circle cx="${x + w * 0.25}" cy="${y + h * 0.6}" r="2" fill="#fff"/><circle cx="${x + w * 0.45}" cy="${y + h * 0.2}" r="2" fill="#fff"/>`
    : `<circle cx="${x + w * 0.75}" cy="${y + h * 0.3}" r="14" fill="#ffe27a"/><path d="M${x + 16} ${y + h * 0.7}q14 -14 28 0q10 -10 20 0" fill="#fff"/>`) +
  `<path d="M${x + w / 2} ${y}V${y + h}M${x} ${y + h / 2}H${x + w}" ${L}/>`;
const floor = (c1, c2) => `<rect x="0" y="330" width="800" height="170" fill="${c1}"/><path d="M0 330H800" ${L}/>` +
  Array.from({ length: 8 }, (_, i) => `<path d="M${i * 110 - 40} 500L${i * 100 + 20} 330" stroke="${c2}" stroke-width="3"/>`).join('');

const ROOMS = {
  kitchen: { name: 'Kitchen', icon: '🍳', draw: n => `<rect width="800" height="330" fill="#fff4d6"/>` +
    Array.from({ length: 20 }, (_, i) => `<rect x="${i * 40}" y="200" width="40" height="40" fill="${i % 2 ? '#ffffff' : '#ffe1ec'}"/>`).join('') + floor('#f3d3b0', '#e2b98f') +
    win(300, 60, 200, 120, n) +
    `<rect x="30" y="240" width="250" height="110" rx="6" fill="#ff9fbf" ${L}/><rect x="20" y="226" width="270" height="18" rx="6" fill="#fff" ${L}/>` +
    `<path d="M95 260v70M175 260v70" ${L}/><circle cx="120" cy="296" r="4" fill="#3a2442"/><circle cx="150" cy="296" r="4" fill="#3a2442"/>` +
    `<rect x="600" y="110" width="150" height="240" rx="14" fill="#eef4ff" ${L}/><path d="M600 200H750M620 140v30M620 220v40" ${L}/>` +
    `<rect x="616" y="244" width="34" height="34" rx="6" fill="#ffd23f"/><circle cx="700" cy="150" r="10" fill="#ff6f9f"/>` +
    `<path d="M60 226c0-30 50-30 50 0" fill="#d8d6de" ${L}/><path d="M200 226v-40h30v40" fill="#7bd389" ${L}/>` },
  bathroom: { name: 'Bathroom', icon: '🛁', draw: n => `<rect width="800" height="330" fill="#dff6ff"/>` +
    Array.from({ length: 80 }, (_, i) => `<rect x="${(i % 20) * 40}" y="${170 + Math.floor(i / 20) * 40}" width="40" height="40" fill="none" stroke="#bfe3f2" stroke-width="2"/>`).join('') + floor('#cfe9f5', '#b4d8e8') +
    win(60, 50, 140, 100, n) +
    `<path d="M430 250H770V300Q770 350 720 350H480Q430 350 430 300Z" fill="#fff" ${L}/><rect x="420" y="240" width="360" height="18" rx="9" fill="#fff" ${L}/>` +
    `<path d="M740 240V180Q740 160 720 160H700" fill="none" ${L}/><circle cx="500" cy="232" r="14" fill="#fff" opacity=".9"/><circle cx="530" cy="226" r="10" fill="#fff" opacity=".9"/>` +
    `<ellipse cx="300" cy="120" rx="60" ry="76" fill="#e8f7ff" ${L}/><path d="M280 90q10 -14 26 -16" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M260 230H340V330H260Z" fill="#fff" ${L}/><path d="M250 220H350V236H250Z" fill="#fff" ${L}/><path d="M440 220l10 -30h20l10 30Z" fill="#ffd23f" ${L}/>` },
  bedroom: { name: 'Bedroom', icon: '🛏️', draw: n => `<rect width="800" height="330" fill="#f1e6ff"/>` +
    Array.from({ length: 16 }, (_, i) => `<path d="M${i * 54 + 20} ${40 + (i % 3) * 60}l4 8 8 4 -8 4 -4 8 -4 -8 -8 -4 8 -4z" fill="#fff"/>`).join('') + floor('#d9b8e8', '#c5a0d8') +
    win(320, 60, 160, 120, n) +
    `<rect x="40" y="200" width="300" height="130" rx="16" fill="#ffb3cf" ${L}/><rect x="30" y="160" width="40" height="180" rx="12" fill="#ffd6e7" ${L}/><rect x="80" y="210" width="80" height="40" rx="16" fill="#fff" ${L}/>` +
    `<path d="M170 240H340" ${L}/><rect x="560" y="200" width="200" height="140" rx="10" fill="#fff6e0" ${L}/><path d="M560 270H760M660 200V340" ${L}/>` +
    `<path d="M600 200V150H620V200" fill="none" ${L}/><path d="M580 150h60l-10 -30h-40z" fill="#ffd23f" ${L}/>` + (n ? '<rect width="800" height="500" fill="#1a1440" opacity=".25"/>' : '') },
  living: { name: 'Living room', icon: '🛋️', draw: n => `<rect width="800" height="330" fill="#ffe8de"/>` +
    Array.from({ length: 14 }, (_, i) => `<path d="M${i * 60} 0V330" stroke="#ffd7c7" stroke-width="10"/>`).join('') + floor('#e8c39e', '#d4a97d') +
    `<ellipse cx="400" cy="420" rx="300" ry="50" fill="#b68cff" opacity=".45"/>` + win(330, 50, 140, 100, n) +
    `<rect x="40" y="220" width="280" height="110" rx="26" fill="#6fb6ff" ${L}/><rect x="60" y="180" width="240" height="70" rx="22" fill="#8fc6ff" ${L}/><rect x="30" y="230" width="40" height="100" rx="18" fill="#6fb6ff" ${L}/><rect x="290" y="230" width="40" height="100" rx="18" fill="#6fb6ff" ${L}/>` +
    `<rect x="540" y="150" width="210" height="130" rx="10" fill="#2b2230" ${L}/><rect x="552" y="162" width="186" height="106" rx="6" fill="${n ? '#5b7bff' : '#47506b'}"/><rect x="580" y="280" width="150" height="60" rx="6" fill="#c68b59" ${L}/>` +
    `<circle cx="120" cy="80" r="40" fill="#fff" ${L}/><path d="M120 80l0 -24M120 80l16 8" ${L}/>` },
  garden: { name: 'Garden', icon: '🌳', draw: n => `<rect width="800" height="330" fill="${n ? '#2d3a7a' : '#a9dcff'}"/>` +
    (n ? `<circle cx="680" cy="70" r="30" fill="#fff6c2"/>` + Array.from({ length: 20 }, (_, i) => `<circle cx="${(i * 97) % 800}" cy="${(i * 53) % 220}" r="2" fill="#fff"/>`).join('')
      : `<circle cx="680" cy="70" r="40" fill="#ffe27a"/><path d="M90 90q20 -26 44 -6q20 -16 36 6q22 0 20 18h-118q-2 -18 18 -18z" fill="#fff"/>`) +
    `<path d="M0 280Q200 230 400 270T800 260V500H0Z" fill="#7bd389" ${L}/><rect x="0" y="330" width="800" height="170" fill="#7bd389"/>` +
    `<path d="M520 330V150" stroke="#8b5e45" stroke-width="22" stroke-linecap="round"/><circle cx="520" cy="130" r="80" fill="#4caf6e" ${L}/><circle cx="470" cy="110" r="10" fill="#ff5c5c"/><circle cx="560" cy="150" r="10" fill="#ff5c5c"/>` +
    `<path d="M520 170H620M560 170V260M600 170V260" stroke="#3a2442" stroke-width="3"/><rect x="545" y="256" width="70" height="12" rx="4" fill="#ff9f43" ${L}/>` +
    Array.from({ length: 9 }, (_, i) => `<circle cx="${40 + i * 30}" cy="${360 + (i % 2) * 14}" r="8" fill="${['#ff6f9f', '#ffd23f', '#b68cff'][i % 3]}"/>`).join('') +
    `<path d="M0 250H800" stroke="#c68b59" stroke-width="8" opacity=".0"/>` + Array.from({ length: 16 }, (_, i) => `<rect x="${i * 52}" y="210" width="34" height="80" rx="6" fill="#f6e7c8" ${L}/>`).join('').replace(/x="(\d+)"/g, (m, x) => +x > 430 && +x < 640 ? 'x="-999"' : m) }
};
root.Rooms = ROOMS;
})(typeof window !== 'undefined' ? window : globalThis);
