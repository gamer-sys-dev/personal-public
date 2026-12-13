// Step by step lessons. Each lesson is drawn in a 400 by 400 box.
// A path starting with * is filled with ink, ! is filled white, ~ is a dashed guide line.
(function (root) {
'use strict';

const r1 = n => Math.round(n * 10) / 10;
const E = (cx, cy, rx, ry) => `M${cx - rx} ${cy}A${rx} ${ry} 0 1 0 ${cx + rx} ${cy}A${rx} ${ry} 0 1 0 ${cx - rx} ${cy}Z`;
const C = (cx, cy, r) => E(cx, cy, r, r);
// rotated ellipse
const Er = (cx, cy, rx, ry, deg) => {
  const a = deg * Math.PI / 180, dx = Math.cos(a) * rx, dy = Math.sin(a) * rx;
  return `M${r1(cx - dx)} ${r1(cy - dy)}A${rx} ${ry} ${deg} 1 0 ${r1(cx + dx)} ${r1(cy + dy)}A${rx} ${ry} ${deg} 1 0 ${r1(cx - dx)} ${r1(cy - dy)}Z`;
};
// part of an ellipse, clockwise from angle a0 to a1 (degrees, 0 = right, 90 = down)
const arc = (cx, cy, rx, ry, a0, a1) => {
  const p = a => [r1(cx + rx * Math.cos(a * Math.PI / 180)), r1(cy + ry * Math.sin(a * Math.PI / 180))];
  const s = p(a0), e = p(a1);
  return `M${s[0]} ${s[1]}A${rx} ${ry} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${e[0]} ${e[1]}`;
};
const heart = (x, y, r) => `M${x} ${r1(y + r * 0.9)}C${r1(x - r * 1.6)} ${r1(y - r * 0.1)} ${r1(x - r * 0.7)} ${r1(y - r * 1.25)} ${x} ${r1(y - r * 0.45)}C${r1(x + r * 0.7)} ${r1(y - r * 1.25)} ${r1(x + r * 1.6)} ${r1(y - r * 0.1)} ${x} ${r1(y + r * 0.9)}Z`;
const star = (x, y, r, n, inner) => {
  n = n || 5; inner = inner || 0.45; let d = '';
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + i * Math.PI / n, rr = i % 2 ? r * inner : r;
    d += (i ? 'L' : 'M') + r1(x + Math.cos(a) * rr) + ' ' + r1(y + Math.sin(a) * rr);
  }
  return d + 'Z';
};
// mirror a path left to right across the middle (x = 200)
function mir(d) {
  const pre = /^[*!~]/.test(d) ? d[0] : '';
  const body = pre ? d.slice(1) : d;
  const toks = body.match(/[a-zA-Z]|-?[\d.]+(?:e-?\d+)?/g);
  let out = '', cmd = '', i = 0, k = 0;
  const per = { M: 2, L: 2, T: 2, C: 6, S: 4, Q: 4, A: 7, H: 1, V: 1, Z: 0 };
  while (i < toks.length) {
    const t = toks[i];
    if (/[a-zA-Z]/.test(t)) { cmd = t; out += t; i++; k = 0; continue; }
    const U = cmd.toUpperCase(), abs = cmd === U, n = per[U];
    const idx = k % n; let v = parseFloat(t);
    if (U === 'A') {
      if (idx === 2) v = -v;
      else if (idx === 4) v = 1 - v;
      else if (idx === 5) v = abs ? 400 - v : -v;
    } else if (U === 'H') v = abs ? 400 - v : -v;
    else if (U !== 'V' && idx % 2 === 0) v = abs ? 400 - v : -v;
    out += (out && /[\d.]$/.test(out) ? ' ' : '') + r1(v);
    i++; k++;
  }
  return pre + out;
}
const both = (...ds) => ds.flatMap(d => [d, mir(d)]);
const eyes = (x, y, rx, ry) => both('*' + E(x, y, rx, ry), '!' + C(x - rx * 0.35, y - ry * 0.35, Math.max(2.5, rx * 0.38)));
const blush = (x, y) => both(E(x, y, 12, 6.5));

const LESSONS = [];
function L(id, name, cat, level, tags, steps) { LESSONS.push({ id, name, cat, level, tags, steps: steps.map(([t, p]) => ({ t, p })) }); }

// ---------------- Animals ----------------
L('squish', 'Squish', 'Animals', 1, ['squishy', 'squishmallow', 'plush', 'cute', 'blob', 'kawaii', 'toy'], [
  ['Draw a big squashed circle. It is wider than it is tall, like a marshmallow.', [E(200, 230, 130, 105)]],
  ['Add two pointy ears on top. Start and finish each one on the body line.', both('M118 150L128 86L168 130')],
  ['Eyes go low and far apart. That is the secret to cute! Leave a white dot in each one for shine.', eyes(152, 228, 13, 16)],
  ['A tiny smile in the middle, between the eyes.', ['M188 240Q200 252 212 240']],
  ['Rosy cheeks under the eyes, and a little heart.', [...blush(122, 252), heart(270, 170, 12)]]
]);
L('cat', 'Cat', 'Animals', 1, ['kitten', 'kitty', 'cats', 'pet', 'animal'], [
  ['Start with a wide oval for the head. Draw lightly, you can make it darker later.', [E(200, 150, 95, 78)]],
  ['Two triangle ears. Put a smaller triangle inside each one.', both('M120 108L124 46L166 78', 'M134 94L136 66L154 80')],
  ['Now the body. Two curved lines that come down from under the head.', both('M140 212C118 255 112 318 148 346')],
  ['Paws at the bottom, and a curly tail round the side.', [...both(arc(176, 346, 28, 16, 180, 360) + 'L148 346'), 'M262 330C335 338 352 262 312 246C298 242 292 258 304 264C328 282 312 316 266 312']],
  ['The face: shiny eyes, a little nose and a w shaped mouth.', [...eyes(162, 150, 10, 13), '*M193 164L207 164L200 172Z', 'M186 176Q193 184 200 176Q207 184 214 176']],
  ['Whiskers out to the sides, and three stripes on the forehead.', [...both('M128 162L86 154', 'M128 174L84 180', 'M186 78L190 94'), 'M200 74L200 92']]
]);
L('bunny', 'Bunny', 'Animals', 1, ['rabbit', 'bunnies', 'easter', 'pet', 'animal'], [
  ['Draw an oval for the head, a bit wider than tall.', [E(200, 190, 90, 75)]],
  ['Two long ears going up. Draw a thinner ear shape inside each one.', both('M160 124C140 60 140 20 162 18C185 18 185 80 182 117', 'M164 108C153 72 153 40 163 38C173 40 173 78 172 106')],
  ['The body is a smaller rounded shape under the head, with oval feet.', [...both('M152 258C128 292 130 336 152 344'), ...both(E(160, 350, 30, 14)), E(200, 305, 30, 28)]],
  ['Eyes, a heart shaped nose and a mouth like a little anchor.', [...eyes(163, 190, 9, 12), '*' + heart(200, 204, 6), 'M200 210L200 216M200 216Q192 225 184 218M200 216Q208 225 216 218']],
  ['Pink cheeks and a bow on one ear.', [...blush(140, 214), 'M214 66L194 54L194 80ZM214 66L234 54L234 80Z', C(214, 66, 5)]]
]);
L('puppy', 'Puppy', 'Animals', 2, ['dog', 'puppies', 'doggy', 'pet', 'animal'], [
  ['A round head, just a little wider than it is tall.', [E(200, 170, 88, 80)]],
  ['Floppy ears hanging down each side.', both('M130 118C96 118 78 190 94 232C106 252 132 238 134 206')],
  ['An oval for the snout, low on the face, with a nose on top.', [E(200, 210, 40, 28), '*' + E(200, 194, 14, 9)]],
  ['Eyes, a patch round one eye, and a happy mouth with a tongue.', [...eyes(160, 165, 10, 12), 'M214 142C240 126 268 142 264 168C260 188 236 188 222 174C214 164 210 152 214 142Z', 'M200 203L200 214M200 214Q190 224 182 216M200 214Q210 224 218 216', 'M194 219C194 234 206 234 206 219']],
  ['The body sits under the head, with two paws at the front.', [...both('M146 240C124 282 124 336 152 348'), ...both(E(174, 350, 24, 12))]]
]);
L('bear', 'Teddy bear', 'Animals', 1, ['teddy', 'bear', 'teddies', 'toy', 'animal'], [
  ['A big circle for the head.', [C(200, 150, 75)]],
  ['Round ears on top. Only draw the part outside the head. Add a smaller circle inside.', both(arc(135, 90, 25, 25, 93, 353), C(137, 93, 11))],
  ['An oval snout, a nose and a smile.', [E(200, 182, 32, 24), '*' + E(200, 172, 12, 8), 'M200 180L200 190M186 190Q200 204 214 190']],
  ['Two button eyes with a shine.', eyes(168, 140, 9, 10)],
  ['The body: a rounded shape that is wider at the bottom.', both('M150 212C116 240 110 326 146 352L200 352')],
  ['Arms, a round tummy patch and two feet with pads.', [...both('M150 246C118 262 114 296 140 302C156 304 162 288 160 272', E(160, 348, 28, 18), C(160, 348, 8)), E(200, 296, 38, 34)]]
]);
L('panda', 'Panda', 'Animals', 2, ['pandas', 'bamboo', 'bear', 'animal'], [
  ['A wide oval for the head.', [E(200, 175, 100, 85)]],
  ['Round black ears, sitting on the head line.', both('*' + C(122, 106, 26))],
  ['The famous eye patches: tilted ovals. Then white eyes with black middles on top.', [...both('*' + Er(160, 178, 22, 30, 35), '!' + C(163, 172, 9), '*' + C(165, 173, 4.5))]],
  ['A little nose and a w mouth.', ['*' + E(200, 206, 12, 8), 'M200 213L200 222M186 222Q193 231 200 222Q207 231 214 222']],
  ['The body, arms and round feet.', [...both('M130 246C104 290 114 348 150 356L200 356', 'M138 272C116 302 132 332 162 326', E(158, 352, 26, 14))]]
]);
L('fox', 'Fox', 'Animals', 2, ['foxes', 'woodland', 'animal', 'forest'], [
  ['A wide pointy head, like a heart turned upside down.', ['M90 140Q120 230 200 262Q280 230 310 140Q270 120 200 125Q130 120 90 140Z']],
  ['Big pointy ears with smaller triangles inside.', both('M110 138L116 48L172 126', 'M126 128L128 78L156 120')],
  ['A white face line that swoops down to the nose.', ['M108 158Q150 168 176 200Q190 224 200 224Q210 224 224 200Q250 168 292 158']],
  ['Eyes and a black nose at the point.', [...eyes(160, 172, 9, 12), '*' + E(200, 244, 12, 9)]],
  ['The body sits underneath, and a big fluffy tail curls round.', [...both('M160 248C132 292 136 350 170 362'), 'M170 362L250 362', 'M240 348C322 362 372 300 342 240C322 270 300 290 262 300', 'M330 260Q346 254 342 240']]
]);
L('axolotl', 'Axolotl', 'Animals', 2, ['axolotls', 'lizard', 'water', 'animal', 'pink'], [
  ['A wide oval head.', [E(200, 190, 105, 75)]],
  ['Three frilly gills on each side, like feathers.', both('M106 160C70 140 60 118 78 112C92 108 100 130 110 150', 'M98 186C60 186 45 170 58 158C72 150 85 170 97 178', 'M106 212C72 226 60 240 75 248C90 252 100 236 110 222')],
  ['Eyes, far apart, and a wide smile.', [...eyes(155, 186, 10, 12), 'M174 212Q200 230 226 212']],
  ['Cheeks, then a small body and a tail that sweeps out.', [...blush(132, 212), 'M150 256C140 300 165 332 200 332C235 332 260 300 250 256', 'M246 300C300 322 340 302 352 270C322 286 290 286 256 282', ...both('M160 302L146 322')]]
]);
L('penguin', 'Penguin', 'Animals', 2, ['penguins', 'snow', 'winter', 'bird', 'animal'], [
  ['A big egg shape for the body.', ['M200 60C285 60 315 200 300 290C290 345 250 360 200 360C150 360 110 345 100 290C85 200 115 60 200 60Z']],
  ['The white face and tummy: a heart at the top that goes down into a long oval.', ['M200 132C175 96 126 106 130 150C132 175 150 186 150 200C140 260 150 320 200 332C250 320 260 260 250 200C250 186 268 175 270 150C274 106 225 96 200 132Z']],
  ['Eyes and a small triangle beak.', [...eyes(170, 155, 9, 11), 'M186 172L214 172L200 188Z']],
  ['Flippers on each side and feet at the bottom.', both('M108 200C78 232 80 272 102 292', 'M162 356Q150 376 176 372Q186 372 190 358')],
  ['A cosy scarf and rosy cheeks.', ['M136 204Q200 228 264 204L262 222Q200 248 138 222Z', 'M236 224L248 276L270 270L254 218', ...blush(150, 180)]]
]);
L('owl', 'Owl', 'Animals', 2, ['owls', 'bird', 'night', 'animal', 'woodland'], [
  ['A tall rounded body with two tufts on top.', ['M200 70C290 70 318 160 314 240C310 320 270 356 200 356C130 356 90 320 86 240C82 160 110 70 200 70Z', ...both('M122 112L112 58L164 88')]],
  ['Two big circles for eyes, touching in the middle.', both(C(158, 162, 42))],
  ['Fill in the middles and leave a shine.', both('*' + C(158, 162, 17), '!' + C(152, 155, 6))],
  ['A pointy beak between the eyes.', ['M188 198L212 198L200 222Z']],
  ['Wings on the sides and little feathers on the tummy.', [...both('M96 200C70 250 90 310 130 322'), 'M175 250Q185 260 195 250M205 250Q215 260 225 250', 'M160 280Q170 290 180 280M190 280Q200 290 210 280M220 280Q230 290 240 280']],
  ['Feet holding on to a branch.', [...both('M170 354L164 372M182 356L182 376M194 354L198 372'), 'M60 374L340 374']]
]);
L('unicorn', 'Unicorn', 'Fantasy', 2, ['unicorns', 'horse', 'pony', 'magic', 'rainbow', 'fantasy', 'animal'], [
  ['A round head, a little taller than a squish.', [E(200, 200, 95, 90)]],
  ['Two pointy ears.', both('M130 141L124 84L170 115')],
  ['The horn in the middle, with spiral lines across it.', ['M180 114L200 30L220 114', 'M186 94L214 86M190 72L210 66M195 50L205 47']],
  ['A curly fringe at the front, under the horn.', ['M160 118C138 140 148 172 174 160C170 178 196 186 206 164C214 180 238 176 236 150']],
  ['Sleepy eyes with long lashes, a smile and pink cheeks.', [...both('M148 204Q164 218 180 204', 'M152 210L144 218M162 214L158 223'), 'M188 246Q200 254 212 246', ...blush(140, 236)]]
]);
L('reindeer', 'Reindeer', 'Christmas', 2, ['rudolph', 'deer', 'christmas', 'xmas', 'antlers', 'animal'], [
  ['An oval for the head.', [E(200, 200, 80, 85)]],
  ['A rounded snout at the bottom, and a big round nose.', [E(200, 262, 50, 36), C(200, 244, 16)]],
  ['Ears pointing out to the sides, like leaves.', both('M124 170C90 160 70 176 80 190C95 200 115 196 128 186')],
  ['Branchy antlers on top.', both('M164 126C152 92 140 72 120 52', 'M148 96L114 90', 'M138 76L148 44')],
  ['Eyes, a smile and cheeks.', [...eyes(170, 200, 9, 11), 'M188 278Q200 287 212 278', ...blush(140, 228)]]
]);

// ---------------- Food ----------------
L('cupcake', 'Cupcake', 'Food', 1, ['cake', 'cupcakes', 'muffin', 'baking', 'party', 'birthday', 'food'], [
  ['The case is a shape that is wider at the top.', ['M120 220L145 350L255 350L280 220Z']],
  ['Lines down the case for the folds.', ['M160 220L172 350M200 220L200 350M240 220L228 350']],
  ['A big fluffy cloud of icing on top.', ['M106 226C84 222 88 186 120 188C114 160 150 150 166 166C172 130 228 130 234 166C250 150 286 160 280 188C312 186 316 222 294 226Z']],
  ['A cherry on top with a stalk.', [C(200, 132, 18), 'M206 115Q212 88 232 80']],
  ['Sprinkles all over the icing.', ['M150 200L160 194M180 182L178 172M215 186L225 180M246 202L250 192M130 210L140 212M200 206L205 214M266 212L272 205M168 210L174 216']],
]);
L('icecream', 'Ice cream', 'Food', 1, ['ice cream', 'icecream', 'cone', 'gelato', 'summer', 'dessert', 'food'], [
  ['A long triangle for the cone, pointing down.', ['M140 200L200 370L260 200']],
  ['Criss cross lines for the waffle pattern.', both('M150 200L231 281', 'M190 200L242 252', 'M230 200L252 222', 'M154 240L222 308', 'M168 280L215 327')],
  ['A big scoop with drips at the bottom.', ['M130 205C110 200 110 170 135 165C125 120 175 100 200 110C225 100 275 120 265 165C290 170 290 200 270 205C260 215 250 230 240 215C230 230 215 228 210 212C200 225 180 225 175 210C160 225 140 215 130 205Z']],
  ['A second smaller scoop on top.', ['M150 126C140 82 180 62 200 66C220 62 260 82 250 126']],
  ['A cherry and some sprinkles.', [C(200, 52, 14), 'M205 39Q210 22 225 16', 'M170 90L176 84M228 92L222 86M200 92L200 100M150 150L158 146M240 150L248 156']],
  ['A happy face on the big scoop.', [...eyes(178, 168, 7, 8), 'M190 180Q200 190 210 180', ...blush(160, 184)]]
]);
L('donut', 'Doughnut', 'Food', 1, ['donut', 'doughnut', 'donuts', 'sprinkles', 'food', 'sweets'], [
  ['A wide oval.', [E(200, 210, 140, 110)]],
  ['A smaller oval in the middle for the hole.', [E(200, 200, 40, 25)]],
  ['Wavy icing that drips down round the edge.', ['M80 200C70 150 130 120 200 120C270 120 330 150 320 200C315 230 300 225 295 240C290 260 270 245 265 260C255 285 235 265 225 275C205 295 190 270 175 280C160 290 150 265 140 270C120 275 115 250 105 250C85 250 85 225 80 200Z']],
  ['Sprinkles, pointing all different ways.', ['M120 190L130 182M150 150L160 154M190 140L188 150M240 145L250 140M275 170L282 178M290 205L280 208M140 225L148 232M250 240L258 234M120 210L112 216M225 250L222 260M170 250L176 258']],
  ['A shine at the top makes it look sticky.', ['M110 176Q118 152 144 142']]
]);
L('bubbletea', 'Bubble tea', 'Food', 2, ['boba', 'bubble tea', 'milk tea', 'drink', 'cup', 'food'], [
  ['A cup shape that gets a little narrower at the bottom.', ['M120 120L145 350Q200 362 255 350L280 120']],
  ['A dome lid on top and a fat straw.', ['M112 120L288 120', 'M120 120C120 70 280 70 280 120', 'M215 78L240 16L258 22L233 80']],
  ['A wavy line for the top of the tea.', ['M128 176Q200 192 272 176']],
  ['Round pearls at the bottom.', ['*' + C(165, 330, 11), '*' + C(190, 336, 11), '*' + C(215, 334, 11), '*' + C(240, 328, 11), '*' + C(178, 312, 11), '*' + C(204, 314, 11), '*' + C(228, 310, 11)]],
  ['A face, and cheeks.', [...eyes(176, 240, 8, 9), 'M190 254Q200 264 210 254', ...blush(158, 258)]]
]);
L('strawberry', 'Strawberry', 'Food', 1, ['strawberries', 'fruit', 'berry', 'food', 'summer'], [
  ['A rounded triangle shape, wide at the top.', ['M200 360C120 330 80 220 110 160C130 125 170 130 200 140C230 130 270 125 290 160C320 220 280 330 200 360Z']],
  ['A star of leaves on top and a little stalk.', ['M200 140L160 120L185 112L170 90L200 105L230 90L215 112L240 120Z', 'M200 104Q204 80 220 70']],
  ['Tiny seed marks all over.', ['M140 180l4 8M180 168l4 8M222 168l-4 8M262 180l-4 8M126 222l4 8M166 214l4 8M236 214l-4 8M276 222l-4 8M150 262l4 8M250 262l-4 8M180 300l4 8M220 300l-4 8M200 330l0 8']],
  ['A cute face in the middle.', [...eyes(176, 238, 8, 9), 'M190 252Q200 262 210 252']]
]);

// ---------------- Christmas ----------------
L('tree', 'Christmas tree', 'Christmas', 1, ['christmas', 'xmas', 'tree', 'fir', 'pine', 'festive'], [
  ['The top part: a triangle with a curved bottom.', ['M200 62L140 150Q200 160 260 150Z']],
  ['The middle part, a bit wider.', ['M165 145L110 240Q200 255 290 240L235 145']],
  ['The bottom part, the widest, and a trunk.', ['M135 238L75 330Q200 350 325 330L265 238', 'M180 342L180 375L220 375L220 342']],
  ['A star on top and baubles hanging all over.', [star(200, 52, 26), C(170, 200, 10), C(242, 214, 10), C(150, 296, 10), C(222, 292, 10), C(276, 312, 10), C(208, 130, 8)]],
  ['Tinsel swooping across.', ['M150 176Q200 196 246 170', 'M122 272Q200 302 282 262']]
]);
L('snowman', 'Snowman', 'Christmas', 1, ['snowman', 'snow', 'winter', 'christmas', 'xmas', 'frosty'], [
  ['A big circle at the bottom.', [C(200, 290, 80)]],
  ['A smaller circle on top for the head.', [C(200, 150, 60)]],
  ['A top hat.', ['M145 96L255 96L255 108L145 108Z', 'M165 96L170 40L230 40L235 96']],
  ['Eyes, a carrot nose and a smile made of dots.', [...eyes(180, 140, 7, 8), 'M200 158L242 168L200 172Z', '*' + C(180, 180, 3.5), '*' + C(190, 186, 3.5), '*' + C(200, 188, 3.5), '*' + C(210, 186, 3.5), '*' + C(220, 180, 3.5)]],
  ['A scarf, buttons and stick arms.', ['M150 196Q200 220 250 196L250 214Q200 238 150 214Z', 'M226 220L236 266L256 260L244 214', '*' + C(200, 262, 6), '*' + C(200, 292, 6), '*' + C(200, 322, 6), ...both('M126 270L70 230', 'M90 244L80 222')]]
]);
L('gingerbread', 'Gingerbread', 'Christmas', 2, ['gingerbread man', 'gingerbread', 'biscuit', 'cookie', 'christmas', 'xmas'], [
  ['A circle for the head.', [C(200, 100, 50)]],
  ['The body with arms and legs, all rounded at the ends.', ['M165 136L100 165Q80 175 90 195Q100 210 125 200L160 190L150 270L115 330Q105 355 130 360Q150 362 160 345L200 290L240 345Q250 362 270 360Q295 355 285 330L250 270L240 190L275 200Q300 210 310 195Q320 175 300 165L235 136']],
  ['Wiggly icing lines on the arms and legs.', both('M104 170q5 8 10 0q5 8 10 0', 'M122 336q5 -8 10 0q5 -8 10 0')],
  ['A face.', [...eyes(182, 95, 6, 7), 'M180 114Q200 130 220 114']],
  ['Sweetie buttons and a bow tie.', [C(200, 196, 9), C(200, 228, 9), C(200, 260, 9), 'M200 158L180 148L180 168ZM200 158L220 148L220 168Z']]
]);
L('present', 'Present', 'Christmas', 1, ['present', 'gift', 'birthday', 'christmas', 'xmas', 'box', 'party'], [
  ['A square box.', ['M100 172L300 172L300 350L100 350Z']],
  ['A lid that sticks out a bit on each side.', ['M90 136L310 136L310 172L90 172Z']],
  ['A ribbon going down the middle.', ['M185 136L185 350M215 136L215 350']],
  ['A big bow on top.', [...both('M200 134C170 90 120 96 140 130Q160 140 200 134'), E(200, 128, 14, 10)]],
  ['Hearts and stars on the paper.', [heart(140, 232, 12), heart(260, 302, 12), star(260, 224, 13), star(140, 306, 13)]]
]);

// ---------------- Fashion and beauty ----------------
L('lipstick', 'Lipstick', 'Fashion', 1, ['lipstick', 'makeup', 'make up', 'beauty', 'lips'], [
  ['The bottom of the tube: a tall rectangle with a line across.', ['M150 230L250 230L250 360L150 360Z', 'M150 256L250 256']],
  ['A slightly thinner part on top.', ['M160 170L240 170L240 230L160 230Z']],
  ['The lipstick itself, cut on a slant at the top.', ['M172 170L172 102Q172 90 182 84L222 58Q228 56 228 64L228 170']],
  ['A shine line and some sparkles.', ['M186 150L186 104', star(290, 90, 14, 4, 0.35), star(110, 130, 10, 4, 0.35)]]
]);
L('nails', 'Nail varnish', 'Fashion', 1, ['nail varnish', 'nail polish', 'nails', 'makeup', 'beauty', 'bottle'], [
  ['A rounded bottle shape.', ['M130 200Q120 200 120 215L120 335Q120 355 140 355L260 355Q280 355 280 335L280 215Q280 200 270 200Z']],
  ['A short neck.', ['M165 200L165 176L235 176L235 200']],
  ['A tall lid.', ['M170 176L176 52Q200 44 224 52L230 176']],
  ['A heart label and a shine.', [heart(200, 282, 34), 'M140 228L140 320']],
  ['Sparkles and glitter.', [star(310, 120, 14, 4, 0.35), star(90, 160, 10, 4, 0.35), C(160, 230, 3), C(250, 240, 3), C(240, 330, 3), C(155, 335, 3)]]
]);
L('handbag', 'Handbag', 'Fashion', 2, ['bag', 'handbag', 'purse', 'fashion', 'accessory'], [
  ['The bag: a shape a little wider at the top.', ['M90 180L310 180L290 350Q285 360 275 360L125 360Q115 360 110 350Z']],
  ['A handle, drawn with two curved lines.', ['M140 180C140 90 260 90 260 180', 'M160 180C160 116 240 116 240 180']],
  ['A flap that curves down.', ['M90 180Q200 270 310 180']],
  ['A heart clasp.', [heart(200, 234, 14)]],
  ['Stitching along the flap.', ['M108 196Q200 280 292 196']]
]);
L('dress', 'Party dress', 'Fashion', 2, ['dress', 'outfit', 'clothes', 'fashion', 'party', 'princess', 'gown'], [
  ['The top part: a curved neckline and sides going in to the waist.', ['M165 80Q180 68 200 85Q220 68 235 80L245 165L155 165Z']],
  ['Thin straps over the shoulders.', both('M168 78L178 40')],
  ['A band at the waist.', ['M155 165L245 165L247 186L153 186Z']],
  ['A big floaty skirt with a wavy hem.', ['M153 186Q100 280 70 350Q110 370 140 355Q170 375 200 358Q230 375 260 355Q290 370 330 350Q300 280 247 186']],
  ['Folds in the skirt.', ['M176 200Q160 280 140 355M200 200L200 358M224 200Q240 280 260 355']],
  ['A bow at the waist and hearts on the skirt.', ['M200 176L180 164L180 188ZM200 176L220 164L220 188Z', C(200, 176, 5), heart(120, 320, 8), heart(280, 320, 8), heart(170, 270, 7), heart(232, 270, 7)]]
]);
L('crown', 'Crown', 'Fashion', 1, ['crown', 'tiara', 'princess', 'queen', 'king', 'royal'], [
  ['A band at the bottom.', ['M100 290L300 290L300 330L100 330Z']],
  ['Three points going up.', ['M100 290L85 150L150 220L200 120L250 220L315 150L300 290']],
  ['Balls on the tips and jewels on the band.', [C(85, 142, 12), C(200, 110, 14), C(315, 142, 12), E(200, 310, 16, 12), heart(150, 312, 9), heart(250, 312, 9)]],
  ['Shine lines and sparkles.', ['M120 270L112 190', star(60, 80, 14, 4, 0.35), star(340, 230, 12, 4, 0.35)]]
]);
L('shades', 'Heart sunglasses', 'Fashion', 1, ['sunglasses', 'glasses', 'shades', 'heart', 'summer', 'fashion'], [
  ['A big heart for one lens.', [heart(135, 200, 60)]],
  ['The same heart on the other side.', [mir(heart(135, 200, 60))]],
  ['A bridge between them and arms going out.', ['M192 176Q200 166 208 176', ...both('M70 168L36 156')]],
  ['Shiny reflections and a sparkle.', ['M106 180Q110 162 126 158', 'M236 180Q240 162 256 158', star(330, 270, 14, 4, 0.35)]]
]);

// ---------------- Fantasy ----------------
L('rainbow', 'Rainbow', 'Fantasy', 1, ['rainbow', 'rainbows', 'cloud', 'clouds', 'sky', 'weather'], [
  ['A big arch.', [arc(200, 270, 150, 150, 180, 360)]],
  ['Three more arches inside, each one smaller.', [arc(200, 270, 125, 125, 180, 360), arc(200, 270, 100, 100, 180, 360), arc(200, 270, 75, 75, 180, 360)]],
  ['Fluffy clouds at both ends.', both('M24 296C4 296 4 260 30 260C30 228 72 222 84 248C96 226 132 236 126 262C148 262 152 298 126 298Z')],
  ['Faces on the clouds and sparkles in the sky.', [...both('*' + C(64, 276, 4), '*' + C(90, 276, 4), 'M70 286Q77 292 84 286'), star(200, 70, 14, 4, 0.35), star(80, 120, 10, 4, 0.35), star(320, 120, 10, 4, 0.35)]]
]);
L('mermaid', 'Mermaid tail', 'Fantasy', 2, ['mermaid', 'mermaids', 'tail', 'sea', 'ocean', 'fish', 'fantasy'], [
  ['A long tail that curves to one side, wide at the top.', ['M150 60C140 150 150 230 190 290', 'M250 60C262 160 250 240 222 296']],
  ['A big fin at the bottom shaped like a fan.', ['M190 290C150 300 110 330 100 370C140 350 175 350 206 320C232 350 270 360 308 350C290 312 260 296 222 296']],
  ['Lines on the fin.', ['M206 320L150 352M206 320L190 360M206 320L245 352M206 320L280 350']],
  ['Scales, like little rainbows, all down the tail.', [...[[170, 100], [210, 100], [190, 130], [230, 130], [170, 160], [210, 160], [190, 190], [230, 190], [205, 222], [190, 250]].map(([x, y]) => arc(x, y, 16, 14, 0, 180))]],
  ['Bubbles and starfish.', [C(310, 90, 14), C(330, 140, 8), C(300, 170, 5), star(80, 300, 22, 5, 0.5)]]
]);
L('star', 'Shooting star', 'Fantasy', 1, ['star', 'stars', 'shooting star', 'wish', 'sky', 'space'], [
  ['A big five point star. Go up, down, across, back and down to the start.', [star(240, 170, 90, 5, 0.48)]],
  ['Round off the points a little if you like, then add the trail behind.', ['M160 238Q100 290 40 320', 'M176 262Q130 316 80 352', 'M150 210Q100 240 50 256']],
  ['A cute face.', ['*' + E(222, 180, 8, 10), '!' + C(219, 176, 3), '*' + E(258, 180, 8, 10), '!' + C(255, 176, 3), 'M230 196Q240 204 250 196', E(208, 198, 9, 5), E(272, 198, 9, 5)]],
  ['Little sparkles along the trail.', [star(70, 290, 10, 4, 0.35), star(120, 320, 8, 4, 0.35), star(90, 230, 8, 4, 0.35)]]
]);

// ---------------- Faces and tips ----------------
L('eye', 'Sparkly eye', 'Faces', 3, ['eye', 'eyes', 'anime', 'manga', 'face', 'lashes'], [
  ['Start with the top lash line. Make it thick and curved, thicker at the outside end.', ['*M85 195Q140 115 260 132Q295 138 318 168Q290 150 258 148Q150 138 95 200Z']],
  ['The coloured part (the iris) is a tall oval tucked under the lash line.', ['M152 156C130 200 140 270 200 278C260 270 270 200 248 148']],
  ['A dark middle, then two shines: a big one up high and a tiny one low down.', ['*' + E(200, 214, 24, 32), '!' + C(178, 186, 14), '!' + C(224, 244, 6)]],
  ['A soft bottom lid line and lashes flicking out at the corner.', ['M124 236Q190 298 280 230', 'M318 168L346 150M302 154L326 128M282 144L296 116']],
  ['An eyebrow, and a ring inside the iris for extra sparkle.', ['M100 108Q190 58 290 84', 'M166 232Q200 258 234 232']]
]);
L('lips', 'Lips', 'Faces', 3, ['lips', 'mouth', 'lipstick', 'makeup', 'face', 'kiss'], [
  ['The middle line is a stretched wave, dipping in the centre.', ['M100 200C140 206 165 194 200 208C235 194 260 206 300 200']],
  ['The top lip has two bumps, called a cupid\'s bow.', ['M100 200C130 175 160 150 185 160Q200 168 215 160C240 150 270 175 300 200']],
  ['The bottom lip is one big curve, fuller than the top.', ['M100 200C130 262 270 262 300 200']],
  ['Shine on the bottom lip makes it look glossy.', ['M156 232Q200 246 244 232', 'M178 176Q188 170 194 180']]
]);
L('face', 'Face', 'Faces', 3, ['face', 'girl', 'person', 'portrait', 'head', 'people', 'selfie'], [
  ['Draw the head shape, like an egg with a pointier chin.', ['M120 140C118 260 160 330 200 340C240 330 282 260 280 140C280 70 240 40 200 40C160 40 120 70 120 140Z']],
  ['Artists use guide lines. Lightly draw a line down the middle and three across: eyes, nose and mouth. The eyes go half way down!', ['~M200 40L200 340', '~M120 180L280 180', '~M150 252L250 252', '~M160 286L240 286']],
  ['Eyes sit on the top guide line. There is one eye width between them.', both('M140 180Q162 160 186 178', 'M142 182Q165 196 186 180', '*' + E(164, 180, 9, 11), '!' + C(161, 176, 3), 'M140 180L132 174')],
  ['A small nose on the nose line, and the mouth on the mouth line.', ['M197 238Q192 250 200 255Q205 255 208 250', 'M178 286Q200 300 222 286', 'M178 286Q190 278 200 282Q210 278 222 286']],
  ['Eyebrows above the eyes, and ears between the eye and nose lines.', both('M140 160Q162 148 188 158', 'M120 176C100 170 100 216 125 216')],
  ['Hair: a fringe across the forehead, then long hair down to the shoulders. Rub out the guide lines when you are done.', ['M120 140C110 60 170 25 210 35C270 40 300 90 282 150', 'M206 38C190 84 152 104 122 120', 'M206 38C222 80 252 98 280 112', 'M120 140C100 220 96 300 70 360', 'M282 150C302 220 306 300 330 360', ...both('M176 332L172 372')]]
]);
L('ball', 'Shading', 'Tips', 2, ['shading', 'shadow', 'shadows', 'light', 'ball', '3d', 'tip', 'tips'], [
  ['Draw a circle. This will turn into a ball that looks real.', [C(200, 200, 110)]],
  ['Decide where the light is coming from. Ours is top left.', [star(70, 70, 22, 8, 0.5)]],
  ['The light makes a shiny spot near the top left.', [E(150, 150, 22, 15)]],
  ['The side away from the light is in shadow. Draw a curved line for where the shadow starts.', ['M268 112C326 176 302 296 196 310']],
  ['Shade the shadow side with lines, closer together near the edge. Then a shadow on the ground.', ['M286 182L266 202M296 212L270 238M292 242L262 266M280 270L246 292M266 140L256 152', E(236, 322, 110, 18)]]
]);
L('kawaii', 'Make it cute', 'Tips', 1, ['cute', 'kawaii', 'tip', 'tips', 'chibi', 'adorable'], [
  ['Any shape can be cute. Start with a slice of toast: a rounded square with a bumpy top.', ['M120 150C90 140 90 80 140 84C160 60 240 60 260 84C310 80 310 140 280 150L280 300Q280 330 250 330L150 330Q120 330 120 300Z']],
  ['Rule one: put the eyes low down and far apart.', eyes(160, 234, 11, 14)],
  ['Rule two: a tiny mouth in the middle, between the eyes.', ['M190 246Q200 256 210 246']],
  ['Rule three: blush under the eyes. Now it is a cute toast!', blush(140, 262)],
  ['Now try it on anything: a cloud, a cactus, a phone, even a sock.', [star(330, 80, 14, 4, 0.35), star(70, 120, 10, 4, 0.35)]]
]);

const CATS = ['Animals', 'Food', 'Christmas', 'Fashion', 'Fantasy', 'Faces', 'Tips'];
root.LTD = { LESSONS, CATS, mir };
})(typeof window !== 'undefined' ? window : globalThis);
