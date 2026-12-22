// 追加のFX12種。関数の引数は fx-lib.js の FX と同じ:
// t=進み(0〜1) K=図形を置く道具 P=スライダー R(i,k)=固定乱数 C=配色 f=コマ番号 V=動き型
{
  const { PI, TAU, sin, cos, cl, ss, out, mix } = FXLib.M, { add, puff } = FXLib;
  const seq = (n, f) => Array.from({ length: n + 1 }, (_, i) => f(i / n, i));
  const nest = [[1.6, 3], [1.15, 2], [.72, 1], [.36, 0]]; // 外側の暗い色から芯へ重ねる倍率と色番号

  add('pillar', { name: '火柱', dur: 38, at: .08, seed: 14, pals: ['業火', '青炎', '桃魔力', '毒', '闇'], mv: ['直立', 'らせん', '三本続けて', '扇に広がる'], p: { glow: .5, line: 0, rough: .5 } }, (t, K, P, R, C, f, V) => {
    const back = K.sharp(), n = 70 + P.dens * 70 | 0, H = (1.1 + P.power * .75), w = .1 + P.grain * .16, cols = V === 2 ? 3 : V === 3 ? 5 : 1, by = -.72;
    const F = K.fluid({ mode: 0, per: 6, erode: .25 + ss(.5, 1, t) * (.6 + P.erode * .6), th: .3 }), S = K.solid({ lc: [0, by] });
    for (let c = 0; c < cols; c++) {
      const d = V === 2 ? c * .16 : 0, q = cl((t - d) / (1 - d)); if (t < d) continue;
      const x0 = V === 2 ? (c - 1) * .62 : 0, lean = V === 3 ? (c - 2) * .33 : 0, rise = out(q * 2.2, 2 + P.snap * 5), fade = 1 - ss(.55, 1, q), m = V === 0 || V === 1 ? n : n / cols * 1.5 | 0;
      for (let i = 0; i < m; i++) { const u = (R(i, 1 + c * 9) + q * 2.4) % 1, a = u * 11 - q * 16 + (i % 2) * PI, h = u * H * rise; let x = (R(i, 2 + c * 9) - .5) * w * 1.7 * (1 - u * .35); if (V === 1) x = cos(a) * w * (1.4 - u * .5); const s = w * (.75 + .5 * R(i, 3 + c * 9)) * (1 - u * .5) * (.45 + .55 * fade); F.add(x0 + x + lean * h, by + h, s * .8, s * 1.7, -lean * .8, 0, .19 * (.4 + .6 * fade), .1 + u * .75 + (1 - fade) * .5, 0); }
      for (let i = 0; i < 6; i++) F.add(x0 + (i / 5 - .5) * w * 3.4 * rise, by, w * .9, w * .5, 0, 0, .36 * fade, .1, 0);
      const r = out(q * 1.5, 3) * .85; back.ring(x0, by, r, r * .2, 0, TAU, () => .06 * (1 - ss(0, .6, q)) * r, C[1], { cut: ss(.1, .7, q), seed: c });
      for (let i = 0, k = 8 / cols + 4 | 0; i < k; i++) { const s = i % 2 ? 1 : -1, b = .4 + .3 * R(i, 23), e = ss(b, b + .35, q); puff(S, R, i + c * 20 + 300, x0 + s * (.1 + .5 * R(i, 20)) * out(q, 4), by - .02, (.05 + .05 * R(i, 22)) * out(q * 4, 2) * (1 + q), .1, .9 - q * 2.5, e, -s * q * 2, 4); }
    }
    const L = K.sharp(); for (let i = 0, m = 8 + P.dens * 20 | 0; i < m; i++) { const u = (R(i, 40) + t * 1.7) % 1, x = (R(i, 41) - .5) * w * 5, y = by + u * H * 1.25; L.spike(x * (1 + u), y, PI / 2, 0, .1, .009 * sin(PI * u) * (1 - ss(.7, 1, t)), C[i % 2], { m: .6 }); }
    if (t < .1) { K.sharp().star(V === 2 ? -.62 : 0, by, .55 * out(t * 14 + .3, 2), 11, 60 + f, C[0], R, .5); }
  });

  add('beam', { name: 'ビーム', dur: 36, at: .3, seed: 11, pals: ['青炎', '桃魔力', '業火', '金雷', '毒', '闇'], mv: ['直射', 'らせん巻き', '拡散', '薙ぎ払い'], p: { glow: .75, line: 0, rough: .45 } }, (t, K, P, R, C, f, V) => {
    const far = 3.2 / K.sc, x0 = -.8, key = f >> 1, L = K.sharp(), T0 = .28, wd = (.09 + P.power * .15);
    if (t < T0) { // 溜め
      const q = t / T0, r = (.05 + .2 * q * q) * (.6 + P.grain * .8) * (key % 2 ? 1 : 1.15);
      for (let i = 0, n = 10 + P.dens * 22 | 0; i < n; i++) { const ph = (q * 1.6 + R(i, 1)) % 1, a = R(i, 2) * TAU, d = (1 - ph) * (.4 + .5 * R(i, 3)) + r; L.spike(x0, 0, a, d, d + .16 * (1 - ph), .013, C[i % 3 ? 1 : 2], { m: .2 }); }
      for (const [m, c] of nest) L.star(x0, 0, r * m, 12, 30 + key * 4, C[c], R, .82); return;
    }
    const q = (t - T0) / (1 - T0), on = out(q * 5 + .1, 3), off = ss(.6, 1, q), w = wd * (on * 1.25 - .25 * ss(.1, .3, q)) * (1 - off * .96), len = far * out(q * 6 + .15, 2.2), rays = V === 2 ? 5 : 1, cut = ss(.72, 1, q) * (.5 + P.erode * .4);
    for (let j = 0; j < rays; j++) {
      const a = V === 2 ? (j - 2) * .19 : V === 3 ? mix(.45, -.35, ss(.05, .75, q)) : 0, ca = cos(a), sa = sin(a), at = (x, y) => [x0 + x * ca - y * sa, x * sa + y * ca], k = rays > 1 ? .5 : 1;
      if (V === 1) for (const ph of [0, PI]) L.rib(seq(60, u => at(u * len, sin(u * 16 - f * .8 + ph) * w * 2.3)), u => w * .24 * (u < .05 ? u * 20 : 1), C[2], { cut: cut * .6, seed: ph });
      const W = (u, s, m) => w * k * m * (.86 + .3 * R(Math.round(u * 40), s + key * 3)) * Math.min(1, .35 + u * 14) + w * k * .12 * sin(u * 40 - f * 1.7 + s);
      nest.forEach(([m, c], z) => { const us = seq(40, u => u); L.band(us.map(u => at(u * len, W(u, 50, m))), us.map(u => at(u * len, -W(u, 51, m))), C[c], { cut: z < 2 ? cut : cut * .8, seed: z + key }); });
      for (let i = 0; i < 4; i++) { const x = ((i / 4 + q * 1.7) % 1) * 2.4, r = w * (2 + 1.6 * x) * k * (1 - off); if (x < len) { const pts = seq(28, u => at(x + cos(u * TAU) * r * .28, sin(u * TAU) * r)); L.rib(pts, () => .014 * (1 - x / 2.6), C[1], { cut: .25 + x * .2, seed: i }); } }
    }
    const z = (1 - off), S = K.sharp(); // 砲口の光
    for (const [m, c] of nest) S.star(x0, 0, (wd * 1.5 + .05) * m * z * (1 + .25 * (1 - on)), 11, 200 + key * 4, C[c], R, .6);
    for (let i = 0, n = 10 + P.dens * 26 | 0; i < n; i++) { const u = (R(i, 60) + q * (1 + R(i, 61))) % 1, y = (R(i, 62) - .5) * w * 6 * (.4 + u); if (V < 2) S.spike(x0 + u * 2.6, y, 0, 0, .16, .011 * z, C[i % 3 ? 1 : 0], { m: .7 }); }
  });

  add('tornado', { name: '竜巻', dur: 24, loop: true, seed: 17, pals: ['土煙', '水', '業火', '桃魔力', '闇', '墨'], mv: ['竜巻', '平たい渦', '二本', '球の渦'], p: { glow: .1, line: .2, rough: .35 } }, (t, K, P, R, C, f, V) => {
    const S0 = K.sharp(), n = 7 + P.dens * 8 | 0, pw = .5 + P.power * .7, twin = V === 2 ? 2 : 1, dust = K.solid({ mode: 1 }), S1 = K.sharp(), L1 = S1;
    if (V === 1) { // 平たい渦: 腕が中心へ巻き込む
      const arms = 3 + P.dens * 5 | 0; for (const [m, c] of [[1.35, 3], [1, 2], [.6, 1], [.22, 0]]) for (let j = 0; j < arms * 2; j++) { const a0 = j / arms / 2 * TAU - TAU * t, long = j % 2 ? .62 : 1, us = seq(44, u => u), W = u => (.055 + .13 * P.grain) * Math.pow(u, 1.1) * Math.pow(1 - u, .45) * 1.9 * m * long, q = (u, s) => { const r = (.05 + u * 1.0 * pw * long) + s * W(u), a = a0 + Math.log(.12 + u) * 2.6; return [cos(a) * r, sin(a) * r * .5 - .05]; }; L1.band(us.map(u => q(u, 1)), us.map(u => q(u, -1)), C[c], { cut: P.erode * .3 * (c < 3), seed: j }); }
    } else for (let j = 0; j < twin; j++) for (let i = 0; i < n; i++) {
      const u = i / (n - 1), ox = twin > 1 ? (j - .5) * .95 : 0, sway = V === 1 ? 0 : sin(TAU * t + u * 3.2 + j) * .07 * (1 - u * .4);
      const r = V === 1 ? .12 + u * .95 * pw : V === 3 ? Math.max(.08, .62 * pw * Math.sqrt(1 - Math.pow(u * 2 - 1, 2) * .96)) : (.07 + .6 * Math.pow(u, 1.35) * pw) / (twin > 1 ? 1.7 : 1), y = V === 1 ? -.05 : V === 3 ? (u - .5) * 1.2 * pw : -.78 + u * 1.45, ry = r * (V === 1 ? .42 : .24);
      const turns = 1 + (i * 7 % 3 === 0), a = -TAU * (t * turns + R(i + j * 40, 1)), span = PI * (.75 + .75 * R(i, 2)), th = (V === 1 ? .1 : .085) * (.55 + .8 * P.grain) * (.55 + u * .7);
      const pt = (b, d, v) => { return [ox + sway + cos(b) * (r * (1 + .1 * v) + d * .7), y + (v - .6) * .13 * (.5 + u) + sin(b) * ry * (1 + d / r) + d * .8]; }, prof = v => Math.pow(sin(PI * Math.pow(v, .7)), .8), arc = (L, off, m, c, cut) => { // 手前と奥に分ける
        const us = seq(30, v => v); let run = []; const flush = () => { if (run.length > 1) L.band(run.map(v => pt(a + off + span * v, th * m * prof(v), v * 1.3)), run.map(v => pt(a + off + span * v, -th * m * prof(v), v * 1.3)), C[c], { cut, seed: i }); run = []; };
        for (const v of us) { const front = sin(a + off + span * v) < .04; if (front === (L === S1)) run.push(v); else flush(); } flush(); };
      for (const off of [0, PI * 1.05]) { arc(S0, off, .8, 3, .3 + P.erode * .25); arc(S1, off, 1.25, 3, 0); arc(S1, off, 1, 2, P.erode * .3); arc(S1, off, .62, 1, .12 + P.erode * .3); if (i % 2) arc(S1, off, .24, 0, .2); }
    }
    if (V !== 1 && V !== 3) for (let j = 0; j < twin; j++) for (let i = 0; i < 12; i++) { const ox = twin > 1 ? (j - .5) * .95 : 0, a = i / 12 * TAU - TAU * t, s = .075 + .06 * R(i, 9), k = .24 + .12 * R(i, 8); puff(dust, R, i + j * 30, ox + cos(a) * k * (1.2 + pw * .4), -.8 + sin(a) * .06, s, -sin(a) * .2, 0, 0, -TAU * t, 4); }
    for (let i = 0, m = 6 + P.dens * 18 | 0; i < m; i++) { const u = (R(i, 20) + t) % 1, a = -TAU * (t * 2 + R(i, 21)), r = (.25 + .6 * u) * pw * 1.15, y = V === 1 ? sin(a) * r * .42 : V === 3 ? (u - .5) * 1.3 : -.7 + u * 1.4; S1.spike(cos(a) * r, y + (V === 1 ? 0 : sin(a) * r * .24), cos(a) > 0 ? -.3 : .3, 0, .05 + .06 * R(i, 22), .013 * sin(PI * u), C[i % 2 ? 1 : 0], { m: .4 }); }
  });

  add('quake', { name: '地割れ', dur: 34, at: .05, seed: 19, pals: ['土煙', '業火', '青炎', '夕焼け煙', '闇', '墨'], mv: ['円に広がる', '一直線に走る', '岩が突き出す', 'ドーム波'], p: { glow: .2, line: .3, rough: .45 } }, (t, K, P, R, C, f, V) => {
    const by = -.5, k = 2.5 + P.snap * 6, pw = .55 + P.power * .7, e = out(t, k), G = K.sharp(), S = K.solid({ mode: 1 }), L = K.sharp(), ey = .28, dn = 1 - ss(.55, 1, t);
    const nc = V === 1 ? 2 : 6 + P.dens * 8 | 0; // ひび
    for (let j = 0; j < nc; j++) { const a = V === 1 ? 0 : (j + R(j, 1) * .7) / nc * TAU, len = (V === 1 ? 2 : .6 + .6 * R(j, 2)) * pw * e, x0 = V === 1 ? -1 : 0; const pts = seq(12, (u, i) => { const o = i ? (R(j * 20 + i, 3) - .5) * (V === 1 ? .22 : .2) : 0; return [x0 + cos(a) * len * u - sin(a) * o, by + (sin(a) * len * u + cos(a) * o) * ey]; }); G.rib(pts, u => .03 * (1 - u) * dn + .004, C[4]); G.rib(pts, u => .013 * (1 - u) * dn, C[1]); }
    for (let i = 0; i < 3; i++) { const q = cl(t * 1.5 - i * .14), r = out(q, 3) * (1.3 - i * .25) * pw; if (q > 0 && q < 1 && V !== 1) { G.ring(0, by, r, r * ey, 0, TAU, () => .1 * (1 - q) * r + .003, C[i ? 2 : 1], { cut: ss(.2, 1, q) * .95, seed: i }); if (V === 3) { L.ring(0, by, r, r * .95, 0, PI, () => .09 * (1 - q) * r, C[2], { cut: ss(.1, .9, q) * .9, seed: i + 5 }); L.ring(0, by, r, r * .95, 0, PI, () => .035 * (1 - q) * r, C[0], { cut: ss(.1, .9, q) * .9, seed: i + 5 }); } } }
    if (V === 2) { const F = K.sharp(); for (let i = 0, n = 7 + P.dens * 9 | 0; i < n; i++) { const u = (i + .5) / n * 2 - 1, d = Math.abs(u) * .22, q = cl((t - d) / .8), h = (.75 - Math.abs(u) * .42) * (.7 + .6 * R(i, 5)) * pw * out(q * 3, 3) * (1 - ss(.75, 1, t)), w = (.07 + .07 * R(i, 6)) * (.6 + P.grain * .8), x = u * .85, tip = [x + u * h * .55 + (R(i, 7) - .5) * .06, by + h]; if (h < .02) continue; const a = [x - w, by - .02], b = [x + w * .15, by - .05], c = [x + w, by - .01]; F.rib([a, tip], () => .012, C[4]); F.rib([c, tip], () => .012, C[4]); F.band([a, tip], [b, tip], C[1]); F.band([b, tip], [c, tip], C[3]); F.band([a, tip], [[mix(a[0], b[0], .35), a[1]], tip], C[0]); } }
    for (let i = 0, n = 10 + P.dens * 18 | 0; i < n; i++) { // 飛ぶ岩
      const x0 = V === 1 ? -1 + R(i, 10) * 2 * pw : 0, d = V === 1 ? (x0 + 1) / 2.6 : 0, q = cl((t - d) / (1 - d)); if (t < d || q >= 1) continue; const a = V === 1 ? PI * (.3 + .4 * R(i, 11)) : R(i, 11) * PI, v = (.7 + .75 * R(i, 12)) * pw, T = q * 1.5, y = by + sin(a) * v * T * 1.15 - T * T * .75; if (y < by - .1) continue; const r = (.018 + .05 * Math.pow(R(i, 13), 2)) * (.6 + P.grain * .9); S.add(x0 + cos(a) * v * T * .8, y, r * 1.2, r, R(i, 14) * 6 + q * 7, .5, 0, 0, R(i, 15)); }
    for (let i = 0, n = 12 + P.dens * 14 | 0; i < n; i++) { const s = i % 2 ? 1 : -1, u = i / n, d = V === 1 ? u * .45 : 0, q = cl((t - d) / (1 - d)); if (t < d) continue; const b = .35 + .3 * R(i, 23), x = V === 1 ? -1 + u * 2 * pw : s * (.2 + .85 * R(i, 20)) * pw * out(q, k); puff(S, R, i + 60, x, by + .03 + q * .12 + (V === 1 ? R(i, 21) * .2 * out(q, 3) : 0), (.06 + .06 * R(i, 22)) * out(q * 4, 2) * (1 + q * .8) * (.6 + P.grain * .8), .1, 0, ss(b, b + .35, q), -s * q * 2, 5); }
  });

  add('firework', { name: '花火', dur: 44, at: .24, seed: 23, solo: 0, pals: ['金雷', '業火', '桃魔力', '青炎', 'パステル', '若葉'], mv: ['菊', '柳', '二段咲き', 'ハート', '輪'], p: { glow: .75, line: 0, rough: .3 } }, (t, K, P, R, C, f, V) => {
    const L = K.sharp(), T0 = .22, pw = .5 + P.power * .5, cy = .18;
    if (t < T0) { const q = t / T0, y = u => mix(-1.05, cy, out(q, 1.8) - u * .22); L.rib(seq(8, u => [sin(y(u) * 9) * .012, y(u)]), u => .016 * (1 - u), C[1]); L.star(0, y(0), .045, 6, f, C[0], R, .4); return; }
    const q = (t - T0) / (1 - T0), burst = (cx, cy, r, n, q, s, c0) => {
      const k = 2.2 + P.snap * 3.5, g = V === 1 ? .75 : .2, tail = (V === 1 ? .5 : .26) * (.5 + P.grain), fade = 1 - ss(.45, 1, q);
      for (let i = 0; i < n; i++) {
        const a = i / n * TAU + (R(i, s) - .5) * .12, z = V === 4 && s < 50 ? .92 + .08 * R(i, s + 1) : V === 3 && s < 50 ? 1 : [1, .68, .36][i % 3] * (.9 + .15 * R(i, s + 1)); let dx = cos(a), dy = sin(a);
        if (V === 3 && s < 50) { const h = i / n * TAU; dx = Math.pow(sin(h), 3) * .95; dy = (13 * cos(h) - 5 * cos(2 * h) - 2 * cos(3 * h) - cos(4 * h)) / 17 + .05; }
        const pos = p => { p = cl(p); const o = out(p, k) * r * z; return [cx + dx * o, cy + dy * o - g * p * p * (.7 + .3 * z)]; }, c = [c0, 1, 2][i % 3];
        const pts = seq(7, u => pos(q - tail * (1 - u) * (.25 + q))); L.rib(pts, u => .013 * u * fade + .001, C[c === 0 ? 1 : c], { cut: ss(.35, 1, q) * (.5 + P.erode * .4), seed: i });
        const p = pts[7]; if (q < .82 && (q < .45 || (f + i) % 3)) L.star(p[0], p[1], .026 * (.4 + .8 * fade), 4, i, C[0], R, .35);
      }
      if (q < .16) { const z = 1 - q / .16; for (const [m, c] of nest.slice(1)) L.star(cx, cy, .36 * r * z * m, 12, 80 + f, C[c], R, .5); }
    };
    const n = 24 + P.dens * 42 | 0; burst(0, cy, .85 * pw, n, q, 1, 0);
    if (V === 2 && q > .3) for (let j = 0; j < 7; j++) { const a = j / 7 * TAU + .3, d = .3 + .06 * R(j, 70); if (q > d) burst(cos(a) * .62 * pw, cy + sin(a) * .62 * pw - .05, .3 * pw, 14, (q - d) / (1 - d), 60 + j * 3, 2); }
  });

  add('ice', { name: '氷結', dur: 40, at: .05, seed: 29, pals: ['氷', '青炎', '桃魔力', '若葉', '闇', '墨'], mv: ['地面から', '放射状', '一列に走る', '花が咲く'], p: { glow: .3, line: .3, rough: .3 } }, (t, K, P, R, C, f, V) => {
    const L = K.sharp(), n = 8 + P.dens * 12 | 0, pw = .55 + P.power * .6, brk = .68, rad = V === 1 || V === 3, by = rad ? 0 : -.6, order = [...Array(n).keys()].sort((a, b) => rad ? 0 : Math.abs(b - (n - 1) / 2) - Math.abs(a - (n - 1) / 2)).reverse();
    const gem = (x, y, a, h, w, i) => { // 面で塗り分けた六角の結晶
      const c = cos(a), s = sin(a), p = (u, v) => [x + c * h * u - s * w * v, y + s * h * u + c * w * v], A = [p(0, -.55), p(.72, -1), p(1, 0)], B = [p(0, -.1), p(.62, -.12), p(1, 0)], D = [p(0, .55), p(.72, 1), p(1, 0)];
      const lw = .006 + P.line * .02; L.rib(A, () => lw, C[4]); L.rib(D, () => lw, C[4]); const right = s * 1 + c * .3 > 0; L.band(A, B, C[right ? 3 : 1]); L.band(B, D, C[right ? 1 : 2]); L.band([p(.08, .12), p(.6, .2)], [p(.08, .28), p(.55, .42)], C[0]); if (i % 3 === 0) L.band([p(.35, -.5), p(.7, -.7)], [p(.35, -.62), p(.7, -.82)], C[1]);
    };
    if (!rad) { const r = out(t * 2, 3) * pw * 1.05; L.ring(0, by, r, r * .2, 0, TAU, () => r * (.9 - .9 * ss(.1, .5, t)) + .012, C[1], { cut: ss(.3, .9, t), seed: 1 }); }
    for (const i of order) {
      const u = n > 1 ? i / (n - 1) * 2 - 1 : 0, d = V === 2 ? (u + 1) * .17 : Math.abs(u) * (rad ? 0 : .1) + R(i, 1) * .05, q = cl((t - d) / .22); if (t < d || t > brk + .06 * R(i, 9)) continue;
      const pop = out(q, 2.5 + P.snap * 5) * (1 + .12 * sin(PI * cl(q * 1.4))), w = (.05 + .05 * R(i, 4)) * (.6 + P.grain * .9);
      if (V === 1) gem(0, 0, (i + R(i, 2) * .6) / n * TAU, (.5 + .5 * R(i, 3)) * pw * pop, w, i);
      else if (V === 3) { const layer = i % 2; gem(0, 0, i / n * TAU + layer * .1, (layer ? .55 : .9) * pw * pop, w * 1.5, i); }
      else gem(V === 2 ? u * .95 : u * .5, by, PI / 2 - (V === 2 ? .25 : u * .75) + (R(i, 2) - .5) * .3, (V === 2 ? .35 + .35 * R(i, 3) : (.95 - Math.abs(u) * .5) * (.75 + .4 * R(i, 3))) * pw * pop, w, i);
    }
    if (t > brk) { const q = (t - brk) / (1 - brk); for (let i = 0, m = 18 + P.dens * 30 | 0; i < m; i++) { const a = R(i, 20) * TAU, o = out(q, 2.5), x0 = (R(i, 21) - .5) * (rad ? .5 : 1.1), y0 = rad ? (R(i, 22) - .5) * .5 : by + R(i, 22) * .6, v = .2 + .55 * R(i, 23), x = x0 + cos(a) * v * o, y = y0 + sin(a) * v * o - q * q * .5, s = (.025 + .05 * R(i, 24)) * (1 - q), b = R(i, 25) * 6 + q * 5; L.band([[x + cos(b) * s, y + sin(b) * s], [x + cos(b + 2) * s, y + sin(b + 2) * s]], [[x + cos(b + 3.4) * s * .8, y + sin(b + 3.4) * s * .8], [x + cos(b + 2) * s, y + sin(b + 2) * s]], C[i % 4]); } if (q < .25) L.star(0, rad ? 0 : by + .3, .6 * pw * (1 - q * 4), 12, 90 + f, C[0], R, .35); }
    else for (let i = 0; i < 7; i++) { const g = (f * .13 + R(i, 30)) % 1; if (t > .25 && g < .4) { const s = .07 * sin(PI * g / .4), x = (R(i, 31) - .5) * 1.1, y = by + R(i, 32) * .8; for (let b = 0; b < 4; b++) L.spike(x, y, b * PI / 2, 0, s * (b % 2 ? 1 : 1.6), s * .16, C[0], { m: 0 }); } }
  });

  add('plasma', { name: '帯電', dur: 24, loop: true, seed: 31, pals: ['金雷', '青炎', '桃魔力', '業火', '毒', '闇'], mv: ['球', '体にまとう', '輪', '左右をつなぐ'], p: { glow: .75, line: 0, rough: .5 } }, (t, K, P, R, C, f, V) => {
    const L = K.sharp(), key = f >> 1, n = 4 + P.dens * 9 | 0, pw = .5 + P.power * .5, rx = (V === 1 ? .38 : .62) * pw * 1.2, ry = (V === 1 ? .95 : .62) * pw * 1.2, w = .012 + P.grain * .02;
    const strokes = []; for (let i = 0; i < n; i++) {
      const s = key * 41 + i * 7; if (R(i, s) < .22) continue; let A, B, bend = [0, 0]; const a = R(i, s + 1) * TAU, b = a + (.6 + 1.3 * R(i, s + 2)) * (V === 2 ? .7 : 1);
      if (V === 3) { A = [-.85, (R(i, s + 3) - .5) * .25]; B = [.85, (R(i, s + 4) - .5) * .25]; bend = [0, (R(i, s + 5) - .5) * .9]; } else { A = [cos(a) * rx, sin(a) * ry]; B = [cos(b) * rx, sin(b) * ry]; const k = V === 2 ? .3 : (R(i, s + 5) - .3) * .5; bend = [cos((a + b) / 2) * k * rx, sin((a + b) / 2) * k * ry]; }
      const m = V === 3 ? 22 : 13, jag = (.05 + P.rough * .13) * (V === 3 ? 1 : .8), pts = seq(m, (u, j) => { const z = 4 * u * (1 - u), e = j && j < m ? 1 : 0; return [mix(A[0], B[0], u) + bend[0] * z + (R(j, s + 6) - .5) * jag * e, mix(A[1], B[1], u) + bend[1] * z + (R(j, s + 9) - .5) * jag * e]; }); strokes.push([pts, .55 + .7 * R(i, s + 3)]);
      if (R(i, s + 8) > .45) { const o = pts[m >> 1], g = R(i, s + 10) * TAU; strokes.push([seq(5, (u, j) => [o[0] + cos(g) * .26 * u + (j ? (R(j, s + 11) - .5) * .07 : 0), o[1] + sin(g) * .26 * u + (j ? (R(j, s + 12) - .5) * .07 : 0)]), .4]); }
    }
    for (const [m, c] of [[2.7, 3], [1.7, 2], [1, 1], [.45, 0]]) for (const [p, k] of strokes) L.rib(p, u => w * m * k * (.35 + sin(PI * cl(u * .9 + .05)) * .8), C[c]);
    if (V === 0) for (const [m, c] of nest) L.star(0, 0, .16 * pw * m * (.85 + .3 * R(key, 60)), 11, 70 + key * 4, C[c], R, .68);
    if (V === 3) for (const s of [-1, 1]) for (const [m, c] of nest.slice(1)) L.star(s * .87, 0, .13 * pw * m * (.8 + .4 * R(key + s, 61)), 8, 70 + key * 4 + s, C[c], R, .5);
    for (let i = 0; i < 6 + P.dens * 10; i++) { const a = R(i, key * 3 + 200) * TAU, d = 1.02 + .3 * R(i, key * 3 + 201); L.spike(cos(a) * rx * d, sin(a) * ry * d, a, 0, .07, .011, C[i % 2], { m: .4 }); }
  });

  add('ink', { name: '飛沫', dur: 26, at: .03, seed: 37, free: 1, pals: ['血', '墨', '水', '毒', '闇', '珊瑚と青緑'], mv: ['一方向へ', 'べちゃっと付く', '弧を描く', '噴き出す'], p: { glow: 0, line: 0, rough: .35 } }, (t, K, P, R, C, f, V) => {
    const pw = .55 + P.power * .65, g = .6 + P.grain * .8, e = out(t, 2.5 + P.snap * 6), late = ss(.4, 1, t), F = K.fluid({ mode: 2, erode: V === 1 ? 0 : late * (.4 + P.erode * .6), th: .3 }), n = 7 + P.dens * 9 | 0, put = (x, y, r, a, st, w, l) => F.add(x, y, r * st, r / Math.sqrt(st), a, 0, w, l, 0);
    if (V === 1) { // 壁や床に付いて、垂れる
      put(0, 0, .3 * g * e, 0, 1, 1.5, 0); for (let i = 0; i < n * 2; i++) { const a = i / n / 2 * TAU + R(i, 1) * .3, L = (.3 + .6 * Math.pow(R(i, 2), 1.6)) * pw * e, w = .06 * g; for (let j = 0; j <= 9; j++) { const u = j / 9; put(cos(a) * L * u, sin(a) * L * u, w * (1.2 - u * .85) + (j === 9 ? w * .5 : 0), a, 1.5, .8, 0); } if (R(i, 3) > .35) put(cos(a) * L * (1.15 + .35 * R(i, 4)), sin(a) * L * (1.15 + .35 * R(i, 4)), .035 * g * R(i, 5) + .012, a, 1.6, 1.4, 0); }
      for (let i = 0; i < 5; i++) { const x = (R(i, 40) - .5) * .5 * pw, d = (.25 + .5 * R(i, 41)) * ss(.2, 1, t) * pw; for (let j = 0; j <= 12; j++) put(x, -.1 - d * j / 12, .032 * g * (j === 12 ? 1.5 : 1), PI / 2, 1.3, .8, 0); } return;
    }
    const x0 = V === 3 ? 0 : -.75, y0 = V === 3 ? -.6 : -.1, dir = V === 3 ? PI / 2 : V === 2 ? .95 : .12, sp = V === 3 ? .55 : V === 2 ? .3 : .75, G = V === 2 || V === 3 ? .95 : .3;
    for (let i = 0; i < n; i++) { const a = dir + ((i + .5) / n - .5) * sp + (R(i, 1) - .5) * .12, v = (.9 + .9 * R(i, 2)) * pw * (V ? 1.05 : 1.15), w = g * (.05 + .04 * R(i, 3)); for (let j = 0; j <= 16; j++) { const u = j / 16, tail = V === 3 ? 0 : ss(.15, .9, t) * .6, z = v * mix(tail, 1, u) * e, q = t * (.4 + .6 * u); put(x0 + cos(a) * z, y0 + sin(a) * z - G * q * q * (V ? 1.2 : 1), w * (.45 + .85 * Math.pow(u, 1.5)) * (1 - late * .55), a - q * .6 * G, 1.5, .8, t * .6); } }
    for (let i = 0, m = 16 + P.dens * 40 | 0; i < m; i++) { const a = dir + (R(i, 20) - .5) * sp * 1.7, v = (.6 + 1.5 * R(i, 21)) * pw * e, r = g * (.012 + .034 * Math.pow(R(i, 22), 2)) * (1 - late * .5); put(x0 + cos(a) * v, y0 + sin(a) * v - G * t * t * 1.2, r * 1.4, a - t * .5, 1 + 1.6 * (1 - t), 1.4, 0); }
  });

  add('dash', { name: 'ダッシュ煙', dur: 32, seed: 41, pals: ['土煙', '夕焼け煙', '墨', 'パステル', '水', '珊瑚と青緑'], mv: ['走り抜ける', '跳び上がる', '急ブレーキ', 'ぐるっと回る'], p: { glow: 0, rough: .28, line: .3 } }, (t, K, P, R, C, f, V) => {
    const S = K.solid({ mode: 1 }), L = K.sharp(), n = 14 + P.dens * 20 | 0, g = .6 + P.grain * .8, pw = .6 + P.power * .55, late = (.5 - P.erode) * .3;
    const path = u => V === 1 ? [0, -.75 + u * 1.5 * pw] : V === 2 ? [-1.05 + 1.35 * out(u, 2.4), -.5] : V === 3 ? [cos(u * TAU * .95 - 2.4) * .72 * pw, sin(u * TAU * .95 - 2.4) * .3 * pw - .15] : [-1.05 + 2.1 * u, -.5];
    for (let i = 0; i < n; i++) { const u = i / (n - 1), b = u * .42; if (t < b) continue; const q = cl((t - b) / (1 - b)), [x, y] = path(u), s = R(i, 1) - .5, big = V === 2 ? .7 + u * .8 : V === 1 ? 1.25 - u * .75 : .75 + .5 * R(i, 6), d = .32 + .3 * R(i, 3) + late;
      puff(S, R, i, x + (V === 1 ? s * .5 * out(q, 3) * (1.3 - u) : V === 2 ? .35 * u * out(q, 3) * pw : -.1 * out(q, 2)), y + (V === 1 ? 0 : (.05 + .32 * R(i, 4) * big) * out(q, 2.2)), g * (.075 + .06 * R(i, 5)) * big * out(q * 5, 2.4) * (1 + q * .5), R(i, 7) * .3, 0, ss(d, d + .4, q), (V === 1 ? s : 1) * q * 2.5, 5); }
    const h = cl(t / .42); if (h < 1) for (let i = 0; i < 8; i++) { const [x, y] = path(h), [x2, y2] = path(Math.max(0, h - .12)), a = Math.atan2(y2 - y, x2 - x), o = (R(i, 20) - .5) * .4; L.spike(x - sin(a) * o, y + .16 * (V !== 1) + cos(a) * o, a, .04, .3 + .5 * R(i, 21), .012, C[0], { m: .2 }); }
    for (let i = 0; i < 10 + P.dens * 12; i++) { const u = R(i, 30), b = u * .42, q = cl((t - b) / .5); if (t < b || q >= 1) continue; const [x, y] = path(u), v = .25 + .5 * R(i, 31), a = PI * (.25 + .6 * R(i, 32)); S.add(x + cos(a) * v * out(q, 2), y + sin(a) * v * out(q, 2) - q * q * .5, .022 * g * (1 - q * .6), .018 * g * (1 - q * .6), i + q * 5, .5, 0, 0, R(i, 33)); }
  });

  add('lines', { name: '集中線', dur: 12, loop: true, solo: 1, seed: 43, free: 1, pals: ['墨', '青炎', '業火', '金雷', '桃魔力'], mv: ['集中線', '流線', '外へ突き抜ける', 'まばらな流線', 'ギザギザ枠'], p: { glow: 0, line: 0 } }, (t, K, P, R, C, f, V) => {
    const L = K.sharp(), key = f >> 1, far = 2.4 / K.sc, n = 50 + P.dens * 130 | 0;
    if (V === 1 || V === 3) { const m = V === 3 ? n * .35 | 0 : n; for (let i = 0; i < m; i++) { const y = (R(i, 1) * 2 - 1) * 1.1 / K.sc, edge = V === 1 ? Math.pow(Math.abs(y * K.sc), .7) : 1, k = 1 + (R(i, 2) > .5), x = (((R(i, 3) + t * k) % 1) * 2 - 1) * far * 1.4, l = (.5 + 1.5 * R(i, 4)) * (.5 + P.power) * (.3 + edge); L.spike(x, y, 0, -l, l, (.006 + .022 * R(i, 5)) * (.4 + P.grain * 1.2) * edge, C[i % 5 === 0 ? 2 : i % 3 === 0 ? 1 : 0], { m: .75 }); } return; }
    if (V === 4) { for (const [m, c] of [[1, 2], [.86, 1], [.7, 0]]) { const N = 46; L.band(seq(N, (u, i) => [cos(u * TAU) * far, sin(u * TAU) * far]), seq(N, (u, i) => { const j = i % N, a = u * TAU, r = (j % 2 ? .62 + .3 * R(j, key + 5) * (.4 + P.power) : 1.25) / K.sc * .72 / m; return [cos(a) * r * 1.35, sin(a) * r]; }), C[c]); } return; }
    for (let i = 0; i < n; i++) { const a = (i + R(i, key + 1) * .95) / n * TAU, inn = (.42 + .4 * R(i, key + 30) + (1 - P.power) * .35) / K.sc * .75, w = (.012 + .05 * R(i, key + 60)) * (.4 + P.grain * 1.2), c = C[i % 6 === 0 ? 2 : i % 4 === 0 ? 1 : 0];
      if (V === 0) L.spike(cos(a) * far * 1.25, sin(a) * far, Math.atan2(-sin(a), -cos(a) * 1.25), 0, Math.hypot(cos(a) * 1.25, sin(a)) * far - inn, w * 1.5, c, { m: 0 });
      else { const ph = (t + R(i, 7)) % 1, r = .15 + Math.pow(ph, 1.8) * far, b = (i + .5 * R(i, 8)) / n * TAU; L.spike(0, 0, b, r, r + .15 + r * .7 * (.4 + P.power), w * .55 * (.15 + r * .6), c, { m: .6 }); } }
  });

  add('sparkle', { name: 'キラキラ', dur: 36, loop: true, solo: 1, seed: 47, pals: ['パステル', '金雷', '桃魔力', '青炎', '若葉', '氷'], mv: ['またたく', '舞い上がる', '渦を巻く', '降りそそぐ'], p: { glow: .7, line: 0 } }, (t, K, P, R, C, f, V) => {
    const L = K.sharp(), n = 14 + P.dens * 44 | 0, pw = .6 + P.power * .8;
    for (let i = 0; i < n; i++) {
      const c = 1 + (R(i, 1) > .6), ph = (t * c + R(i, 2)) % 1, big = Math.pow(R(i, 3), 3); let x = (R(i, 4) - .5) * 2 * pw, y = (R(i, 5) - .5) * 1.3 * pw;
      if (V === 1) { x = (R(i, 4) - .5) * 1.1 * pw + sin(ph * 6 + i) * .06; y = -.75 + ph * 1.5 * pw; } if (V === 3) { x += (ph - .5) * .25; y = .85 - ph * 1.6; } if (V === 2) { const a = ph * TAU * 1.0 + R(i, 6) * TAU, r = (.15 + .75 * R(i, 7)) * pw; x = cos(a) * r; y = sin(a) * r * .45 + (R(i, 5) - .5) * .5; }
      const s = (.035 + .17 * big) * (.4 + P.grain * 1.2) * Math.pow(sin(PI * ph), 1.5) * (f % 4 < 2 ? 1 : .82), k = i % 5;
      if (k === 4) { for (const [m, z] of [[1, 2], [.6, 0]]) L.star(x, y, s * .4 * m, 10, 0, C[z], () => .5, 1); continue; } // 丸い光
      for (const [m, z] of [[1.25, k === 3 ? 3 : 2], [.8, 1], [.42, 0]]) for (let b = 0; b < 4; b++) { L.spike(x, y, b * PI / 2, 0, s * (b % 2 ? 1.65 : 1) * (.55 + m * .45), s * .17 * m, C[z], { m: 0 }); if (big > .4) L.spike(x, y, b * PI / 2 + PI / 4, 0, s * .5 * m, s * .1 * m, C[z], { m: 0 }); }
      if (V && V < 3 && big > .15) L.rib(seq(5, u => { const p = cl(ph - (1 - u) * .07); if (V === 1) return [(R(i, 4) - .5) * 1.1 * pw + sin(p * 6 + i) * .06, -.75 + p * 1.5 * pw]; const a = p * TAU + R(i, 6) * TAU, r = (.15 + .75 * R(i, 7)) * pw; return [cos(a) * r, sin(a) * r * .45 + (R(i, 5) - .5) * .5]; }), u => .012 * u * sin(PI * ph), C[2]);
    }
  });

  add('magic', { name: '魔法陣', dur: 48, at: .72, seed: 53, pals: ['桃魔力', '青炎', '金雷', '業火', '毒', '闇'], mv: ['正面', '足元に出る', '三枚重ね', '立体に回る'], p: { glow: .8, line: 0 } }, (t, K, P, R, C, f, V) => {
    const L = K.sharp(), pw = .55 + P.power * .4, end = ss(.72, 1, t), w = .008 + P.grain * .012;
    const disk = (cx, cy, r, ky, spin, d, z) => {
      const q = cl((t - d) / (.38)), draw = out(q, 2 + P.snap * 3), grow = 1 + end * .5, cut = end * .95, a0 = spin * out(t, 1.6) * 3; if (q <= 0) return; r *= grow; const at = (a, k) => [cx + cos(a) * r * k, cy + sin(a) * r * k * ky], lw = (m, c, pts) => { L.rib(pts, () => w * m * 1.9, C[c === 0 ? 2 : 3], { cut, seed: m }); L.rib(pts, () => w * m, C[c], { cut, seed: m }); };
      const circ = (k, m, c, s) => lw(m, c, seq(70, u => at(a0 * s + u * TAU * draw, k)));
      circ(1, 1.7, 0, 1); circ(.92, .8, 1, -1); circ(.62, 1.1, 1, 1); if (P.dens > .3) circ(.3, 1, 0, -1);
      const N = [3, 4, 5, 6, 8][z + R(z, 1) * 5 | 0] || 6, sk = N > 4 ? 2 : 1; // 中の星形
      for (let s = 0; s < (N === 6 || N === 8 ? 2 : 1); s++) lw(1, s ? 1 : 0, seq(N * 8, u => { const x = u * draw * N * (N % 2 || sk === 1 ? 1 : .5), i = Math.floor(x), v = x - i, A = at(-a0 + (i * sk + s) / N * TAU + PI / 2, .92), B = at(-a0 + ((i + 1) * sk + s) / N * TAU + PI / 2, .92); return [mix(A[0], B[0], v), mix(A[1], B[1], v)]; }));
      if (q > .3) for (let i = 0, m = 12 + P.dens * 20 | 0; i < m; i++) { if (i / m > (q - .3) / .7) break; const a = a0 + i / m * TAU, k = R(i, 5) * 3 | 0, e = .13 / m * 12; lw(.8, 1, [at(a - e, .7), at(a, .85), at(a + e, k ? .7 : .8)]); if (k === 1) lw(.7, 1, [at(a - e, .78), at(a + e, .78)]); if (k === 2) lw(.7, 1, [at(a, .7), at(a, .85)]); } // 文字のような印
      for (let i = 0; i < N; i++) { const p = at(-a0 + i / N * TAU + PI / 2, .92), s = .055 * r * out(q * 2 - 1, 3); if (s > 0) for (const [m, c] of [[1.3, 2], [.8, 0]]) L.star(p[0], p[1], s * m * (1 - end), 8, 0, C[c], () => .5, 1); }
    };
    if (V === 1) disk(0, -.5, 1.0 * pw, .28, 1, 0, 0); else if (V === 2) for (let i = 0; i < 3; i++) disk(0, -.55 + i * .5, (.85 - i * .2) * pw, .26, i % 2 ? -1 : 1, i * .13, i); else if (V === 3) for (let i = 0; i < 2; i++) disk(0, 0, (.95 - i * .3) * pw, i ? .9 : Math.max(.12, Math.abs(cos(t * 5))), i ? -1 : 1, i * .12, i); else disk(0, 0, .95 * pw, 1, 1, 0, 0);
    if (V === 1 || V === 2) for (let i = 0, n = 12 + P.dens * 26 | 0; i < n; i++) { const u = (R(i, 40) + t * 1.8) % 1, a = R(i, 41) * TAU, r = (.3 + .65 * R(i, 42)) * pw, on = ss(.25, .5, t) * (1 - end); L.spike(cos(a) * r, -.52 + sin(a) * r * .27 + u * .9, PI / 2, 0, .22 * (1 - u), .011 * on * sin(PI * u), C[i % 3 ? 1 : 0], { m: .3 }); }
    if (t > .7) { const q = (t - .7) / .3, cy = V === 1 ? -.5 : 0; if (q < .5) for (const [m, c] of nest) L.star(0, cy, .7 * pw * m * (1 - q * 2) * out(q * 8 + .3, 2), 14, 80 + f, C[c], R, .35); for (let i = 0; i < 24; i++) { const a = i / 24 * TAU, o = out(q, 3), r = (.5 + .7 * R(i, 60)) * pw * o; L.spike(0, cy, a, r * .75, r, .02 * (1 - q), C[i % 2], { m: .6 }); } }
  });
}
