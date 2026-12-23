{
  const $t = (typeof FXI18N === 'object' && FXI18N.t) || ((s, ...v) => s.replace(/\{(\d)\}/g, (_, i) => v[i])); // 訳(i18n.js がなければ日本語のまま)
  const $ = id => document.getElementById(id), L = FXLib, KEY = 'koukanifx.v1';
  const LABEL = { size: '全体の大きさ', grain: '粒の大きさ', power: '勢い', dens: '密度', snap: '緩急', erode: 'ちぎれ', rough: '形の荒れ', line: '線の太さ', glow: '発光', angle: '角度', stretch: '縦長↔横長', twist: 'ねじれ', spin: '回転', lift: '沈む↔昇る' };
  const signed = k => L.SIGNED.includes(k), hex = c => /^#[0-9a-f]{6}$/i.test(c);
  const BGS = [['夜', '#1c1a2e', '#fff'], ['黒', '#000000', '#fff'], ['白', '#ffffff', '#171513'], ['空', '#6fb7e6', '#171513'], ['グリーンバック', '#00b140', '#171513']];
  const CHIP = ['芯', '明', '中', '暗', '線', '煙明', '煙中', '煙暗'];
  let fx = null; try { fx = FXCore.create(); } catch (e) { console.error(e); }
  if (!fx) { $('msg').textContent = $t('このブラウザではWebGL2が使えないため、FXを描けません。'); }

  const C = L.cut; let rc = L.preset('boom'), cels = [C.cel(rc)], cur = 0, onion = false, lay = false, mixed = false, /* lay: 重ねを使う。mixed: 別の種類も重ねる */ vars = [], undo = [], favs = [], bg = 0, playing = !matchMedia('(prefers-reduced-motion:reduce)').matches, frame = playing ? 0 : 8, clock = 0, last = 0, busy = false, dirty = true, shown = -1, wild = 1;
  const vtx = $('view').getContext('2d');

  // 外から来たレシピは型と範囲を整えてから使う
  const isTr = t => !!L.TYPES[t].tr; // 場面転換かどうか
  const clean = o => {
    if (o && Array.isArray(o.cels)) { // 重ね
      const nn = (v, a, b, f) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : f, cs = o.cels.slice(0, C.MAX).map(c => { const r = clean(c?.rc && !c.rc.cels ? c.rc : null); return r && C.cel(r, { at: Math.round(nn(c.at, 0, 160, 0)), x: nn(c.x, -2.5, 2.5, 0), y: nn(c.y, -1.5, 1.5, 0), s: nn(c.s, .1, 3, 1), n: Math.round(nn(c.n, 1, 8, 1)) }); }).filter(Boolean);
      if (!cs.length) return null; for (const c of cs) { c.rc.duo = cs[0].rc.duo && { ...cs[0].rc.duo }; c.rc.ink = cs[0].rc.ink; c.rc.fill = cs[0].rc.fill; } return { v: 3, type: 'cut', name: typeof o.name === 'string' ? o.name.slice(0, 24) : '', cels: cs };
    }
    if (!o || !Object.hasOwn(L.TYPES, o.type)) return null; const d = L.preset(o.type), n = (v, a, b, f) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : f;
    const r = { ...d, seed: Math.round(n(o.seed, 1, 99999, d.seed)), step: Math.round(n(o.step, 0, 3, 0)), dur: Math.round(n(o.dur, 8, 96, d.dur)), tones: Math.round(n(o.tones, 2, 4, 4)), impact: !!o.impact, mv: Math.round(n(o.mv, 0, L.TYPES[o.type].mv.length - 1, 0)), tm: Math.round(n(o.tm, 0, L.TM.length - 1, 0)), multi: Math.round(n(o.multi, 1, 4, 1)), ink: Math.round(n(o.ink, 1, 3, 2)), v: +o.v > 1 ? 2 : 1, mo: Array.isArray(o.mo) && o.mo.length === 3 ? L.motion.size(o.type).map((m, k) => Math.round(n(o.mo[k], 0, m - 1, 0))) : null, fill: o.fill !== false, duo: o.duo && hex(o.duo.fg) && hex(o.duo.bg) ? { fg: o.duo.fg, bg: o.duo.bg } : null };
    if (Object.hasOwn(L.PALS, o.palName)) r.palName = o.palName;
    if (Array.isArray(o.pal) && o.pal.length === 8 && o.pal.every(c => /^#[0-9a-f]{6}$/i.test(c))) r.pal = o.pal.slice();
    r.p = { ...d.p }; for (const k of L.KEYS) r.p[k] = n(o.p?.[k], signed(k) ? -1 : 0, 1, d.p[k]);
    if (isTr(r.type)) { r.mo ||= d.mo.slice(); r.v = 2; r.tm = 0; r.multi = 1; r.impact = false; } return r;
  };
  // 候補・お気に入り・書き出しで扱う「作品」は、レシピ1つ(rc)か、重ね({cels})のどちらか
  const celsOf = o => o.cels || [C.cel(o)], snap = () => { const c = cels[0]; return cels.length === 1 && !c.x && !c.y && c.s === 1 && c.n === 1 ? c.rc : { v: 3, type: 'cut', seed: c.rc.seed, dur: C.total(cels), cels }; };
  function put(o) { cels = structuredClone(celsOf(o)); cur = 0; rc = cels[0].rc; }
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { put(clean(s.rc) || rc); favs = (s.favs || []).map(clean).filter(Boolean); bg = BGS[s.bg] ? s.bg : 0; wild = [0, 1, 2].includes(s.wild) ? s.wild : 1; lay = !!s.lay; mixed = !!s.mixed; } } catch { }
  let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ rc: snap(), favs, bg, wild, lay, mixed })); } catch { } }, 300); };

  if ($('lang')) { $('lang').innerHTML = FXI18N.LANGS.map(([k, n]) => `<option value="${k}">${n}</option>`).join(''); $('lang').value = FXI18N.lang; $('lang').onchange = e => { try { localStorage.setItem(KEY, JSON.stringify({ rc: snap(), favs, bg, wild, lay, mixed })); } catch { } FXI18N.pick(e.target.value); }; } // 今の作品を保存してから切り替える
  $('types').innerHTML = Object.entries(L.TYPES).map(([k, t], i, all) => `${t.tr && !all[i - 1][1].tr ? `<span>${$t('場面転換')}</span>` : ''}<button data-t="${k}">${$t(t.name)}</button>`).join('');
  const slider = k => `<label class="sl">${$t(LABEL[k])}<input type="range" id="p-${k}" min="${signed(k) ? -100 : 0}" max="100"><output id="o-${k}"></output></label>`;
  $('sls').innerHTML = L.KEYS.filter(k => !signed(k)).map(slider).join(''); $('sls2').innerHTML = L.SIGNED.map(slider).join('');
  $('tm').innerHTML = L.TM.map((n, i) => `<option value="${i}">${$t(n)}</option>`).join('');
  const opts = o => Object.keys(o).map(k => `<option value="${k}">${$t(k)}</option>`).join('');
  $('pal').innerHTML = `<optgroup label="${$t('2色')}">${opts(L.DUOS)}<option value="@duo">${$t('2色を自分で決める')}</option></optgroup><optgroup label="${$t('多色')}">${opts(L.PALS)}<option value="">${$t('多色を自分で決める')}</option></optgroup>`;
  $('chips').innerHTML = CHIP.map((n, i) => `<label><input type="color" id="c-${i}" aria-label="${$t('{0}の色', $t(n))}">${$t(n)}</label>`).join('');
  $('bgs').innerHTML = BGS.map((b, i) => `<button data-b="${i}" aria-label="${$t('背景 {0}', $t(b[0]))}" title="${$t(b[0])}" style="background:${b[1]}"></button>`).join('');
  $('vars').innerHTML = Array.from({ length: 8 }, (_, i) => `<button data-i="${i}" aria-label="${$t('候補{0}を採用', i + 1)}"><canvas width="160" height="160"></canvas></button>`).join('');
  const vcs = [...$('vars').querySelectorAll('canvas')].map(c => c.getContext('2d'));

  let cov = null, scenes = true; // cov: 画面が全部隠れるコマの範囲。scenes: 仮の場面A・Bを敷くか
  const cutAt = r => { const c = L.cover(r); return c ? Math.ceil((c[0] + c[1]) / 2) : -1; };
  const trCel = cs => cs.find(c => isTr(c.rc.type)), cutOf = cs => { const c = trCel(cs); return c ? c.at + cutAt(c.rc) : -1; }, itemLoop = cs => cs.length === 1 && L.TYPES[cs[0].rc.type].loop, dur = () => C.total(cels);
  const sheet = () => {
    const s = $('seek'), n = dur(), t = trCel(cels), cv = t && L.cover(t.rc), k = Array.from({ length: n }, (_, f) => C.key(cels, f)); $('sheet').querySelectorAll('i').forEach(e => e.remove()); s.max = n - 1;
    s.insertAdjacentHTML('beforebegin', Array.from({ length: n }, (_, f) => `<i class="${k[f] !== k[f - 1] ? 'k' : 'h'}${f % 6 === 5 ? ' s' : ''}${cv && f >= t.at + cv[0] && f <= t.at + cv[1] ? ' cv' : ''}"></i>`).join(''));
  };
  const LET = 'ABCDEF';
  const rows = () => {
    const n = dur(), many = cels.length > 1; $('rows').hidden = !many; $('time').classList.toggle('many', many); if (!many) return;
    $('rows').innerHTML = cels.map((c, i) => { const w = C.len(c), ks = []; for (let f = 0; f < w; f++) if (!f || C.local(c, c.at + f) !== C.local(c, c.at + f - 1)) ks.push(`<b style="left:${(f + .5) / w * 100}%"></b>`); return `<div class="cel"><button class="nm" data-c="${i}" aria-pressed="${i === cur}">${LET[i]} ${$t(L.TYPES[c.rc.type].name)}</button><div class="trk"><div class="bar${i === cur ? ' on' : ''}" data-c="${i}" style="left:${c.at / n * 100}%;width:${Math.min(w, n - c.at) / n * 100}%">${ks.join('')}</div></div></div>`; }).reverse().join('');
  };
  const sync = () => {
    cels[cur].rc = rc; if (cels.length > 1) { lay = true; if (cels.some(c => c.rc.type !== rc.type)) mixed = true; } // 読み込みや「戻す」で重ねが来たら設定を合わせる
    $('lay').checked = lay; $('layF').hidden = $('stagb').hidden = !lay; $('layK').value = mixed ? '1' : '0'; $('view').style.cursor = lay && !isTr(rc.type) ? 'move' : 'default';
    if (cels.length > 1) for (const c of cels) if (c.rc !== rc) { c.rc.duo = rc.duo && { ...rc.duo }; c.rc.ink = rc.ink; c.rc.fill = rc.fill; } // 2色はカット全体で共通
    const ce = cels[cur]; $('c-x').value = Math.round(ce.x * 100); $('c-y').value = Math.round(ce.y * 100); $('c-s').value = Math.round(ce.s * 100); $('c-at').value = ce.at + 1; $('c-n').value = ce.n; for (const k of 'xys') $('co-' + k).textContent = $('c-' + k).value;
    const lone = cels.length < 2; $('c-at').closest('label').hidden = lone; $('c-n').closest('label').hidden = !L.TYPES[rc.type].loop; $('celBtns').hidden = lone; $('celAdd').disabled = $('celDup').disabled = cels.length >= C.MAX || (isTr(rc.type) && !mixed); $('stagb').disabled = isTr(rc.type) && !mixed; $('celUp').disabled = cur >= cels.length - 1; $('celDn').disabled = !cur; $('celNow').textContent = lone ? (mixed ? $t('セルを足すと、別の種類のFXを上に重ねます。') : isTr(rc.type) ? $t('場面転換どうしは重ねられません。') : $t('セルを足すと、動きの違う「{0}」を上に重ねます。', $t(L.TYPES[rc.type].name))) : $t(mixed ? 'いま編集中: {0}セル({1})。種類・ガチャ・設定は、このセルに効きます。' : 'いま編集中: {0}セル({1})。ガチャと設定はこのセルに、種類の変更は全部のセルに効きます。', LET[cur], $t(L.TYPES[rc.type].name)); if ($('sepF')) $('sepF').hidden = lone;
    for (const k of 'xys') $('c-' + k).disabled = isTr(rc.type); rows(); place();
    cov = L.cover(rc);
    for (const b of $('types').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.t === rc.type);
    for (const b of $('bgs').children) b.setAttribute('aria-pressed', +b.dataset.b === bg);
    const d = rc.duo; $('left').style.setProperty('--stage', d ? d.bg : BGS[bg][1]); $('left').style.setProperty('--son', d ? '#888888' : BGS[bg][2]);
    $('bgs').hidden = $('chips').hidden = $('tonesF').hidden = !!d; $('duo').hidden = !d; if (d) { $('fg').value = d.fg; $('paper').value = d.bg; $('ink').value = rc.ink; $('fill').checked = rc.fill; }
    const T = L.TYPES[rc.type]; if ($('mv').dataset.t !== rc.type) { $('mv').dataset.t = rc.type; $('mv').innerHTML = `<option value="mo">${$t('組み合わせる({0}通り)', L.motion.count(rc.type))}</option><optgroup label="${$t('定番')}">${T.mv.map((n, i) => `<option value="${i}">${$t(n)}</option>`).join('')}</optgroup>`; L.motion.names(rc.type).forEach((a, k) => { $('mo' + k).innerHTML = a.map((n, i) => `<option value="${i}">${$t(n)}</option>`).join(''); }); } $('mv').value = rc.mo ? 'mo' : rc.mv; $('moF').hidden = !rc.mo; if (rc.mo) rc.mo.forEach((v, k) => $('mo' + k).value = v); $('tm').value = rc.tm; $('tm').disabled = !!T.loop; $('multi').value = rc.multi; $('wild').value = wild; $('p-lift').disabled = !!T.loop;
    const tr = isTr(rc.type), show = (id, on) => { $(id).closest('label').hidden = !on; };
    for (const id of ['mv', 'tm', 'multi', 'impact']) show(id, !tr); if ($('fill')) show('fill', !tr); for (const k of L.KEYS) show('p-' + k, !tr || !['stretch', 'twist', 'spin', 'lift', 'erode'].includes(k));
    ['入り方', '抜け方', '覆う長さ'].forEach((n, k) => { $('mo' + k).previousSibling.textContent = $t(tr ? n : ['出方', '軌道', '結末'][k]); });
    $('trF').hidden = !tr; $('scn').checked = scenes; if (tr) $('trN').textContent = $t('{0}〜{1}コマ目は画面が全部隠れます。{2}コマ目で場面を切り替えてください(コマ番号は1から)。', cov[0] + 1, cov[1] + 1, cutAt(rc) + 1);
    for (const k of L.KEYS) { $('p-' + k).value = Math.round(rc.p[k] * 100); $('o-' + k).textContent = k === 'angle' ? Math.round(rc.p[k] * 180) + '°' : Math.round(rc.p[k] * 100); }
    $('step').value = rc.step; $('dur').value = rc.dur; $('tones').value = rc.tones; $('seed').value = rc.seed; $('impact').checked = rc.impact; $('impact').disabled = !!L.TYPES[rc.type].loop;
    $('pal').value = d ? Object.keys(L.DUOS).find(k => L.DUOS[k][0] === d.fg && L.DUOS[k][1] === d.bg) || '@duo' : L.PALS[rc.palName]?.every((c, i) => c === rc.pal[i]) ? rc.palName : ''; rc.pal.forEach((c, i) => $('c-' + i).value = c);
    $('rec').value = JSON.stringify(snap()); $('undo').disabled = !undo.length; sheet(); dirty = true; save();
  };
  const push = () => { undo.push({ cels: structuredClone(cels), cur, vars }); if (undo.length > 60) undo.shift(); };
  const spread = (amt, pal) => { const ms = L.motion.pick(rc.type, 8); vars = ms.map((m, i) => L.vary(rc, amt, pal, wild, m));
    if (amt < 1 && rc.mo) vars.forEach((v, i) => { v.mo = rc.mo.slice(); if (i > 2) v.mo[i % 3] = ms[i][i % 3]; }); // 近い案: 3枚は同じ動き、残りは1か所だけ変える
    vstamp = []; };
  // 種類の違う8案。2色で作業中なら、その2色のまま混ぜる
  const mixAll = () => { let ks = Object.keys(L.TYPES).filter(k => isTr(k) === isTr(rc.type)).sort(() => Math.random() - .5); if (ks.length < 8) ks = ks.concat(ks); vars = ks.slice(0, 8).map(k => L.vary({ ...L.preset(k), duo: rc.duo, ink: rc.ink, fill: rc.fill, step: rc.step }, 1, true, wild)); vstamp = []; };
  let vstamp = [], turn = 0;
  // 「同じ種類だけ」のとき、ほかのセルも編集中のセルと同じ種類にそろえる
  const unify = () => {
    if (mixed || cels.length < 2 || cels.every(c => c.rc.type === rc.type)) return;
    if (isTr(rc.type)) { cels = [C.cel(rc)]; cur = 0; return; }
    const ms = L.motion.pick(rc.type, cels.length); cels.forEach((c, i) => { if (c.rc.type !== rc.type) { c.rc = L.vary(rc, 1, false, wild, ms[i]); c.n = 1; } });
  };
  const stage = () => mixed ? C.plans(wild, rc) : C.sames(wild, rc);
  const go = n => { push(); if (n.cels) put(n); else rc = structuredClone(n); if (cels.length < 2) clock = 0; cels[cur].rc = rc; unify(); sync(); }; // 重ねているときのガチャや候補は、編集中のセルだけを入れ替える

  $('types').onclick = e => { const t = e.target.dataset.t; if (!t || t === rc.type) return; go({ ...L.preset(t), duo: rc.duo, ink: rc.ink, fill: rc.fill }); spread(1, true); };
  $('roll').onclick = () => { go(L.vary(rc, 1, true, wild)); spread(1, true); };
  $('mixb').onclick = () => { push(); mixAll(); sync(); };
  $('stagb').onclick = () => { vars = stage(); vstamp = []; const v = vars, n = vars[0]; go(n); vars = v; clock = 0; };
  $('wild').onchange = e => { wild = +e.target.value; if (vars[0]?.cels) vars = stage(); else spread(1, true); vstamp = []; sync(); };
  $('near').onclick = () => { push(); spread(.35, false); sync(); };
  $('vars').onclick = e => { const b = e.target.closest('button'); if (b) go(structuredClone(vars[b.dataset.i])); };
  $('undo').onclick = () => { const u = undo.pop(); if (u) { cels = u.cels; cur = u.cur; rc = cels[cur].rc; vars = u.vars; vstamp = []; sync(); } };
  $('reset').onclick = () => go(L.preset(rc.type));
  $('bgs').onclick = e => { if (e.target.dataset.b) { bg = +e.target.dataset.b; sync(); } };
  let held = null; // スライダーのひと続きの操作を「戻す」1回分にまとめる
  const edit = (el, fn) => { el.addEventListener('input', () => { if (held !== el) { push(); held = el; } fn(el); sync(); }); el.addEventListener('change', () => { held = null; }); };
  for (const k of L.KEYS) edit($('p-' + k), el => rc.p[k] = el.value / 100);
  CHIP.forEach((_, i) => edit($('c-' + i), el => rc.pal[i] = el.value));
  const num = (id, a, b) => $(id).addEventListener('change', e => { const v = Math.round(+e.target.value); if (Number.isFinite(v)) { push(); rc[id] = Math.min(b, Math.max(a, v)); } sync(); });
  num('dur', 8, 96); num('seed', 1, 99999); num('step', 0, 3); num('tones', 2, 4); num('tm', 0, 9);
  // ---- セルの操作 ----
  const place = () => { // 画面上の取っ手。中心=移動、角=大きさと角度
    const c = cels[cur], b = $('view').getBoundingClientRect(), s = $('stage').getBoundingClientRect(), h = b.height / 2, off = !lay || isTr(rc.type); $('grip').hidden = $('gline').hidden = $('gmove').hidden = off; if (off || !h) return;
    const cx = b.left - s.left + b.width / 2 + c.x * h, cy = b.top - s.top + h - c.y * h, r = .55 * c.s * h, a = -rc.p.angle * Math.PI - Math.PI / 4, set = (e, x, y) => { e.style.left = x + 'px'; e.style.top = y + 'px'; };
    set($('gmove'), cx, cy); set($('grip'), cx + Math.cos(a) * r, cy + Math.sin(a) * r); const g = $('gline').style; g.left = cx + 'px'; g.top = cy + 'px'; g.width = r + 'px'; g.transform = `rotate(${a}rad)`;
  };
  const drag = (el, fn, tap) => el.addEventListener('pointerdown', e => {
    const f = fn(e); if (!f || e.button) return; e.preventDefault(); let moved = false; const x0 = e.clientX, y0 = e.clientY;
    const mv = q => { if (!moved && Math.hypot(q.clientX - x0, q.clientY - y0) < 4) return; if (!moved) { push(); moved = true; } f(q, q.clientX - x0, q.clientY - y0); sync(); }, up = () => { removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); if (!moved) tap?.(e); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
  const lim = (v, a, b) => Math.min(b, Math.max(a, v)), snapTo = v => Math.abs(v) < .03 ? 0 : +v.toFixed(3);
  const shift = () => { if (!lay || isTr(rc.type)) return null; const c = cels[cur], h = $('view').getBoundingClientRect().height / 2, { x, y } = c; return (_, dx, dy) => { c.x = snapTo(lim(x + dx / h, -2.5, 2.5)); c.y = snapTo(lim(y - dy / h, -1.5, 1.5)); }; };
  drag($('view'), shift); drag($('gmove'), shift);
  drag($('grip'), () => { const c = cels[cur], b = $('view').getBoundingClientRect(), h = b.height / 2, cx = b.left + b.width / 2 + c.x * h, cy = b.top + h - c.y * h; return e => { const dx = e.clientX - cx, dy = e.clientY - cy; c.s = lim(+(Math.hypot(dx, dy) / h / .55).toFixed(2), .1, 3); let a = (-Math.atan2(dy, dx) - Math.PI / 4) / Math.PI; if (a > 1) a -= 2; if (a < -1) a += 2; rc.p.angle = Math.abs(a) < .02 ? 0 : +a.toFixed(3); }; });
  const pickCel = i => { if (i === cur) return; cur = i; rc = cels[i].rc; spread(.55, true); sync(); };
  $('rows').addEventListener('click', e => { const b = e.target.closest('.nm'); if (b) pickCel(+b.dataset.c); });
  drag($('rows'), e => { const b = e.target.closest('.bar'); if (!b) return null; const c = cels[+b.dataset.c], a = c.at, n = dur(), w = b.parentElement.clientWidth; pickCel(+b.dataset.c); return (_, dx) => { c.at = lim(Math.round(a + dx / w * n), 0, 160); }; });
  for (const [k, d] of [['x', 100], ['y', 100], ['s', 100]]) edit($('c-' + k), el => cels[cur][k] = el.value / d);
  for (const [k, a, b, o] of [['at', 1, 161, 1], ['n', 1, 8, 0]]) $('c-' + k).onchange = e => { const v = Math.round(+e.target.value); if (Number.isFinite(v)) { push(); cels[cur][k] = lim(v, a, b) - o; } sync(); };
  const cels2 = fn => () => { push(); fn(); rc = cels[cur].rc; sync(); };
  $('celAdd').onclick = cels2(() => { const at = Math.min(160, frame < dur() ? frame : 0), ks = Object.keys(L.TYPES).filter(k => !isTr(k) && !cels.some(c => c.rc.type === k)), used = cels.map(c => c.rc.mo + ''), m = L.motion.pick(rc.type, 8).find(m => !used.includes(m + '')) || null, r = mixed ? L.vary({ ...L.preset(ks[Math.random() * ks.length | 0]), duo: rc.duo, ink: rc.ink, fill: rc.fill }, 1, true, wild) : L.vary(rc, 1, false, wild, m); // 同じ種類なら色はそのまま、動きだけ変える
    cels.push(C.cel(r, { at })); cur = cels.length - 1; rc = r; spread(1, true); });
  $('celDup').onclick = cels2(() => { const c = structuredClone(cels[cur]); c.at = Math.min(160, c.at + 6); c.rc.seed = c.rc.seed % 99999 + 1; cels.splice(cur + 1, 0, c); cur++; });
  $('celDel').onclick = cels2(() => { cels.splice(cur, 1); cur = Math.max(0, cur - 1); if (cels.length < 2) cels[0].at = 0; });
  const swap = d => cels2(() => { const [c] = cels.splice(cur, 1); cels.splice(cur += d, 0, c); }); $('celUp').onclick = swap(1); $('celDn').onclick = swap(-1);
  $('lay').onchange = e => { push(); lay = e.target.checked; mixed = false; if (!lay) { cels = [C.cel(cels[cur].rc)]; cur = 0; rc = cels[0].rc; if (vars[0]?.cels) spread(1, true); clock = 0; } sync(); };
  $('layK').onchange = e => { push(); mixed = e.target.value === '1'; unify(); if (vars[0]?.cels) { vars = stage(); vstamp = []; } sync(); };
  $('onion').onchange = e => { onion = e.target.checked; dirty = true; }; num('multi', 1, 4); num('ink', 1, 3);
  $('mv').onchange = e => { push(); const v = e.target.value; if (v === 'mo') { rc.mo = L.motion.pick(rc.type, 1)[0]; rc.dur = Math.max(rc.dur, L.TYPES[rc.type].loop ? 36 : 30); } else { rc.mo = null; rc.mv = +v; } sync(); };
  [0, 1, 2].forEach(k => { $('mo' + k).onchange = e => { push(); rc.mo[k] = +e.target.value; clock = 0; sync(); }; });
  for (const id of ['mv', 'tm', 'multi']) $(id).addEventListener('change', () => { clock = 0; });
  const duoVars = () => { const f = v => v.cels ? { ...v, cels: v.cels.map(c => ({ ...c, rc: f(c.rc) })) } : { ...v, duo: rc.duo, ink: rc.ink }; vars = vars.map(f); vstamp = []; }; // 候補8枚にも同じ2色を当てる
  edit($('fg'), el => { rc.duo = { ...rc.duo, fg: el.value }; duoVars(); }); edit($('paper'), el => { rc.duo = { ...rc.duo, bg: el.value }; duoVars(); });
  $('flip').onclick = () => { push(); rc.duo = { fg: rc.duo.bg, bg: rc.duo.fg }; duoVars(); sync(); };
  $('fill').onchange = e => { push(); rc.fill = e.target.checked; sync(); };
  $('impact').onchange = e => { push(); rc.impact = e.target.checked; clock = 0; sync(); };
  $('pal').onchange = e => { const k = e.target.value, was = !!rc.duo; push(); if (L.DUOS[k]) rc.duo = { fg: L.DUOS[k][0], bg: L.DUOS[k][1] }; else if (k === '@duo') rc.duo ||= { fg: '#ffffff', bg: '#000000' }; else { rc.duo = null; if (L.PALS[k]) { rc.palName = k; rc.pal = L.PALS[k].slice(); } }
    if (rc.duo || was) duoVars(); sync(); };

  const drawFavs = () => {
    $('favs').replaceChildren(...favs.map((f, i) => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 136; const cs = celsOf(f), d = cs[0].rc.duo; if (d) b.style.background = d.bg; b.append(c); b.setAttribute('aria-label', $t('残した{0}{1}を開く', $t(f.cels ? '重ね' : L.TYPES[f.type].name), i + 1)); if (fx) C.paint(c.getContext('2d'), fx, cs, Math.round(C.total(cs) * (f.cels ? .45 : .3)), 136, 136); b.onclick = () => go(structuredClone(f)); return b; }));
  };
  $('keep').onclick = () => { favs.unshift(structuredClone(snap())); favs = favs.slice(0, 40); drawFavs(); save(); };
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText($('rec').value); $('copy').textContent = $t('コピーしました'); } catch { $('rec').select(); $('copy').textContent = document.execCommand('copy') ? $t('コピーしました') : $t('選択しました'); } setTimeout(() => $('copy').textContent = $t('コピー'), 1500); };
  $('load').onclick = () => { let r = null; try { r = clean(JSON.parse($('rec').value)); } catch { } if (r) { load(r); } else { $('load').textContent = $t('読み込めない文字列です'); setTimeout(() => $('load').textContent = $t('この文字列を読み込む'), 1800); } };

  const load = r => { if (!r.cels) { push(); put(r); vars = vars.slice(); clock = 0; sync(); } else go(r); spread(.35, false); };
  $('play').onclick = () => { playing = !playing; clock = frame / 24; dirty = true; };
  $('seek').oninput = e => { playing = false; frame = +e.target.value; };
  addEventListener('keydown', e => { if (e.target.matches('input,textarea,select,button') || e.ctrlKey || e.metaKey) return; if (e.code === 'Space') { e.preventDefault(); $('play').click(); } if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { playing = false; frame = (frame + (e.key === 'ArrowRight' ? 1 : dur() - 1)) % dur(); } });

  $('scn').onchange = e => { scenes = e.target.checked; dirty = true; };
  // 場面転換の確認用に敷く、仮の場面AとB
  const scene = (x, w, h, b) => { const [sky, sun, far, near, ink] = b ? ['#ffe9c7', '#ff8a5c', '#f2b48a', '#c96f5a', '#7a3040'] : ['#27406b', '#e9eef7', '#1d3157', '#13213d', '#9fb8e6'];
    x.fillStyle = sky; x.fillRect(0, 0, w, h); x.fillStyle = sun; x.beginPath(); x.arc(w * (b ? .24 : .78), h * .3, h * .13, 0, 7); x.fill();
    for (const [c, y, k, o] of [[far, .62, .16, 1], [near, .8, .1, 3]]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 24; i++) x.lineTo(w * i / 24, h * (y + k * Math.sin(i * .55 + o + (b ? 2 : 0)) * .6)); x.lineTo(w, h); x.fill(); }
    x.fillStyle = ink; x.font = `${h * .34}px "Dela Gothic One",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b ? 'B' : 'A', w / 2, h / 2); };
  const GAP = 8; // 1回終わるごとの空きコマ
  const ghost = document.createElement('canvas').getContext('2d');
  // 停止中に前(赤)と次(緑)の絵を透かす
  const skin = (f, w, h) => { const n = dur(), k = C.key(cels, f); let a = f - 1, b = f + 1; while (a >= 0 && C.key(cels, a) === k) a--; while (b < n && C.key(cels, b) === k) b++;
    for (const [g, c] of [[a, '#ff3b30'], [b, '#1fae5b']]) { if (g < 0 || g >= n) continue; ghost.canvas.width = w; ghost.canvas.height = h; C.paint(ghost, fx, cels, g, w, h); ghost.globalCompositeOperation = 'source-in'; ghost.fillStyle = c; ghost.fillRect(0, 0, w, h); ghost.globalCompositeOperation = 'source-over'; vtx.globalAlpha = .28; vtx.drawImage(ghost.canvas, 0, 0); vtx.globalAlpha = 1; } };
  const drawMain = f => { const i = $('view'), w = i.width, h = i.height; vtx.clearRect(0, 0, w, h); if (trCel(cels) && scenes) scene(vtx, w, h, f >= cutOf(cels)); else if (rc.duo) { vtx.fillStyle = rc.duo.bg; vtx.fillRect(0, 0, w, h); } if (f < dur()) { if (onion && !playing) skin(f, w, h); C.paint(vtx, fx, cels, f, w, h); } };
  const tick = now => {
    requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000); last = now; if (busy || !fx) return;
    if (playing) { clock += dt; const n = dur() + (itemLoop(cels) ? 0 : GAP); frame = Math.floor(clock * 24) % n; }
    const n = dur(); if (!playing && frame >= n) frame = n - 1; const sf = frame >= n ? 'end' : C.key(cels, frame) + (cutOf(cels) >= 0 && frame >= cutOf(cels) ? 'B' : '');
    if (dirty || sf !== shown) { drawMain(frame); shown = sf; dirty = false; }
    const c = Math.min(frame, n - 1), cells = $('sheet').children; if (cells[c] && !cells[c].classList.contains('on')) { $('sheet').querySelector('.on')?.classList.remove('on'); cells[c].classList.add('on'); }
    if (+$('seek').value !== c) $('seek').value = c; $('cnt').textContent = `${c + 1} / ${n}`; const lab = $t(playing ? '停止' : '再生'); if ($('play').textContent !== lab) $('play').textContent = lab;
    let quota = 3; // 1画面更新で描く候補は3枚まで(操作を重くしない)
    vars.forEach((_, j) => { const i = (j + turn) % 8, v = vars[i]; if (quota <= 0) return; const cs = celsOf(v), vd = C.total(cs), f0 = playing ? Math.floor(now / 1000 * 24 + i * 5) % (vd + (itemLoop(cs) ? 0 : GAP)) : Math.round(vd * (v.cels ? .42 : isTr(v.type) ? .16 : .28)), f = f0 >= vd ? 'end' : C.key(cs, f0); if (vstamp[i] === f) return; vstamp[i] = f; quota -= v.cels ? 1.5 : 1; const x = vcs[i], page = cs[0].rc.duo ? cs[0].rc.duo.bg : ''; if (x.canvas.style.background !== page) x.canvas.style.background = page; x.clearRect(0, 0, 160, 160); if (f0 < vd) C.paint(x, fx, cs, f0, 160, 160); }); turn = (turn + 3) % 8;
  };

  // ---- 書き出し ----
  const CRC = Uint32Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ n >>> 1 : n >>> 1; return n >>> 0; });
  const crc = (data, c = -1) => { for (let i = 0; i < data.length; i++) c = CRC[(c ^ data[i]) & 255] ^ c >>> 8; return c; };
  // PNGを自前で作る。canvas.toBlob は再生中や裏のタブで極端に遅くなるため
  const toPng = async x => {
    const { width: w, height: h } = x.canvas, d = x.getImageData(0, 0, w, h).data, n = w * 4, raw = new Uint8Array((n + 1) * h);
    for (let y = 0, o = 0, i = 0; y < h; y++) { raw[o++] = y ? 2 : 0; for (let k = 0; k < n; k++, i++) raw[o++] = y ? d[i] - d[i - n] : d[i]; }
    const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate'))).arrayBuffer());
    const chunk = (t, b) => { const u = new Uint8Array(b.length + 12), v = new DataView(u.buffer); v.setUint32(0, b.length); for (let i = 0; i < 4; i++) u[4 + i] = t.charCodeAt(i); u.set(b, 8); v.setUint32(b.length + 8, ~crc(u.subarray(4, b.length + 8)) >>> 0); return u; };
    const ih = new Uint8Array(13), v = new DataView(ih.buffer); v.setUint32(0, w); v.setUint32(4, h); ih[8] = 8; ih[9] = 6;
    return new Blob([new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', z), chunk('IEND', new Uint8Array(0))], { type: 'image/png' });
  };
  const zipBlob = files => { // 無圧縮ZIP(PNGは圧縮済みなので十分)
    const parts = [], dir = []; let off = 0, dl = 0;
    for (const [name, data] of files) {
      const nm = new TextEncoder().encode(name); const c = ~crc(data) >>> 0;
      const h = new DataView(new ArrayBuffer(30)); h.setUint32(0, 0x04034b50, true); h.setUint16(4, 20, true); h.setUint16(6, 0x800, true); h.setUint16(12, 0x5c21, true); h.setUint32(14, c, true); h.setUint32(18, data.length, true); h.setUint32(22, data.length, true); h.setUint16(26, nm.length, true);
      const d = new DataView(new ArrayBuffer(46)); d.setUint32(0, 0x02014b50, true); d.setUint16(4, 20, true); d.setUint16(6, 20, true); d.setUint16(8, 0x800, true); d.setUint16(14, 0x5c21, true); d.setUint32(16, c, true); d.setUint32(20, data.length, true); d.setUint32(24, data.length, true); d.setUint16(28, nm.length, true); d.setUint32(42, off, true);
      parts.push(h.buffer, nm, data); dir.push(d.buffer, nm); off += 30 + nm.length + data.length; dl += 46 + nm.length;
    }
    const e = new DataView(new ArrayBuffer(22)); e.setUint32(0, 0x06054b50, true); e.setUint16(8, files.length, true); e.setUint16(10, files.length, true); e.setUint32(12, dl, true); e.setUint32(16, off, true);
    return new Blob([...parts, ...dir, e.buffer], { type: 'application/zip' });
  };
  const jsx = (n, w, h, d, cut = -1, parts = [n]) => `// ${$t('After Effects: ファイル > スクリプト > スクリプトファイルを実行 で開く')}\n(function(){\n  var dir = File($.fileName).parent, names = ${JSON.stringify(parts)}, c = null, l = null;\n  app.beginUndoGroup("koukaniFX");\n  for (var i = 0; i < names.length; i++) { // ${$t('下のセルから順に重ねる')}\n    var f = new File(dir.fsName + "/png/" + names[i] + "_0000.png");\n    if (!f.exists) { alert("png folder not found"); app.endUndoGroup(); return; }\n    var io = new ImportOptions(f); io.sequence = true;\n    var it = app.project.importFile(io);\n    it.mainSource.conformFrameRate = 24;\n    it.mainSource.alphaMode = AlphaMode.STRAIGHT;\n    if (!c) c = app.project.items.addComp("${n}", ${w}, ${h}, 1, ${d} / 24, 24);\n    l = c.layers.add(it);\n  }\n  c.openInViewer();${cut < 0 ? '' : `\n  l.property("ADBE Marker").setValueAtTime(${cut} / 24, new MarkerValue("CUT")); // ${$t('ここで下の場面を切り替える')}`}\n  app.endUndoGroup();\n})();\n`;
  const why = () => $t('保存できませんでした。もう一度試してください。');
  const deliver = async (filename, blob) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  const exb = document.querySelectorAll('[data-ex]'), lock = v => { busy = v; exb.forEach(b => b.disabled = v); };
  const say = t => { $('st').textContent = t; };
  // 書き出し中は再生を止め、ボタンを押せなくする
  const job = fn => async () => {
    if (busy || !fx) return; lock(true);
    try { await fn(structuredClone(snap())); } catch (e) { console.error(e); say(e?.show || why(e?.code)); }
    dirty = true; lock(false);
  };
  const run = fn => job(async r => { const [n, b] = await fn(r); say($t('{0} MB。保存しています…', (b.size / 1048576).toFixed(1))); await deliver(n, b); say($t('{0} を保存しました。', n)); });
  // 全コマを1枚ずつ描いて put(番号, PNG) に渡す
  const frames = async (r, w, h, put, only = -1, note = '') => {
    const x = cvs(w, h).getContext('2d', { willReadFrequently: true }), cs = celsOf(r);
    for (let f = 0; f < r.dur; f++) { x.clearRect(0, 0, w, h); C.paint(x, fx, cs, f, w, h, { fill: only < 0 && cs[0].rc.fill && !trCel(cs), only }); await put(f, new Uint8Array(await (await toPng(x)).arrayBuffer())); say(note + $t('{0} / {1} コマを書き出し中', f + 1, r.dur)); }
  };
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  if ($('zip')) $('zip').onclick = run(async r => {
    const [w, h] = $('osz').value.split('x').map(Number), n = `fx_${r.type}_${r.seed}`, files = [], enc = new TextEncoder();
    const cs = celsOf(r), sep = cs.length > 1 && $('sep')?.checked, parts = sep ? cs.map((c, i) => `${n}_${LET[i]}`) : [n];
    for (let i = 0; i < parts.length; i++) await frames(r, w, h, (f, png) => files.push([`png/${parts[i]}_${String(f).padStart(4, '0')}.png`, png]), sep ? i : -1, sep ? $t('{0}セル ', LET[i]) : '');
    files.push(['import_to_AE.jsx', enc.encode('\ufeff' + jsx(n, w, h, r.dur, cutOf(cs), parts))], ['recipe.json', enc.encode(JSON.stringify(r, null, 1))]); return [n + '.zip', zipBlob(files)];
  });
  if ($('spr')) $('spr').onclick = run(async r => {
    const s = 256, cs = celsOf(r), keys = []; let k = null; for (let f = 0; f < r.dur; f++) { const q = C.key(cs, f); if (q !== k) keys.push(f); k = q; }
    const col = Math.ceil(Math.sqrt(keys.length)), row = Math.ceil(keys.length / col), c = cvs(col * s, row * s), x = c.getContext('2d'), one = cvs(s, s).getContext('2d'), n = `fx_${r.type}_${r.seed}_${col}x${row}`;
    keys.forEach((f, i) => { one.clearRect(0, 0, s, s); C.paint(one, fx, cs, f, s, s, { fill: cs[0].rc.fill && !trCel(cs) }); x.drawImage(one.canvas, i % col * s, (i / col | 0) * s); });
    const info = { image: n + '.png', fps: 24, totalFrames: r.dur, loop: !!itemLoop(cs), cell: [s, s], columns: col, rows: row, frames: keys.map((f, i) => ({ index: i, x: i % col * s, y: (i / col | 0) * s, start: f, hold: (keys[i + 1] ?? r.dur) - f })) }; // hold = その絵を何コマ見せるか
    return [n + '.zip', zipBlob([[n + '.png', new Uint8Array(await (await toPng(x)).arrayBuffer())], [n + '.json', new TextEncoder().encode(JSON.stringify(info, null, 1))]])];
  });

  const frameSize = () => { const [w, h] = $('osz').value.split('x').map(Number), v = $('view'); v.height = 720; v.width = Math.round(720 * w / h); $('stage').style.setProperty('--ar', w / h); dirty = true; };
  $('osz').onchange = frameSize;
  const fit = () => { if (innerWidth >= 1000) $('stage').style.setProperty('--vh', $('stage').clientHeight + 'px'); };
  spread(.55, true); frameSize(); sync(); drawFavs(); new ResizeObserver(() => { fit(); place(); }).observe($('stage')); new ResizeObserver(place).observe($('view')); requestAnimationFrame(tick);
  window.__fx = { zipBlob, jsx, job, say, frames, frameSize, ready: !!fx, get rc() { return rc; }, load(o) { const r = clean(o); if (r) load(r); return !!r; } };
}
