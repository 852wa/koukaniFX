// 場面転換。画面全体を覆ってから抜ける。覆う形は fx-core.js の FS_WIPE が1画素ずつ計算する。
// 動きの組み立て = 入り方 × 抜け方 × 覆っている長さ
(() => {
  const { PI, TAU, sin, cos, cl, out, mix } = FXLib.M;
  const WAYS = ['横切る', '下から昇る', '上から流れ落ちる', '斜めに走る', '中心から広がる', '周りから閉じる', '左右から閉じる', '渦を巻く', 'まだらに埋まる', '互い違いの帯'];
  const HOLD = [['短く', .14], ['ふつう', .22], ['長く', .38]];
  // fx-core.js の fld() と同じ式。粒を置くために、その場所が何番目に覆われるか(0〜1)を求める
  const field = (k, x, y, asp, ang, ph) => {
    if (k < 4) { let [u, v] = [[1, 0], [0, 1], [0, -1], [.78, .62]][k]; const c = cos(ang), s = sin(ang);[u, v] = [u * c - v * s, u * s + v * c]; return .5 + .5 * (x * u + y * v) / (Math.abs(u) * asp + Math.abs(v)); }
    const r = Math.hypot(x, y) / Math.hypot(asp, 1), a = Math.atan2(y, x), fr = z => z - Math.floor(z);
    if (k === 4) return r; if (k === 5) return 1 - r; if (k === 6) return 1 - Math.abs(x) / asp;
    if (k === 7) return .45 * r + .55 * Math.abs(fr(a / TAU * 3 + r * 1.1 + ph) * 2 - 1);
    if (k === 8) return .5 + .5 * cl(.6 * sin(x * 3.1 + 1.3 * sin(y * 2.3) + ph * 6) + .6 * sin(y * 3.7 + 1.1 * sin(x * 1.9) + ph * 10), -1, 1);
    const s = .5 + .5 * x / asp; return Math.floor((y * .5 + .5) * 4.999) % 2 ? s : 1 - s;
  };
  // コマ打ちが粗くても「全部隠れる絵」と「何も残らない最後の絵」が必ず入るように、1枚の絵が続く長さ gap で調整する
  const gapOf = rc => (rc.step || 3) / (rc.dur - 1) + .001;
  const span = (h, gap) => { const w = Math.max(HOLD[h][1], gap); return [Math.max(.12, .42 - w / 2), Math.max(.12, .42 - w / 2) + w]; }; // 入りは速く、抜けはゆっくり
  const draw = look => (mo, t, K, P, R, C, f) => {
    const [i, o, h] = mo, [t1, t2] = span(h, K.gap), end = Math.max(t2 + .02, 1 - K.gap), amp = .05 + P.power * .15, M = amp + .3, k = 1 + P.snap * 1.4, ang = P.angle * PI, ph = R(1, 900);
    const go = x => mix(-M, 1 + M, x), a = go(out(t / t1, k)), b = go(out((t - t2) / (end - t2), 1 + P.snap * .8)), asp = K.asp;
    if (t <= 0 || t >= end) return;
    const wipe = (da, db) => K.wipe({ u: { uWay: [i, o], uA: a - da, uB: b + db, uAmp: amp, uF: mix(7.5, 2.8, P.grain), uBand: .35 + P.size * 1.3, uAng: ang, uPh: ph, uLook: look, uKey: f >> 1, uDens: P.dens } });
    if (look === 5) wipe(.26, .26); else wipe(0, 0); // 煙は下地を少し遅らせ、縁は丸い塊で作る
    // 雷は縁に沿って稲妻を走らせる
    if (look === 3) { const L = K.sharp(), key = f >> 1; for (let j = 0; j < 5 + P.dens * 7; j++) { let x = (R(j, 20 + key) * 2 - 1) * asp / K.sc, y = (R(j, 40 + key) * 2 - 1) / K.sc; const sa = field(i, x * K.sc, y * K.sc, asp, ang, ph), sb = field(o, x * K.sc, y * K.sc, asp, ang, ph); if (Math.abs(a - sa) > .14 && Math.abs(b - sb) > .14) continue; let d = R(j, 60 + key) * TAU; const p = [[x, y]]; for (let n = 0; n < 7; n++) { d += (R(j * 9 + n, 80 + key) - .5) * 1.9; x += cos(d) * .13; y += sin(d) * .13; p.push([x, y]); } for (const [m, c] of [[2.2, 2], [1.3, 1], [.6, 0]]) L.rib(p, u => .016 * m * (1 - u * .8), C[c]); } }
  };
  const P0 = { size: .5, grain: .5, power: .5, dens: .5, snap: .3, line: .25, rough: .35, glow: 0 };
  [['tfire', '炎で転換', ['業火', '青炎', '桃魔力', '毒', '闇'], { glow: .35 }], ['twater', '水で転換', ['水', '青炎', '毒', '珊瑚と青緑'], {}], ['tink', 'インクで転換', ['墨', '血', '桃魔力', '若葉', '珊瑚と青緑'], { line: 0 }], ['tbolt', '雷で転換', ['金雷', '青炎', '桃魔力', '業火'], { glow: .4, line: 0 }], ['tslash', '斬撃で転換', ['青炎', '桃魔力', '業火', '金雷', '墨'], { line: 0, snap: .6 }], ['tsmoke', '煙で転換', ['土煙', '夕焼け煙', '墨', 'パステル', '水'], { line: 0 }]].forEach(([k, name, pals, p], look) => {
    const d = draw(look); FXLib.add(k, { name, pals, tr: 1, solo: 1, step: 2, dur: 32, seed: 61 + look * 7, mo: [0, 0, 1], mv: ['場面転換'], p: { ...P0, ...p } }, (t, K, P, R, C, f) => d([0, 0, 1], t, K, P, R, C, f));
    FXLib.motion.reg(k, [WAYS, WAYS, HOLD.map(a => a[0])], d);
  });
  // 画面がすべて隠れるコマの範囲 [最初, 最後]。ここで場面を切り替える
  FXLib.gapOf = gapOf;
  FXLib.cover = rc => { const T = FXLib.TYPES[rc.type]; if (!T.tr) return null; const [t1, t2] = span((rc.mo || T.mo)[2], gapOf(rc)), r = []; for (let f = 0; f < rc.dur; f++) { const t = FXLib.hold(f, rc.step, rc.dur) / (rc.dur - 1); if (t >= t1 && t <= t2) r.push(f); } return r.length ? [r[0], r[r.length - 1]] : null; };
})();
