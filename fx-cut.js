// セルの重ね。1つの「セル」= レシピ + 出し始めのコマ・位置・大きさ・くり返し。下から順に重ねて1つの演出(カット)にする
(() => {
  const L = FXLib, { cl } = L.M, MAX = 6, LONG = 240, isLoop = c => !!L.TYPES[c.rc.type].loop;
  const cel = (rc, o) => ({ rc, at: 0, x: 0, y: 0, s: 1, n: 1, ...o });
  const len = c => c.rc.dur * (isLoop(c) ? c.n : 1), total = cs => Math.min(LONG, Math.max(...cs.map(c => c.at + len(c))));
  // カットの f コマ目に、セルの何コマ目の絵が見えるか。出ていなければ -1
  const local = (c, f) => { const g = f - c.at; return g < 0 || g >= len(c) ? -1 : c.rc.impact && !isLoop(c) ? g : L.hold(g % c.rc.dur, c.rc.step, c.rc.dur, isLoop(c)); };
  // くり返すFXは、重ねたときに急に出たり消えたりしないよう、出入りの4コマだけ大きさを変える
  const grow = (c, f, many) => many && isLoop(c) && c.rc.type !== 'lines' ? Math.min(1, .35 + ((f - c.at) >> 1) * .33, .35 + ((c.at + len(c) - 1 - f) >> 1) * .33) : 1;
  const key = (cs, f) => cs.map(c => { const k = local(c, f); return k < 0 ? '-' : k + ':' + grow(c, f, cs.length > 1).toFixed(2); }).join();
  // only: そのセルだけ描く。fill: 2色の背景も塗る
  const paint = (x, fx, cs, f, w, h, { fill = false, only = -1 } = {}) => {
    const duo = cs[0].rc.duo; if (fill && duo) { x.fillStyle = duo.bg; x.fillRect(0, 0, w, h); }
    cs.forEach((c, i) => { const k = only >= 0 && i !== only ? -1 : local(c, f); if (k < 0) return; const tr = L.TYPES[c.rc.type].tr; x.drawImage(fx.render(c.rc, k, { w, h, place: tr ? null : { x: c.x, y: c.y, s: c.s * grow(c, f, cs.length > 1) } }), 0, 0); });
  };

  // ---- 段取り: 「何が起きて、次に何が続くか」の型 ----
  // 1行 = [種類(複数ならどれか), 出し始め, 横, 縦, 大きさ, 役, 定番の型(なければ組み合わせ動作), 向き]。役: m=主役 s=煙や破片 k=閃光
  const PLANS = [
    ['溜めて大爆発', [['charge', 0, 0, 0, .8, 'm'], ['boom', 22, 0, -.1, 1.15, 'm', [0, 1, 2]], ['hit', 21, 0, 0, 1.25, 'k', [0, 3]], ['smoke', 40, 0, -.35, 1.05, 's', [0, 2, 3]]]],
    ['落雷と地割れ', [['quake', 5, 0, -.1, 1, 's'], ['bolt', 0, 0, .12, 1.05, 'm', [0]], ['hit', 4, 0, -.55, .8, 'k', [0, 1]], ['smoke', 14, 0, -.5, .85, 's', [0, 2]]]],
    ['二連斬りからとどめ', [['slash', 0, -.35, .1, .75, 'm', [0, 1], .1], ['slash', 9, .35, -.05, .8, 'm', [1, 3], -.2], ['slash', 22, 0, 0, 1.3, 'm', [0, 2, 4], .05], ['hit', 24, 0, 0, 1.1, 'k', [0, 1, 2]]]],
    ['連鎖して大きくなる', [['boom', 0, -.95, .15, .5, 'm', [2, 0]], ['boom', 8, .9, .25, .62, 'm', [2, 0]], ['boom', 18, 0, -.1, 1.15, 'm', [0, 1, 2]], ['hit', 17, 0, 0, 1.2, 'k', [0, 3]]]],
    ['魔法陣から放つ', [['magic', 0, 0, -.12, .95, 'm'], [['pillar', 'beam', 'ice', 'water'], 24, 0, -.05, 1, 'm'], ['hit', 23, 0, -.2, .9, 'k', [0, 3]], ['sparkle', 30, 0, .1, 1, 'k']]],
    ['踏み込んで斬る', [['dash', 0, -.75, -.4, .75, 's'], ['lines', 7, 0, 0, 1, 'k'], ['slash', 9, .25, 0, 1.15, 'm', [0, 2, 3]], [['ink', 'hit', 'water'], 13, .4, 0, .85, 'm']]],
    ['水柱が立つ', [['quake', 0, 0, -.2, .7, 's'], ['pillar', 7, 0, 0, 1, 'm'], ['water', 9, 0, -.4, 1, 'm', [0, 1]], ['ink', 14, 0, .1, .9, 'm']]],
    ['凍って砕ける', [['ice', 0, 0, -.1, 1, 'm'], ['hit', 27, 0, 0, 1, 'k', [0, 1, 3]], ['ink', 28, 0, 0, 1.1, 'm'], ['sparkle', 30, 0, .1, 1, 'k']]],
    ['連発の花火', [['firework', 0, -.8, .2, .6, 'm'], ['firework', 11, .75, .3, .7, 'k'], ['firework', 22, 0, .1, 1.1, 'm'], ['sparkle', 30, 0, 0, 1.1, 'k']]],
    ['竜巻が巻き上げる', [['dash', 0, .5, -.55, .8, 's'], ['tornado', 4, 0, 0, 1, 'm'], ['smoke', 10, -.2, -.5, .85, 's', [0, 3]], ['bolt', 18, .1, .1, .8, 'k', [0, 1]]]],
    ['帯電して放つ', [['plasma', 0, -.7, 0, .55, 'm'], ['beam', 18, .1, 0, 1, 'm', [0]], ['hit', 19, -.7, 0, .7, 'k', [0, 3]], ['boom', 34, .85, 0, .75, 'm', [2]]]],
    ['炎をまとって突く', [['fire', 0, -.35, 0, .7, 'm', [2, 4]], ['slash', 14, .1, 0, 1.2, 'm', [3, 0]], ['hit', 17, .5, 0, .9, 'k', [0, 2]], ['smoke', 22, .3, -.2, .85, 's', [2, 3]]]],
  ];
  // 色の組。主役・煙や破片・閃光で使い分け、全体を1つの色合いにまとめる
  const HUES = [['業火', '夕焼け煙', '業火'], ['業火', '土煙', '金雷'], ['青炎', '水', '青炎'], ['水', '水', '氷'], ['桃魔力', '桃魔力', 'パステル'], ['闇', '墨', '桃魔力'], ['金雷', '土煙', '金雷'], ['毒', '若葉', '金雷'], ['氷', 'パステル', '青炎'], ['血', '墨', '業火'], ['墨', '墨', '墨'], ['珊瑚と青緑', '珊瑚と青緑', '金雷']];
  const any = a => a[Math.random() * a.length | 0], tri = () => Math.random() + Math.random() - 1;
  const plan = (i, wild = 1, base = null) => {
    const [name, rows] = PLANS[i % PLANS.length], hue = any(HUES), flip = Math.random() < .5 ? -1 : 1, j = [.04, .1, .2][wild], pace = 1 + tri() * [.08, .18, .35][wild];
    const cels = rows.map(([types, at, x, y, s, role, mvs, ang]) => {
      const type = Array.isArray(types) ? any(types) : types, d = { ...L.preset(type), ...(base && { duo: base.duo, ink: base.ink, fill: base.fill, step: base.step }) }, r = L.vary(d, 1, false, Math.min(wild, 1)), pal = hue[{ m: 0, s: 1, k: 2 }[role]];
      r.p.size = d.p.size; if (type !== 'slash' && type !== 'hit') r.p.angle = d.p.angle; if (ang != null) r.p.angle = cl(ang * flip + tri() * .06, -1, 1);
      if (L.TYPES[type].loop) { r.mo = null; r.mv = Math.random() * L.TYPES[type].mv.length | 0; r.dur = L.TYPES[type].dur; } // くり返すFXは短い周期の定番だけ使う
      else if (mvs && Math.random() < [.9, .7, .45][wild]) { r.mo = null; r.mv = any(mvs); r.dur = L.TYPES[type].dur; }
      r.palName = pal; r.pal = L.PALS[pal].slice(); r.p.twist = r.p.stretch = r.p.lift = 0; if (type === 'beam' && flip < 0) r.p.angle = 1;
      return cel(r, { at: Math.max(0, Math.round(at * pace)), x: +(x * flip + (x ? tri() * j : 0)).toFixed(3), y: +(y + tri() * j * .5).toFixed(3), s: +(s * (1 + tri() * j)).toFixed(3), n: type === 'lines' || type === 'tornado' ? 2 : 1 });
    }).map((c, i) => [rows[i][5] === 's' ? 0 : 1, i, c]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map(a => a[2]); // 煙は主役の奥へ
    return { v: 3, type: 'cut', name, cels };
  };
  // 重複しない段取りを8つ
  const plans = (wild, base) => { const ks = PLANS.map((_, i) => i).sort(() => Math.random() - .5); return ks.slice(0, 8).map(i => plan(i, wild, base)); };
  // 同じ種類だけの段取り。1行 = [出し始め, 横, 縦, 大きさ]。動きはセルごとに必ず変える
  const SAME = [
    ['だんだん大きく', [[0, -.9, -.1, .45], [9, -.15, .15, .7], [19, .6, -.05, 1.1]]],
    ['左右から中央へ', [[0, -.95, .1, .6], [6, .95, .1, .6], [18, 0, -.05, 1.2]]],
    ['大きく出て余波', [[0, 0, 0, 1.2], [14, -.9, -.2, .5], [19, .9, .2, .55], [25, .1, .5, .45]]],
    ['斜めに駆け上がる', [[0, -1.05, -.5, .55], [7, -.4, -.15, .65], [14, .25, .2, .75], [21, .9, .5, .9]]],
    ['奥と手前', [[0, .45, .3, .5], [8, -.25, -.1, 1.15]]],
    ['三角に囲む', [[0, 0, .5, .6], [6, -.8, -.35, .6], [12, .8, -.35, .6], [22, 0, 0, 1.05]]],
    ['追いかける', [[0, -.7, 0, .8], [5, -.1, .05, .8], [10, .5, 0, .8]]],
    ['二段で決める', [[0, 0, 0, .7], [15, 0, 0, 1.35]]],
  ];
  const same = (i, base, wild = 1) => {
    const [name, rows] = SAME[i % SAME.length], T = L.TYPES[base.type], ms = L.motion.pick(base.type, rows.length), flip = Math.random() < .5 ? -1 : 1, j = [.04, .1, .2][wild], look = L.vary(base, 1, true, wild);
    const cels = rows.map(([at, x, y, s], k) => { const r = L.vary(base, 1, false, Math.min(wild, 1), ms[k]); r.p.size = T.p.size; r.palName = look.palName; r.pal = look.pal.slice(); r.p.twist = r.p.stretch = r.p.lift = 0; if (T.loop) r.dur = T.dur; // 色は1つにそろえる
      return cel(r, { at: Math.round(at * (T.loop ? 1.4 : 1)), x: +(x * flip + tri() * j).toFixed(3), y: +(y + tri() * j * .5).toFixed(3), s: +(s * (1 + tri() * j)).toFixed(3), n: T.loop ? 2 : 1 }); });
    return { v: 3, type: 'cut', name, cels };
  };
  const sames = (wild, base) => SAME.map((_, i) => i).sort(() => Math.random() - .5).map(i => same(i, base, wild));
  L.cut = { MAX, LONG, PLANS, SAME, same, sames, cel, len, total, local, key, paint, plan, plans };
})();
