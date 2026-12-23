{
  const $ = id => document.getElementById(id), L = FXLib, KEY = 'koukanifx.v1';
  const LABEL = { size: '全体の大きさ', grain: '粒の大きさ', power: '勢い', dens: '密度', snap: '緩急', erode: 'ちぎれ', rough: '形の荒れ', line: '線の太さ', glow: '発光', angle: '角度', stretch: '縦長↔横長', twist: 'ねじれ', spin: '回転', lift: '沈む↔昇る' };
  const signed = k => L.SIGNED.includes(k), hex = c => /^#[0-9a-f]{6}$/i.test(c);
  const BGS = [['夜', '#1c1a2e', '#fff'], ['黒', '#000000', '#fff'], ['白', '#ffffff', '#171513'], ['空', '#6fb7e6', '#171513'], ['グリーンバック', '#00b140', '#171513']];
  const CHIP = ['芯', '明', '中', '暗', '線', '煙明', '煙中', '煙暗'];
  let fx = null; try { fx = FXCore.create(); } catch (e) { console.error(e); }
  if (!fx) { $('msg').textContent = 'このブラウザではWebGL2が使えないため、FXを描けません。'; }

  let rc = L.preset('boom'), vars = [], undo = [], favs = [], bg = 0, playing = !matchMedia('(prefers-reduced-motion:reduce)').matches, frame = playing ? 0 : 8, clock = 0, last = 0, busy = false, dirty = true, shown = -1, wild = 1;
  const vtx = $('view').getContext('2d');

  // 外から来たレシピは型と範囲を整えてから使う
  const isTr = t => !!L.TYPES[t].tr; // 場面転換かどうか
  const clean = o => {
    if (!o || !Object.hasOwn(L.TYPES, o.type)) return null; const d = L.preset(o.type), n = (v, a, b, f) => Number.isFinite(+v) ? Math.min(b, Math.max(a, +v)) : f;
    const r = { ...d, seed: Math.round(n(o.seed, 1, 99999, d.seed)), step: Math.round(n(o.step, 0, 3, 0)), dur: Math.round(n(o.dur, 8, 96, d.dur)), tones: Math.round(n(o.tones, 2, 4, 4)), impact: !!o.impact, mv: Math.round(n(o.mv, 0, L.TYPES[o.type].mv.length - 1, 0)), tm: Math.round(n(o.tm, 0, L.TM.length - 1, 0)), multi: Math.round(n(o.multi, 1, 4, 1)), ink: Math.round(n(o.ink, 1, 3, 2)), v: +o.v > 1 ? 2 : 1, mo: Array.isArray(o.mo) && o.mo.length === 3 ? L.motion.size(o.type).map((m, k) => Math.round(n(o.mo[k], 0, m - 1, 0))) : null, fill: o.fill !== false, duo: o.duo && hex(o.duo.fg) && hex(o.duo.bg) ? { fg: o.duo.fg, bg: o.duo.bg } : null };
    if (Object.hasOwn(L.PALS, o.palName)) r.palName = o.palName;
    if (Array.isArray(o.pal) && o.pal.length === 8 && o.pal.every(c => /^#[0-9a-f]{6}$/i.test(c))) r.pal = o.pal.slice();
    r.p = { ...d.p }; for (const k of L.KEYS) r.p[k] = n(o.p?.[k], signed(k) ? -1 : 0, 1, d.p[k]);
    if (isTr(r.type)) { r.mo ||= d.mo.slice(); r.v = 2; r.tm = 0; r.multi = 1; r.impact = false; } return r;
  };
  try { const s = JSON.parse(localStorage.getItem(KEY)); if (s) { rc = clean(s.rc) || rc; favs = (s.favs || []).map(clean).filter(Boolean); bg = BGS[s.bg] ? s.bg : 0; wild = [0, 1, 2].includes(s.wild) ? s.wild : 1; } } catch { }
  let saveT; const save = () => { clearTimeout(saveT); saveT = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify({ rc, favs, bg, wild })); } catch { } }, 300); };

  $('types').innerHTML = Object.entries(L.TYPES).map(([k, t], i, all) => `${t.tr && !all[i - 1][1].tr ? '<span>場面転換</span>' : ''}<button data-t="${k}">${t.name}</button>`).join('');
  const slider = k => `<label class="sl">${LABEL[k]}<input type="range" id="p-${k}" min="${signed(k) ? -100 : 0}" max="100"><output id="o-${k}"></output></label>`;
  $('sls').innerHTML = L.KEYS.filter(k => !signed(k)).map(slider).join(''); $('sls2').innerHTML = L.SIGNED.map(slider).join('');
  $('tm').innerHTML = L.TM.map((n, i) => `<option value="${i}">${n}</option>`).join('');
  const opts = o => Object.keys(o).map(k => `<option>${k}</option>`).join('');
  $('pal').innerHTML = `<optgroup label="2色">${opts(L.DUOS)}<option value="@duo">2色を自分で決める</option></optgroup><optgroup label="多色">${opts(L.PALS)}<option value="">多色を自分で決める</option></optgroup>`;
  $('chips').innerHTML = CHIP.map((n, i) => `<label><input type="color" id="c-${i}" aria-label="${n}の色">${n}</label>`).join('');
  $('bgs').innerHTML = BGS.map((b, i) => `<button data-b="${i}" aria-label="背景 ${b[0]}" title="${b[0]}" style="background:${b[1]}"></button>`).join('');
  $('vars').innerHTML = Array.from({ length: 8 }, (_, i) => `<button data-i="${i}" aria-label="候補${i + 1}を採用"><canvas width="160" height="160"></canvas></button>`).join('');
  const vcs = [...$('vars').querySelectorAll('canvas')].map(c => c.getContext('2d'));

  let cov = null, scenes = true; // cov: 画面が全部隠れるコマの範囲。scenes: 仮の場面A・Bを敷くか
  const cutAt = r => { const c = L.cover(r); return c ? Math.ceil((c[0] + c[1]) / 2) : -1; };
  const sheet = () => {
    const s = $('seek'), loop = L.TYPES[rc.type].loop; $('sheet').querySelectorAll('i').forEach(e => e.remove()); s.max = rc.dur - 1;
    s.insertAdjacentHTML('beforebegin', Array.from({ length: rc.dur }, (_, f) => `<i class="${L.hold(f, rc.step, rc.dur, loop) === f ? 'k' : 'h'}${f % 6 === 5 ? ' s' : ''}${cov && f >= cov[0] && f <= cov[1] ? ' cv' : ''}"></i>`).join(''));
  };
  const sync = () => {
    cov = L.cover(rc);
    for (const b of $('types').querySelectorAll('button')) b.setAttribute('aria-pressed', b.dataset.t === rc.type);
    for (const b of $('bgs').children) b.setAttribute('aria-pressed', +b.dataset.b === bg);
    const d = rc.duo; $('left').style.setProperty('--stage', d ? d.bg : BGS[bg][1]); $('left').style.setProperty('--son', d ? '#888888' : BGS[bg][2]);
    $('bgs').hidden = $('chips').hidden = $('tonesF').hidden = !!d; $('duo').hidden = !d; if (d) { $('fg').value = d.fg; $('paper').value = d.bg; $('ink').value = rc.ink; $('fill').checked = rc.fill; }
    const T = L.TYPES[rc.type]; if ($('mv').dataset.t !== rc.type) { $('mv').dataset.t = rc.type; $('mv').innerHTML = `<option value="mo">組み合わせる(${L.motion.count(rc.type)}通り)</option><optgroup label="定番">${T.mv.map((n, i) => `<option value="${i}">${n}</option>`).join('')}</optgroup>`; L.motion.names(rc.type).forEach((a, k) => { $('mo' + k).innerHTML = a.map((n, i) => `<option value="${i}">${n}</option>`).join(''); }); } $('mv').value = rc.mo ? 'mo' : rc.mv; $('moF').hidden = !rc.mo; if (rc.mo) rc.mo.forEach((v, k) => $('mo' + k).value = v); $('tm').value = rc.tm; $('tm').disabled = !!T.loop; $('multi').value = rc.multi; $('wild').value = wild; $('p-lift').disabled = !!T.loop;
    const tr = isTr(rc.type), show = (id, on) => { $(id).closest('label').hidden = !on; };
    for (const id of ['mv', 'tm', 'multi', 'impact']) show(id, !tr); if ($('fill')) show('fill', !tr); for (const k of L.KEYS) show('p-' + k, !tr || !['stretch', 'twist', 'spin', 'lift', 'erode'].includes(k));
    ['入り方', '抜け方', '覆う長さ'].forEach((n, k) => { $('mo' + k).previousSibling.textContent = tr ? n : ['出方', '軌道', '結末'][k]; });
    $('trF').hidden = !tr; $('scn').checked = scenes; if (tr) $('trN').textContent = `${cov[0] + 1}〜${cov[1] + 1}コマ目は画面が全部隠れます。${cutAt(rc) + 1}コマ目で場面を切り替えてください(コマ番号は1から)。`;
    for (const k of L.KEYS) { $('p-' + k).value = Math.round(rc.p[k] * 100); $('o-' + k).textContent = k === 'angle' ? Math.round(rc.p[k] * 180) + '°' : Math.round(rc.p[k] * 100); }
    $('step').value = rc.step; $('dur').value = rc.dur; $('tones').value = rc.tones; $('seed').value = rc.seed; $('impact').checked = rc.impact; $('impact').disabled = !!L.TYPES[rc.type].loop;
    $('pal').value = d ? Object.keys(L.DUOS).find(k => L.DUOS[k][0] === d.fg && L.DUOS[k][1] === d.bg) || '@duo' : L.PALS[rc.palName]?.every((c, i) => c === rc.pal[i]) ? rc.palName : ''; rc.pal.forEach((c, i) => $('c-' + i).value = c);
    $('rec').value = JSON.stringify(rc); $('undo').disabled = !undo.length; sheet(); dirty = true; save();
  };
  const push = () => { undo.push({ rc: structuredClone(rc), vars }); if (undo.length > 60) undo.shift(); };
  const spread = (amt, pal) => { const ms = L.motion.pick(rc.type, 8); vars = ms.map((m, i) => L.vary(rc, amt, pal, wild, m));
    if (amt < 1 && rc.mo) vars.forEach((v, i) => { v.mo = rc.mo.slice(); if (i > 2) v.mo[i % 3] = ms[i][i % 3]; }); // 近い案: 3枚は同じ動き、残りは1か所だけ変える
    vstamp = []; };
  // 種類の違う8案。2色で作業中なら、その2色のまま混ぜる
  const mixAll = () => { let ks = Object.keys(L.TYPES).filter(k => isTr(k) === isTr(rc.type)).sort(() => Math.random() - .5); if (ks.length < 8) ks = ks.concat(ks); vars = ks.slice(0, 8).map(k => L.vary({ ...L.preset(k), duo: rc.duo, ink: rc.ink, fill: rc.fill, step: rc.step }, 1, true, wild)); vstamp = []; };
  let vstamp = [], turn = 0;
  const go = n => { push(); rc = n; clock = 0; sync(); };

  $('types').onclick = e => { const t = e.target.dataset.t; if (!t || t === rc.type) return; go({ ...L.preset(t), duo: rc.duo, ink: rc.ink, fill: rc.fill }); spread(1, true); };
  $('roll').onclick = () => { go(L.vary(rc, 1, true, wild)); spread(1, true); };
  $('mixb').onclick = () => { push(); mixAll(); sync(); };
  $('wild').onchange = e => { wild = +e.target.value; spread(1, true); sync(); };
  $('near').onclick = () => { push(); spread(.35, false); sync(); };
  $('vars').onclick = e => { const b = e.target.closest('button'); if (b) go(structuredClone(vars[b.dataset.i])); };
  $('undo').onclick = () => { const u = undo.pop(); if (u) { rc = u.rc; vars = u.vars; vstamp = []; sync(); } };
  $('reset').onclick = () => go(L.preset(rc.type));
  $('bgs').onclick = e => { if (e.target.dataset.b) { bg = +e.target.dataset.b; sync(); } };
  let held = null; // スライダーのひと続きの操作を「戻す」1回分にまとめる
  const edit = (el, fn) => { el.addEventListener('input', () => { if (held !== el) { push(); held = el; } fn(el); sync(); }); el.addEventListener('change', () => { held = null; }); };
  for (const k of L.KEYS) edit($('p-' + k), el => rc.p[k] = el.value / 100);
  CHIP.forEach((_, i) => edit($('c-' + i), el => rc.pal[i] = el.value));
  const num = (id, a, b) => $(id).addEventListener('change', e => { const v = Math.round(+e.target.value); if (Number.isFinite(v)) { push(); rc[id] = Math.min(b, Math.max(a, v)); } sync(); });
  num('dur', 8, 96); num('seed', 1, 99999); num('step', 0, 3); num('tones', 2, 4); num('tm', 0, 9); num('multi', 1, 4); num('ink', 1, 3);
  $('mv').onchange = e => { push(); const v = e.target.value; if (v === 'mo') { rc.mo = L.motion.pick(rc.type, 1)[0]; rc.dur = Math.max(rc.dur, L.TYPES[rc.type].loop ? 36 : 30); } else { rc.mo = null; rc.mv = +v; } sync(); };
  [0, 1, 2].forEach(k => { $('mo' + k).onchange = e => { push(); rc.mo[k] = +e.target.value; clock = 0; sync(); }; });
  for (const id of ['mv', 'tm', 'multi']) $(id).addEventListener('change', () => { clock = 0; });
  const duoVars = () => { vars = vars.map(v => ({ ...v, duo: rc.duo, ink: rc.ink })); vstamp = []; }; // 候補8枚にも同じ2色を当てる
  edit($('fg'), el => { rc.duo = { ...rc.duo, fg: el.value }; duoVars(); }); edit($('paper'), el => { rc.duo = { ...rc.duo, bg: el.value }; duoVars(); });
  $('flip').onclick = () => { push(); rc.duo = { fg: rc.duo.bg, bg: rc.duo.fg }; duoVars(); sync(); };
  $('fill').onchange = e => { push(); rc.fill = e.target.checked; sync(); };
  $('impact').onchange = e => { push(); rc.impact = e.target.checked; clock = 0; sync(); };
  $('pal').onchange = e => { const k = e.target.value, was = !!rc.duo; push(); if (L.DUOS[k]) rc.duo = { fg: L.DUOS[k][0], bg: L.DUOS[k][1] }; else if (k === '@duo') rc.duo ||= { fg: '#ffffff', bg: '#000000' }; else { rc.duo = null; if (L.PALS[k]) { rc.palName = k; rc.pal = L.PALS[k].slice(); } }
    if (rc.duo || was) duoVars(); sync(); };

  const drawFavs = () => {
    $('favs').replaceChildren(...favs.map((f, i) => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 136; if (f.duo) b.style.background = f.duo.bg; b.append(c); b.setAttribute('aria-label', `残した${L.TYPES[f.type].name}${i + 1}を開く`); if (fx) c.getContext('2d').drawImage(fx.render(f, Math.round(f.dur * .3), { w: 136, h: 136 }), 0, 0); b.onclick = () => go(structuredClone(f)); return b; }));
  };
  $('keep').onclick = () => { favs.unshift(structuredClone(rc)); favs = favs.slice(0, 40); drawFavs(); save(); };
  $('copy').onclick = async () => { try { await navigator.clipboard.writeText($('rec').value); $('copy').textContent = 'コピーしました'; } catch { $('rec').select(); $('copy').textContent = document.execCommand('copy') ? 'コピーしました' : '選択しました'; } setTimeout(() => $('copy').textContent = 'コピー', 1500); };
  $('load').onclick = () => { let r = null; try { r = clean(JSON.parse($('rec').value)); } catch { } if (r) { go(r); spread(.35, false); } else { $('load').textContent = '読み込めない文字列です'; setTimeout(() => $('load').textContent = 'この文字列を読み込む', 1800); } };

  $('play').onclick = () => { playing = !playing; clock = frame / 24; };
  $('seek').oninput = e => { playing = false; frame = +e.target.value; };
  addEventListener('keydown', e => { if (e.target.matches('input,textarea,select,button') || e.ctrlKey || e.metaKey) return; if (e.code === 'Space') { e.preventDefault(); $('play').click(); } if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { playing = false; frame = (frame + (e.key === 'ArrowRight' ? 1 : rc.dur - 1)) % rc.dur; } });

  $('scn').onchange = e => { scenes = e.target.checked; dirty = true; };
  // 場面転換の確認用に敷く、仮の場面AとB
  const scene = (x, w, h, b) => { const [sky, sun, far, near, ink] = b ? ['#ffe9c7', '#ff8a5c', '#f2b48a', '#c96f5a', '#7a3040'] : ['#27406b', '#e9eef7', '#1d3157', '#13213d', '#9fb8e6'];
    x.fillStyle = sky; x.fillRect(0, 0, w, h); x.fillStyle = sun; x.beginPath(); x.arc(w * (b ? .24 : .78), h * .3, h * .13, 0, 7); x.fill();
    for (const [c, y, k, o] of [[far, .62, .16, 1], [near, .8, .1, 3]]) { x.fillStyle = c; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 24; i++) x.lineTo(w * i / 24, h * (y + k * Math.sin(i * .55 + o + (b ? 2 : 0)) * .6)); x.lineTo(w, h); x.fill(); }
    x.fillStyle = ink; x.font = `${h * .34}px "Dela Gothic One",sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(b ? 'B' : 'A', w / 2, h / 2); };
  const GAP = 8; // 1回終わるごとの空きコマ
  const drawMain = f => { const i = $('view'), w = i.width, h = i.height; vtx.clearRect(0, 0, w, h); if (isTr(rc.type) && scenes) scene(vtx, w, h, f >= cutAt(rc)); else if (rc.duo) { vtx.fillStyle = rc.duo.bg; vtx.fillRect(0, 0, w, h); } if (f < rc.dur) vtx.drawImage(fx.render(rc, f, { w, h }), 0, 0); };
  const tick = now => {
    requestAnimationFrame(tick); const dt = Math.min(.1, (now - last) / 1000); last = now; if (busy || !fx) return;
    if (playing) { clock += dt; const n = rc.dur + (L.TYPES[rc.type].loop ? 0 : GAP); frame = Math.floor(clock * 24) % n; }
    const loop = L.TYPES[rc.type].loop, sf = frame >= rc.dur ? 999 : rc.impact ? frame : L.hold(frame, rc.step, rc.dur, loop);
    if (dirty || sf !== shown) { drawMain(sf); shown = sf; dirty = false; }
    const c = Math.min(frame, rc.dur - 1), cells = $('sheet').children; if (cells[c] && !cells[c].classList.contains('on')) { $('sheet').querySelector('.on')?.classList.remove('on'); cells[c].classList.add('on'); }
    if (+$('seek').value !== c) $('seek').value = c; $('cnt').textContent = `${c + 1} / ${rc.dur}`; const lab = playing ? '停止' : '再生'; if ($('play').textContent !== lab) $('play').textContent = lab;
    let quota = 3; // 1画面更新で描く候補は3枚まで(操作を重くしない)
    vars.forEach((_, j) => { const i = (j + turn) % 8, v = vars[i]; if (!quota) return; const lp = L.TYPES[v.type].loop, f0 = playing ? Math.floor(now / 1000 * 24 + i * 5) % (v.dur + (lp ? 0 : GAP)) : Math.round(v.dur * (isTr(v.type) ? .16 : .28)), f = f0 >= v.dur ? 999 : L.hold(f0, v.step, v.dur, lp); if (vstamp[i] === f) return; vstamp[i] = f; quota--; const x = vcs[i], page = v.duo ? v.duo.bg : ''; if (x.canvas.style.background !== page) x.canvas.style.background = page; x.clearRect(0, 0, 160, 160); if (f < v.dur) x.drawImage(fx.render(v, f, { w: 160, h: 160 }), 0, 0); }); turn = (turn + 3) % 8;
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
  const jsx = (n, w, h, d, cut = -1) => `// After Effects: ファイル > スクリプト > スクリプトファイルを実行 で開く\n(function(){\n  var dir = File($.fileName).parent, f = new File(dir.fsName + "/png/${n}_0000.png");\n  if (!f.exists) { alert("png folder not found"); return; }\n  app.beginUndoGroup("koukaniFX");\n  var io = new ImportOptions(f); io.sequence = true;\n  var it = app.project.importFile(io);\n  it.mainSource.conformFrameRate = 24;\n  it.mainSource.alphaMode = AlphaMode.STRAIGHT;\n  var c = app.project.items.addComp("${n}", ${w}, ${h}, 1, ${d} / 24, 24);\n  var l = c.layers.add(it); c.openInViewer();${cut < 0 ? '' : `\n  l.property("ADBE Marker").setValueAtTime(${cut} / 24, new MarkerValue("CUT")); // ここで下の場面を切り替える`}\n  app.endUndoGroup();\n})();\n`;
  const why = () => '保存できませんでした。もう一度試してください。';
  const deliver = async (filename, blob) => {
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = filename; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  const exb = document.querySelectorAll('[data-ex]'), lock = v => { busy = v; exb.forEach(b => b.disabled = v); };
  const say = t => { $('st').textContent = t; };
  // 書き出し中は再生を止め、ボタンを押せなくする
  const job = fn => async () => {
    if (busy || !fx) return; lock(true);
    try { await fn(structuredClone(rc)); } catch (e) { console.error(e); say(e?.show || why(e?.code)); }
    dirty = true; lock(false);
  };
  const run = fn => job(async r => { const [n, b] = await fn(r); say(`${(b.size / 1048576).toFixed(1)} MB。保存しています…`); await deliver(n, b); say(`${n} を保存しました。`); });
  // 全コマを1枚ずつ描いて put(番号, PNG) に渡す
  const frames = async (r, w, h, put) => {
    const x = cvs(w, h).getContext('2d', { willReadFrequently: true });
    for (let f = 0; f < r.dur; f++) { x.clearRect(0, 0, w, h); x.drawImage(fx.render(r, f, { w, h, fill: r.duo && r.fill && !isTr(r.type) }), 0, 0); await put(f, new Uint8Array(await (await toPng(x)).arrayBuffer())); say(`${f + 1} / ${r.dur} コマを書き出し中`); }
  };
  const cvs = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  if ($('zip')) $('zip').onclick = run(async r => {
    const [w, h] = $('osz').value.split('x').map(Number), n = `fx_${r.type}_${r.seed}`, files = [], enc = new TextEncoder();
    await frames(r, w, h, (f, png) => files.push([`png/${n}_${String(f).padStart(4, '0')}.png`, png]));
    files.push(['import_to_AE.jsx', enc.encode('\ufeff' + jsx(n, w, h, r.dur, cutAt(r)))], ['recipe.json', enc.encode(JSON.stringify(r, null, 1))]); return [n + '.zip', zipBlob(files)];
  });
  if ($('spr')) $('spr').onclick = run(async r => {
    const s = 256, keys = []; for (let f = 0; f < r.dur; f++) if (r.impact || L.hold(f, r.step, r.dur, L.TYPES[r.type].loop) === f) keys.push(f);
    const col = Math.ceil(Math.sqrt(keys.length)), c = cvs(col * s, Math.ceil(keys.length / col) * s), x = c.getContext('2d'); keys.forEach((f, i) => x.drawImage(fx.render(r, f, { w: s, h: s, fill: r.duo && r.fill && !isTr(r.type) }), i % col * s, (i / col | 0) * s));
    return [`fx_${r.type}_${r.seed}_${col}x${Math.ceil(keys.length / col)}.png`, await toPng(x)];
  });

  const frameSize = () => { const [w, h] = $('osz').value.split('x').map(Number), v = $('view'); v.height = 720; v.width = Math.round(720 * w / h); $('stage').style.setProperty('--ar', w / h); dirty = true; };
  $('osz').onchange = frameSize;
  const fit = () => { if (innerWidth >= 1000) $('stage').style.setProperty('--vh', $('stage').clientHeight + 'px'); };
  spread(.55, true); frameSize(); sync(); drawFavs(); new ResizeObserver(fit).observe($('stage')); requestAnimationFrame(tick);
  window.__fx = { zipBlob, jsx, job, say, frames, frameSize, ready: !!fx, get rc() { return rc; }, load(o) { const r = clean(o); if (r) { go(r); spread(.35, false); } return !!r; } };
}
