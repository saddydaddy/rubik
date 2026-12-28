// Кубик 3×3: модель, проверка позиции и решатель (двухфазный алгоритм Коцембы).
// Работает в Node.js, на странице и как Web Worker.
(function (root) {
  'use strict';

  const FACES = 'URFDLB';
  const NORMALS = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };
  const SOLVED = [...FACES].map(f => f.repeat(9)).join('');
  // Ход m: грань m/3, затем 0 = по часовой, 1 = пол-оборота, 2 = против часовой
  const MOVES = [...FACES].flatMap(f => [f, f + '2', f + "'"]);

  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // Поворот вектора по часовой стрелке, если смотреть на грань с нормалью n снаружи
  function turn(v, n, angle) {
    const c = Math.cos(angle), s = -Math.sin(angle), k = cross(n, v), d = dot(n, v) * (1 - c);
    return [0, 1, 2].map(i => v[i] * c + k[i] * s + n[i] * d);
  }

  // Наклейки: центр кубика-детали и нормаль, в порядке развёртки U R F D L B
  const place = {
    U: (r, c) => [c - 1, 1, r - 1], R: (r, c) => [1, 1 - r, 1 - c], F: (r, c) => [c - 1, 1 - r, 1],
    D: (r, c) => [c - 1, -1, 1 - r], L: (r, c) => [-1, 1 - r, c - 1], B: (r, c) => [1 - c, 1 - r, -1]
  };
  const STICKERS = [...FACES].flatMap(f =>
    Array.from({ length: 9 }, (_, i) => ({ pos: place[f](Math.floor(i / 3), i % 3), n: NORMALS[f] })));

  // FACE_PERM[m][i] = откуда приходит наклейка на место i
  const key = (p, n) => [...p, ...n].map(x => Math.round(x) + 0).join();
  const index = new Map(STICKERS.map((s, i) => [key(s.pos, s.n), i]));
  const FACE_PERM = MOVES.map((_, m) => {
    const n = NORMALS[FACES[Math.floor(m / 3)]], a = (m % 3 + 1) * Math.PI / 2, from = [];
    STICKERS.forEach((s, i) => {
      const moves = dot(s.pos, n) === 1;
      from[moves ? index.get(key(turn(s.pos, n, a), turn(s.n, n, a))) : i] = i;
    });
    return from;
  });
  const move = (s, m) => FACE_PERM[m].map(i => s[i]).join('');
  const parse = text => text.trim().split(/\s+/).filter(Boolean).map(t => {
    const m = MOVES.indexOf(t);
    if (m < 0) throw new Error('Неизвестный ход: ' + t);
    return m;
  });

  const at = t => FACES.indexOf(t[0]) * 9 + +t[1] - 1;
  const CORNERS = ['U9 R1 F3', 'U7 F1 L3', 'U1 L1 B3', 'U3 B1 R3', 'D3 F9 R7', 'D1 L9 F7', 'D7 B9 L7', 'D9 R9 B7'].map(s => s.split(' ').map(at));
  const EDGES = ['U6 R2', 'U8 F2', 'U4 L2', 'U2 B2', 'D6 R8', 'D2 F8', 'D4 L8', 'D8 B8', 'F6 R4', 'F4 L6', 'B6 L4', 'B4 R6'].map(s => s.split(' ').map(at));
  const letters = list => list.map(p => p.map(i => SOLVED[i]).join(''));
  const CN = letters(CORNERS), EN = letters(EDGES);

  function parity(p) {
    let k = 0;
    for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) if (p[j] > p[i]) k ^= 1;
    return k;
  }

  // Разбирает 54 буквы на детали. Ошибка: { error: код, bad: [номера наклеек] }
  function read(s) {
    if (typeof s !== 'string' || !/^[URFDLB.]{54}$/.test(s)) return { error: 'format', bad: [] };
    if (s.includes('.')) return { error: 'blank', bad: [...s].flatMap((c, i) => c === '.' ? [i] : []) };
    if ([...FACES].some((f, i) => s[i * 9 + 4] !== f)) return { error: 'centers', bad: [] };
    if ([...FACES].some(f => s.split(f).length !== 10)) return { error: 'count', bad: [] };
    const bad = [];
    const scan = (places, names) => {
      const perm = [], ori = [], seen = new Map();
      places.forEach((pl, i) => {
        const t = pl.map(j => s[j]).join('');
        let id = -1, o = 0;
        for (let r = 0; r < t.length && id < 0; r++) { id = names.indexOf(t.slice(r) + t.slice(0, r)); o = r; }
        if (id < 0) bad.push(...pl);
        else if (seen.has(id)) bad.push(...pl, ...places[seen.get(id)]);
        else seen.set(id, i);
        perm.push(id); ori.push(o);
      });
      return [perm, ori];
    };
    const [cp, co] = scan(CORNERS, CN), [ep, eo] = scan(EDGES, EN);
    if (bad.length) return { error: 'piece', bad: [...new Set(bad)] };
    const sum = a => a.reduce((x, y) => x + y, 0);
    const wrong = { twist: sum(co) % 3 > 0, flip: sum(eo) % 2 > 0, parity: parity(cp) !== parity(ep) };
    const error = ['twist', 'flip', 'parity'].find(k => wrong[k]);
    if (error) return { error, bad: [], wrong };
    return { cp, co, ep, eo };
  }

  // Дополняет частично закрашенный кубик ('.' = неизвестно) наклейками, которые однозначно следуют из остальных:
  // каждая деталь существует ровно в одном экземпляре. Чётность не учитывается, потому что кубик могли разбирать.
  // bad: детали, которых не бывает (type 'none') или которые введены дважды ('twice').
  function deduce(s) {
    const out = [...s], bad = [];
    for (const [places, names] of [[CORNERS, CN], [EDGES, EN]]) {
      const n = places[0].length, size = places.length;
      const spins = names.map(t => Array.from({ length: n }, (_, r) => t.slice(r) + t.slice(0, r)));
      const seen = places.map(pl => pl.map(i => s[i]));
      const fits = seen.map(t => spins.map(list => list.filter(v => t.every((c, j) => c === '.' || c === v[j]))));
      const wrong = new Set(), whole = new Map();
      places.forEach((pl, i) => {
        if (fits[i].every(f => !f.length)) { wrong.add(i); bad.push({ type: 'none', at: pl }); }
        else if (!seen[i].includes('.')) {
          const id = fits[i].findIndex(f => f.length);
          if (whole.has(id)) { const k = whole.get(id); wrong.add(i).add(k); bad.push({ type: 'twice', at: [...places[k], ...pl] }); }
          else whole.set(id, i);
        }
      });
      // Можно ли расставить все детали, если на место i поставить деталь p
      const possible = (i, p) => {
        const owner = Array(size).fill(-1);
        owner[p] = i;
        const seat = (k, tried) => fits[k].some((f, q) => {
          if (!f.length || q === p || tried.has(q)) return false;
          tried.add(q);
          if (owner[q] >= 0 && !seat(owner[q], tried)) return false;
          owner[q] = k;
          return true;
        });
        return places.every((_, k) => k === i || seat(k, new Set()));
      };
      places.forEach((pl, i) => {
        if (wrong.has(i) || !seen[i].includes('.')) return;
        const views = fits[i].flatMap((f, p) => f.length && (wrong.size || possible(i, p)) ? f : []);
        pl.forEach((at, j) => { if (views.length && views.every(v => v[j] === views[0][j])) out[at] = views[0][j]; });
      });
    }
    return { state: out.join(''), bad };
  }

  // Как починить кубик, который собрали из деталей неправильно. Какая именно деталь стоит не так, определить нельзя,
  // но исправить можно любую, поэтому берутся те, что видны на рисунке. Каждый шаг: { type, marks, before, after }
  function repair(s) {
    const steps = [], [uf, uc, ur] = [EDGES[1], CORNERS[0], EDGES[0]];
    const swap = (t, pairs) => { const a = [...t]; pairs.forEach(([x, y]) => { a[x] = t[y]; a[y] = t[x]; }); return a.join(''); };
    const add = (type, marks, after) => { steps.push({ type, marks, before: s, after }); s = after; };
    const flags = () => { const r = read(s); return r.wrong || {}; };
    const { twist, flip, parity: odd } = flags();
    if (odd) {
      const t = swap(s, [[uf[0], ur[0]], [uf[1], ur[1]]]);
      add(flip ? 'swapflip' : 'swap', [...uf, ...ur], flip ? swap(t, [uf]) : t);
    } else if (flip) add('flip', uf, swap(s, [uf]));
    if (twist) {
      const spin = k => { const a = [...s]; uc.forEach((x, i) => { a[uc[(i + k) % 3]] = s[x]; }); return a.join(''); };
      const right = !read(spin(1)).error;
      add(right ? 'cw' : 'ccw', uc, spin(right ? 1 : 2));
    }
    return { steps, state: s };
  }

  const BASE = MOVES.map((_, m) => read(move(SOLVED, m)));
  const mul = (a, b) => ({
    cp: b.cp.map(i => a.cp[i]), co: b.cp.map((i, k) => (a.co[i] + b.co[k]) % 3),
    ep: b.ep.map(i => a.ep[i]), eo: b.ep.map((i, k) => (a.eo[i] + b.eo[k]) % 2)
  });

  // --- Координаты ---
  const N2 = [0, 1, 2, 9, 10, 11, 4, 7, 13, 16]; // ходы второй фазы: U* D* R2 F2 L2 B2
  // Номер перестановки и обратно
  function rank(p, from, n) {
    let r = 0;
    for (let i = 0; i < n; i++) {
      let k = 0;
      for (let j = i + 1; j < n; j++) if (p[from + j] < p[from + i]) k++;
      r = r * (n - i) + k;
    }
    return r;
  }
  function unrank(r, n) {
    const d = [], pool = Array.from({ length: n }, (_, i) => i);
    for (let i = 1; i <= n; i++) { d.unshift(r % i); r = Math.floor(r / i); }
    return d.map(k => pool.splice(k, 1)[0]);
  }
  const digits = (x, base, n) => { // последняя ориентация определяется остальными
    const a = [];
    let sum = 0;
    for (let i = n - 2; i >= 0; i--) { a[i] = x % base; sum += a[i]; x = Math.floor(x / base); }
    a[n - 1] = (base - sum % base) % base;
    return a;
  };
  const number = (a, base) => a.slice(0, -1).reduce((r, d) => r * base + d, 0);
  const maskOf = ep => ep.reduce((m, e, i) => e > 7 ? m | 1 << i : m, 0);

  let T = null;
  function tables() {
    if (T) return T;
    const table = (size, moves, step) => {
      const t = new Uint16Array(size * moves.length);
      for (let x = 0; x < size; x++) { const f = step(x); moves.forEach((m, k) => { t[x * moves.length + k] = f(BASE[m]); }); }
      return t;
    };
    const all = MOVES.map((_, i) => i);
    const masks = [], sliceId = new Int16Array(4096).fill(-1);
    for (let m = 4095; m >= 0; m--) { // решённое положение (места 8–11) получает номер 0
      let b = 0;
      for (let i = 0; i < 12; i++) b += m >> i & 1;
      if (b === 4) { sliceId[m] = masks.length; masks.push(m); }
    }
    const twist = table(2187, all, x => { const o = digits(x, 3, 8); return b => number(b.cp.map((i, k) => (o[i] + b.co[k]) % 3), 3); });
    const flip = table(2048, all, x => { const o = digits(x, 2, 12); return b => number(b.ep.map((i, k) => (o[i] + b.eo[k]) % 2), 2); });
    const slice = table(495, all, x => b => sliceId[b.ep.reduce((m, i, k) => masks[x] >> i & 1 ? m | 1 << k : m, 0)]);
    const cperm = table(40320, N2, x => { const p = unrank(x, 8); return b => rank(b.cp.map(i => p[i]), 0, 8); });
    const eperm = table(40320, N2, x => { const p = unrank(x, 8); return b => rank(b.ep.slice(0, 8).map(i => p[i]), 0, 8); });
    const sperm = table(24, N2, x => { const p = unrank(x, 4); return b => rank(b.ep.slice(8).map(i => p[i - 8]), 0, 4); });
    // Сколько ходов нужно минимум: обход в ширину от решённого
    const prune = (a, na, b, nb, k) => {
      const d = new Int8Array(na * nb).fill(-1), q = new Int32Array(na * nb);
      let head = 0, tail = 1;
      d[0] = 0;
      while (head < tail) {
        const v = q[head++], x = Math.floor(v / nb), y = v % nb;
        for (let m = 0; m < k; m++) {
          const w = a[x * k + m] * nb + b[y * k + m];
          if (d[w] < 0) { d[w] = d[v] + 1; q[tail++] = w; }
        }
      }
      return d;
    };
    return T = {
      sliceId, twist, flip, slice, cperm, eperm, sperm,
      pt: prune(twist, 2187, slice, 495, 18), pf: prune(flip, 2048, slice, 495, 18),
      pc: prune(cperm, 40320, sperm, 24, 10), pe: prune(eperm, 40320, sperm, 24, 10)
    };
  }

  const clash = (last, f) => last === f || last === f + 3; // тот же слой или лишний порядок противоположных

  // Возвращает список ходов. Ищет решение короче, пока не выйдет время ms.
  function solve(s, ms = 400) {
    const start = read(s);
    if (start.error) throw Object.assign(new Error(start.error), start);
    if (s === SOLVED) return [];
    const t = tables(), end = Date.now() + ms, path = [];
    let best = null, nodes = 0, stop = false;

    function phase2(c, e, p, left, last) {
      if (!left) return c + e + p === 0;
      for (let k = 0; k < 10; k++) {
        const m = N2[k], f = Math.floor(m / 3);
        if (clash(last, f)) continue;
        const c2 = t.cperm[c * 10 + k], e2 = t.eperm[e * 10 + k], p2 = t.sperm[p * 10 + k];
        if (Math.max(t.pc[c2 * 24 + p2], t.pe[e2 * 24 + p2]) >= left) continue;
        path.push(m);
        if (phase2(c2, e2, p2, left - 1, f)) return true;
        path.pop();
      }
      return false;
    }
    function phase1(tw, fl, sl, left, last) {
      if (!(++nodes & 1023) && best && Date.now() > end) stop = true;
      if (stop) return;
      if (!left) {
        const q = path.reduce((a, m) => mul(a, BASE[m]), start), d1 = path.length;
        const c = rank(q.cp, 0, 8), e = rank(q.ep, 0, 8), p = rank(q.ep, 8, 4);
        const max = Math.min(10, (best ? best.length : 31) - 1 - d1);
        for (let d = Math.max(t.pc[c * 24 + p], t.pe[e * 24 + p]); d <= max; d++) {
          if (phase2(c, e, p, d, last)) { best = path.slice(); path.length = d1; return; }
        }
        return;
      }
      for (let m = 0; m < 18; m++) {
        const f = Math.floor(m / 3);
        if (clash(last, f)) continue;
        const a = t.twist[tw * 18 + m], b = t.flip[fl * 18 + m], c = t.slice[sl * 18 + m];
        if (Math.max(t.pt[a * 495 + c], t.pf[b * 495 + c]) >= left) continue;
        path.push(m);
        phase1(a, b, c, left - 1, f);
        path.pop();
        if (stop) return;
      }
    }
    const tw = number(start.co, 3), fl = number(start.eo, 2), sl = t.sliceId[maskOf(start.ep)];
    for (let d = Math.max(t.pt[tw * 495 + sl], t.pf[fl * 495 + sl]); !stop && (!best || d < best.length); d++) {
      phase1(tw, fl, sl, d, -1);
      if (best && Date.now() > end) break;
    }
    return best;
  }

  function scramble(n = 25) {
    let s = SOLVED, last = -1;
    while (n) {
      const m = Math.floor(Math.random() * 18), f = Math.floor(m / 3);
      if (clash(last, f)) continue;
      s = move(s, m); last = f; n--;
    }
    return s;
  }

  // Ход словами: [что крутить, куда]. Всё описано для кубика, который держат зелёным к себе, белым вверх.
  const WORDS = {
    U: ['Верхний слой', 'влево', 'вправо'], D: ['Нижний слой', 'вправо', 'влево'],
    R: ['Правый слой', 'вверх, от себя', 'вниз, на себя'], L: ['Левый слой', 'вниз, на себя', 'вверх, от себя'],
    F: ['Передний слой', 'по часовой стрелке', 'против часовой стрелки'],
    B: ['Задний слой', 'верхом влево', 'верхом вправо']
  };
  const describe = m => {
    const w = WORDS[FACES[Math.floor(m / 3)]];
    return [w[0], m % 3 === 1 ? 'пол-оборота (два раза)' : w[m % 3 ? 2 : 1]];
  };
  const ERRORS = {
    format: 'Нужно 54 буквы из набора U R F D L B.',
    blank: 'Закрашены ещё не все наклейки.',
    centers: 'Центры сторон должны идти в порядке U R F D L B.',
    count: 'Каждого цвета должно быть ровно 9 наклеек.',
    piece: 'Таких деталей в кубике не бывает. Проверьте отмеченные наклейки и цвета центров.',
    twist: 'Из такой позиции кубик не собрать: повёрнут один уголок. Проверьте цвета на углах. Если всё верно, уголок провернули силой.',
    flip: 'Из такой позиции кубик не собрать: перевёрнуто одно ребро. Проверьте цвета на рёбрах. Если всё верно, кубик разбирали.',
    parity: 'Из такой позиции кубик не собрать: две детали поменяны местами. Проверьте цвета. Если всё верно, кубик разбирали.'
  };

  const api = { FACES, NORMALS, SOLVED, MOVES, STICKERS, ERRORS, dot, cross, turn, move, parse, read, deduce, repair, solve, scramble, describe };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.Cube = api;
    if (typeof importScripts === 'function') root.onmessage = e => root.postMessage({ s: e.data, moves: solve(e.data) });
  }
})(typeof self === 'undefined' ? globalThis : self);
