const assert = require('assert'), C = require('./public/cube.js');
const run = (s, list) => list.reduce(C.move, s);
// Модель поворотов: известные порядки последовательностей
const order = t => { let s = C.SOLVED, n = 0; do { s = run(s, C.parse(t)); n++; } while (s !== C.SOLVED); return n; };
assert.equal(order('R'), 4);
assert.equal(order("R U R' U'"), 6);
assert.equal(order('R U'), 105);
assert.equal(order("R U2 D' B D'"), 1260);
// Эталон: «суперфлип» решается за 20 ходов
const flip = run(C.SOLVED, C.parse("U R2 F B R B2 R U2 L B2 R U' D' R2 F R' L B2 U2 F2"));
assert.deepEqual([C.read(flip).cp, C.read(flip).co, C.read(flip).eo], [[0,1,2,3,4,5,6,7], Array(8).fill(0), Array(12).fill(1)]);
assert.equal(run(flip, C.solve(flip)), C.SOLVED);
// Невозможные позиции
const swap = (s, ...c) => { const a = [...s]; c.forEach((i, k) => { a[c[(k + 1) % c.length]] = s[i]; }); return a.join(''); };
assert.equal(C.read(swap(C.SOLVED, 8, 9, 20)).error, 'twist');
assert.equal(C.read(swap(C.SOLVED, 5, 10)).error, 'flip');
assert.equal(C.read(swap(C.SOLVED, 10, 19)).error, 'parity');
assert.equal(C.read(swap(C.SOLVED, 0, 10)).error, 'piece');
assert.deepEqual(C.solve(C.SOLVED), []);
assert.equal(C.solve(run(C.SOLVED, C.parse('R U'))).length, 2);
// Кубик, собранный из деталей как попало: чинится и решается; вычисленные наклейки всегда верны
const shuffle = a => { for (let i = a.length; i--;) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const spots = t => t.map(p => p.split(' ').map(x => C.FACES.indexOf(x[0]) * 9 + +x[1] - 1));
const groups = [spots(['U9 R1 F3', 'U7 F1 L3', 'U1 L1 B3', 'U3 B1 R3', 'D3 F9 R7', 'D1 L9 F7', 'D7 B9 L7', 'D9 R9 B7']),
  spots(['U6 R2', 'U8 F2', 'U4 L2', 'U2 B2', 'D6 R8', 'D2 F8', 'D4 L8', 'D8 B8', 'F6 R4', 'F4 L6', 'B6 L4', 'B4 R6'])];
const kinds = {};
let filled = 0, hidden = 0;
for (let k = 0; k < 300; k++) {
  const a = [...C.SOLVED];
  for (const g of groups) shuffle(g.slice()).forEach((from, i) => {
    const r = Math.floor(Math.random() * from.length);
    from.forEach((x, j) => { a[g[i][(j + r) % from.length]] = C.SOLVED[x]; });
  });
  const s = a.join(''), fix = C.repair(s), kind = fix.steps.map(x => x.type).join('+') || 'ok';
  kinds[kind] = (kinds[kind] || 0) + 1;
  assert(!C.read(fix.state).error, s);
  if (k < 30) assert.equal(run(fix.state, C.solve(fix.state, 50)), C.SOLVED);
  const part = a.map((c, i) => i % 9 !== 4 && Math.random() < .4 ? '.' : c).join(''), d = C.deduce(part);
  assert.deepEqual(d.bad, []);
  [...d.state].forEach((c, i) => { assert(c === '.' || c === s[i], part); if (part[i] === '.') { hidden++; if (c !== '.') filled++; } });
}
console.log('Починка:', kinds, `Вычислено наклеек: ${filled} из ${hidden} скрытых`);
const at = (s, i, c) => s.slice(0, i) + c + s.slice(i + 1);
assert.equal(C.deduce(at(C.SOLVED, 7, 'B')).bad[0].type, 'none');
assert.equal(C.deduce(at(C.SOLVED, 19, 'R')).bad[0].type, 'twice');
const n = +process.argv[2] || 100, len = {};
let slow = 0;
for (let i = 0; i < n; i++) {
  const s = C.scramble(40), t = Date.now(), m = C.solve(s, 100);
  slow = Math.max(slow, Date.now() - t);
  assert.equal(run(s, m), C.SOLVED, s);
  len[m.length] = (len[m.length] || 0) + 1;
}
console.log(`Собрано ${n} из ${n}. Длина решений:`, len, `Самое долгое: ${slow} мс`);
