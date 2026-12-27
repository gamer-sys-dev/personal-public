// Outlaw Sky: the pointing finger. Darkens everything but one thing and says what it's for.
// COACH.run([{ at: selector or function giving a box, say, tap: 1 to wait for a tap on it, until: function, then: function }], done)
(function (root) {
'use strict';
let el = null, S = null, i = 0, done = null, lost = 0, moved = 0; const pad = 6;
function box(s) { if (!s.at) return null; if (typeof s.at === 'function') return s.at(); const e = document.querySelector(s.at); return e && e.getClientRects().length ? e.getBoundingClientRect() : null; }
// never wait for a tap on a button that can't be pressed
const dead = s => { const e = s.tap && typeof s.at === 'string' && s.at && document.querySelector(s.at); return !!(e && e.disabled); };
function end() { if (el) el.remove(); el = null; const d = done; S = done = null; if (d) d(); }
function step(n) { i = n; lost = 0; moved = 0; if (i >= S.length) return end(); const s = S[i]; if (s.if && !s.if() || dead(s)) return step(i + 1); el.className = 'coach' + (s.until ? ' free' : ''); el.innerHTML = `${'<i></i>'.repeat(4)}<u></u><div class="talk"><p>${s.say}</p>${s.tap || s.until ? '' : '<button data-coach>Got it</button>'}</div>`; const e = s.at && typeof s.at === 'string' && document.querySelector(s.at); if (e && e.closest('#page')) e.scrollIntoView({ block: 'center' }); place(); }
function place() {
  const s = S[i], b = box(s), I = el.children, W = innerWidth, H = innerHeight, set = (e, l, t, w, h) => { e.style.cssText = `left:${l}px;top:${t}px;width:${Math.max(0, w)}px;height:${Math.max(0, h)}px`; }, t = el.querySelector('.talk'); if (s.until) { t.style.cssText = 'top:auto;bottom:12px'; return; }
  if (!b) { if (s.at && ++lost > 150) return step(i + 1); set(I[0], 0, 0, W, H); for (const k of [1, 2, 3]) set(I[k], 0, 0, 0, 0); I[4].style.display = 'none'; t.style.cssText = 'top:38%'; return; } if (!dead(s)) lost = 0; I[4].style.display = ''; const l = Math.max(0, b.left - pad), y = Math.max(0, b.top - pad), r = Math.min(W, b.left + b.width + pad), o = Math.min(H, b.top + b.height + pad); set(I[0], 0, 0, W, y); set(I[1], 0, o, W, H - o); set(I[2], 0, y, l, o - y); set(I[3], r, y, W - r, o - y); set(I[4], l, y, r - l, o - y); I[4].style.pointerEvents = s.tap ? 'none' : 'auto'; const th = t.offsetHeight, below = o + 12 + th < H - 6; t.style.cssText = below ? `top:${o + 12}px` : y - 12 - th > 4 ? `top:${y - 12 - th}px` : 'top:8px';
}
(function loop() { requestAnimationFrame(loop); if (!S) return; const s = S[i]; if (s.until && s.until()) { return step(i + 1); } if (dead(s) && ++lost > 60) return step(i + 1); place(); })();
document.addEventListener('click', e => { if (!S || moved) return; const s = S[i]; if (e.target.closest('[data-coach]')) { e.stopPropagation(); return step(i + 1); } if (!s.tap) return; const b = box(s); if (b && e.clientX >= b.left - pad && e.clientX <= b.left + b.width + pad && e.clientY >= b.top - pad && e.clientY <= b.top + b.height + pad) { moved = 1; const S0 = S; setTimeout(() => { if (S === S0) step(i + 1); }, 60); } }, true);
root.COACH = { run(steps, d) { if (el) el.remove(); el = document.createElement('div'); document.body.append(el); S = steps; done = d || null; step(0); }, stop() { done = null; if (S) end(); }, get on() { return !!S; }, get step() { return S && S[i]; } };
})(window);
