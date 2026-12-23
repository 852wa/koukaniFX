// 動きの組み立て。1つの動き = 出方(どこから・どの順で) × 軌道(どう動くか) × 結末(どう終わるか)。
// 粒や線の1本ずつが自分の時刻 q (0〜1) を持ち、位置は pos(q) だけで決まる。
// FXごとの描き方(煙・水・稲妻…)は下の add() にあり、動きとは独立している。
(() => {
  const { PI, TAU, sin, cos, cl, ss, out, mix } = FXLib.M, { puff } = FXLib;
  const seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
  const along = (P, u) => { const x = cl(u) * (P.length - 1), i = Math.min(P.length - 2, x | 0), v = x - i; return [mix(P[i][0], P[i + 1][0], v), mix(P[i][1], P[i + 1][1], v)]; };
  const FL = -.62; // 地面の高さ
  const ZIG = [[-1, .55], [-.45, -.35], [-.15, .5], [.3, -.45], [.55, .35], [1, -.5]];

  // ---- 出方: i番目の粒の 出発点 x,y / 向き a / 遅れ b / 速さ v / 大きさ s ----
  // 運び手がいる出方では、w で「通り道に残る粒」と「着いた先で弾ける粒」に分ける。 ev = 光る瞬間 [x, y, 時刻, 強さ]
  const FORM = {
    point: { name: '一点から全方位へ', c: [0, 0], ev: [[0, 0, 0, 1]], f: (u, r) => [0, 0, u * TAU * 13.09, 0, .45 + .6 * r(1), .8 + .5 * r(2)] },
    geyser: { name: '地面から噴き続ける', c: [0, -.2], ev: [[0, FL, 0, .7]], f: (u, r) => [(r(1) - .5) * .16, FL, PI / 2 + (r(2) - .5) * .75, u * .5, .9 + .55 * r(3), .75 + .5 * r(4)] },
    run: { name: '地面を順に走る', c: [0, -.2], ev: [[-1, FL, 0, .5]], f: (u, r) => [-1 + 2 * u, FL + .02, PI / 2 - .5 + (r(1) - .5) * .5, u * .5, .35 + .45 * r(2), .65 + .7 * u] },
    ring: { name: '輪の上を一周する', c: [0, 0], ev: [[0, .62, 0, .5]], f: (u, r) => { const a = PI / 2 - u * TAU; return [cos(a) * .6, sin(a) * .6, a, u * .5, .25 + .35 * r(1), .7 + .4 * r(2)]; } },
    drop: { name: '空から落ちて着弾', c: [0, -.3], ev: [[0, FL, .3, 1]], f: (u, r, w) => w < .35 ? [mix(.75, 0, w / .35), mix(1.05, FL, w / .35), 1.15 + (r(1) - .5) * .5, w / .35 * .28, .12, .45 + .5 * w / .35] : [0, FL, PI * (.03 + .94 * r(1)), .3, .55 + .65 * r(2), .8 + .5 * r(3)] },
    clash: { name: '左右からぶつかる', c: [0, 0], ev: [[0, 0, .32, 1]], f: (u, r, w, i) => { const s = i % 2 ? 1 : -1; if (w < .5) { const k = w * 2; return [s * mix(1.15, .05, k), s * .05, s > 0 ? 0 : PI, k * .3, .1, .5 + .4 * k]; } return [0, 0, (r(4) > .5 ? 1 : -1) * PI / 2 + (r(1) - .5) * 1.1, .32, .5 + .6 * r(2), .7 + .5 * r(3)]; } },
    arms: { name: 'らせんの腕を伸ばす', c: [0, 0], ev: [[0, 0, 0, .7]], f: (u, r, w, i) => { const a = i % 3 * TAU / 3 + u * 3.6, d = .06 + .85 * u; return [cos(a) * d, sin(a) * d, a + 1.3, u * .5, .22 + .2 * r(1), 1.15 - u * .55]; } },
    bounce: { name: '跳ねながら進む', c: [0, -.2], ev: [[-.62, FL, .1, .5], [.12, FL, .3, .75], [.72, FL, .46, 1]], f: (u, r, w, i) => { if (w < .5) { const k = w * 2, x = -1.1 + k * 1.82, h = k < .26 ? [(.26 - k) / .26, .9, 1] : k < .67 ? [(k - .26) / .41, 1, 0] : [(k - .67) / .33, .62, 0], y = h[2] ? mix(FL, FL + h[1], h[0]) : FL + h[1] * 4 * h[0] * (1 - h[0]); return [x, y, PI, k * .46, .08, .5]; } const e = i % 3; return [[-.62, .12, .72][e], FL, PI * (.08 + .84 * r(1)), [.1, .3, .46][e], [.3, .45, .7][e] * (.6 + .7 * r(2)), [.6, .75, 1][e]]; } },
    arch: { name: '弧を描いて飛び込む', c: [0, 0], ev: [[.72, -.4, .42, .9]], f: (u, r, w) => { if (w < .62) { const k = w / .62; return [-1 + 1.72 * k, -.5 + 1.25 * sin(PI * k * .93), 2.2, k * .4, .1, .5 + .5 * k]; } return [.72, -.4, r(1) * TAU, .42, .35 + .45 * r(2), .7 + .4 * r(3)]; } },
    wall: { name: '横一面に立ち上がる', c: [0, -.2], ev: [], f: (u, r) => [-1 + 2 * u, FL, PI / 2 + (r(1) - .5) * .25, Math.abs(sin(u * 9)) * .12, .7 + .5 * r(2), .8 + .3 * r(3)] },
    inward: { name: '周りから中心へ集まる', c: [0, 0], ev: [[0, 0, .45, .8]], f: (u, r) => { const a = u * TAU * 5.09; return [cos(a) * 1.08, sin(a) * 1.08, a + PI, r(1) * .22, .85 + .3 * r(2), .55 + .5 * r(3)]; } },
    zigzag: { name: '稲妻形に折れて進む', c: [0, 0], ev: [[-.45, -.35, .1, .5], [.3, -.45, .3, .6], [1, -.5, .5, .8]], f: (u, r) => { const p = along(ZIG, u); return [p[0], p[1], r(1) * TAU, u * .5, .16 + .2 * r(2), .65 + .4 * r(3)]; } },
    split: { name: '二手に回り込んで出会う', c: [0, 0], ev: [[0, FL, 0, .5], [0, .68, .4, 1]], f: (u, r, w, i) => { const s = i % 2 ? 1 : -1; if (w < .65) { const k = w / .65, a = -PI / 2 + s * k * PI; return [cos(a) * .72, sin(a) * .65, a, k * .38, .1, .55 + .3 * k]; } return [0, .66, -PI / 2 + (r(1) - .5) * 3.6, .4, .4 + .5 * r(2), .7 + .4 * r(3)]; } },
    snake: { name: '蛇行して駆け抜ける', c: [0, 0], ev: [], f: (u, r) => [-1.1 + 2.2 * u, sin(u * 9.4) * .42, cos(u * 9.4) > 0 ? 2.4 : -2.4, u * .5, .14 + .16 * r(1), .7 + .3 * r(2)] },
    tiers: { name: '三段に積み上がる', c: [0, 0], ev: [[0, -.6, 0, .9], [0, -.08, .18, .7], [0, .42, .36, .5]], f: (u, r, w, i) => { const k = i % 3, s = r(1) > .5 ? 1 : -1; return [0, [-.6, -.08, .42][k], (s > 0 ? 0 : PI) + s * .35 * r(2), k * .18, [1, .72, .45][k] * (.35 + .75 * r(3)), [1, .85, .65][k]]; } },
    cut: { name: '斜めに裂ける', c: [0, 0], ev: [[-.8, -.7, 0, .5]], f: (u, r, w, i) => [mix(-.85, .85, u), mix(-.7, .7, u), .69 + (i % 2 ? 1 : -1) * PI / 2 + (r(1) - .5) * .4, u * .2, .3 + .5 * r(2) * (1 - Math.abs(u * 2 - 1)) + .1, .7 + .4 * r(3)] },
  };

  // ---- 軌道: 出発点 o・向き a・速さ v から、時刻 q の位置 ----
  // h = {k:緩急, c:中心, s:左右, r:固定乱数}
  const MOVE = {
    fly: { name: '飛び散って止まる', f: (o, a, v, q, h) => { const e = out(q, h.k); return [o[0] + cos(a) * v * e, o[1] + sin(a) * v * e]; } },
    arcfall: { name: '放物線で落ちる', f: (o, a, v, q) => { const T = q * 1.35; let x = o[0] + cos(a) * v * T * .9, y = o[1] + (sin(a) * v + .75) * T - 1.35 * T * T; const f = FL - .08; if (y < f && o[1] >= f - .05) y = f + (f - y) * .06; return [x, y]; } },
    swirl: { name: '渦を巻いて広がる', f: (o, a, v, q, h) => { const e = out(q, 2), x = o[0] + cos(a) * v * e * .8 - h.c[0], y = o[1] + sin(a) * v * e * .8 - h.c[1], d = Math.hypot(x, y), b = Math.atan2(y, x) + q * 3.4 / (.35 + d); return [h.c[0] + cos(b) * d, h.c[1] + sin(b) * d]; } },
    umbrella: { name: '昇って傘に開く', f: (o, a, v, q, h) => { const up = out(q * 1.35, 2), op = ss(.3, .95, q), top = .42 + .22 * h.r(11), w = .25 + .85 * h.r(12), x = o[0] * (1 - .7 * ss(0, .45, q)); return [x + h.s * w * sin(op * PI * .62), mix(o[1], top, up) + .16 * sin(op * PI) - op * op * w * .62]; } },
    stream: { name: '波打って流れる', f: (o, a, v, q, h) => { const e = out(q, 2); return [o[0] * .7 - .45 + cos(a) * v * .35 * e + q * 1.35, o[1] * .75 + sin(a) * v * .4 * e + sin(q * 10 - o[0] * 3) * .24 * ss(0, .4, q)]; } },
    recoil: { name: '縮んでから弾ける', f: (o, a, v, q, h) => { const g = ss(0, .36, q), e = out((q - .38) / .62, h.k), b = h.r(13) * TAU, L = .55 + .6 * h.r(14); return [mix(o[0] + cos(a) * v * .4 * sin(q * 6) * (1 - g), h.c[0], g * .94) + cos(b) * L * e, mix(o[1] + sin(a) * v * .4 * sin(q * 6) * (1 - g), h.c[1], g * .94) + sin(b) * L * e]; } },
    petal: { name: '花びらを描いて一周', f: (o, a, v, q, h) => { const L = .5 + v * .75, e = q * q * (3 - 2 * q), b = a + h.s * (e - .5) * 1.9, d = sin(PI * e) * L; return [o[0] * (1 - .5 * e) + cos(b) * d, o[1] * (1 - .5 * e) + sin(b) * d]; } },
    twin: { name: '二つの渦に巻き込まれる', f: (o, a, v, q, h) => { const g = ss(0, .45, q), b = h.r(15) * TAU + h.s * q * 8.5, d = (.12 + .34 * h.r(16)) * (1.15 - q * .35); return [mix(o[0] + cos(a) * v * out(q, 2) * .5, h.s * .52 + cos(b) * d, g), mix(o[1] + sin(a) * v * out(q, 2) * .5, -.1 + q * .35 + sin(b) * d, g)]; } },
    pulse: { name: '脈を打って段々に進む', f: (o, a, v, q) => { const x = cl(q) * 3.4, n = Math.min(3, x | 0), e = (n + (n < 3 ? out(x - n, 6) : 0)) / 3, b = a + (n % 2 ? .22 : -.12) * n; return [o[0] + cos(b) * v * e * 1.15, o[1] + sin(b) * v * e * 1.15]; } },
    fork: { name: '枝分かれして伸びる', f: (o, a, v, q, h) => { const L = v * 1.15 + .15, s1 = h.r(17) > .5 ? 1 : -1, s2 = h.r(18) > .5 ? 1 : -1, e = out(q, 1.6), p = Math.min(e, .4), m = cl(e - .4, 0, .3), n = Math.max(0, e - .7), b = Math.round(a / (TAU / 5)) * (TAU / 5), c = b + s1 * .75, d = c + s2 * .95; return [o[0] + (cos(b) * p + cos(c) * m + cos(d) * n) * L, o[1] + (sin(b) * p + sin(c) * m + sin(d) * n) * L]; } },
    helix: { name: '二重らせんで昇る', f: (o, a, v, q, h) => { const b = (h.s > 0 ? 0 : PI) + q * 9.5, d = (.2 + .16 * v) * (1 + .5 * q), g = ss(0, .3, q); return [mix(o[0], o[0] * .35 + cos(b) * d, g), mix(o[1], -.7 + q * 1.5, g) + sin(b) * d * .22]; } },
    slam: { name: '叩きつけて地を這う', f: (o, a, v, q, h) => { const g = Math.pow(cl(q / .3), 2.4), z = out((q - .3) / .7, 2.6); return [o[0] * (1 - .35 * g) + h.s * z * (.45 + .75 * h.r(19)), mix(o[1] + sin(PI * cl(q / .3)) * .28, FL, g) + z * (1 - z) * .55 * h.r(20) + z * .12 * h.r(21)]; } },
    spring: { name: 'ばねのように揺れ戻る', f: (o, a, v, q) => { const e = 1 - cos(q * 15) * Math.exp(-q * 3.4); return [o[0] + cos(a) * v * .72 * e, o[1] + sin(a) * v * .72 * e + sin(q * 15) * .08 * (1 - q)]; } },
    orbit: { name: '楕円の軌道を回る', f: (o, a, v, q, h) => { const g = ss(0, .35, q), n = h.r(22) * 3 | 0, b = h.r(23) * TAU + q * (5 + n * 1.6), A = .5 + .24 * n, x = cos(b) * A, y = sin(b) * A * .3, c = cos(n * 1.05 - .5), d = sin(n * 1.05 - .5); return [mix(o[0] + cos(a) * v * q, x * c - y * d, g), mix(o[1] + sin(a) * v * q, x * d + y * c, g)]; } },
  };

  // ---- 結末: 後半 z (0〜1) で位置をどう変えるか ----
  const END = {
    fade: { name: 'その場でほどける', f: (p) => p },
    suck: { name: '一点に吸い込まれる', f: (p, z, h) => { const g = z * z * z, a = z * 2.2, x = p[0] * (1 - g), y = (p[1] - .1) * (1 - g); return [x * cos(a) - y * sin(a), x * sin(a) + y * cos(a) + .1]; } },
    wind: { name: '横風にさらわれる', f: (p, z, h) => [p[0] + z * z * (.7 + .7 * h.r(31)), p[1] + sin(z * 5 + p[0] * 3) * .12 * z + z * z * .15] },
    crumble: { name: '崩れ落ちる', f: (p, z, h) => [p[0] + (h.r(32) - .5) * .2 * z, Math.max(Math.min(p[1], FL - .06), p[1] - z * z * (1 + .8 * h.r(33)))] },
    again: { name: 'もう一度弾ける', f: (p, z, h) => { const b = h.r(34) * TAU, e = out(z * 1.2, 4) * (.35 + .45 * h.r(35)); return [p[0] * (1 - .25 * e) + cos(b) * e, p[1] * (1 - .25 * e) + sin(b) * e]; }, ev: [0, 0, .66, .8] },
    ascend: { name: '細く昇っていく', f: (p, z, h) => [p[0] * (1 - .75 * z) + sin(z * 6 + h.r(36) * 2) * .06 * z, p[1] + z * z * (.75 + .6 * h.r(37))] },
    part: { name: '左右に割れて去る', f: (p, z, h) => [p[0] + (p[0] + (h.r(38) - .5) * .1 > 0 ? 1 : -1) * z * z * .8, p[1] - z * .06] },
  };
  const lim = (x, m) => { const a = Math.abs(x); return a < m ? x : Math.sign(x) * (m + (1 - Math.exp(-(a - m) * 1.6)) * .22); };

  // 1つの動きの台本。strand(i, n) が粒1つぶんの {q, pos, s, r} を返す
  const plan = (mo, t, P, R, loop, minV = 0, kind = 0) => {
    const F = FORM[mo[0]], M = MOVE[mo[1]], E = END[mo[2]], pw = .62 + P.power * .72, k = 1.8 + P.snap * 5, late = (.5 - P.erode) * .16;
    const strand = (i, n, jit = 0) => {
      const r = j => R(i, 700 + j), w = (i * .618034 + .31) % 1, [x, y, a, b0, v0, s] = F.f((i + .5) / n, r, w, i), v = Math.max(v0, minV * (.7 + .6 * r(8))), h = { k, c: F.c, s: r(9) > .5 ? 1 : -1, r }, b = b0 + jit * r(10);
      const pos = q => { q = cl(q); const p = E.f(M.f([x, y], a, v * pw, q, h), ss(.42 + late, .95, q), h); return [lim(p[0], 1.02), lim(p[1], .92)]; };
      const q = loop ? ((t - b0 * .8 + r(10) * .45) % 1 + 1) % 1 : t < b ? -1 : cl((t - b) / (1 - b)); return { q, pos, s, r, i };
    };
    const ev = loop ? [] : E.ev ? [...F.ev, E.ev] : F.ev;
    return { strand, ev, kind, end: 1 - ss(.82, 1, t), all: (n, fn, jit) => { for (let i = 0; i < n; i++) { const s = strand(i, n, jit); if (s.q >= 0) fn(s, i); } } };
  };
  const trail = (s, len, m = 10) => { len = Math.min(len, s.q); return seq(m, u => s.pos(s.q - len * (1 - u))); }; // 出始めは尾を短くして、端が切れないようにする
  const dirOf = s => { const a = s.pos(s.q - .03), b = s.pos(s.q + .01); return Math.atan2(b[1] - a[1], b[0] - a[0]); };
  const NEST = [[2.1, 3], [1.45, 2], [.9, 1], [.42, 0]];
  const env = q => out(q * 6 + .05, 2) * (1 - ss(.74, 1, q)); // 出てから消えるまでの太さ
  // 着弾や発火の光。形は4種類あり、出方と場所で変わる
  const flash = (L, A, t, C, R, f, k = 1) => A.ev.forEach(([x, y, at, w], j) => {
    const d = t - at, z = 1 - d / .1, g = y < -.45, K = (R(j, 690) * 4 + (A.kind || 0)) % 4 | 0; if (d < 0 || d > .3) return; const e = out(d / .3, 3), rx = (.15 + .95 * e) * w * k;
    if (K === 0) { if (z > 0) for (const [m, c] of [[.78, 1], [.52, 0]]) L.star(x, y, m * w * k * (.45 + .55 * z), 10, 70 + f + j * 9, C[c], R, .48); L.ring(x, y, rx, rx * (g ? .22 : 1), 0, TAU, () => .1 * (1 - d / .3) * rx, C[2], { cut: ss(.08, .3, d) * .9, seed: j }); }
    if (K === 1) { const q = 1 - ss(.02, .2, d); if (q > 0) for (const [m, c] of [[1.7, 2], [1, 1], [.5, 0]]) for (let i = 0; i < 4; i++) L.spike(x, y, i * PI / 2 + .12, 0, (i % 2 ? .55 : 1.15) * w * k * (.5 + .5 * out(d * 14, 2)), .055 * m * q * w, C[c], { m: 0 }); }
    if (K === 2) { const q = 1 - d / .3; for (let i = 0; i < 16; i++) { const a = g ? PI * (i + .5) / 16 : i / 16 * TAU, l = (.45 + .6 * R(i, 691 + j)) * w * k * e; L.spike(x, y, a, l * (.35 + .6 * (1 - q)), l, .03 * q * w, C[i % 3], { m: .55 }); } if (z > 0) L.star(x, y, .4 * w * k * z, 8, 70 + f + j * 9, C[0], R, .55); }
    if (K === 3) { if (z > 0) L.star(x, y, .5 * w * k * (.4 + .6 * z), 14, 70 + f + j * 9, C[0], R, .75); for (let i = 0; i < 3; i++) { const a = R(i, 692 + j) * TAU + d * 6, r = rx * (.55 + .25 * i); L.ring(x, y, r, r * (g ? .22 : 1), a, a + 1.7, u => .06 * sin(PI * u) * (1 - d / .3) * w, C[i], { seed: i }); } }
  });

  // ---- FXごとの描き方。出方・軌道・結末は、そのFXに合うものから順に並べる ----
  const DRAW = {}, POOL = {};
  const add = (type, f, m, e, fn) => { POOL[type] = [[f, FORM], [m, MOVE], [e, END]].map(([s, all]) => { const a = s.split(' '); return [...a, ...Object.keys(all).filter(k => !a.includes(k))]; }); DRAW[type] = fn; };

  add('boom', 'point drop clash bounce arch tiers run', 'fly umbrella swirl recoil slam arcfall', 'fade again wind', (t, K, P, R, C, f, A) => {
    const back = K.sharp(), S = K.solid({ lc: [0, -.2] }), front = K.sharp(), g = .6 + P.grain * .8, late = (.5 - P.erode) * .25; flash(back, A, t, C, R, f, .9);
    A.all(24 + P.dens * 26 | 0, (s, i) => { const [x, y] = s.pos(s.q), b = .42 + .24 * s.r(41) + late, er = ss(b, b + .34, s.q);
      puff(S, R, i, x, y, g * s.s * (.1 + .07 * s.r(42)) * out(s.q * 5 + .1, 3) * (1 + .45 * s.q), s.r(43) * .3 - .1, 1.4 - s.q * (2 + 1.6 * s.r(44)), er, s.q * 1.8, 6);
      if (i % 3 === 0) for (let j = 1; j < 8; j++) { const q = s.q - j * .045; if (q < 0) break; const [u, v] = s.pos(q); S.add(u, v, g * s.s * .075 * (1 - j / 10), g * s.s * .075 * (1 - j / 10), 0, -.1, 1.1 - s.q * 2.8 - j * .06, cl(er + ss(.25, .6, s.q) * .3 * j / 8), s.r(45 + j)); } });
    A.all(12 + P.dens * 22 | 0, s => { if (s.q > .75) return; front.rib(trail(s, .07, 4).map(p => [p[0] * 1.18, p[1] * 1.12]), u => .012 * sin(PI * mix(.1, .95, u)) * (1 - ss(.35, .75, s.q)), C[s.i % 2]); }, .08); flash(front, { kind: A.kind, ev: A.ev.map(e => [e[0], e[1], e[2], e[3] * .62]) }, t, C, R, f + 3, .9);
  });
  const smoky = (big, streak) => (t, K, P, R, C, f, A) => {
    const S = K.solid({ mode: 1 }), L = K.sharp(), g = .6 + P.grain * .8, late = (.5 - P.erode) * .3;
    A.all((big ? 22 : 34) + P.dens * 24 | 0, (s, i) => { const [x, y] = s.pos(s.q), b = .45 + .28 * s.r(41) + late; puff(S, R, i, x, y, g * s.s * ((big ? .11 : .062) + .06 * s.r(42)) * out(s.q * 5 + .05, 2.4) * (1 + (big ? .7 : .35) * s.q), s.r(43) * .3, 0, ss(b, b + .38, s.q), s.q * 2.2, big ? 6 : 5); });
    if (streak) A.all(12 + P.dens * 14 | 0, s => { if (s.q < .55) L.rib(trail(s, .16, 8).map(p => [p[0], p[1] + .07]), u => .012 * u * (1 - ss(.2, .55, s.q)), C[0]); }, .1);
    else A.all(8 + P.dens * 10 | 0, s => { const [x, y] = s.pos(cl(s.q * 1.3)), r = .024 * g * (1 - ss(.4, .8, s.q)); S.add(x * 1.12, y * 1.1, r, r, 0, .4, 0, 0, s.r(46)); }, .1);
  };
  add('smoke', 'point drop geyser ring tiers wall split', 'umbrella twin swirl stream slam recoil', 'fade wind suck', smoky(true));
  add('dash', 'run snake bounce arch split zigzag arms', 'fly slam stream umbrella swirl helix', 'fade wind crumble', smoky(false, true));
  add('quake', 'run drop bounce wall tiers point clash', 'arcfall slam fly umbrella pulse swirl', 'crumble fade part', (t, K, P, R, C, f, A) => {
    const G = K.sharp(), S = K.solid({ mode: 1 }), L = K.sharp(), g = .6 + P.grain * .8, dn = 1 - ss(.6, 1, t);
    for (const [x, , at, w] of A.ev.length ? A.ev : [[0, 0, 0, 1]]) { const q = cl((t - at) / .3); if (t >= at) for (let j = 0; j < 8; j++) { const a = (j + R(j, 60 + x * 9 | 0) * .8) / 8 * TAU, len = (.35 + .5 * R(j, 61)) * w * out(q, 4); const pts = seq(8, (u, i) => [x + cos(a) * len * u + (i ? (R(j * 9 + i, 62) - .5) * .09 : 0), FL - .03 + sin(a) * len * u * .24 + (i ? (R(j * 9 + i, 63) - .5) * .03 : 0)]); G.rib(pts, u => .026 * (1 - u) * dn + .003, C[4]); G.rib(pts, u => .012 * (1 - u) * dn, C[1]); } }
    A.all(16 + P.dens * 18 | 0, (s, i) => { const [x, y] = s.pos(s.q), z = 1 - ss(.82, 1, s.q), r = g * s.s * (.035 + .075 * Math.pow(s.r(42), 2)) * z; S.add(x, y, r * 1.35, r, s.r(43) * 6 + s.q * 8, .3, 0, 0, s.r(44)); S.add(x + r * .5, y + r * .4, r * .8, r * .7, s.q * 8, .25, 0, 0, s.r(45)); });
    A.all(12 + P.dens * 12 | 0, (s, i) => { const [x, y] = s.pos(s.q * .8), b = .35 + .3 * s.r(46); puff(S, R, i + 80, x, y, g * s.s * .085 * out(s.q * 4, 2) * (1 + s.q), -.1, 0, ss(b, b + .35, s.q), s.q * 2, 5); }, .05); flash(L, A, t, C, R, f, .5);
  });
  add('fire', 'geyser wall ring snake arms point cut', 'helix umbrella stream swirl twin petal', 'ascend wind suck', (t, K, P, R, C, f, A) => {
    const F = K.fluid({ mode: 0, per: 3 + Math.round(P.snap * 4), erode: P.erode * .7, th: .3, t }), g = .6 + P.grain * .8, L = K.sharp();
    A.all(110 + P.dens * 90 | 0, s => { const [x, y] = s.pos(s.q), z = g * s.s * (.135 + .06 * s.r(42)) * Math.min(1, s.q * 8 + .15) * Math.pow(1 - s.q, .6), a = dirOf(s); F.add(x + (s.r(43) - .5) * .05, y + (s.r(44) - .5) * .05, z * 1.5, z * .85, a, 0, .4, .1 + s.q * .85, 0); });
    A.all(8 + P.dens * 14 | 0, s => L.rib(trail(s, .035, 3).map(p => [p[0] * 1.15, p[1] * 1.1 + .05]), u => .01 * sin(PI * mix(.1, .9, u)) * sin(PI * s.q), C[1]));
  });
  add('pillar', 'geyser wall ring clash tiers run split', 'helix umbrella twin pulse fly recoil', 'ascend again fade', (t, K, P, R, C, f, A) => {
    const B = K.sharp(), F = K.fluid({ mode: 0, per: 6, erode: .2 + ss(.5, 1, t) * (.5 + P.erode * .6), th: .3 }), g = .6 + P.grain * .8; flash(B, A, t, C, R, f, .8);
    A.all(26 + P.dens * 24 | 0, s => { const z = g * s.s * .1 * env(s.q) * (.8 + .5 * s.r(42)); for (let j = 0; j < 7; j++) { const q = s.q - j * .035; if (q < 0) break; const [x, y] = s.pos(q); const [u, v] = s.pos(q + .02); F.add(x, y, z * 1.5 * (1 - j * .09), z * (1 - j * .09), Math.atan2(v - y, u - x), 0, .42, .1 + j * .09 + s.q * .5, 0); } }, .1);
  });
  const liquid = (beads, wd, drops, grav) => (t, K, P, R, C, f, A) => {
    const B = K.sharp(), g = .6 + P.grain * .8, F = K.fluid({ mode: 2, erode: ss(.55 - P.erode * .2, 1, t) * (.25 + P.erode * .55), th: .3 }); if (grav) A.ev.forEach(([x, y, at, w], j) => { const q = (t - at) / .5; if (q > 0 && q < 1 && y < -.4) for (let i = 0; i < 2; i++) { const r = out(cl(q - i * .15), 2.5) * w * (.95 - i * .25) + .02; B.ring(x, FL, r, r * .18, 0, TAU, () => .03 * (1 - q) + .004, C[i], { cut: ss(.35, 1, q) * .9, seed: i + j }); } });
    const put = (x, y, r, a, st, w, l) => F.add(x, y, r * st, r / Math.sqrt(st), a, 0, w, l, 0);
    A.all(13 + P.dens * 13 | 0, s => { const z = g * s.s * wd * env(s.q) * (.75 + .6 * s.r(42)); for (let j = 0; j < beads; j++) { const q = s.q - j * .026; if (q < 0) break; const [x, y] = s.pos(q), [u, v] = s.pos(q + .02); put(x, y, z * (1.3 - j / beads * .95), Math.atan2(v - y, u - x), 1.35, .85, s.q * .5); } });
    A.all(14 + P.dens * drops | 0, s => { const [x, y] = s.pos(cl(s.q * 1.12)); put(x * 1.14 + (s.r(43) - .5) * .12, y * 1.1 + (s.r(44) - .5) * .12, g * (.014 + .03 * Math.pow(s.r(45), 2)) * (1 - ss(.7, 1, s.q)) * 1.5, dirOf(s), 1.3, 1.2, 0); }, .08);
  };
  add('water', 'drop geyser clash bounce ring wall arch', 'arcfall umbrella twin petal stream helix', 'crumble again suck', liquid(9, .062, 40, true));
  add('ink', 'point cut zigzag arch clash snake drop', 'fly fork arcfall petal spring swirl', 'crumble fade part', liquid(6, .085, 60, false));
  add('charge', 'inward ring arms split clash point zigzag', 'recoil orbit twin swirl petal pulse', 'suck again ascend', (t, K, P, R, C, f, A) => {
    const L = K.sharp(), F = K.fluid({ mode: 1, erode: .2 + ss(.6, 1, t) * .5, th: .3, t: t * 3 }), g = .6 + P.grain * .8; flash(L, A, t, C, R, f, .8);
    A.all(28 + P.dens * 40 | 0, s => { const p = trail(s, .15, 8); L.rib(p, u => .02 * u * env(s.q) * (.5 + s.r(42)), C[s.i % 3 ? 1 : 2]); }, .1);
    A.all(9 + P.dens * 9 | 0, s => { const z = g * s.s * .12 * env(s.q) * (f % 4 < 2 ? 1 : 1.12); for (let j = 0; j < 5; j++) { const [x, y] = s.pos(s.q - j * .03); F.add(x, y, z * (1 - j * .16), z * (1 - j * .16), 0, 0, .9 - j * .12, .15 + j * .12, 0); } });
    A.all(12 + P.dens * 12 | 0, s => { const [x, y] = s.pos(s.q), z = .05 * env(s.q) * (.4 + s.r(43)); for (let b = 0; b < 4; b++) L.spike(x, y, b * PI / 2, 0, z * (b % 2 ? 1 : 1.7), z * .2, C[0], { m: 0 }); }, .12);
  });
  // 折れ線の稲妻: 軌道の上を、2コマごとに形を変えながら走る
  const jag = (s, len, m, amp, key) => trail(s, len, m).map((p, j) => { const e = j && j < m ? amp : amp * .3; return [p[0] + (s.r(200 + j * 3 + key * 41) - .5) * e, p[1] + (s.r(201 + j * 3 + key * 41) - .5) * e]; });
  add('bolt', 'drop clash zigzag ring point split run', 'fork pulse swirl umbrella recoil orbit', 'fade again crumble', (t, K, P, R, C, f, A) => {
    const L = K.sharp(), key = f >> 1, w = .016 + P.power * .02, amp = .09 + P.rough * .2, st = []; flash(L, A, t, C, R, f, .6);
    A.all(8 + P.dens * 12 | 0, s => { if (s.q > .6 && (key + s.i) % 3 === 1) return; const p = jag(s, .42, 13, amp, key), k = env(s.q) * (.5 + .7 * s.r(42)); st.push([p, k]); if (s.i % 2) { const o = p[7], a = dirOf(s) + (s.r(43 + key) > .5 ? 1 : -1) * .9, l = .28 * k; st.push([seq(5, (u, j) => [o[0] + cos(a) * l * u + (j ? (s.r(50 + j + key * 7) - .5) * amp * .6 : 0), o[1] + sin(a) * l * u + (j ? (s.r(60 + j + key * 7) - .5) * amp * .6 : 0)]), k * .5]); } });
    for (const [m, c] of NEST) for (const [p, k] of st) L.rib(p, u => w * m * k * (.35 + .9 * sin(PI * cl(u * .85 + .1))), C[c], { cut: ss(.7, 1, t) * (c > 1 ? .7 : .4), seed: key });
  });
  add('plasma', 'ring point arms split snake clash inward', 'orbit twin helix petal spring swirl', 'suck part fade', (t, K, P, R, C, f, A) => {
    const L = K.sharp(), key = f >> 1, w = .011 + P.grain * .018, amp = .07 + P.rough * .16, st = [];
    A.all(14 + P.dens * 16 | 0, s => { if (s.r(90 + key) < .2) return; st.push([jag(s, .24, 9, amp, key), sin(PI * s.q) * (.6 + .7 * s.r(42))]); });
    for (const [m, c] of NEST) for (const [p, k] of st) L.rib(p, u => w * m * 1.25 * k * (.3 + sin(PI * cl(u * .9 + .05)) * .8), C[c]);
    A.all(10 + P.dens * 12 | 0, s => { const [x, y] = s.pos(s.q), z = .045 * sin(PI * s.q); L.star(x, y, z * 1.5, 7, key + s.i, C[1], R, .5); L.star(x, y, z * .8, 7, key + s.i, C[0], R, .5); });
  });
  // なめらかな帯: 頭が太く、尾が細い
  const ribbon = (L, C, s, len, w, cut, wave = 0, nest = NEST) => { const p = trail(s, len, 26); let L0 = 0; for (let i = 1; i < 27; i++) L0 += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); w *= Math.min(1, L0 / (w * 13 + .001)); const q = // 短い帯は細くして、管に見えないようにする
      wave ? p.map((v, j) => { const u = j / 26, b = u * 9 - s.q * 14 + s.i; return [v[0] + cos(b) * wave * (1 - u * .5), v[1] + sin(b) * wave * .5]; }) : p; for (const [m, c] of nest) L.rib(q, u => w * m * Math.pow(u, .9) * Math.pow(1.001 - u, .55) * 1.95, C[c], { cut: c > 1 ? cut : cut * .7, seed: s.i + c * .1 }); };
  add('beam', 'clash cut ring zigzag split point geyser', 'fork orbit twin petal pulse recoil', 'fade part again', (t, K, P, R, C, f, A) => {
    const L = K.sharp(), key = f >> 1; flash(L, A, t, C, R, f, .7);
    A.all(6 + P.dens * 7 | 0, s => { const k = env(s.q), w = (.032 + P.power * .04) * s.s * k; const p = trail(s, .5, 34); for (const [m, c] of NEST) L.rib(p, u => w * m * (.55 + .45 * u) * (.86 + .3 * R(Math.round(u * 34), 50 + key + s.i)) * Math.min(1, u * 9), C[c], { cut: ss(.7, 1, s.q) * (c > 1 ? .7 : .4), seed: key }); const h = s.pos(s.q); for (const [m, c] of NEST) L.star(h[0], h[1], w * 1.7 * m, 10, 30 + key * 4 + s.i, C[c], R, .6); });
    A.all(16 + P.dens * 20 | 0, s => { const [x, y] = s.pos(s.q); L.spike(x + (s.r(43) - .5) * .25, y + (s.r(44) - .5) * .25, dirOf(s), 0, .15, .01 * env(s.q), C[s.i % 2], { m: .7 }); }, .15);
  });
  add('slash', 'cut ring zigzag clash arch arms split', 'petal swirl fork orbit fly twin', 'fade part again', (t, K, P, R, C, f, A) => {
    const L = K.sharp(); flash(L, { kind: A.kind, ev: A.ev.filter(e => e[3] > .7) }, t, C, R, f, .5);
    A.all(5 + P.dens * 6 | 0, s => { const q = cl(s.q * 1.05); ribbon(L, C, { ...s, q }, .4, (.045 + P.grain * .065) * s.s * env(q) * (.7 + .5 * s.r(42)), ss(.45, 1, q) * (.35 + P.erode * .5)); });
    A.all(18 + P.dens * 24 | 0, s => { const [x, y] = s.pos(s.q); L.spike(x, y, dirOf(s) + (s.r(43) - .5) * .8, .02, .02 + .13 * s.r(44), .011 * env(s.q), C[s.i % 3 ? 1 : 0], { m: .7 }); }, .1);
  });
  add('tornado', 'geyser arms ring wall split inward snake', 'helix swirl twin orbit umbrella stream', 'ascend part suck', (t, K, P, R, C, f, A) => {
    const S = K.solid({ mode: 1 }), L = K.sharp(), g = .6 + P.grain * .8, N = [[1.35, 3], [1, 2], [.6, 1], [.22, 0]];
    A.all(20 + P.dens * 18 | 0, s => ribbon(L, C, s, .26, .055 * g * s.s * sin(PI * s.q) * (.6 + .7 * s.r(42)), P.erode * .25, .1, N));
    A.all(9 + P.dens * 8 | 0, (s, i) => { const [x, y] = s.pos(s.q * .7); puff(S, R, i, x, y, .07 * g * s.s * sin(PI * s.q), 0, 0, 0, -s.q * 5, 4); });
    A.all(8 + P.dens * 14 | 0, s => { const [x, y] = s.pos(s.q); L.spike(x * 1.1, y * 1.05, dirOf(s), 0, .08, .013 * sin(PI * s.q), C[s.i % 2], { m: .4 }); });
  });
  add('hit', 'point clash cut drop ring inward tiers', 'fly fork recoil swirl spring petal', 'fade again part', (t, K, P, R, C, f, A) => {
    const L = K.sharp(), th = .5 + P.grain; flash(L, A, t, C, R, f, 1.05);
    A.all(24 + P.dens * 34 | 0, s => { const p = trail(s, .17, 7), k = env(s.q) * (s.r(41) > .75 ? 1.7 : 1) * s.s; for (const [m, c] of NEST) L.rib(p, u => .021 * th * m * k * Math.pow(sin(PI * mix(.03, .97, Math.pow(u, 1.6))), .9), C[c]); }, .05);
  });
  add('firework', 'point arch split ring geyser tiers bounce', 'arcfall fly petal swirl recoil umbrella', 'crumble again fade', (t, K, P, R, C, f, A) => {
    const L = K.sharp(); flash(L, A, t, C, R, f, .5); const g = .5 + P.grain;
    A.all(46 + P.dens * 60 | 0, s => { const k = env(s.q), c = 1 + s.i % 3 % 2; L.rib(trail(s, .2 * g, 9), u => .014 * u * k + .0008, C[c], { cut: ss(.55, 1, s.q) * .6, seed: s.i }); const [x, y] = s.pos(s.q); if (s.q < .5 || (f + s.i) % 3) L.star(x, y, .026 * (.35 + k), 4, s.i, C[0], R, .35); }, .06);
  });
  add('ice', 'run ring drop arms clash tiers zigzag', 'fly fork umbrella petal recoil swirl', 'crumble again suck', (t, K, P, R, C, f, A) => {
    const L = K.sharp(), g = .6 + P.grain * .9, gem = (x, y, a, h, w, i) => { const c = cos(a), s = sin(a), p = (u, v) => [x + c * h * u - s * w * v, y + s * h * u + c * w * v], X = [p(0, 0), p(.45, -1), p(1, 0)], B = [p(0, 0), p(.4, -.1), p(1, 0)], D = [p(0, 0), p(.45, 1), p(1, 0)], lw = .005 + P.line * .018, r = s + c * .3 > 0; L.rib(X, () => lw, C[4]); L.rib(D, () => lw, C[4]); L.band(X, B, C[r ? 3 : 1]); L.band(B, D, C[r ? 1 : 2]); L.band([p(.2, .15), p(.6, .2)], [p(.25, .4), p(.6, .42)], C[0]); }; flash(L, A, t, C, R, f, .55);
    A.all(12 + P.dens * 11 | 0, s => { const q = s.q, late = ss(.52, 1, q); for (let j = 0; j < 5; j++) { const at = .06 + j * .1, z = cl((q - at) / .1); if (z <= 0) break; const p0 = s.pos(at), p1 = s.pos(at + .05), e = s.pos(q), ref = s.pos(.52), x = p0[0] + (q > .52 ? e[0] - ref[0] : 0) * late, y = p0[1] + (q > .52 ? e[1] - ref[1] : 0) * late, h = g * s.s * (.17 + .16 * s.r(42 + j)) * out(z, 4) * (1 - ss(.78, 1, q)); if (h > .006) gem(x, y, Math.atan2(p1[1] - p0[1], p1[0] - p0[0]) + (s.r(50 + j) - .5) * 1.1 + late * (s.r(60 + j) - .5) * 6, h, h * .2, j); } });
    A.all(10 + P.dens * 16 | 0, s => { const [x, y] = s.pos(s.q), z = .06 * env(s.q) * s.r(43) * (f % 4 < 2 ? 1 : .7); for (let b = 0; b < 4; b++) L.spike(x, y, b * PI / 2, 0, z * (b % 2 ? 1 : 1.6), z * .2, C[0], { m: 0 }); }, .1);
  });
  add('lines', 'inward point run arms wall cut snake', 'fly swirl stream petal orbit twin', 'fade suck wind', (t, K, P, R, C, f, A) => {
    const L = K.sharp(), z = 1.55 / Math.max(.5, K.sc), g = .4 + P.grain * 1.2; A.all(70 + P.dens * 110 | 0, s => { const p = trail(s, .2 + .16 * P.power, 9).map(v => [v[0] * z * 1.35, v[1] * z]); L.rib(p, u => (.007 + .03 * s.r(42)) * g * Math.pow(sin(PI * mix(.02, .98, u)), .8) * sin(PI * s.q), C[s.i % 5 === 0 ? 2 : s.i % 3 ? 0 : 1]); });
  });
  add('sparkle', 'geyser ring arms snake wall inward arch', 'umbrella helix orbit petal twin stream', 'fade ascend crumble', (t, K, P, R, C, f, A) => {
    const L = K.sharp(), g = .4 + P.grain * 1.2; A.all(34 + P.dens * 60 | 0, s => { const [x, y] = s.pos(s.q), big = Math.pow(s.r(41), 3), z = (.03 + .13 * big) * g * Math.pow(sin(PI * s.q), 1.2) * (f % 4 < 2 ? 1 : .82), k = s.i % 5; if (s.i % 2) L.rib(trail(s, .09, 6), u => .011 * u * sin(PI * s.q), C[2]); if (k === 4) { L.star(x, y, z * .5, 10, 0, C[2], () => .5, 1); L.star(x, y, z * .3, 10, 0, C[0], () => .5, 1); return; } for (const [m, c] of [[1.25, k === 3 ? 3 : 2], [.8, 1], [.42, 0]]) for (let b = 0; b < 4; b++) L.spike(x, y, b * PI / 2, 0, z * (b % 2 ? 1.65 : 1) * (.55 + m * .45), z * .17 * m, C[c], { m: 0 }); });
  });
  add('magic', 'ring arms tiers split point clash zigzag', 'orbit swirl petal recoil pulse twin', 'suck again ascend', (t, K, P, R, C, f, A) => {
    const L = K.sharp(), w = .006 + P.grain * .009, N = 5 + P.dens * 5 | 0, pts = []; flash(L, A, t, C, R, f, .5);
    A.all(N, (s, i) => { const k = env(s.q), [x, y] = s.pos(s.q), r = (.17 + .13 * s.r(41)) * s.s * out(s.q * 4, 3) * (1 - ss(.85, 1, s.q)); if (r < .01) return; const flat = .35 + .65 * Math.abs(cos(s.q * 5 + i)), a0 = s.q * (i % 2 ? 7 : -7), dr = out(s.q * 3.5, 2), at = (a, m) => [x + cos(a) * r * m, y + sin(a) * r * m * flat], ln = (p, m, c) => { L.rib(p, () => w * m * 1.9, C[c ? 3 : 2]); L.rib(p, () => w * m, C[c]); }; pts.push([x, y, k]);
      ln(seq(40, u => at(a0 + u * TAU * dr, 1)), 1.5, 0); ln(seq(34, u => at(-a0 + u * TAU * dr, .8)), .8, 1); const n = 3 + i % 4, st = n > 4 ? 2 : 1; ln(seq(n * 6, u => { const v = u * dr * n, j = Math.floor(v), z = v - j, A = at(-a0 + j * st / n * TAU, .8), B = at(-a0 + (j + 1) * st / n * TAU, .8); return [mix(A[0], B[0], z), mix(A[1], B[1], z)]; }), 1, 0); });
    for (let i = 1; i < pts.length; i++) L.rib([pts[i - 1], pts[i]], () => .005 * Math.min(pts[i][2], pts[i - 1][2]), C[1], { cut: .35, seed: i });
    A.all(22 + P.dens * 26 | 0, s => L.rib(trail(s, .1, 6), u => .012 * u * env(s.q), C[s.i % 3 ? 1 : 0]), .12);
  });

  // 組み合わせの番号 (出方, 軌道, 結末) を名前に直して描く
  const at = (type, mo) => mo.map((v, k) => POOL[type][k][((v | 0) % POOL[type][k].length + POOL[type][k].length) % POOL[type][k].length]);
  const REG = {}, NAMES = {};
  FXLib.motion = {
    reg(type, names, fn) { POOL[type] = NAMES[type] = names; REG[type] = fn; }, // 独自の組み合わせを持つFX(場面転換)
    draw(type, mo, t, K, P, R, C, f, loop) { if (REG[type]) REG[type](mo, t, K, P, R, C, f); else DRAW[type](t, K, P, R, C, f, plan(at(type, mo), t, P, R, loop, { slash: .75, beam: .7, bolt: .5, hit: .3 }[type], Object.keys(DRAW).indexOf(type) + mo[0] * 1.7)); },
    hit(type, mo) { const e = FORM[at(type, mo)[0]].ev; return e.reduce((a, b) => b[3] > a[3] ? b : a, [0, 0, .02, 0])[2] + .02; }, // 一番強く光る時刻
    names: type => NAMES[type] || [FORM, MOVE, END].map((O, k) => POOL[type][k].map(n => O[n].name)),
    size: type => POOL[type].map(a => a.length),
    count: type => POOL[type][0].length * POOL[type][1].length, // 結末は差が小さいので数えない
    // n個の候補を、出方と軌道ができるだけ重ならないように選ぶ
    pick(type, n) { const sh = m => { const a = [...Array(m).keys()]; for (let i = m - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0;[a[i], a[j]] = [a[j], a[i]]; } return a; }, [a, b, c] = POOL[type].map(x => sh(x.length)), o = Math.random() * 9 | 0; return Array.from({ length: n }, (_, i) => [a[i % a.length], b[(i + (i / b.length | 0)) % b.length], c[(i + o) % c.length]]); },
  };
})();
