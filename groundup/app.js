// Ground Up: the story screen, the puzzle board, undo, practice levels, and notes on what's fun. Save is localStorage groundup.v1.
(function () {
'use strict';
const P = window.PUZ, ST = window.STORY, SC = window.SCENE, FX = window.FIX, $ = q => document.querySelector(q), KEY = 'groundup.v1';
let S = { done: {}, notes: {}, seen: {}, mute: 0 }; try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
if (!S.story || !Array.isArray(S.story.q)) S.story = { cash: 3, q: [], met: 0, paint: '', end: 0, tries: {} };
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
const fit = () => { const r = $('.stage').getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1); if (!r.width) return; cv.width = r.width * d; cv.height = r.height * d; const [a, b] = G && G.tall || [0, 600]; K = Math.min(r.width / 400, r.height / (b - a)); ox = (r.width - 400 * K) / 2; oy = (r.height - (b - a) * K) / 2 - a * K; g.d = d; };
const api = {
  push: s => { hist.push(s); if (hist.length > 300) hist.shift(); }, snd: k => SND[k] && SND[k](), say,
  win(clean, wait) { over = 1; fxq = clean ? 2 : 1; later(() => { SND.win(); for (let i = 0; i < 40; i++) bits.push({ x: 200, y: 300, a: Math.random() * 6.3, v: 120 + Math.random() * 260, t: 0, c: window.PUZ_H.COL[i % 8] }); if (job == null) { const D = S.done[id] = S.done[id] || {}; D[n] = Math.max(D[n] || 0, clean ? 2 : 1); save(); } later(() => end(true, clean), job == null ? .55 : 1.1); }, .3 + (wait || 0)); },
  fail(why, wait) { over = 1; later(() => { SND.fail(); end(false, 0, why); }, .35 + (wait || 0)); },
};
let sayT = 0; function say(t, s) { const e = $('.say'); e.textContent = t; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), s || 1900); }
// play job j of the story, or level lv of a puzzle in practice
function openJob(j) { const l = LEVELS.story[j], lv = l.lv; fxp = 0; fxq = 2; open(l.p, j, l.p === 'paint' ? { ...lv, col: ST.JOBS[j].paint ? Y.paint : '#2c8fa8' } : lv);
  // a line of help the first time something new turns up
  const k = lv.blocks ? lv.gates.some(q => q.shut) ? 'shut' : lv.blocks.some(b => b.hold) ? 'nail' : lv.blocks.every(b => b.d) ? 'rail' : 'gates' : l.p; if (!S.seen[k]) { S.seen[k] = 1; save(); say(TIP[k], 5000); } }
const TIP = { gates: 'Slide each block out through its own colour', rail: 'These only slide the way the arrows point', nail: 'Nailed down till that many blocks are out', shut: 'Shut till that many blocks are out', pipes: 'Tap to turn. Join them all up', wires: 'Join the pairs and fill every square', paint: 'Cover it all without crossing wet paint', cars: 'Send out the colour that\u2019s first in line' };
let fxp = 0, fxq = 2;
function open(k, lv, own) {
  timers.forEach(clearTimeout); timers = []; id = k; n = lv; hist = []; over = 0; bits = []; job = own ? lv : null; G = P[k].make(own || LEVELS[k][lv], api);
  document.body.className = 'play'; $('.p').classList.toggle('own', !!own); $('.sheet-wrap').hidden = true; $('.p-name').textContent = own ? ST.JOBS[lv].t : P[k].name; $('.p-lv').textContent = own ? '' : 'Level ' + (lv + 1); $('.rate').textContent = own ? 'Get a hand' : 'Rate it'; $('.how').textContent = P[k].how; $('.say').classList.remove('on'); fit();
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; const at = document.body.className; if (at === 'home') return drawHome(now / 1000); if (at === 'story') return drawStory(now / 1000, dt); if (at === 'reveal') return drawReveal(now / 1000, dt); if (!G || at !== 'play') return;
  g.setTransform(g.d, 0, 0, g.d, 0, 0); g.clearRect(0, 0, cv.width, cv.height); g.setTransform(g.d * K, 0, 0, g.d * K, g.d * ox, g.d * oy); g.globalAlpha = 1; G.draw(g, now / 1000, dt);
  if (job != null) { const v = G.prog(); fxp += Math.max(-dt * 1.2, Math.min(dt * .9, v - fxp)); const z = size($('#fx'), FX.W, FX.H); if (z) FX.draw(z[0], job, fxp, fxq, now / 1000, Y.paint); }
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
const sc = $('#sc'), hc = $('#hc'); let view = 0, pop = null, go = null, sfit = null, bub = null, old = 0, rev = null;
const next = () => Y.q.length, chOf = () => Y.end ? 2 : next() < NJ ? ST.JOBS[next()].ch : 1, look = () => ({ paint: Y.paint || undefined, go: go ? Math.min(1, go.t / 2.6) : 0 });
function size(c, W, H, cover) { const r = c.getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1), w = Math.round(r.width * d), h = Math.round(r.height * d); if (!w) return null; if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } const k = (cover ? Math.max : Math.min)(w / W, h / H), f = { k, x: (w - W * k) / 2, y: cover ? 0 : (h - H * k) / 2, d }; const x = c.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.setTransform(k, 0, 0, k, f.x, f.y); return [x, f]; }
const clip = (x, f) => { x.save(); x.beginPath(); f ? x.roundRect(0, 0, SC.W, SC.H, f) : x.rect(0, 0, SC.W, SC.H); x.clip(); };
// scenes read each job as 0 not done, 1 patched, 2 proper
const state = () => ST.JOBS.map((_, i) => old ? 0 : pop && pop.j === i && pop.t < .75 ? pop.was : Y.q[i] || 0);
// a still of a job for the cards: broken, or as it stands
const still = (c, j, p, q, col) => FX.draw((c.getContext('2d').setTransform(c.width / FX.W, 0, 0, c.width / FX.W, 0, 0), c.getContext('2d')), j, p, q, 1.35, col || Y.paint);
function drawHome(t) { const z = size(hc, SC.W, SC.H * 1.1, 1); if (!z) return; clip(z[0], 0); SC.draw(z[0], chOf(), state(), look(), t); z[0].restore(); }
function bubble(x, who, s) {
  const [a, b] = who === 'van' ? [118, 330] : SC.who[who] || [200, 200]; x.font = '800 16px system-ui,sans-serif'; const w = x.measureText(s).width + 24, X = Math.max(8, Math.min(SC.W - w - 8, a - w / 2)), Z = Math.max(8, b - 40), k = Math.min(1, bub.t * 6); x.save(); x.translate(a, b); x.scale(k, k); x.translate(-a, -b);
  x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.roundRect(X, Z + 3, w, 32, 12); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.roundRect(X, Z, w, 32, 12); x.fill(); x.beginPath(); x.moveTo(a - 7, Z + 31); x.lineTo(a + 7, Z + 31); x.lineTo(a, Z + 41); x.fill(); x.fillStyle = '#22302f'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, X + w / 2, Z + 17); x.restore();
}
function drawStory(t, dt) {
  const z = size(sc, SC.W, SC.H); if (!z) return; const [x, f] = z; sfit = f; if (go) go.t += dt; clip(x, 14); SC.draw(x, view, state(), look(), t);
  if (pop && ST.JOBS[pop.j].ch === view) { // the repair lands in a burst of dust
    pop.t += dt; const [a, b] = ST.JOBS[pop.j].at, k = pop.t; if (k < 1.6) for (let i = 0; i < 16; i++) { const an = i * 2.4, u = Math.min(1, k / .75), r = 12 + (i % 4) * 11 * u + u * 26, o = k < .75 ? .85 : Math.max(0, .85 - (k - .75) * 1.4); x.globalAlpha = o; x.fillStyle = i % 3 ? '#e9dcc0' : '#fff7e2'; x.beginPath(); x.arc(a + Math.cos(an) * r, b + Math.sin(an) * r * .7 - k * 8, 13 + (i % 3) * 5, 0, 7); x.fill(); } x.globalAlpha = 1; if (k > 1.7) pop = null; }
  else if (!old && !go && next() < NJ && ST.JOBS[next()].ch === view) { const [a, b] = ST.JOBS[next()].at, y = b - 14 - Math.abs(Math.sin(t * 2.6)) * 7; x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(a, b + 6, 11, 4, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.arc(a, y - 20, 19, 0, 7); x.fill(); x.fillStyle = '#ffd23f'; x.beginPath(); x.moveTo(a - 9, y - 9); x.lineTo(a, y + 4); x.lineTo(a + 9, y - 9); x.fill(); x.beginPath(); x.arc(a, y - 20, 16, 0, 7); x.fill(); x.fillStyle = '#22302f'; x.font = '900 21px system-ui,sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('!', a, y - 19); }
  if (bub && !pop && !old && !go) { bub.t += dt; bubble(x, ...bub.s); if (bub.t > 5) bub = null; }
  x.restore();
}
// what's under the picture: the next broken thing, and anything only patched up
function panel() {
  const p = $('.s-panel'), done = Y.q.length, j = next(), J = ST.JOBS[j]; $('.s-name').textContent = view === 2 ? 'Out of town' : ST.CH[view].name; $('.s-lv').textContent = `${done} of ${NJ} fixed`; $('.cash').textContent = '\u00a3' + Y.cash;
  const places = [0, 1, 2].slice(0, chOf() + 1); $('.tabs').hidden = !!go || !done; $('.tabs').innerHTML = (places.length > 1 ? places.map(c => `<button data-view="${c}" aria-pressed="${c === view}">${ST.CH[c].name}</button>`).join('') : '') + (view < 2 ? `<button data-a="old" class="old" aria-pressed="${!!old}">How it was</button>` : '');
  p.hidden = !!go; if (go) return; const bad = ST.JOBS.map((_, i) => i).filter(i => ST.JOBS[i].ch === view && Y.q[i] === 1);
  const redo = bad.length ? `<div class="redo"><b>Patched up. Do it properly?</b><div class="strip">${bad.map(i => `<button data-job="${i}" aria-label="Redo: ${esc(ST.JOBS[i].t)}"><canvas width="240" height="144" data-s="${i},1,1"></canvas><span>${ST.JOBS[i].pay[1] > ST.JOBS[i].pay[0] ? '+\u00a3' + (ST.JOBS[i].pay[1] - ST.JOBS[i].pay[0]) : 'Redo'}</span></button>`).join('')}</div></div>` : '';
  if (J && J.ch === view) p.innerHTML = `<button class="card" data-a="job"><canvas width="400" height="240" data-s="${j},0,2" aria-hidden="true"></canvas><span><b>${esc(J.t)}</b>${J.pay[1] ? `<em>\u00a3${J.pay[1]}</em>` : ''}<i class="main">Fix it</i></span></button>${redo}`;
  else if (view === 2) p.innerHTML = `<div><h3>The house is next</h3></div>${ask('story')}`;
  else p.innerHTML = redo || '<div><h3>All done properly here</h3></div>';
  p.querySelectorAll('canvas[data-s]').forEach(c => still(c, ...c.dataset.s.split(',').map(Number)));
}
const clear = cls => { timers.forEach(clearTimeout); timers = []; G = null; job = null; go = null; pop = null; bub = null; old = 0; document.body.className = cls; $('.sheet-wrap').hidden = true; };
function story() {
  clear('story'); if (next() >= NJ && !Y.end) return leaveTown(); view = chOf();
  if (Y.met <= view) { Y.met = view + 1; save(); bub = { s: ST.CH[view].say, t: 0 }; } panel();
}
function start() { const j = next(), J = ST.JOBS[j]; if (!J) return; if (!J.paint) return openJob(j); sheet(`<h2>Pick a colour</h2><div class="tins">${ST.PAINT.map(([t, c]) => `<button data-tin="${c}" aria-label="${t}"><canvas width="400" height="240" data-c="${c}"></canvas></button>`).join('')}</div>`); document.querySelectorAll('[data-c]').forEach(c => still(c, j, 1, 2, c.dataset.c)); }
function jobEnd(won, clean, why) {
  if (won) return take(job, clean ? 2 : 1);
  const T = Y.tries[job] = (Y.tries[job] || 0) + 1; save();
  sheet(`<h2>Not this time</h2><p>${esc(why)}</p><div class="btns"><button class="big" data-a="again">Start again</button>${hist.length ? '<button data-a="undo">Take back one move</button>' : ''}${T > 1 && !Y.q[job] ? '<button data-a="hand">Get a hand</button>' : ''}</div>`);
}
// pay up and save, then show the before and after
function take(j, q) {
  const J = ST.JOBS[j], was = Y.q[j] || 0, up = Math.max(was, q), pay = J.pay[up - 1] - (was ? J.pay[was - 1] : 0); Y.q[j] = up; Y.cash += pay;
  if (!was && ST.CH[J.ch].cost && j === ST.JOBS.findIndex(x => x.ch === J.ch)) Y.cash -= ST.CH[J.ch].cost; save();
  clear('reveal'); rev = { j, was, up, t: 0, n: 0 }; $('.r h2').textContent = J.t; $('.r-a figcaption').textContent = 'After'; $('.r-a').classList.remove('on');
  $('.r-btns').innerHTML = `${pay ? `<b class="pay">+\u00a3${pay}</b>` : ''}${up < 2 ? `<button data-job="${j}">Do it properly</button>` : ''}<button class="main" data-a="seen">Carry on</button>`; if (pay) later(SND.cash, 2.1);
}
// the repair plays through once more under the picture of how it was
function drawReveal(t, dt) {
  const R = rev, a = size($('#rb'), FX.W, FX.H); R.t += dt; if (a) FX.draw(a[0], R.j, R.was, 1, t, Y.paint);
  const p = Math.max(0, Math.min(1, (R.t - .4) / 1.7)), b = size($('#ra'), FX.W, FX.H); if (b) FX.draw(b[0], R.j, p, R.up, t, Y.paint); if (p < 1 && p * 6 > R.n) { R.n++; tone(200 + R.n * 40, .06, 'square', .035, 110); } if (p >= 1 && !R.done) { R.done = 1; SND.win(); $('.r-a').classList.add('on'); $('.r-a figcaption').textContent = R.up > 1 ? 'Done properly' : 'Patched up'; }
}
function seen() {
  const { j, was, up } = rev, J = ST.JOBS[j]; clear('story'); view = J.ch; if (!was && J.last) return leaveTown(); if (up > was) { pop = { j, was, t: 0 }; SND.fix(); } if (!was) bub = { s: J.say, t: 0 }; panel();
  if (!was && chOf() !== J.ch) { $('.s-panel').hidden = true; $('.tabs').hidden = true; later(() => { if (document.body.className === 'story') story(); }, 5); }
}
function leaveTown() { view = 1; go = { t: 0 }; panel(); SND.van(); later(() => { Y.end = 1; save(); if (document.body.className === 'story') story(); }, 2.8); }
sc.addEventListener('click', e => { if (go || pop || old || !sfit || next() >= NJ || ST.JOBS[next()].ch !== view) return; const r = sc.getBoundingClientRect(), x = ((e.clientX - r.left) * sfit.d - sfit.x) / sfit.k, y = ((e.clientY - r.top) * sfit.d - sfit.y) / sfit.k, [a, b] = ST.JOBS[next()].at; if (Math.hypot(x - a, y - b + 26) < 46) start(); });
function home() {
  clear('home'); const c = next(); $('.h-p').textContent = !c ? 'Start with nothing. Fix everything.' : Y.end ? 'The van\u2019s on the road.' : `${c} of ${NJ} fixed`;
  $('.h-btns').innerHTML = `<button class="main" data-a="story">${c ? 'Carry on' : 'Start'}</button><div class="row"><button data-a="menu">Practice</button><button data-a="notes">My notes</button><button data-a="mute">${S.mute ? 'Sound off' : 'Sound on'}</button>${c ? '<button data-a="fresh">Start over</button>' : ''}</div>`;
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
  if (b.dataset.view) { view = +b.dataset.view; old = 0; bub = null; return panel(); }
  if (b.dataset.job) return openJob(+b.dataset.job);
  if (b.dataset.tin) { Y.paint = b.dataset.tin; save(); return openJob(next()); }
  if (a === 'home') return home(); if (a === 'story') return story(); if (a === 'job') return start(); if (a === 'seen') return seen(); if (a === 'old') { old = old ? 0 : 1; return panel(); }
  if (a === 'fresh') return sheet('<h2>Start over?</h2><p>The story goes back to the beginning. Practice levels and notes stay.</p><div class="btns"><button class="big" data-a="close">Keep going</button><button data-a="wipe">Start over</button></div>');
  if (a === 'wipe') { Object.assign(Y, { cash: 3, q: [], met: 0, paint: '', end: 0, tries: {} }); save(); return story(); }
  if (a === 'hand') return take(job, 1);
  if (a === 'leave') return job == null ? menu() : story();
  if (a === 'rate' && job != null) return sheet(Y.q[job] ? '<h2>You\u2019ve got this one</h2><div class="btns"><button class="big" data-a="close">Keep going</button></div>' : '<h2>Get a hand?</h2><p>It gets patched up. You can do it properly later.</p><div class="btns"><button class="big" data-a="close">Keep going</button><button data-a="hand">Get a hand</button></div>');
  if (b.dataset.play) return open(b.dataset.play, +b.dataset.l);
  if (b.dataset.n) { const k = b.closest('.ask').dataset.k, N = S.notes[k] = S.notes[k] || {}, f = b.dataset.n; N[f] = N[f] === b.dataset.v ? '' : b.dataset.v; save(); b.parentNode.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', N[f] === q.dataset.v)); return; }
  if (a === 'menu') menu(); else if (a === 'next') open(id, n + 1); else if (a === 'again') job == null ? open(id, n) : openJob(job);
  else if (a === 'undo') { if (!hist.length) return; timers.forEach(clearTimeout); timers = []; over = 0; $('.sheet-wrap').hidden = true; G.load(hist.pop()); SND.tick(); }
  else if (a === 'rate') sheet(ask(id) + '<div class="btns"><button class="big" data-a="close">Save</button></div>'); else if (a === 'close') { $('.sheet-wrap').hidden = true; if (document.body.className === 'menu') menu(); }
  else if (a === 'notes') notes(); else if (a === 'copy') copy(b); else if (a === 'mute') { S.mute = S.mute ? 0 : 1; save(); b.textContent = S.mute ? 'Sound off' : 'Sound on'; }
});
document.addEventListener('input', e => { const a = e.target.closest('.ask'); if (a) { (S.notes[a.dataset.k] = S.notes[a.dataset.k] || {}).t = e.target.value; save(); } });
window.__gu = { get G() { return G; }, get job() { return job; }, open, openJob, menu, home, story, take, end: jobEnd, hist: () => hist, map: (x, y) => { const r = cv.getBoundingClientRect(); return [r.left + ox + x * K, r.top + oy + y * K]; }, S };
home(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
