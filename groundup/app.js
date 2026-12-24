// Ground Up test bench: the menu of puzzles, the board, undo, and notes on what's fun. Save is localStorage groundup.v1.
(function () {
'use strict';
const P = window.PUZ, $ = q => document.querySelector(q), KEY = 'groundup.v1';
let S = { done: {}, notes: {}, seen: {}, mute: 0 }; try { S = { ...S, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- sound ----------
let ac; const tone = (f, d, type, v, to, at) => { if (S.mute) return; try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + (at || 0); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + d); g.gain.setValueAtTime(v || .06, t); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g); g.connect(ac.destination); o.start(t); o.stop(t + d); } catch (e) {} };
const buzz = p => { try { if (!S.mute && navigator.vibrate) navigator.vibrate(p); } catch (e) {} };
const SND = { tick: () => tone(420, .04, 'triangle', .05), pick: () => tone(300, .05, 'triangle', .05, 380), drop: () => { tone(190, .09, 'triangle', .1, 110); buzz(8); }, no: () => { tone(150, .14, 'square', .03, 110); buzz(20); }, out: () => { tone(320, .22, 'triangle', .08, 760); buzz(12); }, car: () => tone(110, .3, 'sawtooth', .035, 240), screw: () => { tone(700, .12, 'square', .018, 1300); buzz(6); }, water: () => { for (let i = 0; i < 6; i++) tone(260 + i * 60, .12, 'sine', .05, 420 + i * 60, i * .07); }, win: () => { [523, 659, 784, 1047].forEach((f, i) => tone(f, .24, 'triangle', .08, 0, i * .09)); buzz([20, 40, 40]); }, fail: () => { tone(300, .3, 'triangle', .07, 170); } };

// ---------- board ----------
const cv = $('#cv'), g = cv.getContext('2d'); let id = null, n = 0, G = null, hist = [], over = 0, timers = [], K = 1, ox = 0, oy = 0, last = 0, bits = [];
const later = (f, s) => timers.push(setTimeout(f, s * 1000));
const fit = () => { const r = $('.stage').getBoundingClientRect(), d = Math.min(3, window.devicePixelRatio || 1); if (!r.width) return; cv.width = r.width * d; cv.height = r.height * d; K = Math.min(r.width / 400, r.height / 600); ox = (r.width - 400 * K) / 2; oy = (r.height - 600 * K) / 2; g.d = d; };
const api = {
  push: s => { hist.push(s); if (hist.length > 300) hist.shift(); }, snd: k => SND[k] && SND[k](), say,
  win(clean, wait) { over = 1; later(() => { SND.win(); for (let i = 0; i < 40; i++) bits.push({ x: 200, y: 300, a: Math.random() * 6.3, v: 120 + Math.random() * 260, t: 0, c: window.PUZ_H.COL[i % 8] }); const D = S.done[id] = S.done[id] || {}; D[n] = Math.max(D[n] || 0, clean ? 2 : 1); save(); later(() => end(true, clean), .55); }, .3 + (wait || 0)); },
  fail(why, wait) { over = 1; later(() => { SND.fail(); end(false, 0, why); }, .35 + (wait || 0)); },
};
let sayT = 0; function say(t) { const e = $('.say'); e.textContent = t; e.classList.add('on'); clearTimeout(sayT); sayT = setTimeout(() => e.classList.remove('on'), 1900); }
function open(k, lv) {
  timers.forEach(clearTimeout); timers = []; id = k; n = lv; hist = []; over = 0; bits = []; G = P[k].make(LEVELS[k][lv], api); S.last = [k, lv]; save();
  document.body.className = 'play'; $('.sheet-wrap').hidden = true; $('.p-name').textContent = P[k].name; $('.p-lv').textContent = 'Level ' + (lv + 1); $('.how').textContent = P[k].how; $('.say').classList.remove('on'); fit();
}
function frame(now) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (now - last) / 1000); last = now; if (!G || document.body.className !== 'play') return;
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
const ask = k => { const N = S.notes[k] || {}, row = (f, o) => `<div class="pick" role="group">${o.map(([v, t]) => `<button data-n="${f}" data-v="${v}" aria-pressed="${N[f] === v}">${t}</button>`).join('')}</div>`; return `<div class="ask" data-k="${k}"><h3>What did you think of ${esc(P[k].name.toLowerCase())}?</h3>${row('fun', FUN)}${row('hard', HARD)}<textarea rows="2" maxlength="600" placeholder="Anything you\u2019d change" aria-label="Anything you\u2019d change">${esc(N.t || '')}</textarea></div>`; };
function sheet(h) { $('.sheet').innerHTML = h; $('.sheet-wrap').hidden = false; }
function end(won, clean, why) {
  const more = n < LEVELS[id].length - 1;
  sheet(won ? `<h2>${clean ? 'Clean finish' : 'Done'}</h2><p>${clean ? 'A tidy job. In the full game that means a better repair.' : 'That works. A tidier finish would earn a better repair.'}</p><div class="btns">${more ? '<button class="big" data-a="next">Next level</button>' : '<button class="big" data-a="menu">Back to the board</button>'}<button data-a="again">Play again</button></div>${ask(id)}`
    : `<h2>Not this time</h2><p>${esc(why)} It costs nothing to have another go.</p><div class="btns"><button class="big" data-a="again">Start again</button>${hist.length ? '<button data-a="undo">Take back one move</button>' : ''}</div>`);
}

// ---------- menu ----------
function menu() {
  timers.forEach(clearTimeout); G = null; id = null; document.body.className = 'menu'; $('.sheet-wrap').hidden = true;
  $('.jobs').innerHTML = P.order.map(k => { const D = S.done[k] || {}, N = S.notes[k] || {}, c = Object.keys(D).length, nx = LEVELS[k].findIndex((_, i) => !D[i]);
    return `<section class="job"><button class="job-top" data-play="${k}" data-l="${nx < 0 ? 0 : nx}"><canvas width="168" height="168" data-t="${k}" aria-hidden="true"></canvas><span><b>${P[k].name}</b><small>${P[k].job}</small><em>${c ? c + ' of 10 done' : 'Not tried yet'}${N.fun ? ' \u00b7 ' + FUN.find(f => f[0] === N.fun)[1] : ''}</em></span></button><div class="lvs">${LEVELS[k].map((_, i) => `<button data-play="${k}" data-l="${i}" class="${D[i] ? D[i] > 1 ? 'clean' : 'done' : ''}" aria-label="${P[k].name} level ${i + 1}${D[i] ? D[i] > 1 ? ', clean finish' : ', done' : ''}">${i + 1}</button>`).join('')}</div></section>`; }).join('');
  document.querySelectorAll('canvas[data-t]').forEach(c => { const x = c.getContext('2d'), q = P[c.dataset.t].make(LEVELS[c.dataset.t][3], { ...api, push() {}, snd() {}, say() {}, win() {}, fail() {} }), k = c.dataset.t === 'rooms' ? .5 : c.dataset.t === 'van' ? .46 : c.dataset.t === 'screws' ? .42 : .4; x.setTransform(k, 0, 0, k, 84 - 200 * k, 84 - (c.dataset.t === 'screws' ? 380 : c.dataset.t === 'van' ? 440 : c.dataset.t === 'rooms' ? 185 : c.dataset.t === 'gears' ? 215 : c.dataset.t === 'cars' ? 365 : 300) * k); q.draw(x, 1, 0); });
  $('[data-a=mute]').textContent = S.mute ? 'Sound off' : 'Sound on';
}
function report() {
  const L = P.order.map(k => { const N = S.notes[k] || {}, D = S.done[k] || {}, c = Object.keys(D).length; if (!c && !N.fun && !N.hard && !N.t) return P[k].name + ': not tried'; return `${P[k].name}: ${[N.fun && FUN.find(f => f[0] === N.fun)[1], N.hard && HARD.find(f => f[0] === N.hard)[1].toLowerCase(), `${c} of 10 done, ${Object.values(D).filter(v => v > 1).length} clean`].filter(Boolean).join(', ')}${N.t ? '. ' + N.t.trim() : ''}`; });
  return 'Ground Up puzzle notes\n' + L.join('\n');
}
function notes() { sheet(`<h2>Your notes</h2><p>Copy this and paste it into the chat.</p><textarea class="rep" rows="12" readonly aria-label="Your notes">${esc(report())}</textarea><div class="btns"><button class="big" data-a="copy">Copy notes</button><button data-a="close">Close</button></div>`); }
async function copy(b) { let ok = 0; try { await navigator.clipboard.writeText(report()); ok = 1; } catch (e) { const t = $('.rep'); t.focus(); t.setSelectionRange(0, 99999); try { ok = document.execCommand('copy'); } catch (x) {} } b.textContent = ok ? 'Copied' : 'Select the text and copy it'; }

document.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const a = b.dataset.a;
  if (b.dataset.play) return open(b.dataset.play, +b.dataset.l);
  if (b.dataset.n) { const k = b.closest('.ask').dataset.k, N = S.notes[k] = S.notes[k] || {}, f = b.dataset.n; N[f] = N[f] === b.dataset.v ? '' : b.dataset.v; save(); b.parentNode.querySelectorAll('button').forEach(q => q.setAttribute('aria-pressed', N[f] === q.dataset.v)); return; }
  if (a === 'menu') menu(); else if (a === 'next') open(id, n + 1); else if (a === 'again') open(id, n);
  else if (a === 'undo') { if (!hist.length) return; timers.forEach(clearTimeout); timers = []; over = 0; $('.sheet-wrap').hidden = true; G.load(hist.pop()); SND.tick(); }
  else if (a === 'rate') sheet(ask(id) + '<div class="btns"><button class="big" data-a="close">Save</button></div>'); else if (a === 'close') { $('.sheet-wrap').hidden = true; if (document.body.className === 'menu') menu(); }
  else if (a === 'notes') notes(); else if (a === 'copy') copy(b); else if (a === 'mute') { S.mute = S.mute ? 0 : 1; save(); b.textContent = S.mute ? 'Sound off' : 'Sound on'; }
});
document.addEventListener('input', e => { const a = e.target.closest('.ask'); if (a) { (S.notes[a.dataset.k] = S.notes[a.dataset.k] || {}).t = e.target.value; save(); } });
window.__gu = { get G() { return G; }, open, menu, hist: () => hist, map: (x, y) => { const r = cv.getBoundingClientRect(); return [r.left + ox + x * K, r.top + oy + y * K]; }, S };
menu(); requestAnimationFrame(frame);
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
})();
