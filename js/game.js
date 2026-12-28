/* game.js: one real game of Ludo. Every move of red is a true roll: the squares it walks always add up to the dice.
   t is the distance scrolled. u is how far a token has walked: -1 is its yard, 0 its first square, 56 is home. */
YT.game = function (cells) {
  const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k;
  const ss = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  /* a smooth curve through keyframes that never overshoots, one channel per value */
  function track(keys) {
    const n = keys.length, m = keys[0].length - 1, T = keys.map(k => k[0]), S = [];
    for (let c = 1; c <= m; c++) {
      const d = [], s = []; for (let i = 0; i < n - 1; i++) d.push((keys[i + 1][c] - keys[i][c]) / (T[i + 1] - T[i]));
      for (let i = 0; i < n; i++) s.push(!i || i === n - 1 || d[i - 1] * d[i] <= 0 ? 0 : 3 * (T[i + 1] - T[i - 1]) / ((2 * (T[i + 1] - T[i]) + T[i] - T[i - 1]) / d[i - 1] + (T[i + 1] - T[i] + 2 * (T[i] - T[i - 1])) / d[i])); S.push(s);
    }
    return t => {
      if (t <= T[0]) return keys[0].slice(1); if (t >= T[n - 1]) return keys[n - 1].slice(1); let i = 0; while (t > T[i + 1]) i++;
      const h = T[i + 1] - T[i], x = (t - T[i]) / h, x2 = x * x, x3 = x2 * x, out = new Array(m);
      for (let c = 0; c < m; c++) out[c] = (2 * x3 - 3 * x2 + 1) * keys[i][c + 1] + (x3 - 2 * x2 + x) * h * S[c][i] + (-2 * x3 + 3 * x2) * keys[i + 1][c + 1] + (x3 - x2) * h * S[c][i + 1]; return out;
    };
  }
  const one = keys => { const f = track(keys); return t => f(t)[0]; };

  const BORN = 14, CUT = 37.2, FELL = 38.8, AGAIN = 45.5, HOME = 84, CUTAT = 22;
  // four colours, one path turned a quarter each time
  const turn = (c, k) => { let [x, z] = c; for (; k > 0; k--) [x, z] = [-z, x]; return [x, z]; };
  const paths = [0, 1, 2, 3].map(k => cells.map(c => turn(c, k)));
  const yards = [[-4.6, -3.3], [3.7, -4.2], [4.6, 3.3], [-3.4, 2.45]];

  /* red's dice: t the die flies, a..b the token walks, u -> u + n. `you` marks the ones the viewer throws. */
  const MOVES = [
    { t: 10.5, n: 3, you: 1 }, { t: 13.5, n: 6, you: 1, a: 14, b: 15.2, u: -1, to: 0 },
    { t: 16, n: 1, a: 17, b: 17.6, u: 0 }, { t: 19, n: 2, a: 20, b: 21.2, u: 1 }, { t: 23, n: 1, a: 24, b: 24.6, u: 3 },
    { t: 26.5, n: 6, you: 1, a: 26.9, b: 28.4, u: 4 }, { t: 28.4, n: 5, a: 29, b: 29.9, u: 10 }, { t: 29.95, n: 6, a: 30.5, b: 31.5, u: 15 },
    { t: 35, n: 1, you: 1, a: 35.3, b: 36, u: 21 },
    { t: 45, n: 6, you: 1, a: 45.5, b: 46.7, u: -1, to: 0 },
    { t: 47.5, n: 4, a: 48.2, b: 49.4, u: 0 }, { t: 49.6, n: 5, a: 50.3, b: 51.6, u: 4 }, { t: 51.8, n: 6, a: 52.5, b: 53.9, u: 9 }, { t: 54, n: 6, a: 54.6, b: 56, u: 15 },
    { t: 56.4, n: 4, a: 57.2, b: 60, u: 21, via: [[57.7, 22], [59.1, 22]] }, { t: 60.3, n: 6, a: 61, b: 62.4, u: 25 }, { t: 62.7, n: 3, a: 63.4, b: 64.2, u: 31 }, { t: 65.2, n: 3, a: 65.9, b: 66.7, u: 34 },
    { t: 68, n: 5, a: 68.6, b: 69.6, u: 37 }, { t: 70.4, n: 6, a: 71.1, b: 72.3, u: 42 }, { t: 72.5, n: 3, a: 73.1, b: 74.1, u: 48 },
    { t: 74.8, n: 2, a: 75.9, b: 77.3, u: 51 }, { t: 77.8, n: 1, a: 78.8, b: 79.6, u: 53, p: [-3.5, 1.15] },
    { t: 81, n: 2, you: 1, a: 81.4, b: 84, u: 54 }, { t: 111, n: 6, you: 1 }
  ];
  const keys = (a, b) => MOVES.filter(m => m.a && m.t > a && m.t < b).flatMap(m => [[m.a, m.u], ...(m.via || []), [m.b, m.to === undefined ? m.u + m.n : m.to]]);
  const r1 = one(keys(0, 40)), r2 = one(keys(40, 100)), red = t => t < 40 ? r1(t) : r2(t);
  // green: slow and steady, and once, at 64, a single square behind red. yellow: races ahead, then waits at the door. blue: waits longest, then runs.
  const U = [red,
    one([[8.2, -1], [9, 0], [20, 4], [30.6, 7], [31.9, 8], [35, 8], [44, 11], [56, 15], [63, 15], [67, 20], [69.6, 22], [70.5, 28], [72, 28], [74, 31], [84, 39], [98, 56]]),
    one([[8.9, -1], [9.7, 0], [12, 6], [16, 18], [19, 25], [22.6, 33], [26, 36], [34, 41], [36.3, 44], [37.2, 48], [38.4, 48], [40, 50], [42, 52], [73.6, 52], [76, 56]]),
    one([[66.9, -1], [67.9, 0], [68.1, 0], [69.1, 6], [70.2, 6], [71, 11], [72.4, 11], [74, 14], [84, 27], [92, 36], [112, 56]])];

  const hopk = f => ss(.12, .88, f);
  function on(k, u) { // -> x, z, hop 0..1
    const P = paths[k]; if (u < 0) { const f = clamp(u + 1), c = P[0], y = yards[k]; return [lerp(y[0], c[0], f), lerp(y[1], c[1], f), Math.abs(Math.sin(f * Math.PI * 3))]; }
    const i = Math.min(55, Math.floor(u)), f = clamp(u - i), q = hopk(f), a = P[i], b = P[i + 1]; return [lerp(a[0], b[0], q), lerp(a[1], b[1], q), 4 * q * (1 - q)];
  }
  const side = (k, u, off) => { const a = on(k, clamp(u - .5, 0, 56)), b = on(k, clamp(u + .5, 0, 56)), dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz) || 1; return [-dz / l * off, dx / l * off]; };
  /* red, and the moment it is cut: thrown over the whole board, back into its yard */
  function me(t) { if (t > CUT && t < FELL) { const k = (t - CUT) / (FELL - CUT), a = paths[0][CUTAT], y = yards[0]; return [lerp(a[0], y[0], k), lerp(a[1], y[1], k), 0, 3.4 * Math.sin(k * Math.PI), k]; } const p = on(0, t > CUT && t < 40 ? -1 : red(t)); return [p[0], p[1], p[2], 0, 0]; }
  const ageAt = t => t < 40 ? Math.max(0, r1(t)) : 22 + Math.max(0, r2(t));
  const where = (k, t) => { if (!k) { const p = me(t); return [p[0], p[1]]; } const p = on(k, U[k](t)); return [p[0], p[1]]; };
  /* when each square was reached: the lights along a journey */
  function steps(k, a, b) { const out = []; let last = Math.floor(U[k](a) + .001); for (let t = a; t <= b; t += .02) { const f = Math.floor(U[k](t) + .001); if (f > last) out.push(t); last = f; } return out; }
  return { clamp, lerp, ss, track, one, paths, yards, MOVES, U, on, side, me, ageAt, where, steps, BORN, CUT, FELL, AGAIN, HOME };
};
