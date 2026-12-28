// node solve.js [54 буквы]: печатает решение по шагам
const Cube = require('./public/cube.js');
const s = process.argv[2] || Cube.scramble();
const check = Cube.read(s);
if (check.error) {
  console.error(Cube.ERRORS[check.error]);
  process.exit(1);
}
const moves = Cube.solve(s);
console.log('Позиция: ' + s);
console.log('Держите кубик белым центром вверх, зелёным к себе.\n');
moves.forEach((m, i) => console.log(`${i + 1}. ${Cube.describe(m).join(' ')}  (${Cube.MOVES[m]})`));
console.log(`\nХодов: ${moves.length}. Кубик собран.`);
