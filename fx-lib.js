// FXの「演技」ライブラリ。粒・線の配置を時刻 t (0〜1) から直接計算する。
// 座標は画面中央が原点、上が +y、縦が -1〜1。
const FXLib = (() => {
  const PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos;
  const cl = (x, a = 0, b = 1) => x < a ? a : x > b ? b : x;
  const ss = (a, b, x) => { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); };
  const out = (x, k) => 1 - Math.pow(1 - cl(x), k); // 初速が速く、後でゆっくり
  const mix = (a, b, t) => a + (b - a) * t;
  const hash = (s, i, k) => { let h = Math.imul(s | 0, 374761393) + Math.imul(i | 0, 668265263) + Math.imul(k | 0, 1442695041) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); h = Math.imul(h ^ h >>> 15, 1911520717); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

  const PALS = { // 芯, 明, 中, 暗, 線, 煙の明, 煙の中, 煙の暗
    '業火': ['#fffbe6', '#ffd84a', '#ff7b1c', '#c9261d', '#36080f', '#a5797a', '#5f3b4b', '#2b1a2d'],
    '夕焼け煙': ['#fff6d8', '#ffb35c', '#f2603c', '#a02a4a', '#2c0f2e', '#f0c9a4', '#b5786f', '#5d3a58'],
    '青炎': ['#f4ffff', '#93f1ff', '#2f9bff', '#2541cf', '#0b1140', '#8ea4d8', '#4a5a9c', '#20285e'],
    '水': ['#ffffff', '#b9f0ff', '#4fc0f2', '#1f74cf', '#0f3277', '#d8f2fa', '#8cc4e2', '#4b83b4'],
    '毒': ['#fbffd0', '#c9f545', '#52c23b', '#157a50', '#06251f', '#a9b57d', '#5f7450', '#2c3d36'],
    '桃魔力': ['#fff5fb', '#ffb2e2', '#f24db3', '#7f2cc4', '#210a40', '#c39ad0', '#7a4f96', '#3a2258'],
    '金雷': ['#ffffff', '#fff29a', '#ffc60a', '#a656f5', '#28104f', '#b9a7c9', '#6f5a8c', '#33244f'],
    '土煙': ['#fff7e4', '#ecd6b0', '#c59d70', '#8a664f', '#3d2b2b', '#ecd6b0', '#c59d70', '#8a664f'],
    '氷': ['#ffffff', '#dff6ff', '#9ed8f5', '#5a8fd6', '#1d2f6b', '#e8f6fc', '#a9cbe6', '#6785b8'],
    '血': ['#ffe9e0', '#ff5a4a', '#d4142a', '#7d0a22', '#25040d', '#b07a78', '#6d3a42', '#331520'],
    '闇': ['#f3e6ff', '#b07cff', '#6a2fd0', '#33156f', '#0b0420', '#6f5f93', '#3d3060', '#1a1230'],
    '若葉': ['#fcffe8', '#e0f27a', '#94cf4c', '#3f8f4f', '#12382c', '#dfe8b8', '#a3b980', '#5f7d5c'],
    'パステル': ['#ffffff', '#ffe3f1', '#ffb7d0', '#b9a7f0', '#6b5aa8', '#fbeaf6', '#d9c2ec', '#9f93d0'],
    '珊瑚と青緑': ['#fffdf0', '#ffd0a8', '#ff6f61', '#1f8a8c', '#0b3a44', '#ffd9c4', '#6fb5b0', '#1f6a70'],
    '墨': ['#ffffff', '#dcdcdc', '#8c8c8c', '#3c3c3c', '#0a0a0a', '#b8b8b8', '#6c6c6c', '#2c2c2c'],
  };
  const DUOS = { // 2色: 描画色, 背景色
    '白黒': ['#ffffff', '#000000'], '白黒反転': ['#000000', '#ffffff'], 'GBに白': ['#ffffff', '#00b140'], 'GBに黒': ['#000000', '#00b140'],
    'BBに白': ['#ffffff', '#0047bb'], 'BBに黒': ['#000000', '#0047bb'], '赤に黒': ['#0a0506', '#e0182d'], '黒に赤': ['#f0203a', '#0a0506'], '黄に黒': ['#0d0b08', '#ffd400'], '紺に白': ['#ffffff', '#14235c'],
  };
  const SIGNED = ['angle', 'stretch', 'twist', 'spin', 'lift'];
  const D = (o) => ({ stretch: 0, twist: 0, spin: 0, lift: 0, size: .5, grain: .5, power: .5, dens: .5, snap: .5, erode: .5, rough: .4, line: .25, glow: .35, angle: 0, ...o });
  const TYPES = {
    boom: { name: '爆発', dur: 42, pals: ['業火', '夕焼け煙', '青炎', '毒', '桃魔力', '墨'], mv: ['ドーム', 'きのこ雲', '空中で全方位', '一方向に噴射', '横に走る'], p: D({ power: .55, dens: .6, line: .2, rough: .35 }), seed: 8 },
    fire: { name: '炎', dur: 24, loop: true, pals: ['業火', '青炎', '毒', '桃魔力', '墨'], mv: ['たき火', '強風', '火の玉', '炎の壁', '渦巻く'], p: D({ line: 0, glow: .5, rough: .5 }), seed: 3 },
    water: { name: '水しぶき', dur: 34, pals: ['水', '青炎', '毒', '桃魔力'], mv: ['王冠', '水柱', '片側へ波', '全方位にはじける'], p: D({ glow: 0, line: .3, rough: .35, power: .55 }), seed: 5 },
    bolt: { name: '雷', dur: 22, pals: ['金雷', '青炎', '桃魔力', '業火', '墨'], mv: ['落雷', '放射', '横に走る', '球電'], p: D({ glow: .7, line: 0 }), seed: 12 },
    hit: { name: '閃光', dur: 16, pals: ['業火', '金雷', '青炎', '桃魔力', '墨'], mv: ['放射', '十字', '扇形', '輪'], p: D({ glow: .5, line: 0, snap: .6 }), seed: 4, free: 1 },
    slash: { name: '斬撃', dur: 18, pals: ['青炎', '桃魔力', '業火', '金雷', '墨'], mv: ['交差', '平行三連', '一回転', '突き', '乱舞'], p: D({ glow: .5, line: 0, angle: .08, snap: .6 }), seed: 21, free: 1 },
    smoke: { name: '煙', dur: 40, pals: ['土煙', '夕焼け煙', '墨', '桃魔力', '水'], mv: ['両側へ', '立ち昇る', 'はじける', '煙の輪'], p: D({ glow: 0, rough: .3, dens: .6, line: .25 }), seed: 9 },
    charge: { name: '溜め→解放', dur: 40, pals: ['桃魔力', '青炎', '金雷', '毒', '業火'], mv: ['収束', 'らせん', '光の柱へ'], p: D({ glow: .7, line: 0, rough: .5 }), seed: 6, at: .56 },
  };

  // 全FX共通の変形: 縦横比 → ねじれ+回転 → 上下の流れ → 大きさと位置
  function kit(rc, layers, { t, loop, asp, s = 1, ox = 0, oy = 0 }) {
    const p = rc.p, sc = (.42 + p.size * .84) * s, sx = Math.pow(2, p.stretch * .9), sy = 1 / sx, spin = loop ? Math.round(p.spin * 2) * TAU * t : p.spin * PI * 1.5 * out(t, 2), ang = p.angle * PI + spin, tw = p.twist * 1.7 * (loop ? 1 : .35 + .65 * t), up = loop ? 0 : p.lift * t * t * .8;
    const turn = (x, y) => ang + (tw ? tw * Math.hypot(x * sx, y * sy) : 0);
    const X = (x, y) => { const a = turn(x, y), c = cos(a), d = sin(a); x *= sx; y *= sy; return [(x * c - y * d) * sc + ox, (x * d + y * c + up) * sc + oy]; };
    const stamp = (kind, o) => {
      const L = { kind, data: [], t, ...o }; if (o?.lc) L.lc = X(...o.lc); layers.push(L);
      L.add = (x, y, rx, ry, rot, z, a, b, s) => { if (rx < .002 || ry < .002) return; const [u, v] = X(x, y); L.data.push(u, v, rx * sc, ry * sc, rot + turn(x, y), z, a, b, s); };
      return L;
    };
    const sharp = () => {
      const L = { kind: 'sharp', data: [] }; layers.push(L); const d = L.data;
      const vert = (p, u, v, c, al, cut, s) => { const [x, y] = X(p[0], p[1]); d.push(x, y, u, v, c[0], c[1], c[2], al, cut, s); };
      // 2本の縁線の間を塗る
      L.band = (A, B, c, { cut = 0, seed = 0, al = 1 } = {}) => {
        const n = A.length - 1; for (let i = 0; i < n; i++) { const u = i / n, w = (i + 1) / n; const q = [[A[i], u, 1], [B[i], u, -1], [A[i + 1], w, 1], [A[i + 1], w, 1], [B[i], u, -1], [B[i + 1], w, -1]]; for (const [p, a, b] of q) vert(p, a, b, c, al, cut, seed); }
      };
      L.rib = (pts, wf, c, o) => {
        const A = [], B = [], n = pts.length;
        for (let i = 0; i < n; i++) { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1]; const l = Math.hypot(dx, dy) || 1; const w = wf(i / (n - 1)); dx *= w / l; dy *= w / l; A.push([pts[i][0] - dy, pts[i][1] + dx]); B.push([pts[i][0] + dy, pts[i][1] - dx]); }
        L.band(A, B, c, o);
      };
      L.spike = (x, y, a, r0, r1, w, c, o = {}) => { // 太い所が m の位置にある針
        if (r1 <= r0) return; const m = o.m ?? .25, pts = []; for (let i = 0; i <= 8; i++) { const u = i / 8, r = mix(r0, r1, u); pts.push([x + cos(a) * r, y + sin(a) * r]); }
        L.rib(pts, u => w * (u < m ? (m ? u / m : 1) : Math.pow((1 - u) / (1 - m), 1.15)), c, o);
      };
      L.ring = (x, y, rx, ry, a0, a1, wf, c, o) => { if (rx < .001) return; const n = 72, A = [], B = []; for (let i = 0; i <= n; i++) { const u = i / n, a = mix(a0, a1, u), w = wf(u); A.push([x + cos(a) * rx, y + sin(a) * ry]); B.push([x + cos(a) * Math.max(0, rx - w), y + sin(a) * Math.max(0, ry - w * ry / rx)]); } L.band(A, B, c, o); };
      L.star = (x, y, r, n, s, c, R, sharpness = .45) => { const A = [], B = []; for (let i = 0; i <= n * 2; i++) { const j = i % (n * 2), a = j / (n * 2) * TAU + (R(j, s) - .5) * .25, q = r * (j % 2 ? sharpness * (.8 + .4 * R(j, s + 1)) : .65 + .7 * R(j, s + 2)); A.push([x + cos(a) * q, y + sin(a) * q]); B.push([x, y]); } L.band(A, B, c); };
      return L;
    };
    return { sc, asp, gap: FXLib.gapOf?.(rc) || 0, duo: !!rc.duo, wipe: o => layers.push({ kind: 'wipe', data: [], ...o }), solid: o => stamp('solid', o), fluid: o => stamp('fluid', o), sharp };
  }

  // もくもく: 親のかたまりの周りに小さなこぶを付ける
  function puff(S, R, i, x, y, r, z, heat, er, roll, kids = 6) {
    S.add(x, y, r, r, R(i, 90) * TAU, z, heat, er, R(i, 91));
    for (let j = 0; j < kids; j++) { const a = j / kids * TAU + R(i, 92) * 6 + roll, q = r * (.36 + .3 * R(i * 31 + j, 93)), d = r * (.66 + .22 * R(i * 31 + j, 94)); S.add(x + cos(a) * d, y + sin(a) * d, q, q, 0, z + (R(i * 31 + j, 95) - .62) * r * .9, heat - .06 + .12 * R(i * 31 + j, 96), cl(er + (er > 0 ? .12 : 0)), R(i * 31 + j, 97)); }
  }

  const FX = {
    boom(t, K, P, R, C, f, V) {
      const k = 2 + P.snap * 7, e = out(t, k), cy = V === 2 ? 0 : -.36, cx = V === 3 ? -.55 : 0, pw = .45 + P.power * .75, g = .6 + P.grain * .8, late = (.5 - P.erode) * .34, ground = V < 2 || V === 4;
      const dir = u => V === 2 ? u * TAU : V === 3 ? (u - .5) * .75 : PI * (u * 1.12 - .06);
      const back = K.sharp(), S = K.solid({ lc: [cx, cy] }), front = K.sharp(), st = ss(0, .45, t);
      if (t > .02 && t < .5) { const q = out(t * 1.6, 4) * 1.25 * pw + .1, el = V === 2 ? 1 : .24, y = ground ? cy - .12 : cy, rx = V === 3 ? q * .3 : q, ry = V === 3 ? q : q * el, x = V === 3 ? cx + q * .5 : cx; back.ring(x, y, rx, ry, 0, TAU, u => .11 * (1 - st) * rx, C[1], { cut: st * .9, seed: 1 }); back.ring(x, y, rx * .8, ry * .8, 0, TAU, u => .04 * (1 - st), C[2], { cut: st, seed: 2 }); } // 衝撃波
      const nr = 10 + P.dens * 12 | 0; if (t < .3) for (let i = 0; i < nr; i++) { const a = dir(R(i, 60) * 1.04 - .02), o = out(t * 4, 3); back.spike(cx, cy, a, ss(.03, .3, t) * 1.1 * pw, (.5 + R(i, 61) * .9) * pw * o, .025 + .03 * R(i, 62), C[i % 3 ? 1 : 0], { m: .5 }); }
      const nj = V === 1 ? 2 : 3 + P.power * 5 | 0; // 尾を引く破片の煙
      for (let j = 0; j < nj; j++) {
        const a = V === 2 ? (j + R(j, 50)) / nj * TAU : V === 3 ? ((j + .5) / nj - .5) * 1.05 : PI * (.5 + ((j + .5) / nj - .5) * .98 + (R(j, 50) - .5) * .16), L = (.95 + .6 * R(j, 51)) * pw * (V === 3 ? 1.35 : 1), x0 = V === 4 ? (j / Math.max(1, nj - 1) - .5) * 1.5 : cx, q0 = V === 4 ? j / nj * .4 : 0, tt = cl((t - q0) / (1 - q0)), ee = out(tt, k), n = 13; if (t < q0) continue;
        for (let i = 0; i <= n; i++) { const u = i / n, q = u * ee, sag = .34 * Math.pow(u * tt, 2) * (1 + R(j, 52)); const er = cl(ss(.16 + .34 * u + late, .5 + .36 * u + late, tt)); if (er >= 1) continue; const s = g * (.035 + .07 * u + (i === n ? .012 : 0)) * out(tt * 5, 2) * (1 + tt * .7); S.add(x0 + cos(a) * L * q + (R(j * 40 + i, 53) - .5) * .03, cy + sin(a) * L * q - sag, s, s, 0, -.1 + u * .05, 1.15 - tt * 3.6 + u * .4, er, R(j * 40 + i, 54)); }
      }
      const n = (V === 1 ? 14 : V === 4 ? 16 : 7) + P.dens * 13 | 0; // 火球→煙
      for (let i = 0; i < n; i++) {
        const a = dir(R(i, 1)), rr = Math.sqrt((i + .5) / n), d = rr * .56 * pw * e; let x = cx + cos(a) * d * 1.08, y = cy + sin(a) * d + (.1 + .3 * R(i, 7)) * t * pw * .8, tt = t, gs = 1;
        if (V === 1) { const top = cy + .95 * pw * out(t * .85, k * .55); if (i % 3 === 0) { x = (R(i, 8) - .5) * .13; y = mix(cy, top - .1, R(i, 9)); gs = .62; } else { const b = R(i, 1) * TAU + t * 2, w = .16 + .3 * out(t, 2.5); x = cos(b) * w * pw * 1.15; y = top + sin(b) * .15 * pw; } }
        if (V === 3) { const l = (i + .5) / n, b = (R(i, 8) - .5) * .62; x = cx + cos(b) * l * 1.75 * pw * e; y = cy + sin(b) * l * 1.75 * pw * e + t * t * .12; gs = .45 + l * .75; }
        if (V === 4) { const u = i / (n - 1), q = u * .42; if (t < q) continue; tt = cl((t - q) / (1 - q)); x = (u - .5) * 1.75; y = cy + (R(i, 8) - .2) * .34 * pw * out(tt, k) + tt * .1; gs = .8; }
        const b = .44 + .3 * R(i, 4) + late, er = ss(b, b + .34, tt);
        puff(S, R, i, x, y, gs * g * (.13 + .11 * R(i, 3)) * out(tt * 5 + .12, 3) * (1 + .4 * tt) * (.8 + pw * .35), (1 - rr) * .25 + (R(i, 5) - .5) * .16, 1.38 - tt * (1.7 + 1.5 * R(i, 6)) + (1 - rr) * .22, er, tt * 1.6 * (cos(a) > 0 ? -1 : 1));
      }
      const ng = ground ? 8 + P.dens * 12 | 0 : 0; // 地を這う煙
      for (let i = 0; i < ng; i++) { const s = i % 2 ? 1 : -1, d = (.18 + .95 * R(i, 20)) * pw * out(t * 1.1, k), b = .36 + .35 * R(i, 23) + late; puff(S, R, i + 200, s * d, cy - .13 + .05 * R(i, 21) + t * .05, g * (.05 + .05 * R(i, 22)) * out(t * 4, 2) * (1 + t), .12, 1.02 - t * 3.3, ss(b, b + .3, t), -s * t * 2.5, 4); }
      const nd = 6 + P.dens * 16 | 0; // 火の粉
      if (t > .04 && t < .7) for (let i = 0; i < nd; i++) { const a = dir(R(i, 30)), v = (.7 + .8 * R(i, 31)) * pw, pos = q => { const o = out(q, 2.6); return [cx + cos(a) * v * o, cy + sin(a) * v * o - q * q * .7]; }; const fade = 1 - ss(.25, .7, t); front.rib([0, 1, 2, 3, 4].map(m => pos(t - .055 * (1 - m / 4))), u => .011 * fade * sin(PI * mix(.15, .95, u)), C[R(i, 32) > .5 ? 1 : 0]); }
      if (t < .13) { const o = out(t / .1 + .25, 3), s = 1 - ss(.075, .13, t), x = V === 4 ? -.8 : cx; front.star(x, cy + .05, .95 * pw * o * s, 11, 70 + f, C[1], R, .5); front.star(x, cy + .05, .68 * pw * o * s, 11, 74 + f, C[0], R, .62); }
    },
    fire(t, K, P, R, C, f, V) {
      const F = K.fluid({ mode: 0, per: 3 + Math.round(P.snap * 4), erode: P.erode * .75, th: .3, t }), n = (50 + P.dens * 60) * (V === 3 ? 2 : 1) | 0, w = (.2 + P.dens * .3) * (V === 3 ? 2.6 : V === 2 ? .5 : 1), H = .7 + P.power * .85, g = .6 + P.grain * .8;
      for (let i = 0; i < n; i++) { const c = 1 + (R(i, 5) > .6), ph = (t * c + R(i, 1)) % 1, x0 = (R(i, 2) + R(i, 6) - 1) * w * 2.1, h = 1 - Math.abs(x0) / (w * 2.1), y = -.72 + Math.pow(ph, .85) * H * (.45 + .75 * h); const s = g * (.17 + .08 * R(i, 3)) * Math.pow(1 - ph, .62) * Math.min(1, ph * 7 + .35); let x = x0 * (1 - ph * .6) + sin(ph * 5 + TAU * t + i) * .05 * ph * 2, yy = y, rot = 0;
        if (V === 1) { x += ph * ph * H * 1.05; yy = mix(y, -.55, ph * .45); rot = -.9 * ph; }
        if (V === 2) { const a = R(i, 7) * TAU, d = R(i, 8) * .17 * g; x = .45 + cos(a) * d * (1 - ph) - ph * H * .95; yy = sin(a) * d * (1 - ph * .6) * 1.2 + sin(ph * 6 - TAU * t * 2) * .06 * ph; rot = PI / 2; }
        if (V === 4) { const a = ph * 9 - TAU * t * 2 + (i % 2) * PI; x = cos(a) * w * (.9 - ph * .45); yy = -.72 + ph * H * 1.25; }
        F.add(x, yy, s * .72, s * (1.2 + ph * 1.1), rot, 0, V === 3 ? .27 : V === 2 ? .17 : .3, .1 + ph * 1.05, 0); }
      if (V !== 2) for (let i = 0, m = V === 3 ? 21 : 9; i < m; i++) { const u = i / (m - 1) * 2 - 1; F.add(u * w * .95, -.7 + .03 * sin(TAU * t + i * 2), .13 * g, .15 * g * (1.2 - Math.abs(u) * .5), 0, 0, .34, 0, 0); }
      const L = K.sharp(), m = 4 + P.dens * 12 | 0;
      for (let i = 0; i < m; i++) { const ph = (t + R(i, 20)) % 1, x = (R(i, 21) - .5) * w * 2.6, p = q => V === 2 ? [.4 - q * H * 1.5, (R(i, 21) - .5) * .5 * (.4 + q)] : [x + sin(q * 6 + i) * .09 * q + x * q * .5 + (V === 1 ? q * q * H * 1.5 : 0), -.5 + q * H * (V === 1 ? .7 : 1) * (1 + .35 * R(i, 22))]; L.rib([0, 1, 2, 3].map(a => p(ph + a * .013)), u => .0095 * sin(PI * mix(.1, .9, u)) * sin(PI * ph) * (.6 + R(i, 23)), C[1]); }
    },
    water(t, K, P, R, C, f, V) {
      const by = V === 3 ? 0 : -.62, air = V === 3, bx = V === 2 ? -.55 : 0, pw = .6 + P.power * .75, G = air ? .45 : 1.15, tau = 1.85 * Math.pow(t, .95 - P.snap * .4), g = .6 + P.grain * .8, back = K.sharp();
      if (!air) for (let i = 0; i < 3; i++) { const q = cl(t * 1.25 - i * .13), r = out(q, 2.6) * (.95 - i * .16) * pw + .02; if (q > 0 && q < 1) back.ring(bx, by, r, r * .17, 0, TAU, u => .035 * (1 - q) + .004, C[i ? 1 : 0], { cut: ss(.35, 1, q) * .95, seed: i }); }
      const F = K.fluid({ mode: 2, erode: ss(.45 - P.erode * .2, 1, t) * (.35 + P.erode * .7), th: .3 }), n = 5 + P.dens * 9 | 0;
      const put = (x, y, vx, vy, r, w, l) => { if (!air && y < by - .04) return; x += bx; const v = Math.hypot(vx, vy), st = 1 + v * .3; F.add(x, y, r * st, r / Math.sqrt(st), Math.atan2(vy, vx), 0, w, l, 0); };
      for (let j = 0; j < n; j++) {
        const th = air ? (j + R(j, 1) * .6) / n * TAU : V === 1 ? ((j + .5) / n - .5) * .34 : V === 2 ? .25 + (j + .5) / n * .95 : ((j + .5) / n - .5) * 1.55 + (R(j, 1) - .5) * .22, v = (1.15 + .95 * R(j, 2)) * pw * (air ? .62 : V === 1 ? 1.4 : V === 2 ? 1.25 : 1.12 - .42 * Math.abs(th)), wd = g * (.055 + .035 * R(j, 3)), N = 18;
        for (let i = 0; i <= N; i++) { const u = i / N, vs = v * (.06 + .94 * u), sx = sin(th), sy = cos(th), y = by + sy * vs * tau - G * tau * tau * .62 * (.35 + .65 * u); const r = wd * (1.25 - .72 * u) * (1 - .45 * t) + (i === N ? wd * .42 : 0); put(j * 0 + sx * .1 + sx * vs * tau * .78, y, sx * v * .78, sy * v - G * tau, r, .78, t * .65 * u); }
      }
      const m = 10 + P.dens * 34 | 0;
      for (let i = 0; i < m; i++) { const th = air ? R(i, 20) * TAU : V === 1 ? (R(i, 20) - .5) * .8 : V === 2 ? .1 + R(i, 20) * 1.25 : (R(i, 20) - .5) * 2, v = (air ? .6 : 1) * (1.2 + 1.35 * R(i, 21)) * pw, q = tau - .05 - .1 * R(i, 25); if (q < 0) continue; put(sin(th) * v * q * .85, by + cos(th) * v * q - G * q * q * .62, sin(th) * v * .85, cos(th) * v - 1.3 * q, g * (.014 + .03 * Math.pow(R(i, 22), 2)) * (1 - .5 * t) * 1.5, 1.1, 0); }
      const pl = (.2 + .5 * out(t, 3)) * pw, ph = (1 - ss(.55, 1, t)); // 水面の盛り上がり
      if (air) { const q = 1 - ss(.1, .6, t); F.add(0, 0, .3 * pw * q, .3 * pw * q, 0, 0, 1.2, t, 0); } else for (let i = 0; i < 15; i++) { const u = i / 14 * 2 - 1; F.add(bx + u * pl, by - .015 + .035 * (1 - u * u) * sin(PI * cl(t * 1.6)), .12, .05 * ph * (1.3 - Math.abs(u) * .6), 0, 0, .75, t * .4, 0); }
      if (t < .1) K.sharp().star(bx, by, .32 * pw, 9, 40, C[0], R, .5);
    },
    bolt(t, K, P, R, C, f, V) {
      const L = K.sharp(), key = f >> 1, on = ss(-.05, .06, t), off = ss(.45, 1, t), n = (V === 1 ? 5 : V === 3 ? 4 : 1) + P.dens * (V === 1 || V === 3 ? 5 : 2.4) | 0, w = (.022 + P.power * .03) * (1 - off * .8), jag = .1 + P.rough * .3;
      const path = (a, b, s, amp) => { let p = [a, b]; for (let d = 0; d < 5; d++) { const q = [p[0]]; for (let i = 1; i < p.length; i++) { const A = p[i - 1], B = p[i], l = Math.hypot(B[0] - A[0], B[1] - A[1]), m = .38 + .24 * R(i + d * 50, s + 1), o = (R(i + d * 50, s) - .5) * amp * l * 2; q.push([mix(A[0], B[0], m) - (B[1] - A[1]) / l * o, mix(A[1], B[1], m) + (B[0] - A[0]) / l * o], B); } p = q; } return p; };
      const strokes = [], root = (i, s) => {
        const x = (R(i, 3) - .5) * .5 * i, far = 1.15 / K.sc, ra = i / n * TAU + R(i, 5) * .8 + R(key, 9) * .5, rl = (.75 + .45 * R(i, 6)) * (.6 + P.power * .7);
        const [A, B] = V === 1 ? [[0, 0], [cos(ra) * rl, sin(ra) * rl]] : V === 2 ? [[-1.85 / K.sc, (R(i, 4) - .5) * .4], [1.0, (R(i, 5) - .5) * .7]] : V === 3 ? [[cos(ra) * .3, sin(ra) * .3], [cos(ra + 1.9) * .62, sin(ra + 1.9) * .62]] : [[x * 1.6 + (R(i, 4) - .5) * .3, far], [(R(i, 5) - .5) * .25 + x * .8, -.68]];
        const p = path(A, B, s, jag * (V === 3 ? 1.5 : 1)), main = V === 1 || V === 3 ? .7 : i ? .55 : 1;
        const len = Math.max(2, Math.ceil(p.length * on)); strokes.push([p.slice(0, len), main]);
        for (let b = 0, m = 3 + P.dens * 6 | 0; b < m; b++) { const at = 3 + R(b, s + 7) * (p.length - 8) | 0; if (at > len) continue; const o = p[at], a = (V ? Math.atan2(B[1] - A[1], B[0] - A[0]) : -PI / 2) + (R(b, s + 8) > .5 ? 1 : -1) * (.45 + .75 * R(b, s + 9)), l = (.16 + .42 * R(b, s + 10)) * (.7 + P.power * .5); strokes.push([path(o, [o[0] + cos(a) * l, o[1] + sin(a) * l], s + 20 + b * 3, jag * 1.1), main * .45]); }
      };
      const flick = t < .5 || key % 3 !== 1; // 後半は明滅
      if (flick) for (let i = 0; i < n; i++) root(i, 100 + i * 77 + key * 13);
      const cut = off * (.35 + P.erode * .6);
      for (const [m, c, k] of [[2.5, 3, 0], [1.55, 2, 1], [1, 1, 2], [.5, 0, 3]]) for (const [p, a] of strokes) L.rib(p, u => w * m * (.5 + .5 * a) * a * (1.15 - .75 * u * (a < 1 ? 1.25 : .5)) * (.75 + .5 * R(Math.round(u * 32), 500 + key)), C[c], { cut: k < 2 ? cut : cut * .8, seed: k + key });
      if (V === 1 || V === 3) { const g = K.sharp(), z = (1 - off) * (.75 + .25 * R(key, 11)); for (const [m, c] of [[.34, 2], [.26, 1], [.18, 0]]) g.star(0, 0, m * z * (.7 + P.power * .5), 10, 300 + key * 4, C[c], R, .72); }
      if (V === 2 && t > .04 && t < .6) { const g = K.sharp(), z = 1 - t / .6; g.star(1.0, 0, .42 * z, 9, 300 + key * 4, C[1], R, .3); g.star(1.0, 0, .26 * z, 9, 300 + key * 4, C[0], R, .4); }
      if (!V && t > .05) { const q = cl((t - .05) / .6), o = out(q, 3), g = K.sharp(); // 着弾
        g.ring(0, -.68, .1 + o * .75, (.1 + o * .75) * .2, 0, TAU, u => .07 * (1 - q), C[2], { cut: ss(.3, 1, q) * .95, seed: key });
        if (q < .55) { g.star(0, -.66, .36 * (1 - q) * (.6 + P.power), 8, 300 + key * 4, C[1], R, .3); g.star(0, -.66, .23 * (1 - q) * (.6 + P.power), 8, 300 + key * 4, C[0], R, .4); }
        for (let i = 0, m = 8 + P.dens * 14 | 0; i < m; i++) { const a = PI * (.06 + .88 * R(i, 40)), v = .35 + .6 * R(i, 41), pos = z => [cos(a) * v * out(z, 2.5), -.66 + sin(a) * v * out(z, 2.5) - z * z * .5]; g.rib([0, 1, 2, 3].map(a => pos(cl(q - .09 + a * .03))), u => .011 * (1 - q) * sin(PI * mix(.1, .9, u)), C[i % 2]); } }
    },
    hit(t, K, P, R, C, f, V) {
      const k = 2.5 + P.snap * 6, pw = .5 + P.power * .75, n = 12 + P.dens * 30 | 0, L = K.sharp(), o = out(t * 1.8 + .12, k), gone = ss(.1, .95, t), th = .5 + P.grain;
      const rr = out(t * 1.1, 3) * .82 * pw + .05; if (t > .05) { L.ring(0, 0, rr, rr, 0, TAU, u => .13 * (1 - ss(.05, .75, t)) * rr + .002, C[3], { cut: ss(.2, .8, t), seed: 3 }); L.ring(0, 0, rr * .98, rr * .98, 0, TAU, u => .06 * (1 - ss(.05, .75, t)) * rr, C[2], { cut: ss(.15, .75, t), seed: 4 }); }
      for (const [m, c] of [[1.75, 3], [1.2, 2], [.75, 1], [.36, 0]]) for (let i = 0; i < n; i++) { const a = V === 2 ? ((i + R(i, 1)) / n - .5) * 1.5 : V === 1 ? Math.round(R(i, 1) * 4) * PI / 2 + PI / 4 * 0 + (R(i, 5) - .5) * .5 * (1 - R(i, 2)) : (i + (R(i, 1) - .5) * .9) / n * TAU, big = R(i, 2) > .78, r1 = (big ? 1.02 + .3 * R(i, 3) : .4 + .42 * R(i, 3)) * pw * o, r0 = r1 * Math.pow(gone, .75) * (.75 + .25 * R(i, 4)) + (V === 3 ? .42 * pw * o * (1 - gone) : 0); L.spike(0, 0, a, r0, r1 * (.88 + .12 * m), (big ? .05 : .034) * th * m * (1 - gone * .92) * pw, C[c], { m: .22 + gone * .3 }); }
      const z = 1 - ss(.08, .5, t), a0 = V === 1 ? 0 : R(0, 9) * .7; // 十字の大光
      if (z > 0 && V < 2) for (const [m, c] of [[1.8, 2], [1.1, 1], [.55, 0]]) for (let i = 0; i < 4; i++) L.spike(0, 0, a0 + i * PI / 2, 0, (i % 2 ? 1.0 : 1.45) * pw * out(t * 3 + .3, 3) * (.8 + m * .12), .075 * th * m * z, C[c], { m: 0 });
      if (t < .42 && V !== 3) { const q = 1 - ss(.1, .42, t); for (const [r, c] of [[.52, 2], [.41, 1], [.3, 0]]) L.star(0, 0, r * pw * q * (.55 + .45 * out(t * 5 + .2, 2)), 9, 20 + (f >> 1), C[c], R, .6); }
      for (let i = 0, m = 8 + P.dens * 22 | 0; i < m; i++) { const a = V === 2 ? (R(i, 30) - .5) * 1.9 : R(i, 30) * TAU, v = (.55 + .75 * R(i, 31)) * pw, h = out(t * 1.15, 3.2) * v, l = .13 * (1 - t); if (t > .03) L.spike(0, -.28 * t * t, a, h - l, h, .015 * (1 - gone), C[i % 3], { m: .7 }); }
    },
    slash(t, K, P, R, C, f, V) {
      if (V === 3) { // 突き
        const L = K.sharp(), n = 1 + P.dens * 4 | 0, k = 3 + P.snap * 6; for (let j = 0; j < n; j++) { const d = j * .1, q = cl((t - d) / (1 - d)); if (t < d) continue; const y = j ? (R(j, 1) - .5) * .8 : 0, h = -1 + 2.1 * out(q * 2.2 + .1, k), b = -1 + 2.1 * Math.pow(ss(.12, .9, q), 1.3), w = (.07 + P.grain * .13) * (j ? .6 : 1) * (1 - ss(.3, 1, q) * .7), cut = ss(.25, .95, q) * (.4 + P.erode * .5); for (const [m, c] of [[1.5, 3], [1.05, 2], [.65, 1], [.3, 0]]) L.spike(0, y, 0, b, h, w * m, C[c], { m: .82, cut, seed: j }); if (q < .5) for (let i = 0; i < 3; i++) { const x = h - .22 - i * .3, r = (.1 + i * .07) * (1 + q * 1.5) * (.7 + P.power * .6); if (x > b) L.ring(x, y, r * .3, r, 0, TAU, () => .025 * (1 - q * 2), C[1], { cut: q, seed: i }); } if (q < .3) for (let i = 0; i < 9; i++) L.spike(h, y, (i / 8 - .5) * 2.6 + PI * (i % 2 ? 0 : 1) * .0, .04, (.15 + .3 * R(i + j * 9, 5)) * (1 - q * 2), .018, C[i % 2], {}); } return;
      }
      const n = V === 1 ? 3 : V === 2 ? 1 : V === 4 ? 4 + P.dens * 6 | 0 : 1 + P.dens * 2.99 | 0, L = K.sharp(), sp = K.sharp();
      for (let j = 0; j < n; j++) {
        const dl = j * (V === 1 ? .07 : V === 4 ? .5 / n : .14), q = cl((t - dl) / (1 - dl)); if (t < dl) continue;
        const k = 2 + P.snap * 7, dir = V === 1 ? 1 : j % 2 ? -1 : 1, sm = V === 4 ? .75 : 1, bx = V === 4 ? (R(j, 6) - .5) * .7 : V === 1 ? (j - 1) * .12 : 0, by = V === 4 ? (R(j, 7) - .5) * .6 : V === 1 ? (j - 1) * -.3 : 0, rx = (.78 + .24 * R(j, 1)) * (.8 + P.power * .35) * sm * (V === 2 ? .9 : 1), ry = rx * (V === 1 ? .35 : V === 2 ? .82 : .3 + .45 * R(j, 2)), rot = V === 1 ? .35 : V === 4 ? R(j, 3) * TAU : (R(j, 3) - .5) * .9 + (j ? (j === 1 ? 1.15 : -.75) : .2), a0 = PI * (1.12 + .1 * R(j, 4)), span = -PI * (V === 2 ? 2.05 : 1.15 + .25 * R(j, 5));
        const head = out(q * 2.6 + .16, k), tail = Math.pow(ss(.1, 1, q), 1.2) * .9, wd = (.16 + P.grain * .26) * (V === 1 || V === 4 ? .7 : 1) * (1 - ss(.25, 1, q) * .72), cut = ss(.2, .95, q) * (.4 + P.erode * .6);
        const cr = cos(rot), sr = sin(rot), pt = (u, w) => { const a = a0 + span * mix(tail, head, u), r = 1 - w; let x = cos(a) * rx * r, y = (sin(a) * r - (V === 2 ? 0 : .25)) * ry * dir; return [bx + x * cr - y * sr, by + x * sr + y * cr]; };
        const prof = u => Math.pow(u, .75) * Math.pow(1 - u, .32) * 1.45, N = 56, us = [...Array(N + 1)].map((_, i) => i / N);
        [[1.12, 3, 1], [.82, 2, .9], [.52, 1, .75], [.25, 0, .55]].forEach(([m, c, ck], q2) => L.band(us.map(u => pt(u, -.012 * m)), us.map(u => pt(u, wd * m * prof(u) * 1.5)), C[c], { cut: cut * ck, seed: j * 5 + q2 * .13 }));
        for (let i = 0; i < 4; i++) { const w0 = .1 + .55 * R(i + j * 9, 10), s0 = .25 * R(i + j * 9, 11); if (q < .75) L.rib(us.slice(6).map(u => pt(s0 + u * (.72 - s0 * .5), w0 * wd * 3.4 - .12)), u => .006 * sin(PI * u) * (1 - q), C[i % 2 ? 1 : 0], { cut: q * .7, seed: i }); }
        const [hx, hy] = pt(.97, .02); // 剣先の火花
        if (q < .85) for (let i = 0, m = 5 + P.power * 12 | 0; i < m; i++) { const u = R(i + j * 60, 20), [x, y] = pt(.35 + .65 * u, 0), a = Math.atan2(y, x) + (R(i + j * 60, 21) - .5) * 1.1, d = out(q, 3) * (.12 + .45 * R(i + j * 60, 22)), l = .09 * (1 - q); sp.spike(x, y, a, d - l, d, .012 * (1 - q), C[i % 3 ? 1 : 0], { m: .7 }); }
        if (q < .22) { const z = 1 - q / .22; for (const [m, c] of [[1.4, 2], [.7, 0]]) for (let i = 0; i < 4; i++) sp.spike(hx, hy, .3 + i * PI / 2, 0, (i % 2 ? .22 : .42) * z, .032 * m * z, C[c], { m: 0 }); }
      }
    },
    smoke(t, K, P, R, C, f, V) {
      const S = K.solid({ mode: 1 }), k = 2 + P.snap * 6, by = -.55, pw = .5 + P.power * .8, g = .6 + P.grain * .8, n = 12 + P.dens * 20 | 0, late = (.5 - P.erode) * .4;
      for (let i = 0; i < n; i++) {
        const s = i % 2 ? 1 : -1, far = Math.pow(R(i, 1), .8), d = far * pw * out(t, k), b = .3 + .32 * R(i, 4) + .14 * (1 - far) + late, r = g * (.1 + .12 * R(i, 2)) * (1.25 - far * .55) * out(t * 4 + .05, 2.5) * (1 + t * .55);
        let x = s * d, y = by + r * .55 + (1 - far) * (.42 * R(i, 5)) * pw * out(t * .9, 2.2) + t * .1;
        if (V === 1) { const u = (i + R(i, 7)) / n; y = -.75 + u * 1.5 * pw * out(t * 1.1, 1.8); x = sin(u * 5 + t * 3) * .1 * u + (R(i, 1) - .5) * (.12 + .5 * u * t); }
        if (V === 2) { const a = i * 2.4 + R(i, 7) * .5, q = Math.sqrt((i + .5) / n) * .8 * pw * out(t, k); x = cos(a) * q; y = sin(a) * q; }
        if (V === 3) { const a = i / n * TAU + t * .4, q = (.22 + .62 * out(t, k)) * pw; x = cos(a) * q; y = sin(a) * q; }
        puff(S, R, i, x, y, r * (V ? .85 : 1), R(i, 6) * .3 - (1 - far) * .1, 0, ss(b, b + .38, t), -s * t * 2.4, 6);
      }
      for (let i = 0, m = 6 + P.dens * 12 | 0; i < m; i++) { const a = (V > 1 ? TAU : PI) * R(i, 30), v = (.5 + .75 * R(i, 31)) * pw, o = out(t, 2.6), r = .028 * g * (.5 + R(i, 32)) * (1 - ss(.3, .8, t)); S.add(cos(a) * v * o * 1.15, (V > 1 ? 0 : by) + sin(a) * v * o * .7 - t * t * .35, r, r, 0, .4, 0, 0, R(i, 33)); }
      const L = K.sharp(); if (t < .4 && !V) for (let i = 0; i < 10; i++) { const s = i % 2 ? 1 : -1, y = by - .02 + R(i, 40) * .3, h = out(t * 2, 3) * (.75 + .5 * R(i, 41)) * pw; L.spike(0, y, s > 0 ? .1 * R(i, 42) : PI - .1 * R(i, 42), h * .55 + t * .5, h + .1, .008 * (1 - t / .4), C[0], { m: .6 }); }
    },
    charge(t, K, P, R, C, f, V) {
      const T = .56, pw = .55 + P.power * .75, back = K.sharp();
      if (t < T) {
        const q = t / T, g = Math.pow(q, 1.4), n = 14 + P.dens * 30 | 0;
        for (let i = 0; i < n; i++) { const ph = (q * 2.4 + R(i, 1)) % 1, a = R(i, 2) * TAU + (Math.floor(q * 2.4 + R(i, 1))) * 2.4, r = Math.pow(1 - ph, 1.6) * (.75 + .6 * R(i, 3)) + .12, l = .05 + .24 * (1 - ph) * ph * 4 * .5; if (V === 1) back.rib([0, 1, 2, 3, 4, 5].map(m => { const z = r + l * m * .55, b = a + z * 3.2; return [cos(b) * z, sin(b) * z]; }), u => .016 * sin(PI * mix(.05, .95, u)), C[i % 3 ? 1 : 2]); else back.spike(0, 0, a, r, r + l, .011 + .009 * R(i, 4), C[i % 3 ? 1 : 2], { m: .2 }); }
        for (let i = 0; i < 3; i++) { const ph = (q * 1.8 + i / 3) % 1, r = mix(.95, .15, Math.pow(ph, .6)), a = i * 2 + q * 5; back.ring(0, 0, r, r * (.35 + .3 * i), a, a + PI * 1.2, u => .03 * sin(PI * u) * sin(PI * ph), C[2], { seed: i }); }
        const F = K.fluid({ mode: 1, erode: .3, th: .3, t: t * 3 }), r = (.08 + .22 * g) * (.7 + P.grain * .6) * (f % 4 < 2 ? 1 : 1.1) * (1 - .72 * ss(.88, 1, q));
        F.add(0, 0, r, r, 0, 0, 1.7, .1, 0); for (let i = 0; i < 12; i++) { const a = i / 12 * TAU - q * 9, d = r * (.75 + .5 * R(i + (f >> 1) * 20, 6)), s = r * (.3 + .3 * R(i, 7)); F.add(cos(a) * d, sin(a) * d, s * 1.5, s * .7, a + 1.9, 0, .7, .5, 0); }
        if (q > .88) for (let i = 0; i < 4; i++) back.spike(0, 0, i * PI / 2, 0, i % 2 ? .5 : 1.3, .03, C[0], { m: 0 });
      } else {
        const q = (t - T) / (1 - T), k = 2 + P.snap * 6, o = out(q + .06, k), z = ss(.12, 1, q);
        for (let i = 0, n = 14 + P.dens * 22 | 0; i < n; i++) { const a = (i + R(i, 11) - .5) / n * TAU, r1 = (.7 + .75 * R(i, 12)) * pw * o; back.spike(0, 0, a, r1 * Math.pow(z, .7), r1, .042 * (1 - z), C[i % 2 ? 1 : 2], { m: .4 }); }
        const F = K.fluid({ mode: 1, erode: ss(.1, .95, q) * (.6 + P.erode * .9), th: .3, t: t * 2 }), n = 34 + P.dens * 34 | 0;
        for (let i = 0; i < n; i++) { const a = i / n * TAU + (R(i, 14) - .5) * .4, d = (.52 + .34 * R(i, 15)) * pw * o, s = (.12 + .08 * R(i, 16)) * (.7 + P.grain * .6) * (1 - .55 * q); F.add(cos(a) * d, sin(a) * d, s * 2.5, s * .42, a, 0, .95 * (1 - z * .4), .4 + q * .5, 0); }
        if (q < .35) { const s = (1 - q / .35); F.add(0, 0, .8 * pw * o, .8 * pw * o, 0, 0, 2.4 * s, .1, 0); }
        if (V === 2) { const w = .3 * pw * (1 - ss(.35, 1, q)) * out(q * 4 + .3, 3), far = 2.4 / K.sc, G = K.sharp(); for (const [m, c] of [[1.5, 3], [1.15, 2], [.8, 1], [.45, 0]]) { const ys = [...Array(25)].map((_, i) => i / 24 * 2 - 1), W = (y, s) => w * m * (.8 + .35 * R(Math.round(y * 12) + 20, 70 + s + (f >> 1))) ; G.band(ys.map(y => [-W(y, 0), y * far]), ys.map(y => [W(y, 1), y * far]), C[c], { cut: ss(.4, 1, q) * .85, seed: c }); } }
        const L = K.sharp(), r = out(q * 1.1 + .05, 3.4) * 1.2 * pw; L.ring(0, 0, r, r, 0, TAU, u => .12 * (1 - z), C[1], { cut: z * .9, seed: 2 }); L.ring(0, 0, r * .92, r * .92, 0, TAU, u => .04 * (1 - z), C[0], { cut: z * .9, seed: 3 });
        if (q < .1) L.star(0, 0, 1.0 * pw, 12, 90, C[0], R, .5);
        for (let i = 0, m = 10 + P.dens * 18 | 0; i < m; i++) { const a = R(i, 30) * TAU, d = (.5 + .8 * R(i, 31)) * pw * out(q, 2.8), s = .028 * (1 - q) * (.5 + R(i, 32)); for (let b = 0; b < 4; b++) L.spike(cos(a) * d, sin(a) * d, b * PI / 2, 0, s * (b % 2 ? 1.2 : 2), s * .4, C[0], { m: 0 }); }
      }
    },
  };

  // コマ打ち: 0 = ツメ(1コマ→2コマ→3コマ)
  const hold = (f, step, dur, loop) => {
    if (step) return f - f % step;
    if (loop) return f - f % 2;
    const a = Math.min(6, Math.round(dur * .16)), b = a + 2 * Math.round(dur * .22);
    return f < a ? f : f < b ? a + ((f - a) >> 1) * 2 : b + Math.floor((f - b) / 3) * 3;
  };
  const tones = (p, n) => { p = p.slice(); if (n < 4) { p[3] = p[2]; p[7] = p[6]; } if (n < 3) { p[0] = p[1]; p[5] = p[6]; } return p; };

  // 時間の流れ
  const TM = ['標準', 'タメて一気に', '一気に出て余韻', '逆再生(吸い込み)', '行って戻る', 'カクつく'];
  const warp = (t, m) => m === 1 ? (t < .35 ? t / .35 * .045 : .045 + .955 * (t - .35) / .65) : m === 2 ? Math.pow(t, .6) : m === 3 ? 1 - t : m === 4 ? .8 * (1 - Math.abs(2 * t - 1)) : m === 5 ? cl(Math.floor(t * 7) / 6.2) : t;

  function build(rc, frame, asp = 16 / 9, at = null) { // at: 画面上の位置と大きさ {x,y,s}
    const T = TYPES[rc.type], loop = !!T.loop, f = hold(frame, rc.step, rc.dur, loop), t0 = f / (loop ? rc.dur : Math.max(1, rc.dur - 1)), tm = loop || T.tr ? 0 : rc.tm || 0, t = warp(t0, tm);
    // 2色のときは配色を 1(描画色) と 0(背景) に置き換え、最後に実際の色を当てる
    const ink = rc.ink || 2, pal = rc.duo ? [0, 1, 2, 3, 9, 1, 2, 3].map(i => i < ink ? [1, 1, 1] : [0, 0, 0]) : tones(rc.pal, rc.tones).map(FXCore.rgb);
    const S0 = at?.s ?? 1, X0 = at?.x ?? 0, Y0 = at?.y ?? 0, layers = [], n = T.tr ? 1 : rc.multi || 1, V = Math.min(rc.mv || 0, (T.mv?.length || 1) - 1), M = rc.mo ? FXLib.motion : null;
    const play = (c, q, K, R, g) => M ? M.draw(rc.type, rc.mo.map((v, k) => k < 2 ? v + c : v), q, K, rc.p, R, pal, g, loop) : FX[rc.type](q, K, rc.p, R, pal, g, rc.v > 1 ? (V + c) % T.mv.length : V); // 連発は1つごとに違う動きにする
    if (n < 2) play(0, t, kit(rc, layers, { t, loop, asp, s: S0, ox: X0, oy: Y0 }), (i, k) => hash(rc.seed, i, k), f);
    else for (let c = 0; c < n; c++) { // 連発: 位置・大きさ・時間をずらして重ねる
      const h = k => hash(rc.seed, c, 900 + k), d = loop ? 0 : c * .32 / (n - 1), q = loop ? (t + h(1)) % 1 : tm === 3 ? cl(t * (1.32) - d) : cl((t - d) / .68); if (!loop && t < d) continue;
      play(c, q, kit(rc, layers, { t: q, loop, s: S0 * mix(.5, .72, h(2)), ox: X0 + S0 * (((c + .5) / n - .5) * 1.5 * (c % 2 ? -1 : 1) * (n > 2 ? 1 : .8) + (h(3) - .5) * .25), oy: Y0 + S0 * (h(4) - .5) * .55 }), (i, k) => hash(rc.seed + c * 131, i, k), f + c * 2);
    }
    let impact = 0, shake = [0, 0];
    if (rc.impact && !loop && !T.tr) {
      const goal = M ? M.hit(rc.type, rc.mo) : T.at || .02; let at = 0; while (at < rc.dur - 1 && (tm === 3 ? warp(at / (rc.dur - 1), 3) > goal + .12 : warp(at / (rc.dur - 1), tm) < goal)) at++;
      const d = frame - at;
      if (d >= 0 && d < 4) impact = d < 2 ? 1 : 2;
      if (d >= 4 && d < 14) { const s = .02 * (1 - (d - 4) / 10); shake = [(hash(rc.seed, f, 800) - .5) * s, (hash(rc.seed, f, 801) - .5) * s * 1.6]; }
    }
    return { layers, pal, t, impact, shake, ink: pal[4].map(v => v * .4), duo: rc.duo ? { fg: FXCore.rgb(rc.duo.fg), bg: FXCore.rgb(rc.duo.bg) } : null };
  }

  const KEYS = ['size', 'grain', 'power', 'dens', 'snap', 'erode', 'rough', 'line', 'glow', 'angle', 'stretch', 'twist', 'spin', 'lift'];
  const preset = type => { const T = TYPES[type]; return { v: 2, type, seed: T.seed, mo: T.mo ? T.mo.slice() : null, mv: 0, tm: 0, multi: 1, step: T.step || 0, dur: T.dur, tones: 4, impact: false, palName: T.pals[0], pal: PALS[T.pals[0]].slice(), duo: null, ink: 2, fill: true, p: { ...T.p } }; };
  // amt < 1: 今の絵の近くで少し変える。amt >= 1: 種類の基準から引き直す。wild 0〜2: ばらつきの幅
  function vary(rc, amt, newPal, wild = 1, mo = null) {
    const T = TYPES[rc.type], n = structuredClone(rc), rnd = Math.random, fresh = amt >= 1, pick = a => a[rnd() * a.length | 0], tri = () => rnd() + rnd() - 1; n.seed = 1 + rnd() * 99998 | 0;
    const amp = fresh ? [.6, 1, 1.5][wild] : amt, odds = [.0, .3, .65][wild];
    for (const k of KEYS) {
      if (SIGNED.includes(k) && k !== 'angle') { n.p[k] = fresh ? (rnd() < odds * .6 ? +(tri() * [.2, .5, .95][wild]).toFixed(3) : T.p[k]) : +cl(rc.p[k] + (rc.p[k] ? tri() * .25 : 0), -1, 1).toFixed(3); continue; }
      const w = { size: .16, line: .14, angle: rc.type === 'slash' ? .5 : rc.type === 'hit' ? 1 : wild > 1 && T.free ? 1 : .035, glow: .15, rough: .24 }[k] ?? .42; let v = (fresh ? T.p[k] : rc.p[k]) + tri() * w * amp; if ((k === 'line' || k === 'glow') && !T.p[k]) v = rc.p[k]; n.p[k] = +cl(v, k === 'angle' ? -1 : 0, 1).toFixed(3);
    }
    if (fresh) {
      // 動きの違いは型の組み合わせで出す。連発・回転・逆再生は同じ絵の使い回しに見えるので引かない
      n.v = 2; n.multi = 1; n.p.spin = 0; n.tm = !T.loop && !T.tr && rnd() < odds * .4 ? pick([1, 2]) : 0;
      if (mo || T.tr || rnd() < .95) { n.mo = mo || FXLib.motion.pick(rc.type, 1)[0]; n.mv = 0; } else { n.mo = null; n.mv = rnd() * T.mv.length | 0; }
      n.dur = T.loop ? n.mo ? Math.max(36, T.dur) : T.dur : Math.round((n.mo && !T.tr ? Math.max(30, T.dur * 1.15) : T.dur) * (1 + tri() * [.1, .25, .45][wild]));
    }
    if (newPal && !rc.duo) { n.palName = wild > 1 ? pick(Object.keys(PALS)) : T.pals[rnd() * rnd() * T.pals.length | 0]; n.pal = PALS[n.palName].slice(); }
    return n;
  }
  const add = (type, def, fn) => { TYPES[type] = { ...def, p: D(def.p) }; FX[type] = fn; };
  return { build, hold, preset, vary, add, puff, PALS, DUOS, TYPES, KEYS, SIGNED, TM, M: { PI, TAU, sin, cos, cl, ss, out, mix } };
})();
