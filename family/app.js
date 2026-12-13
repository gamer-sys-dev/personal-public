// My Family: be a mum, have as many children as you like and look after them until they are 100.
// Everything is saved on this device only (localStorage). Nothing is sent anywhere.
(function () {
'use strict';
const P = window.People, R = window.Rooms;
const KEY = 'fam.v1';
const app = document.getElementById('app');

// ---------- words ----------
const GIRLS = ['Lily', 'Ava', 'Isla', 'Olivia', 'Amelia', 'Mia', 'Ruby', 'Grace', 'Freya', 'Willow', 'Poppy', 'Daisy', 'Rosie', 'Evie', 'Luna', 'Sienna', 'Esme', 'Maya', 'Phoebe', 'Harper', 'Aria', 'Bella', 'Chloe', 'Holly', 'Matilda', 'Ivy', 'Nova', 'Elsie', 'Thea', 'Hallie'];
const BOYS = ['Oliver', 'Noah', 'Leo', 'Arthur', 'Theo', 'Jack', 'Harry', 'Finley', 'Archie', 'Freddie', 'Alfie', 'Max', 'Oscar', 'Charlie', 'George', 'Teddy', 'Louie', 'Reggie', 'Jude', 'Albie', 'Ezra', 'Rory', 'Sonny', 'Elliot', 'Milo', 'Arlo', 'Ronnie', 'Hugo', 'Kai', 'Otis'];
const NEEDS = [['food', '🍽️', 'Hungry'], ['sleep', '😴', 'Sleepy'], ['fun', '🎈', 'Bored'], ['clean', '🫧', 'Needs a wash'], ['love', '💗', 'Wants a cuddle']];
const DECAY = { food: 7, sleep: 4, fun: 6, clean: 4, love: 4 };

const BABY = ['baby'], TOT = ['toddler'], KID = ['child'], TEEN = ['teen'], ADULT = ['adult'], OLD = ['elder', 'forever'];
const ALL = [...BABY, ...TOT, ...KID, ...TEEN, ...ADULT, ...OLD];
const A = (id, room, emoji, label, who, fx, say, extra) => Object.assign({ id, room, emoji, label, who, fx, say }, extra || {});
const ACTIONS = [
  A('bottle', 'kitchen', '🍼', 'Bottle', BABY, { food: 60, love: 10 }, ['Glug glug!', 'Mmm milk']),
  A('mash', 'kitchen', '🍌', 'Mashed banana', [...BABY, ...TOT], { food: 45, fun: 5 }, ['Nom nom!', 'More please!']),
  A('pancakes', 'kitchen', '🥞', 'Pancakes', [...TOT, ...KID, ...TEEN, ...ADULT, ...OLD], { food: 50, fun: 10 }, ['Pancakes!', 'Extra syrup please']),
  A('pizza', 'kitchen', '🍕', 'Pizza', [...TOT, ...KID, ...TEEN, ...ADULT, ...OLD], { food: 55, fun: 10 }, ['Pizza party!', 'Best. Dinner. Ever.']),
  A('fruit', 'kitchen', '🍓', 'Fruit salad', [...TOT, ...KID, ...TEEN, ...ADULT, ...OLD], { food: 40, clean: 5 }, ['Juicy!', 'So fresh']),
  A('roast', 'kitchen', '🍗', 'Roast dinner', [...KID, ...TEEN, ...ADULT, ...OLD], { food: 70, love: 10 }, ['Yorkshire puddings!', 'Proper Sunday dinner']),
  A('bake', 'kitchen', '🧁', 'Bake cupcakes', [...KID, ...TEEN, ...ADULT, ...OLD], { fun: 35, food: 15 }, ['We made cupcakes!', 'Sprinkles everywhere']),
  A('tea', 'kitchen', '☕', 'Cup of tea', [...ADULT, ...OLD], { food: 15, fun: 15, love: 5 }, ['Lovely cuppa', 'Just what I needed']),
  A('nappy', 'bathroom', '🧷', 'Change nappy', [...BABY, ...TOT], { clean: 60 }, ['All fresh!', 'Phew!']),
  A('bath', 'bathroom', '🛁', 'Bubble bath', [...BABY, ...TOT, ...KID, ...TEEN, ...ADULT, ...OLD], { clean: 100, fun: 15 }, ['Splish splash!', 'Bubbles!']),
  A('shower', 'bathroom', '🚿', 'Shower', [...TEEN, ...ADULT, ...OLD], { clean: 100 }, ['Squeaky clean', 'Singing in the shower']),
  A('teeth', 'bathroom', '🪥', 'Brush teeth', [...TOT, ...KID, ...TEEN, ...ADULT, ...OLD], { clean: 20 }, ['Sparkly teeth!', 'Minty fresh']),
  A('pamper', 'bathroom', '💅', 'Pamper session', [...KID, ...TEEN, ...ADULT, ...OLD], { clean: 20, fun: 30 }, ['Face mask time!', 'Nails done 💅']),
  A('hairdo', 'bathroom', '💇', 'New hairdo', [...TOT, ...KID, ...TEEN, ...ADULT, ...OLD], { fun: 15, love: 10 }, ['Love it!', 'So stylish'], { hair: true }),
  A('nap', 'bedroom', '😴', 'Nap', ALL, { sleep: 60 }, ['Zzz...', 'Sweet dreams'], { hours: 2 }),
  A('lullaby', 'bedroom', '🎵', 'Lullaby', [...BABY, ...TOT], { sleep: 35, love: 25 }, ['La la la', 'So sleepy...']),
  A('story', 'bedroom', '📖', 'Bedtime story', [...TOT, ...KID], { love: 30, fun: 15 }, ['Once upon a time...', 'One more chapter!']),
  A('phone', 'bedroom', '📱', 'Chat to friends', [...TEEN, ...ADULT], { fun: 35 }, ['OMG!', 'Group chat is busy']),
  A('homework', 'bedroom', '✏️', 'Homework', [...KID, ...TEEN], { fun: 5 }, ['Gold star ⭐', 'All done!']),
  A('read', 'bedroom', '📚', 'Read a book', [...KID, ...TEEN, ...ADULT, ...OLD], { fun: 25, sleep: 5 }, ['Just one more page', 'Best book ever']),
  A('cuddle', 'living', '🤗', 'Cuddle', ALL, { love: 45 }, ['Aww!', 'Love you!']),
  A('toys', 'living', '🧸', 'Play with toys', [...BABY, ...TOT, ...KID], { fun: 40 }, ['Wheee!', 'Again! Again!']),
  A('tickle', 'living', '😂', 'Tickles', [...BABY, ...TOT, ...KID], { fun: 30, love: 15 }, ['Hee hee!', 'Stop it! (don\'t stop)']),
  A('game', 'living', '🎲', 'Board game', [...KID, ...TEEN, ...ADULT, ...OLD], { fun: 30, love: 10 }, ['I won!', 'Best of three?']),
  A('dance', 'living', '💃', 'Dance party', [...TOT, ...KID, ...TEEN, ...ADULT, ...OLD], { fun: 40, sleep: -5 }, ['Dance off!', 'Turn it up!']),
  A('film', 'living', '🍿', 'Film night', [...KID, ...TEEN, ...ADULT, ...OLD], { fun: 30, love: 10 }, ['Popcorn!', 'Best film ever']),
  A('knit', 'living', '🧶', 'Knitting', OLD, { fun: 30 }, ['A scarf for you!', 'Knit one, purl one']),
  A('pram', 'garden', '🚼', 'Pram walk', BABY, { fun: 30, sleep: 15 }, ['Fresh air!', 'Ooh, a bird']),
  A('swing', 'garden', '🛝', 'Swings', [...TOT, ...KID, ...TEEN], { fun: 40 }, ['Higher!', 'Wheee!']),
  A('tramp', 'garden', '🤸', 'Trampoline', [...KID, ...TEEN, ...ADULT], { fun: 45, clean: -10 }, ['Boing boing!', 'Watch this!']),
  A('football', 'garden', '⚽', 'Football', [...KID, ...TEEN, ...ADULT], { fun: 40, clean: -15 }, ['GOAL!', 'Back of the net!']),
  A('picnic', 'garden', '🧺', 'Picnic', ALL, { food: 35, fun: 25 }, ['Sandwiches!', 'Lovely day for it']),
  A('flowers', 'garden', '🌻', 'Gardening', [...ADULT, ...OLD], { fun: 30, clean: -5 }, ['Look at my roses', 'Green fingers']),
  A('snowman', 'garden', '⛄', 'Build a snowman', [...TOT, ...KID, ...TEEN, ...ADULT, ...OLD], { fun: 45, clean: -10 }, ['Carrot nose!', 'Snowball fight!'], { winter: true })
];

// ---------- data ----------
function fresh() { return { v: 1, day: 1, hour: 7, speed: 2, sound: true, room: 'living', sel: null, people: [] }; }
function load() {
  try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && Array.isArray(d.people)) return Object.assign(fresh(), d); } catch (e) {}
  return fresh();
}
let S = load();
function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) { toast('Could not save on this device'); } }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
const newId = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
const pick = a => a[Math.floor(Math.random() * a.length)];
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const mum = () => S.people.find(p => p.mum);
const byId = id => S.people.find(p => p.id === id);
const stage = p => P.stageOf(p.age, p.mum);
const she = p => p.boy ? 'he' : 'she', her = p => p.boy ? 'his' : 'her';
function ord(n) { const s = ['th', 'st', 'nd', 'rd'], v = n % 100; return n + (s[(v - 20) % 10] || s[v] || s[0]); }
function gen(p) { let g = 0, q = p; while (q && !q.mum && g < 9) { q = byId(q.parent); g++; } return g; }
function relation(p) {
  if (p.mum) return 'You';
  const g = gen(p), kid = p.boy ? 'son' : 'daughter', gk = p.boy ? 'grandson' : 'granddaughter';
  return g <= 1 ? 'Your ' + kid : g === 2 ? 'Your ' + gk : 'Your great-' + 'great-'.repeat(g - 3) + gk;
}
function mood(p) {
  if (p.mum) return 'happy';
  const n = p.needs, min = Math.min(...Object.values(n)), avg = Object.values(n).reduce((a, b) => a + b, 0) / 5;
  if (n.sleep < 20) return 'sleepy';
  if (min < 20) return 'grumpy';
  return avg < 55 ? 'ok' : 'happy';
}
function story(p, t) { p.story = p.story || []; p.story.push({ d: S.day, t }); }
function hourLabel(h) { const hh = ((h + 11) % 12) + 1; return hh + (h < 12 || h === 24 ? 'am' : 'pm'); }
const night = () => S.hour >= 19;
const isWinter = () => [11, 0, 1].includes(new Date().getMonth());

// ---------- sound ----------
let ac = null;
function tone(a, b, d, type, v, delay) {
  if (!S.sound) return;
  try {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); }
    if (ac.state === 'suspended') ac.resume();
    const t = ac.currentTime + (delay || 0), o = ac.createOscillator(), g = ac.createGain();
    o.type = type || 'sine'; o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(b, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v || 0.15, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d + 0.05);
  } catch (e) {}
}
const sfx = { tap: () => tone(700, 900, 0.06, 'sine', 0.07), pop: () => tone(500, 900, 0.12, 'sine', 0.15), chime: () => [660, 880, 1046, 1320].forEach((n, i) => tone(n, n, 0.3, 'triangle', 0.12, i * 0.1)), night: () => [520, 440, 392].forEach((n, i) => tone(n, n, 0.4, 'sine', 0.1, i * 0.2)) };

// ---------- little helpers ----------
let toastT;
function toast(m) { const t = document.getElementById('toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const cols = ['#ff6f9f', '#ffd54f', '#6fd3a8', '#6fb6ff', '#b68cff', '#ff9a5c'];
  for (let i = 0; i < 50; i++) {
    const d = document.createElement('div'); d.className = 'confetti';
    d.style.left = Math.random() * 100 + 'vw'; d.style.background = cols[i % cols.length];
    d.style.animationDuration = 1.6 + Math.random() * 1.6 + 's'; d.style.animationDelay = Math.random() * 0.4 + 's';
    document.body.appendChild(d); setTimeout(() => d.remove(), 3800);
  }
}
// modal returns a promise of the button pressed
function modal(html, cls) {
  return new Promise(res => {
    const m = document.createElement('div'); m.className = 'modal' + (cls ? ' ' + cls : '');
    m.innerHTML = `<div class="box">${html}</div>`;
    m.addEventListener('click', e => {
      const b = e.target.closest('[data-m]'); if (!b) return;
      sfx.tap(); const inp = m.querySelector('input');
      if (b.dataset.m === 'rname' && inp) { inp.value = pick(b.dataset.boy === '1' ? BOYS : GIRLS); return; }
      m.remove(); res({ a: b.dataset.m, v: inp ? inp.value.trim() : '' });
    });
    document.body.appendChild(m);
    const inp = m.querySelector('input'); if (inp) setTimeout(() => inp.focus(), 50);
  });
}
function cake(n) {
  const c = Math.min(n, 10);
  let candles = '';
  for (let i = 0; i < c; i++) { const x = 60 + (i + 0.5) * (80 / c); candles += `<rect x="${x - 3}" y="34" width="6" height="22" rx="2" fill="${['#ff6f9f', '#6fb6ff', '#ffd23f', '#7bd389'][i % 4]}" stroke="#3a2442" stroke-width="1.5"/><path d="M${x} 22q5 6 0 12q-5 -6 0 -12z" fill="#ffb300"/>`; }
  return `<svg viewBox="0 0 200 150" class="cake"><rect x="40" y="56" width="120" height="70" rx="10" fill="#ffc6d9" stroke="#3a2442" stroke-width="3"/><path d="M40 76q15 14 30 0t30 0t30 0t30 0" fill="#fff" stroke="#3a2442" stroke-width="3"/><rect x="30" y="122" width="140" height="10" rx="5" fill="#fff" stroke="#3a2442" stroke-width="3"/>${candles}</svg>`;
}

// ---------- milestones ----------
const MS = {
  1: { t: p => `${p.name} said ${her(p)} first word!`, q: 'What was it?', c: ['Mama!', 'Biscuit!', 'No!', 'Wow!', 'Teddy!'], s: (p, c) => `Said ${her(p)} first word: "${c.replace('!', '')}".` },
  2: { t: p => `${p.name} took ${her(p)} first steps! Wobble, wobble...`, q: 'What is ' + 'their favourite toy?', c: ['Teddy bear 🧸', 'Toy bunny 🐰', 'Dinosaur 🦖', 'Dolly 🪆', 'Ball ⚽'], s: (p, c) => `Took ${her(p)} first steps. Favourite toy: ${c}.` },
  4: { t: p => `It's ${p.name}'s first day at school!`, q: 'Which school bag?', c: ['Unicorn bag 🦄', 'Space bag 🚀', 'Rainbow bag 🌈', 'Football bag ⚽', 'Glitter bag ✨'], s: (p, c) => `Started school with a ${c.toLowerCase()}.` },
  6: { t: p => `${p.name} has made a best friend!`, q: 'What is the best friend called?', input: true, s: (p, c) => `Made a best friend called ${c}.` },
  8: { t: p => `${p.name} wants to start a hobby.`, q: 'Which one?', c: ['Dancing 💃', 'Football ⚽', 'Art 🎨', 'Music 🎸', 'Gymnastics 🤸', 'Swimming 🏊', 'Baking 🧁', 'Horse riding 🐴'], s: (p, c) => `Started ${c.toLowerCase()}.`, set: 'hobby' },
  11: { t: p => `${p.name} is starting big school!`, q: 'How do they feel?', c: ['So excited! 🤩', 'A bit nervous 😬', 'Too cool to care 😎'], s: (p, c) => `Started secondary school feeling ${c.toLowerCase()}.` },
  13: { t: p => `${p.name} is a teenager and has a new style.`, q: 'What style?', c: ['Sporty 🏃', 'Girly 🎀', 'Arty 🎨', 'Cosy 🧸', 'Glam ✨', 'Gamer 🎮'], s: (p, c) => `Became a teenager with a ${c.toLowerCase()} style.` },
  16: { t: p => `${p.name} got ${her(p)} exam results. Amazing grades!`, q: 'Favourite subject?', c: ['English 📚', 'Maths ➗', 'Science 🔬', 'Art 🎨', 'Drama 🎭', 'PE 🏅', 'History 🏰'], s: (p, c) => `Got great exam results. Best subject: ${c}.` },
  18: { t: p => `${p.name} is 18! What next?`, q: 'Choose:', c: ['University 🎓', 'An apprenticeship 🛠️', 'Travel the world ✈️', 'Start a business 💼'], s: (p, c) => `At 18 chose: ${c.toLowerCase()}.` },
  20: { t: p => `${p.name} is ready for a job.`, q: 'What job?', c: ['Vet 🐶', 'Teacher 🍎', 'Singer 🎤', 'Doctor 🩺', 'Chef 👩‍🍳', 'Fashion designer 👗', 'Footballer ⚽', 'Astronaut 🚀', 'Hairdresser 💇', 'Author ✍️', 'Nurse 💉', 'Police officer 🚓', 'Scientist 🔬', 'Makeup artist 💄'], s: (p, c) => `Became a ${c.toLowerCase()}.`, set: 'job' },
  25: { t: p => `${p.name} has met someone special 💕`, q: 'What happens?', c: ['Get married 💍', 'Stay happily single 😊', 'Get a puppy instead 🐶'], s: (p, c) => c.startsWith('Get married') ? `Got married to ${p.partner}. What a wedding! 💍` : c.startsWith('Stay') ? 'Decided to stay happily single.' : 'Got a puppy instead. Best decision ever. 🐶', partner: true },
  30: { t: p => `Would ${p.name} like a baby?`, q: 'A baby would make you a grandma!', c: ['Yes please! 👶', 'Not right now'], s: (p, c) => c.startsWith('Yes') ? '' : 'Decided not to have a baby just yet.', baby: true },
  40: { t: p => `${p.name} is going on a big holiday.`, q: 'Where to?', c: ['Disney World 🏰', 'Paris 🗼', 'A beach in Spain 🏖️', 'Safari in Africa 🦒', 'Snowy Lapland ❄️', 'Australia 🦘'], s: (p, c) => `Went on a dream holiday to ${c}.` },
  45: { t: p => `${p.name} would like another baby!`, q: 'Another grandchild?', c: ['Yes please! 👶', 'No, the family is perfect'], s: () => '', baby: true },
  65: { t: p => `${p.name} is retiring! Time for a party.`, q: 'What will they do with all that free time?', c: ['Travel 🧳', 'Gardening 🌻', 'Knitting 🧶', 'Learn to surf 🏄', 'Babysit grandchildren 🧸'], s: (p, c) => `Retired and took up ${c.toLowerCase()}.` },
  80: { t: p => `${p.name} is 80 and still full of beans.`, q: 'Birthday treat?', c: ['Skydive 🪂', 'Afternoon tea 🫖', 'Bingo night 🎱', 'A cruise 🛳️'], s: (p, c) => `Celebrated turning 80 with a ${c.toLowerCase()}.` },
  100: { t: p => `${p.name} is 100! A card arrives from the King 👑`, q: `${'They'} will stay in the family forever.`, c: ['Hip hip hooray! 🎉'], s: p => 'Turned 100 and got a card from the King. Staying in the family forever! 💛' }
};

// ---------- screens ----------
let view = { name: 'house' };
const pendingBabies = [];
function nextBaby() { const id = pendingBabies.shift(); if (id && byId(id)) { go({ name: 'newbaby', parent: id }); return true; } return false; }
function go(v) { view = v; render(); }
function render() {
  if (!mum()) return makeMum();
  if (view.name === 'wardrobe') return wardrobe();
  if (view.name === 'newbaby') return newBaby();
  if (view.name === 'settings') return settings();
  return house();
}

// ----- creator (mum, babies, wardrobe share this) -----
function tilesHtml(p, key, list) {
  return `<div class="tiles">${list.map(([id, name]) => `<button class="tile${p[key] === id ? ' on' : ''}" data-act="set" data-k="${key}" data-v="${id}">${P.draw(Object.assign({}, p, { [key]: id }))}<span>${esc(name)}</span></button>`).join('')}</div>`;
}
function swatchHtml(p, key, list, isHair) {
  return `<div class="swatches">${list.map((c, i) => { const v = isHair ? c.id : key === 'skin' ? i : c; const hex = isHair ? c.hex : c; return `<button class="sw${p[key] === v ? ' on' : ''}" style="background:${hex}" data-act="set" data-k="${key}" data-v="${v}" aria-label="colour"></button>`; }).join('')}</div>`;
}
function editorTabs(p, tab, kinds) {
  const T = {
    skin: ['Skin', () => swatchHtml(p, 'skin', P.SKINS)],
    hair: ['Hair', () => (stage(p) === 'baby' ? '<p class="small">Babies just have a little curl for now!</p>' : tilesHtml(p, 'hairStyle', P.HAIR_STYLES)) + '<h3>Hair colour</h3>' + swatchHtml(p, 'hairColour', P.HAIRS, true)],
    top: ['Top', () => (stage(p) === 'baby' ? '<h3>Babygrow colour</h3>' : tilesHtml(p, 'topStyle', P.TOPS) + '<h3>Colour</h3>') + swatchHtml(p, 'top', P.CLOTHES)],
    bottom: ['Bottoms', () => stage(p) === 'baby' ? '<p class="small">Babies wear babygrows.</p>' : tilesHtml(p, 'bottomStyle', P.BOTTOMS) + '<h3>Colour</h3>' + swatchHtml(p, 'bottom', P.CLOTHES) + '<h3>Shoes</h3>' + swatchHtml(p, 'shoes', P.CLOTHES)],
    extra: ['Extras', () => tilesHtml(p, 'extra', P.EXTRAS) + '<h3>Colour</h3>' + swatchHtml(p, 'extraColour', P.CLOTHES) + (stage(p) === 'baby' ? `<h3>Dummy</h3><div class="row"><button class="btn${p.dummy ? ' pink' : ''}" data-act="dummy">${p.dummy ? 'Dummy in' : 'No dummy'}</button></div>` : '')]
  };
  return `<nav class="tabs">${kinds.map(k => `<button class="tab${tab === k ? ' on' : ''}" data-act="etab" data-k="${k}">${T[k][0]}</button>`).join('')}</nav><div class="opts">${T[tab][1]()}</div>`;
}
function editorScreen(title, p, kinds, extraTop, doneLabel) {
  view.tab = view.tab || kinds[0];
  app.innerHTML = `<header class="top"><button class="btn" data-act="cancel">‹ Back</button><h1>${title}</h1><button class="btn pink" data-act="done">${doneLabel}</button></header>
    <div class="editor"><div class="preview">${P.draw(p)}</div><div class="panel">${extraTop || ''}${editorTabs(p, view.tab, kinds)}</div></div>`;
}
function refreshEditor() {
  const p = view.p, pv = app.querySelector('.preview'), panel = app.querySelector('.panel');
  if (pv) pv.innerHTML = P.draw(p);
  const keep = panel.querySelector('.opts') ? panel.querySelector('.opts').scrollTop : 0;
  const wrap = document.createElement('div'); wrap.innerHTML = editorTabs(p, view.tab, view.kinds);
  panel.querySelector('nav.tabs').replaceWith(wrap.firstElementChild);
  panel.querySelector('.opts').replaceWith(wrap.lastElementChild);
  panel.querySelector('.opts').scrollTop = keep;
}

function makeMum() {
  if (!view.p || !view.p.mum) {
    view = { name: 'makemum', p: { mum: true, age: 30, skin: 1, hairColour: 'brown', hairStyle: 'long', top: '#b68cff', topStyle: 'dress', bottom: '#5b8def', bottomStyle: 'trousers', shoes: '#3b3640', extra: 'none', extraColour: '#ff4f8b', name: '' }, kinds: ['skin', 'hair', 'top', 'bottom', 'extra'] };
  }
  app.innerHTML = `<div class="welcome"><h1>My Family</h1><p>Be a mum, have as many children as you like, and look after them until they are 100!</p></div>`;
  const div = document.createElement('div'); app.appendChild(div);
  const p = view.p;
  div.innerHTML = `<div class="editor"><div class="preview">${P.draw(p)}</div><div class="panel">
    <h3>First, make yourself. You are the mum!</h3>
    <div class="row"><input class="field" id="pname" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="Your name (or just Mum)" value="${esc(p.name)}"></div>
    ${editorTabs(p, view.tab || 'skin', view.kinds)}
    <div class="row end"><button class="btn pink big" data-act="mumdone">Next: have a baby! 👶</button></div></div></div>`;
  view.tab = view.tab || 'skin';
}

function newBaby() {
  const v = view;
  if (!v.p) {
    const par = v.parent ? byId(v.parent) : mum();
    const boy = Math.random() < 0.5;
    v.p = { id: newId(), boy, age: 0, skin: par.skin, hairColour: Math.random() < 0.7 ? par.hairColour : pick(P.HAIRS.slice(0, 7)).id, hairStyle: boy ? 'short' : 'long', top: boy ? '#6fd3ff' : '#ffb3cf', topStyle: 'tee', bottom: '#5b8def', bottomStyle: 'trousers', shoes: '#ffffff', extra: 'none', extraColour: '#ff4f8b', name: pick(boy ? BOYS : GIRLS), dummy: false };
    v.kinds = ['skin', 'hair', 'top', 'extra']; v.tab = 'top';
  }
  const p = v.p, par = v.parent ? byId(v.parent) : null;
  editorScreen(par ? `${esc(par.name)}'s baby` : 'A new baby!', p, v.kinds, `
    <div class="seg big2"><button class="${!p.boy ? 'on' : ''}" data-act="sex" data-v="0">👧 Girl</button><button class="${p.boy ? 'on' : ''}" data-act="sex" data-v="1">👦 Boy</button></div>
    <div class="row"><input class="field" id="bname" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="Baby's name" value="${esc(p.name)}"><button class="btn round" data-act="rname" aria-label="Pick a name">🎲</button></div>`, 'Welcome! 💕');
}

function wardrobe() {
  const src = byId(view.id); if (!src) return go({ name: 'house' });
  if (!view.p) { view.p = JSON.parse(JSON.stringify(src)); view.kinds = ['hair', 'top', 'bottom', 'extra', 'skin']; view.tab = 'top'; }
  editorScreen(`Dress up ${esc(src.name)}`, view.p, view.kinds, '', 'Done ✨');
}

// ----- the house -----
function house() {
  const room = R[S.room] ? S.room : 'living';
  if (!byId(S.sel)) S.sel = (S.people.find(p => !p.mum) || mum()).id;
  const sel = byId(S.sel);
  app.innerHTML = `<header class="top hud">
      <div class="clock">${night() ? '🌙' : '☀️'} Day ${S.day} · ${hourLabel(S.hour)}</div>
      <div class="hbtns"><button class="btn" data-act="baby">👶 <span>New baby</span></button><button class="btn ${S.hour >= 20 ? 'pink pulse' : ''}" data-act="night">🌙 <span>Goodnight</span></button><button class="btn round" data-act="settings" aria-label="Settings">⚙️</button></div>
    </header>
    <nav class="rooms">${Object.entries(R).map(([id, r]) => `<button class="${id === room ? 'on' : ''}" data-act="room" data-r="${id}"><span>${r.icon}</span>${r.name}</button>`).join('')}</nav>
    <section class="scene"><svg class="bg" viewBox="0 0 800 500" preserveAspectRatio="xMidYMax slice">${R[room].draw(night())}</svg>
      <div class="folk">${S.people.map(p => personHtml(p, p.id === S.sel)).join('')}</div></section>
    <section class="card selcard">${selHtml(sel, room)}</section>`;
  const folk = app.querySelector('.folk .on');
  if (folk) folk.scrollIntoView({ block: 'nearest', inline: 'center' });
}
function personHtml(p, on) {
  const low = p.mum ? null : NEEDS.filter(([k]) => p.needs[k] < 35).sort((a, b) => p.needs[a[0]] - p.needs[b[0]])[0];
  return `<button class="pp${on ? ' on' : ''}" data-act="sel" data-id="${p.id}" data-pid="${p.id}">
    ${low ? `<span class="need">${low[1]}</span>` : ''}${P.draw(Object.assign({ stage: stage(p) }, p), { mood: mood(p) })}<span class="nm">${esc(p.name)}</span></button>`;
}
function selHtml(p, room) {
  const st = stage(p);
  const head = `<div class="who"><div class="mini">${P.draw(p, { mood: mood(p) })}</div><div><h2>${esc(p.name)}</h2>
    <p>${p.mum ? 'That\'s you, the mum!' : `${relation(p)} · ${p.age >= 100 ? '100 forever 💛' : 'Age ' + p.age} · ${P.STAGES[st].label}`}${p.job ? ' · ' + esc(p.job) : ''}</p></div></div>`;
  if (p.mum) return head + `<p class="small">Tap one of your family to look after them.</p><div class="acts"><button class="act" data-act="dress"><span>👗</span>Dress up</button><button class="act" data-act="baby"><span>👶</span>Have a baby</button></div>`;
  const bars = `<div class="needs">${NEEDS.map(([k, e, l]) => `<div class="nd" title="${l}"><span>${e}</span><i><b style="width:${Math.round(p.needs[k])}%;background:${p.needs[k] < 30 ? '#ff6f6f' : p.needs[k] < 60 ? '#ffc24f' : '#5fd08f'}"></b></i></div>`).join('')}</div>`;
  const acts = ACTIONS.filter(a => a.room === room && a.who.includes(st) && (!a.winter || isWinter()));
  return head + bars + `<div class="acts">${acts.map(a => `<button class="act" data-act="do" data-a="${a.id}"><span>${a.emoji}</span>${esc(a.label)}</button>`).join('')}
    <button class="act soft" data-act="dress"><span>👗</span>Dress up</button><button class="act soft" data-act="life"><span>📖</span>Life story</button></div>`;
}

function doAction(id) {
  const a = ACTIONS.find(x => x.id === id), p = byId(S.sel); if (!a || !p) return;
  const hours = a.hours || 1;
  for (let h = 0; h < hours; h++) passHour();
  for (const [k, v] of Object.entries(a.fx)) p.needs[k] = Math.max(0, Math.min(100, p.needs[k] + v));
  if (a.hair) { const opts = P.HAIR_STYLES.map(x => x[0]).filter(x => x !== p.hairStyle); p.hairStyle = pick(opts); }
  save(); sfx.pop();
  house();
  speak(p.id, a.emoji + ' ' + pick(a.say));
  if (S.hour === 20) setTimeout(() => toast('It\'s getting late. Time for bed? 🌙'), 900);
}
function passHour() {
  S.hour = Math.min(S.hour + 1, 23);
  for (const p of S.people) {
    if (p.mum) continue;
    const k = ['baby', 'toddler'].includes(stage(p)) ? 1.2 : 1;
    for (const [n, d] of Object.entries(DECAY)) p.needs[n] = Math.max(0, p.needs[n] - d * k);
  }
}
function speak(id, text) {
  const el = app.querySelector(`.pp[data-pid="${id}"]`); if (!el) return;
  const b = document.createElement('span'); b.className = 'say'; b.textContent = text; el.appendChild(b);
  const svg = el.querySelector('svg'); svg.classList.remove('hop'); void svg.getBoundingClientRect(); svg.classList.add('hop');
  setTimeout(() => b.remove(), 2200);
}

async function goodnight() {
  sfx.night();
  await modal(`<div class="moon">🌙</div><h2>Goodnight, everyone</h2><p>Everyone snuggles into bed. Sweet dreams!</p><div class="row"><button class="btn pink" data-m="ok">Good morning! ☀️</button></div>`, 'nightm');
  S.day++; S.hour = 7;
  const birthdays = [];
  for (const p of S.people) {
    if (p.mum) continue;
    p.needs.sleep = 100;
    p.needs.food = Math.max(0, p.needs.food - 25); p.needs.clean = Math.max(0, p.needs.clean - 15); p.needs.fun = Math.max(0, p.needs.fun - 10);
    if (p.age >= 100) continue;
    p.bdayIn = (p.bdayIn ?? S.speed) - 1;
    if (p.bdayIn <= 0) { p.bdayIn = S.speed; birthdays.push(p); }
  }
  save(); house();
  for (const p of birthdays) await birthday(p);
  nextBaby();
}
async function birthday(p) {
  const before = stage(p);
  p.age = Math.min(100, p.age + (p.age < 20 ? 1 : 5));
  const after = stage(p);
  story(p, `Turned ${p.age}. 🎂`);
  save(); house(); confetti(); sfx.chime();
  const grow = before !== after ? `<p class="grow">${esc(p.name)} is ${after === 'toddler' ? 'a toddler' : after === 'child' ? 'a big kid' : after === 'teen' ? 'a teenager' : after === 'adult' ? 'all grown up' : after === 'elder' ? 'a grandparent age now' : '100 and will stay in the family forever'}! 🌟</p>` : '';
  await modal(`${cake(p.age)}<h2>Happy ${ord(p.age)} birthday, ${esc(p.name)}!</h2><div class="bdp">${P.draw(p)}</div>${grow}<div class="row"><button class="btn pink" data-m="ok">🎉 Hooray!</button></div>`, 'bday');
  const m = MS[p.age];
  if (m) await milestone(p, m);
}
async function milestone(p, m) {
  let html = `<h2>${esc(m.t(p))}</h2><div class="bdp">${P.draw(p)}</div><p>${esc(m.q.replace('they', she(p)).replace('their', her(p)).replace('They', she(p)[0].toUpperCase() + she(p).slice(1)))}</p>`;
  if (m.input) html += `<div class="row"><input class="field" maxlength="20" autocomplete="off" autocapitalize="words" placeholder="Name" value="${pick(p.boy ? BOYS : GIRLS)}"><button class="btn round" data-m="rname" data-boy="${Math.random() < 0.5 ? 1 : 0}">🎲</button></div><div class="row"><button class="btn pink" data-m="ok">That's it!</button></div>`;
  else html += `<div class="choices">${m.c.map((c, i) => `<button class="btn${i === 0 ? ' pink' : ''}" data-m="${i}">${esc(c)}</button>`).join('')}</div>`;
  const r = await modal(html, 'ms');
  const choice = m.input ? (r.v || pick(GIRLS)) : m.c[+r.a] || m.c[0];
  if (m.set) p[m.set] = choice.replace(/\s*\S+$/u, '').trim() || choice;
  if (m.partner && choice.startsWith('Get married')) {
    const rr = await modal(`<h2>Who is ${esc(p.name)} marrying?</h2><div class="row"><input class="field" maxlength="20" autocomplete="off" autocapitalize="words" value="${pick([...BOYS, ...GIRLS])}"><button class="btn round" data-m="rname" data-boy="${p.boy ? 0 : 1}">🎲</button></div><div class="row"><button class="btn pink" data-m="ok">💍 Wedding time!</button></div>`, 'ms');
    p.partner = rr.v || pick(BOYS);
    confetti(); sfx.chime();
  }
  const line = m.s(p, choice);
  if (line) story(p, line);
  save(); house();
  if (m.baby && choice.startsWith('Yes')) pendingBabies.push(p.id);
}

async function lifeStory(p) {
  const list = (p.story || []).map(e => `<li><b>Day ${e.d}</b> ${esc(e.t)}</li>`).join('') || '<li>Nothing yet. Their story is just beginning!</li>';
  const kids = S.people.filter(q => q.parent === p.id).map(q => esc(q.name));
  await modal(`<div class="bdp">${P.draw(p)}</div><h2>${esc(p.name)}'s life story</h2>
    <p class="small">${relation(p)}${p.partner ? ` · married to ${esc(p.partner)}` : ''}${p.hobby ? ` · loves ${esc(p.hobby.toLowerCase())}` : ''}${kids.length ? ` · children: ${kids.join(', ')}` : ''}</p>
    <ol class="life">${list}</ol><div class="row"><button class="btn pink" data-m="ok">Close</button></div>`, 'lifem');
}

function settings() {
  const kids = S.people.filter(p => !p.mum);
  app.innerHTML = `<header class="top"><button class="btn" data-act="home">‹ Back</button><h1>Settings</h1><span class="spacer"></span></header>
    <div class="card"><h2>Birthdays</h2><p class="small">How often does everyone have a birthday?</p>
      <div class="seg">${[[1, 'Every night'], [2, 'Every 2 nights'], [3, 'Every 3 nights']].map(([n, l]) => `<button class="${S.speed === n ? 'on' : ''}" data-act="speed" data-n="${n}">${l}</button>`).join('')}</div></div>
    <div class="card"><h2>Sounds</h2><button class="btn${S.sound ? ' pink' : ''}" data-act="sound">${S.sound ? '🔊 On' : '🔇 Off'}</button></div>
    <div class="card"><h2>Your family</h2><p>${kids.length} in the family, ${S.day} days so far.</p>
      <div class="famlist">${kids.map(p => `<span>${esc(p.name)} (${p.age >= 100 ? '100+' : p.age})</span>`).join('')}</div></div>
    <div class="card"><h2>Privacy</h2><p class="small">Everything stays on this device. No accounts, no ads and nothing is ever sent anywhere.</p></div>
    <div class="card"><h2>Start again</h2><p class="small">This clears the whole family. It can't be undone.</p><button class="btn" data-act="reset">Start a new family</button></div>`;
}

// ---------- events ----------
app.addEventListener('input', e => {
  if (e.target.id === 'pname' && view.p) view.p.name = e.target.value.slice(0, 20);
  if (e.target.id === 'bname' && view.p) view.p.name = e.target.value.slice(0, 20);
});
app.addEventListener('click', async e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const a = b.dataset.act;
  if (a !== 'do') sfx.tap();
  switch (a) {
    case 'room': S.room = b.dataset.r; save(); house(); break;
    case 'sel': S.sel = b.dataset.id; save(); house(); break;
    case 'do': doAction(b.dataset.a); break;
    case 'night': goodnight(); break;
    case 'baby': go({ name: 'newbaby' }); break;
    case 'settings': go({ name: 'settings' }); break;
    case 'home': go({ name: 'house' }); break;
    case 'life': lifeStory(byId(S.sel)); break;
    case 'dress': go({ name: 'wardrobe', id: S.sel }); break;
    case 'etab': view.tab = b.dataset.k; refreshEditor(); break;
    case 'set': {
      const k = b.dataset.k; let v = b.dataset.v;
      if (k === 'skin') v = +v;
      view.p[k] = v; refreshEditor(); break;
    }
    case 'dummy': view.p.dummy = !view.p.dummy; refreshEditor(); break;
    case 'sex': { const p = view.p, boy = b.dataset.v === '1'; if (p.boy !== boy) { p.boy = boy; p.name = pick(boy ? BOYS : GIRLS); p.top = boy ? '#6fd3ff' : '#ffb3cf'; p.hairStyle = boy ? 'short' : 'long'; } render(); break; }
    case 'rname': { view.p.name = pick(view.p.boy ? BOYS : GIRLS); const inp = document.getElementById('bname'); if (inp) inp.value = view.p.name; break; }
    case 'mumdone': {
      const p = view.p; p.id = newId(); p.name = (p.name || '').trim() || 'Mum'; p.needs = {};
      S.people = [p]; S.sel = p.id; save();
      go({ name: 'newbaby' }); break;
    }
    case 'cancel': go({ name: 'house' }); break;
    case 'done': {
      if (view.name === 'newbaby') {
        const p = view.p, par = view.parent ? byId(view.parent) : null;
        p.name = (p.name || '').trim() || pick(p.boy ? BOYS : GIRLS);
        p.needs = { food: 70, sleep: 80, fun: 70, clean: 80, love: 90 };
        p.bdayIn = S.speed; p.parent = par ? par.id : mum().id; p.born = S.day; p.story = [];
        story(p, par ? `Born to ${par.name}${par.partner ? ' and ' + par.partner : ''}. Welcome to the family! 💕` : 'Born! Welcome to the world, little one. 💕');
        if (par) story(par, `Had a baby called ${p.name}! 👶`);
        S.people.push(p); S.sel = p.id; S.room = 'bedroom'; save();
        if (nextBaby()) { confetti(); sfx.chime(); break; }
        go({ name: 'house' }); confetti(); sfx.chime();
        setTimeout(() => speak(p.id, '👶 Hello!'), 300);
        toast(par ? `${p.name} is your new grandchild! 💕` : `Welcome, ${p.name}! 💕`);
      } else if (view.name === 'wardrobe') {
        const i = S.people.findIndex(q => q.id === view.id);
        if (i >= 0) { const keep = S.people[i]; S.people[i] = Object.assign(keep, view.p, { needs: keep.needs, story: keep.story, age: keep.age }); }
        save(); go({ name: 'house' }); speak(view.id || S.sel, '✨ Love it!');
      }
      break;
    }
    case 'speed': S.speed = +b.dataset.n; for (const p of S.people) if (p.bdayIn > S.speed) p.bdayIn = S.speed; save(); settings(); break;
    case 'sound': S.sound = !S.sound; save(); settings(); break;
    case 'reset': {
      const r = await modal(`<h2>Start a new family?</h2><p>Everyone in this family will be gone for good.</p><div class="row"><button class="btn pink" data-m="no">Keep my family</button><button class="btn" data-m="yes">Start again</button></div>`);
      if (r.a === 'yes') { const r2 = await modal(`<h2>Are you really sure?</h2><div class="row"><button class="btn pink" data-m="no">No, keep them</button><button class="btn" data-m="yes">Yes, start again</button></div>`); if (r2.a === 'yes') { S = fresh(); save(); view = { name: 'house' }; render(); } }
      break;
    }
  }
});

render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
