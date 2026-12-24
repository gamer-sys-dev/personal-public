// Ground Up: the story screen, the puzzle board, undo, practice levels, and notes on what's fun. Save is localStorage groundup.v1.
(function () {
'use strict';
const P = window.PUZ, ST = window.STORY, SC = window.SCENE, $ = q => document.querySelector(q), KEY = 'groundup.v1';
let S = { done: {}, notes: {}, seen: {}, mute: 0 }; try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
if (!S.story || !Array.isArray(S.story.q)) S.story = { name: '', cash: 3, q: [], on: 0, met: 0, paint: '', end: 0, tries: {} };
const Y = S.story, NJ = ST.JOBS.length;
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- sound ----------
let ac; const tone = (f, d, type, v, to, at) => { if (S.mute) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (at || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v || .06, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d); } catch (e) {} };
const buzz = p => { try { if (!S.mute && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
const SND = { tick: () => tone(420, .04, 'triangle', .05), pick: () => tone(300, .05, 'triangle', .05, 380), drop: () => { tone(190, .09, 'triangle', .1, 110); buzz(8); }, no: () => { tone(150, .14, 'square', .03, 110); buzz(20); }, out: () => { tone(320, .22, 'triangle', .08, 760); buzz(12); }, car: () => tone(110, .3, 'sawtooth', .035, 240), screw: () => { tone(700, .12, 'square', .018, 1300); buzz(6); }, water: () => { for (let i = 0; i < 6; i++) tone(260 + i * 60, .12, 'sine', .05, 420 + i * 60, i * .07); }, win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, .24, 'triangle', .08, 0, i * .09)); buzz([20, 40, 40]); }, fail: () => { tone(300, .3, 'triangle', .07, 170); }, fix: () => { [180, 180, 240].forEach((f, i) => tone(f, .07, 'square', .05, 90, i * .16)); tone(620, .5, 'sine', .05, 1240, .5); }, cash: () => { tone(880, .08, 'square', .03); tone(1320, .2, 'square', .03, 0, .08); }, van: () => { for (let i = 0; i < 3; i++) tone(70, .22, 'sawtooth', .05, 95, i * .34); tone(80, 1.6, 'sawtooth', .05, 150, 1.05); } };

// ---------- board ----------
const cv = $('#cv'), g = cv.getContext('2d'); let id = null, n = 0, job = null, G = null, hist = [], over = 0, timers = [], K = 1, ox = 0, oy = 0, last = 0, bits = [];
const later = (f, s) => timers.push(setTimeout(f, s * 1000));
const fit = () => { const r = $('.stage').getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1); if (!r.width) return; cv.width = r.width * d; cv.height = r.height * d; K = Math.min(r.width / 400, r.height / 600); ox = (r.width - 400 * K) / 2; oy = (r.height - 600 * K) / 2; g.d = d; };
const api = {
  push: s => { hist.push(s); if (hist.length > 300) hist.shift(); }, snd: k => SND[k] && SND[k](), say,
  win(clean, wait) { over = 1; later(() => { SND.win(); for (let i = 0; i < 40; i++) bits.push({ x: 200, y: 300, a: Math.random() * 6.3, v: 120 + Math.random() * 260, t: 0, c: window.PUZ_H.COL[i % 8] }); if (job == null) { const D = S.done[id] = S.done[id] || {}; D[n] = Math.max(D[n] || 0, clean ? 2 : 1); save(); } later(() => end(true, clean), .55); }, .3 + (wait || 0)); },
  fail(why, wait) { over = 1; later(() => { SND.fail(); end(false, 0, why); }, .35 + (wait || 0)); },
};
let sayT = 0; function say(t) { const e = $('.say'); e.textContent = t; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), 1900); }
// play job j of the story, or level lv of a puzzle in practice
function openJob(j) { const l = LEVELS.story[j]; open(l.p, j, ST.JOBS[j].paint ? { ...l.lv, col: Y.paint } : l.lv); }
function open(k, lv, own) {
  timers.forEach(clearTimeout); timers = []; id = k; n = lv; hist = []; over = 0; bits = []; job = own ? lv : null; G = P[k].make(own || LEVELS[k][lv], api);
  document.body.className = 'play'; $('.sheet-wrap').hidden = true; $('.p-name').textContent = own ? ST.JOBS[lv].t : P[k].name; $('.p-lv').textContent = own ? P[k].name : 'Level ' + (lv + 1); $('.rate').textContent = own ? 'Get a hand' : 'Rate it'; const l = own || LEVELS[k][lv], nail = l.blocks && l.blocks.some(b => b.hold), shut = l.blocks && l.gates.some(q => q.shut); $('.how').textContent = nail || shut ? `${nail && shut ? 'Nailed blocks and shuttered gates have a number. They free up' : nail ? 'Nailed blocks have a number. They come loose' : 'Shuttered gates have a number. They open'} once that many blocks are out.` : own && ST.JOBS[lv].paint ? P[k].how.replace('bit of floor', 'panel') : P[k].how; $('.say').classList.remove('on'); fit();
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const at = document.body.className; if (at === 'home') return drawHome(now / 1000); if (at === 'story') return drawStory(now / 1000, dt); if (!G || at !== 'play') return;
  g.setTransform(g.d, 0, 0, g.d, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(g.d * K, 0, 0, g.d * K, g.d * ox, g.d * oy); g.globalAlpha = 1; G.draw(g, now / 1000, dt);
  for (const b of bits) { b.t += dt; g.globalAlpha = Math.max(0, 1 - b.t); g.fillStyle = b.c; g.save(); g.translate(b.x + Math.cos(b.a) * b.v * b.t, b.y + Math.sin(b.a) * b.v * b.t + 260 * b.t * b.t); g.rotate(b.a + b.t * 6); g.fillRect(-4, -6, 8, 12); g.restore(); } bits = bits.filter(b => b.t < 1); g.globalAlpha = 1;
  const i = G.info(); if ($('.info').textContent !== i) $('.info').textContent = i; $('[data-a=undo]').disabled = !hist.length || over;
}
let pid = null; const xy = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left - ox) / K, (e.clientY - r.top - oy) / K]; };
cv.addEventListener('pointerdown', e => { e.preventDefault(); if (over || pid != null || !G) return; pid = e.pointerId; try { cv.setPointerCapture(pid); } catch (x) {} G.down(...xy(e)); });
cv.addEventListener('pointermove', e => { if (e.pointerId !== pid || !G) return; const all = e.getCoalescedEvents ? e.getCoalescedEvents() : []; for (const q of all.length ? all : [e]) if (!over) G.move(...xy(q)); });
const lift = e => { if (e.pointerId !== pid) return; pid = null; if (G && !over) G.up(); }; cv.addEventListener('pointerup', lift); cv.addEventListener('pointercancel', lift);
document.addEventListener('touchmove', e => { if (e.target === cv) e.preventDefault(); }, { passive: false }); window.addEventListener('resize', fit);

// ---------- finishing, and what you thought ----------
const FUN = [['fun', 'Love it'], ['ok', 'It\u2019s alright'], ['no', 'Drop it']], HARD = [['easy', 'Too easy'], ['right', 'About right'], ['hard', 'Too hard']];
const ask = k => { const N = S.notes[k] || {}, row = (f, o) => `<div class="pick" role="group">${o.map(([v, t]) => `<button data-n="${f}" data-v="${v}" aria-pressed="${N[f] === v}">${t}</button>`).join('')}</div>`; return `<div class="ask" data-k="${k}"><h3>What did you think of ${k === 'story' ? 'the opening' : esc(P[k].name.toLowerCase())}?</h3>${row('fun', FUN)}${row('hard', HARD)}<textarea rows="2" maxlength="600" placeholder="Anything you\u2019d change" aria-label="Anything you\u2019d change">${esc(N.t || '')}</textarea></div>`; };
function sheet(h) { $('.sheet').innerHTML = h; $('.sheet-wrap').hidden = false; }
function end(won, clean, why) {
  if (job != null) return jobEnd(won, clean, why);
  const more = n < LEVELS[id].length - 1;
  sheet(won ? `<h2>${clean ? 'Clean finish' : 'Done'}</h2><p>${clean ? 'A tidy job.' : 'That works, though there\u2019s a tidier way.'}</p><div class="btns">${more ? '<button class="big" data-a="next">Next level</button>' : '<button class="big" data-a="menu">Back to the board</button>'}<button data-a="again">Play again</button></div>${ask(id)}`
    : `<h2>Not this time</h2><p>${esc(why)} It costs nothing to have another go.</p><div class="btns"><button class="big" data-a="again">Start again</button>${hist.length ? '<button data-a="undo">Take back one move</button>' : ''}</div>`);
}

// ---------- the story ----------
const esc2 = t => esc(t.replace('{name}', Y.name || 'You')), nameOf = w => w === 'you' ? Y.name || 'You' : ST.WHO[w];
const sc = $('#sc'), hc = $('#hc'); let view = 0, lines = null, li = 0, after = null, pop = null, go = null, sfit = null;
const next = () => Y.q.length, chOf = () => Y.end ? 2 : Math.min(1, Y.met - 1 < 0 ? 0 : Y.met - 1), look = () => ({ paint: Y.paint || undefined, go: go ? Math.min(1, go.t / 2.6) : 0 });
function size(c, W, H, cover, cy) { const r = c.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w) return null; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const k = (cover ? Math.max : Math.min)(w / W, h / H), f = { k, x: (w - W * k) / 2, y: cover ? (cy || 0) : (h - H * k) / 2, d }; const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(k, 0, 0, k, f.x, f.y); return [x, f]; }
const clip = (x, f) => { x.save(); x.beginPath(); f ? x.roundRect(0, 0, SC.W, SC.H, f) : x.rect(0, 0, SC.W, SC.H); x.clip(); };
// scenes read each job as 0 not done, 1 patched, 2 proper
const state = () => ST.JOBS.map((_, i) => pop && pop.j === i && pop.t < .75 ? pop.was : Y.q[i] || 0);
function drawHome(t) { const z = size(hc, SC.W, SC.H * 1.1, 1); if (!z) return; clip(z[0], 0); SC.draw(z[0], chOf(), state(), look(), t); z[0].restore(); }
function drawStory(t, dt) {
  const z = size(sc, SC.W, SC.H); if (!z) return; const [x, f] = z; sfit = f; if (go) go.t += dt; clip(x, 14); SC.draw(x, view, state(), look(), t);
  if (pop && ST.JOBS[pop.j].ch === view) { // the repair lands in a burst of dust
    pop.t += dt; const [a, b] = ST.JOBS[pop.j].at, k = pop.t; if (k < 1.6) for (let i = 0; i < 16; i++) { const an = i * 2.4, u = Math.min(1, k / .75), r = 12 + (i % 4) * 11 * u + u * 26, o = k < .75 ? .85 : Math.max(0, .85 - (k - .75) * 1.4); x.globalAlpha = o; x.fillStyle = i % 3 ? '#e9dcc0' : '#fff7e2'; x.beginPath(); x.arc(a + Math.cos(an) * r, b + Math.sin(an) * r * .7 - k * 8, 13 + (i % 3) * 5, 0, 7); x.fill(); }
    if (pop.q > 1 && k > .75 && k < 2.6) for (let i = 0; i < 10; i++) { const an = i * .63, r = 20 + (k - .75) * 42, o = Math.max(0, 1 - (k - .75) / 1.8), X = a + Math.cos(an) * r, Z = b + Math.sin(an) * r; x.globalAlpha = o; x.fillStyle = '#ffd23f'; x.beginPath(); x.moveTo(X, Z - 7); x.lineTo(X + 2, Z - 2); x.lineTo(X + 7, Z); x.lineTo(X + 2, Z + 2); x.lineTo(X, Z + 7); x.lineTo(X - 2, Z + 2); x.lineTo(X - 7, Z); x.lineTo(X - 2, Z - 2); x.fill(); } x.globalAlpha = 1; if (k > 2.6) pop = null; }
  else if (!lines && !go && next() < NJ && ST.JOBS[next()].ch === view) { const [a, b] = ST.JOBS[next()].at, y = b - 14 - Math.abs(Math.sin(t * 2.6)) * 7; x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(a, b + 6, 11, 4, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a, y - 20, 19, 0, 7); x.fill(); x.fillStyle = '#ffd23f'; x.beginPath(); x.moveTo(a - 9, y - 9); x.lineTo(a, y + 4); x.lineTo(a + 9, y - 9); x.fill(); x.beginPath(); x.arc(a, y - 20, 16, 0, 7); x.fill(); x.fillStyle = '#22302f'; x.font = '900 21px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', a, y - 19); }
  x.restore();
}
function talk(l, then) { lines = l; li = 0; after = then; panel(); }
function step(skip) { if (!lines) return; if (skip || ++li >= lines.length) { const f = after; lines = after = null; f ? f() : panel(); } else { SND.tick(); panel(); } }
// what the panel under the picture shows
function panel() {
  const p = $('.s-panel'), done = Y.q.filter(Boolean).length; $('.s-name').textContent = view === 2 ? 'Out of town' : ST.CH[view].name; $('.s-lv').textContent = `${done} of ${NJ} jobs`; $('.cash').textContent = '\u00a3' + Y.cash;
  const places = [0, 1, 2].slice(0, chOf() + 1); $('.tabs').hidden = places.length < 2 || !!lines || !!go; $('.tabs').innerHTML = places.map(c => `<button data-view="${c}" aria-pressed="${c === view}">${c === 2 ? 'The house' : ST.CH[c].name}</button>`).join('');
  if (go) { p.innerHTML = '<div><h3>And you\u2019re off</h3><p>Mind the gatepost.</p></div>'; return; }
  if (lines) { const [w, t] = lines[li]; p.innerHTML = `<button class="talk ${w ? '' : 'nar'}" data-a="say">${w ? '<canvas width="216" height="216" aria-hidden="true"></canvas>' : ''}<span>${w ? `<b>${esc(nameOf(w))}</b>` : ''}${esc2(t)}</span></button><div class="t-btns">${lines.length > 1 ? '<button data-a="skip">Skip</button>' : '<span></span>'}<button class="main" data-a="say">${li < lines.length - 1 ? 'Next' : 'Right'}</button></div>`; const c = p.querySelector('canvas'); if (c) SC.face(c.getContext('2d'), w, 216); return; }
  const j = next(), J = ST.JOBS[j], bad = ST.JOBS.map((q, i) => i).filter(i => ST.JOBS[i].ch === view && Y.q[i] === 1);
  const redo = bad.length ? `<div class="redo"><p>Patched up. Finish one clean to do it properly.</p>${bad.map(i => `<button data-job="${i}"><span>${esc(ST.JOBS[i].t)}</span><span>${ST.JOBS[i].pay[1] > ST.JOBS[i].pay[0] ? '+\u00a3' + (ST.JOBS[i].pay[1] - ST.JOBS[i].pay[0]) : 'Redo'}</span></button>`).join('')}</div>` : '';
  if (J && J.ch === view) p.innerHTML = `<div><h3>${esc(J.t)}</h3><p>${esc(J.note)}. ${P[LEVELS.story[j].p].name}${J.pay[1] ? `, \u00a3${J.pay[0]} patched or \u00a3${J.pay[1]} done properly` : ''}.</p></div><button class="main" data-a="job">Do the job</button>${redo}`;
  else if (view === 2) p.innerHTML = `<div><h3>That\u2019s the opening done</h3><p>${Y.q.every(q => q > 1) ? 'Every job done properly, too.' : 'The house comes next. There are patched jobs back at the arches or the yard if you want them right.'}</p></div>${ask('story')}`;
  else p.innerHTML = `<div><h3>${bad.length ? 'Nearly right' : 'All done properly here'}</h3><p>${J ? 'The next job\u2019s at the yard.' : 'You can look back whenever you like.'}</p></div>${redo}`;
}
function story() {
  timers.forEach(clearTimeout); timers = []; G = null; job = null; go = null; pop = null; lines = null; document.body.className = 'story'; $('.sheet-wrap').hidden = true; view = chOf();
  if (!Y.name) return sheet('<h2>What do they call you?</h2><p>It stays on this phone.</p><input id="nm" maxlength="14" autocomplete="off" aria-label="Your name" placeholder="Your name"><div class="btns"><button class="big" data-a="name">Start</button></div>'), panel();
  arrive();
}
// first time in a place, then anything a reload cut short
function arrive() {
  const c = next() < NJ ? ST.JOBS[next()].ch : 1; if (next() >= NJ && !Y.end) return leaveTown();
  if (!Y.end && Y.met <= c) { Y.met = c + 1; view = c; save(); return talk(ST.CH[c].open); } panel();
}
function start() { const j = next(), J = ST.JOBS[j]; if (!J) return; talk(J.pre, () => { if (J.paint) { sheet(`<h2>Pick a tin</h2><div class="tins">${ST.PAINT.map(([t, c]) => `<button data-tin="${c}"><i style="background:${c}"></i>${t}</button>`).join('')}</div>`); panel(); } else openJob(j); }); }
function jobEnd(won, clean, why) {
  const T = Y.tries[job] = (Y.tries[job] || 0) + (won ? 0 : 1); save();
  if (!won) return sheet(`<h2>Not this time</h2><p>${esc(why)} It costs nothing to have another go.</p><div class="btns"><button class="big" data-a="again">Start again</button>${hist.length ? '<button data-a="undo">Take back one move</button>' : ''}${T > 1 && !Y.q[job] ? '<button data-a="hand">Get a hand</button>' : ''}</div>`);
  const again = Y.q[job]; sheet(`<h2>${clean ? 'Done properly' : 'Patched up'}</h2><p>${clean ? 'That\u2019ll last.' : again ? 'Same as it was. A cleaner finish puts it right.' : 'It\u2019ll hold. A cleaner finish does it properly, now or later.'}</p>${rows(job)}<div class="btns"><button class="big" data-a="take" data-q="${clean ? 2 : 1}">${clean || !again ? 'See it' : 'Leave it'}</button>${clean ? '' : '<button data-a="again">Try for clean</button>'}</div>`);
}
const rows = j => { const N = S.notes['job' + j] || {}; return `<div class="ask" data-k="job${j}"><h3>How was that one?</h3><div class="pick" role="group">${HARD.map(([v, t]) => `<button data-n="hard" data-v="${v}" aria-pressed="${N.hard === v}">${t}</button>`).join('')}</div></div>`; };
// put the repair in the picture, pay up, then let them talk
function take(j, q) {
  const J = ST.JOBS[j], was = Y.q[j] || 0, up = Math.max(was, q), pay = J.pay[up - 1] - (was ? J.pay[was - 1] : 0); Y.q[j] = up; Y.cash += pay; let toLeave = false;
  const cost = !was && j + 1 < NJ && ST.CH[J.ch].cost && j === ST.JOBS.findIndex(x => x.ch === J.ch) ? ST.CH[J.ch].cost : 0; Y.cash -= cost; toLeave = !was && J.last; save();
  timers.forEach(clearTimeout); timers = []; G = null; job = null; document.body.className = 'story'; $('.sheet-wrap').hidden = true; view = J.ch; lines = null;
  if (up === was) return panel();
  pop = { j, q: up, was, t: 0 }; SND.fix(); if (pay) later(SND.cash, 1); $('.s-panel').innerHTML = `<div><h3>${esc(J.t)}</h3><p>${up > 1 ? 'Done properly.' : 'Patched up.'}${pay ? ` You\u2019re paid \u00a3${pay}.` : ''}</p></div>`; $('.cash').textContent = '\u00a3' + (Y.cash + cost); $('.tabs').hidden = true;
  later(() => { if (document.body.className !== 'story') return; if (was) return panel(); talk(J.post, () => toLeave ? leaveTown() : arrive()); }, 1.9);
}
function leaveTown() { view = 1; lines = null; go = { t: 0 }; panel(); SND.van(); later(() => { go = null; Y.end = 1; view = 2; save(); if (document.body.className === 'story') talk(ST.END); }, 3); }
sc.addEventListener('click', e => { if (lines) return step(); if (go || pop || !sfit || next() >= NJ || ST.JOBS[next()].ch !== view) return; const r = sc.getBoundingClientRect(), x = ((e.clientX - r.left) * sfit.d - sfit.x) / sfit.k, y = ((e.clientY - r.top) * sfit.d - sfit.y) / sfit.k, [a, b] = ST.JOBS[next()].at; if (Math.hypot(x - a, y - b + 26) < 46) start(); });
function home() {
  timers.forEach(clearTimeout); timers = []; G = null; job = null; go = null; pop = null; lines = null; document.body.className = 'home'; $('.sheet-wrap').hidden = true; const c = next();
  $('.h-p').textContent = !Y.name ? 'You\u2019ve got \u00a33, a good coat and two hands that know how to fix things.' : Y.end ? 'The van\u2019s on the road. The house is next.' : `Next: ${ST.JOBS[Math.min(c, NJ - 1)].t.toLowerCase().replace('bev', 'Bev')}. ${c} of ${NJ} jobs done.`;
  $('.h-btns').innerHTML = `<button class="main" data-a="story">${Y.name ? 'Carry on' : 'Start'}</button><div class="row"><button data-a="menu">Practice</button><button data-a="notes">My notes</button><button data-a="mute">${S.mute ? 'Sound off' : 'Sound on'}</button></div>`;
}

// ---------- menu ----------
function menu() {
  timers.forEach(clearTimeout); G = null; id = null; document.body.className = 'menu'; $('.sheet-wrap').hidden = true;
  $('.jobs').innerHTML = P.order.map(k => { const D = S.done[k] || {}, N = S.notes[k] || {}, c = Object.keys(D).length, nx = LEVELS[k].findIndex((_, i) => !D[i]);
    return `<section class="job"><button class="job-top" data-play="${k}" data-l="${nx < 0 ? 0 : nx}"><canvas width="168" height="168" data-t="${k}" aria-hidden="true"></canvas><span><b>${P[k].name}</b><small>${P[k].job}</small><em>${c ? c + ' of 10 done' : 'Not tried yet'}${N.fun ? ' \u00b7 ' + FUN.find(f => f[0] === N.fun)[1] : ''}</em></span></button><div class="lvs">${LEVELS[k].map((_, i) => `<button data-play="${k}" data-l="${i}" class="${D[i] ? D[i] > 1 ? 'clean' : 'done' : ''}" aria-label="${P[k].name} level ${i + 1}${D[i] ? D[i] > 1 ? ', clean finish' : ', done' : ''}">${i + 1}</button>`).join('')}</div></section>`; }).join('');
  document.querySelectorAll('canvas[data-t]').forEach(c => { const x = c.getContext('2d'), q = P[c.dataset.t].make(LEVELS[c.dataset.t][3], { ...api, push() {}, snd() {}, say() {}, win() {}, fail() {} }), k = .4; x.setTransform(k, 0, 0, k, 84 - 200 * k, 84 - (c.dataset.t === 'cars' ? 365 : 300) * k); q.draw(x, 1, 0); });
}
function report() {
  const L = P.order.map(k => { const N = S.notes[k] || {}, D = S.done[k] || {}, c = Object.keys(D).length; if (!c && !N.fun && !N.hard && !N.t) return P[k].name + ': not tried'; return `${P[k].name}: ${[N.fun && FUN.find(f => f[0] === N.fun)[1], N.hard && HARD.find(f => f[0] === N.hard)[1].toLowerCase(), `${c} of 10 done, ${Object.values(D).filter(v => v > 1).length} clean`].filter(Boolean).join(', ')}${N.t ? '. ' + N.t.trim() : ''}`; });
  const lab = (o, v) => v && o.find(f => f[0] === v)[1], N = S.notes.story || {}, J = ST.JOBS.map((q, i) => { const h = lab(HARD, (S.notes['job' + i] || {}).hard), t = Y.tries[i]; return h || t ? `${i + 1} ${q.t}: ${[h && h.toLowerCase(), t && t + (t > 1 ? ' fails' : ' fail')].filter(Boolean).join(', ')}` : ''; }).filter(Boolean);
  return ['Ground Up notes', `Story: ${[`${next()} of ${NJ} jobs, ${Y.q.filter(q => q > 1).length} done properly`, lab(FUN, N.fun), N.hard && lab(HARD, N.hard).toLowerCase()].filter(Boolean).join(', ')}${N.t ? '. ' + N.t.trim() : ''}`, ...J, 'Practice', ...L].join('\n');
}
function notes() { sheet(`<h2>Your notes</h2><p>Copy this and paste it into the chat.</p><textarea class="rep" rows="12" readonly aria-label="Your notes">${esc(report())}</textarea><div class="btns"><button class="big" data-a="copy">Copy notes</button><button data-a="close">Close</button></div>`); }
async function copy(b) { let ok = 0; try { await navigator.clipboard.writeText(report()); ok = 1; } catch (e) { const t = $('.rep'); t.focus(); t.setSelectionRange(0, 99999); try { ok = document.execCommand('copy'); } catch (x) {} } b.textContent = ok ? 'Copied' : 'Select the text and copy it'; }

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
  if (b.dataset.view) { view = +b.dataset.view; return panel(); }
  if (b.dataset.job) return openJob(+b.dataset.job);
  if (b.dataset.tin) { Y.paint = b.dataset.tin; save(); return openJob(next()); }
  if (a === 'home') return home(); if (a === 'story') return story(); if (a === 'job') return start(); if (a === 'say') return step(); if (a === 'skip') return step(1);
  if (a === 'name') { Y.name = $('#nm').value.trim() || 'You'; save(); $('.sheet-wrap').hidden = true; return arrive(); }
  if (a === 'take') return take(job, +b.dataset.q); if (a === 'hand') return take(job, 1);
  if (a === 'leave') return job == null ? menu() : story();
  if (a === 'rate' && job != null) return sheet(Y.q[job] ? '<h2>You\u2019ve got this one</h2><p>It\u2019s already patched, so there\u2019s no harm in leaving it.</p><div class="btns"><button class="big" data-a="close">Keep going</button></div>' : '<h2>Get a hand?</h2><p>Somebody helps you finish it. It counts as patched up, and you can do it properly later.</p><div class="btns"><button class="big" data-a="close">Keep going</button><button data-a="hand">Get a hand</button></div>');
  if (b.dataset.play) return open(b.dataset.play, +b.dataset.l);
  if (b.dataset.n) { const k = b.closest('.ask').dataset.k, N = S.notes[k] = S.notes[k] || {}, f = b.dataset.n; N[f] = N[f] === b.dataset.v ? '' : b.dataset.v; save(); b.parentNode.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', N[f] === q.dataset.v)); return; }
  if (a === 'menu') menu(); else if (a === 'next') open(id, n + 1); else if (a === 'again') job == null ? open(id, n) : openJob(job);
  else if (a === 'undo') { if (!hist.length) return; timers.forEach(clearTimeout); timers = []; over = 0; $('.sheet-wrap').hidden = true; G.load(hist.pop()); SND.tick(); }
  else if (a === 'rate') sheet(ask(id) + '<div class="btns"><button class="big" data-a="close">Save</button></div>'); else if (a === 'close') { $('.sheet-wrap').hidden = true; if (document.body.className === 'menu') menu(); }
  else if (a === 'notes') notes(); else if (a === 'copy') copy(b); else if (a === 'mute') { S.mute = S.mute ? 0 : 1; save(); b.textContent = S.mute ? 'Sound off' : 'Sound on'; }
});
document.addEventListener('input', e => { const a = e.target.closest('.ask'); if (a) { (S.notes[a.dataset.k] = S.notes[a.dataset.k] || {}).t = e.target.value; save(); } });
window.__gu = { get G() { return G; }, get job() { return job; }, open, openJob, menu, home, story, take, end: jobEnd, hist: () => hist, map: (x, y) => { const r = cv.getBoundingClientRect(); return [r.left + ox + x * K, r.top + oy + y * K]; }, S };
document.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'nm') $('[data-a=name]').click(); });
home(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
