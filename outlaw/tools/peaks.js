// What the perks past Legendary are worth. node tools/peaks.js [who|squads]
const L = require('../logic.js');
const T = (a, s, who, n) => a.split(' ').map(id => ({ id, lv: 50, g: 8, s: who ? id === who ? n : 5 : L.PEAK[id] ? s : 5, k: [5, 5, 5] }));
const Q = { drift: 'tally moss six doc dice', scrap: 'foreman bulwark tinker coil hush', kin: 'oru tull vey moth pim', ghost: 'lull anchor wick sable echo', fuse: 'nan keg skip snips seltzer', mixed: 'rook bulwark six vey doc', first: 'tally moss six doc bulwark', lawless: 'six nim vey gristle marrow', attack: 'tally vey hush coil gristle', wild: 'moss gristle nim moth ash' };
const r = (A, B, n = 12) => { let w = 0; for (let i = 0; i < n; i++) w += (L.auto(A, B, i * 77 + 1).over === 1) + (L.auto(B, A, i * 91 + 5).over === 2); return w / n / 2; }, f = v => v.toFixed(2), av = a => a.reduce((x, y) => x + y, 0) / a.length;
if (process.argv[2] !== 'who') { const K = Object.keys(Q); console.log('everyone at the top, each squad against each\n        ' + K.map(k => k.slice(0, 5).padEnd(5)).join(' '));
  for (const a of K) { const R = K.map(b => a === b ? .5 : r(T(Q[a], 8), T(Q[b], 8))); console.log(a.padEnd(8) + R.map(v => f(v).padEnd(5)).join(' ') + '  avg ' + f(av(R))); } }
if (process.argv[2] !== 'squads') { const home = id => Object.keys(Q).find(k => Q[k].split(' ').includes(id)); console.log('one person raised, the rest Legendary: average against every squad at Legendary, then Mythic, Immortal, Outlaw');
  for (const id in L.PEAK) { const h = home(id); console.log(id.padEnd(8), [5, 6, 7, 8].map(n => f(av(Object.keys(Q).filter(b => b !== h).map(b => r(T(Q[h], 5, id, n), T(Q[b], 5), 8))))).join(' ')); } }
