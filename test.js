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
const n = +process.argv[2] || 100, len = {};
let slow = 0;
for (let i = 0; i < n; i++) {
  const s = C.scramble(40), t = Date.now(), m = C.solve(s, 100);
  slow = Math.max(slow, Date.now() - t);
  assert.equal(run(s, m), C.SOLVED, s);
  len[m.length] = (len[m.length] || 0) + 1;
}
console.log(`Собрано ${n} из ${n}. Длина решений:`, len, `Самое долгое: ${slow} мс`);
