/* Sira Lesson Widgets: animated, interactive teaching widgets rendered inside the chat.
   The AI never writes animation code: it picks a widget and fills in small JSON. */
(function () {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const num = (v, d) => Number.isFinite(+v) && v !== '' && v !== null ? +v : d;
  const ask = t => { try { window.typed(t); } catch (e) {} };
  const css = `
.lz{padding:14px!important}.lz *{box-sizing:border-box}
.lzh{display:flex;align-items:center;gap:8px;margin-bottom:10px}.lzh b{font-size:14px;font-weight:600}
.lzc{font-size:10px;font-weight:700;letter-spacing:.8px;padding:3px 8px;border-radius:99px;background:linear-gradient(135deg,#6a3df0,#a855f7);color:#fff}
.lzb{border:0;color:#fff;font:600 12px Inter,sans-serif;padding:8px 13px;border-radius:10px;background:linear-gradient(135deg,#6a3df0,#a855f7);cursor:pointer}
.lzb.g{background:rgba(255,255,255,.1)}.lzb:active{transform:scale(.96)}.lzr{display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap}
.lzn{font-size:12.5px;line-height:1.5;color:var(--mut);margin-top:10px}.lzn b{color:var(--txt)}
.lz pre{font:12.5px/1.65 ui-monospace,Menlo,monospace;background:rgba(0,0,0,.35);border-radius:12px;padding:10px 12px;overflow:auto;margin-top:10px;white-space:pre;color:#e9e0ff}
.lz pre .l{display:block;padding:0 6px;margin:0 -6px;border-left:3px solid transparent;border-radius:4px}.lz pre .l.on{background:rgba(176,92,255,.28);border-color:#b05cff}
.lz pre s{text-decoration:none;border-radius:4px;padding:0 2px}.lz pre s.on{background:rgba(251,191,36,.3);color:#fff}
.lz input[type=range]{width:100%;accent-color:#b05cff}.lz svg{width:100%;height:auto;display:block;stroke:none}
.lzs{display:flex;align-items:stretch;gap:10px}.lzs .nd{flex:none;display:flex;flex-direction:column;align-items:center}
.lzs .dot{width:28px;height:28px;border-radius:50%;display:grid;place-items:center;font-size:12px;font-weight:700;background:rgba(255,255,255,.08);border:1.5px solid var(--line);transition:.35s}
.lzs .ln{flex:1;width:2px;background:var(--line);margin:3px 0;min-height:14px;transition:.35s}
.lzs .bx{flex:1;padding:8px 12px;margin-bottom:6px;border-radius:12px;background:rgba(255,255,255,.05);border:1px solid var(--line);cursor:pointer;transition:.35s}
.lzs .bx b{font-size:13px}.lzs .bx small{display:block;font:11px ui-monospace,monospace;color:#c9b6ff;margin-top:2px}
.lzs.on .dot{background:#7b4dff;border-color:#b05cff}.lzs.on .ln{background:#b05cff}.lzs.on .bx{background:rgba(123,77,255,.18)}
.lzs.cur .dot{box-shadow:0 0 0 5px #b05cff44;animation:lzp 1.2s infinite}.lzs.cur .bx{border-color:#b05cff;transform:translateX(3px)}
@keyframes lzp{50%{box-shadow:0 0 0 9px #b05cff00}}
.lzc2{display:inline-block;font:11px ui-monospace,monospace;padding:2px 7px;border-radius:7px;background:rgba(251,191,36,.16);color:#fcd34d;margin-left:6px}
.cells{display:flex;gap:6px;flex-wrap:wrap}.cell{min-width:46px;text-align:center;border-radius:10px;border:1.5px solid var(--line);background:rgba(255,255,255,.06);padding:6px 4px;cursor:pointer;transition:.25s}
.cell i{display:block;font:10px ui-monospace,monospace;color:var(--mut);font-style:normal}.cell b{font-size:15px}
.cell.on{background:#7b4dff;border-color:#c4a3ff;transform:translateY(-4px);box-shadow:0 8px 20px #7b4dff66}.cell.bad{border-style:dashed;border-color:#fb7185;color:#fb7185}.cell.bad.on{background:#9f1239}
.vt{width:100%;border-collapse:collapse;margin-top:10px;font-size:12px}.vt td,.vt th{padding:5px 8px;text-align:left;border-bottom:1px solid var(--line)}.vt th{color:var(--mut);font-weight:600}.vt .ch{animation:lzf .9s}
@keyframes lzf{0%{background:#fbbf2466}100%{background:transparent}}
.opt{display:block;width:100%;text-align:left;margin-top:7px;padding:10px 12px;border-radius:12px;border:1px solid var(--line);background:rgba(255,255,255,.05);color:var(--txt);font:13px Inter,sans-serif;cursor:pointer}
.opt.ok{background:#064e3b;border-color:#34d399}.opt.no{background:#4c0519;border-color:#fb7185}
.lz textarea{width:100%;min-height:150px;background:rgba(0,0,0,.4);color:#e9e0ff;border:1px solid var(--line);border-radius:12px;padding:10px;font:12.5px/1.6 ui-monospace,monospace;resize:vertical;outline:0;tab-size:4}
.out{white-space:pre-wrap;font:12.5px/1.5 ui-monospace,monospace;background:#05030c;border-radius:12px;padding:10px 12px;margin-top:8px;color:#86efac;min-height:42px}.out.err{color:#fda4af}
.lz canvas{width:100%;height:230px;display:block;border-radius:12px;background:radial-gradient(100% 90% at 50% 0%,#2a1d5c,#0a0612);touch-action:none;cursor:grab}
`;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  let t3; const loadT = () => t3 || (t3 = new Promise((ok, no) => { if (window.THREE) return ok(); const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js'; s.onload = ok; s.onerror = no; document.head.appendChild(s); }));
  const timers = new WeakMap();
  const every = (d, fn, ms) => { clearInterval(timers.get(d)); const t = setInterval(() => { if (!d.isConnected) return clearInterval(t); fn(); }, ms); timers.set(d, t); return t; };
  const W = {};

  /* ---------- roadmap ---------- */
  W.roadmap = (a, d) => {
    const items = (a.items || []).slice(0, 10).map(x => typeof x === 'string' ? x : x.title || x.text || String(x));
    d.insertAdjacentHTML('beforeend', '<div class="lzp">' + items.map((x, i) => `<div class="lzs on"><div class="nd"><div class="dot">${i + 1}</div>${i < items.length - 1 ? '<div class="ln"></div>' : ''}</div><div class="bx" data-t="${esc(x)}"><b>${esc(x)}</b></div></div>`).join('') + '</div><div class="lzn">Tap a step to start it.</div>');
    d.querySelectorAll('.bx').forEach(b => b.onclick = () => ask('Teach me: ' + b.dataset.t));
  };

  /* ---------- compilation pipeline (GfG style) ---------- */
  W.compile = (a, d) => {
    const n = String(a.name || 'hello').replace(/\W/g, '') || 'hello';
    const S = [
      { t: 'Source file', f: n + '.c', c: '', d: 'You write human-readable C code in a .c file.', s: '#include <stdio.h>\nint main() { printf("Hi"); }' },
      { t: 'Preprocessor', f: n + '.i', c: 'gcc -E', d: 'Handles every # line: pastes header files in, expands macros, deletes comments.', s: '/* stdio.h pasted here: ~800 lines */\nint main() { printf("Hi"); }' },
      { t: 'Compiler', f: n + '.s', c: 'gcc -S', d: 'Checks syntax and types, then translates C into assembly for your CPU. Syntax errors are caught here.', s: 'main:\n  push rbp\n  lea  rdi, .LC0\n  call printf' },
      { t: 'Assembler', f: n + '.o', c: 'gcc -c', d: 'Turns assembly into machine code (an object file). The address of printf is still a blank.', s: '55 48 89 e5 48 8d 3d 00 00 00 00 e8 00 00 00 00' },
      { t: 'Linker', f: 'a.out', c: 'gcc', d: 'Joins your object file with library code (libc) and fills in the blanks. The result is the executable. "undefined reference" errors come from here.', s: n + '.o + libc.a  ->  a.out' },
      { t: 'Loader and CPU', f: 'Output', c: './a.out', d: 'The operating system loads the executable into memory and the CPU runs it, instruction by instruction.', s: '$ ./a.out\nHi' }
    ];
    d.insertAdjacentHTML('beforeend', '<div class="lzp">' + S.map((x, i) => `<div class="lzs" data-i="${i}"><div class="nd"><div class="dot">${i + 1}</div>${i < S.length - 1 ? '<div class="ln"></div>' : ''}</div><div class="bx"><b>${x.t}</b>${x.c ? `<span class="lzc2">${x.c}</span>` : ''}<small>${x.f}</small></div></div>`).join('') + '</div><div class="lzn" id="cd"></div><pre id="cs"></pre><div class="lzr"><button class="lzb" id="cp">Play</button><button class="lzb g" id="cn">Next</button></div>');
    let cur = -1, auto = null;
    const go = i => { cur = i; d.querySelectorAll('.lzs').forEach((e, k) => { e.classList.toggle('on', k <= i); e.classList.toggle('cur', k === i); }); if (i >= 0) { $('#cd').innerHTML = `<b>${S[i].t}.</b> ${S[i].d}`; $('#cs').textContent = S[i].s; } };
    const $ = s => d.querySelector(s);
    d.querySelectorAll('.lzs').forEach(e => e.onclick = () => { stop(); go(+e.dataset.i); });
    const stop = () => { clearInterval(auto); auto = null; $('#cp').textContent = 'Play'; };
    $('#cn').onclick = () => { stop(); go((cur + 1) % S.length); };
    $('#cp').onclick = () => { if (auto) return stop(); $('#cp').textContent = 'Pause'; if (cur >= S.length - 1) cur = -1; go(cur + 1); auto = setInterval(() => { if (!d.isConnected || cur >= S.length - 1) return stop(); go(cur + 1); }, 1900); };
    go(0);
  };

  /* ---------- if / else decision ---------- */
  W.ifelse = (a, d) => {
    const v = a.var || 'x', op = a.op || '>=', n = num(a.num, 18), min = num(a.min, 0), max = num(a.max, 100);
    let val = num(a.value, Math.round((min + max) / 2));
    const cond = `${v} ${op} ${n}`, yes = String(a.ifText || 'True'), no = String(a.elseText || 'False');
    const test = x => ({ '>=': x >= n, '<=': x <= n, '>': x > n, '<': x < n, '==': x === n, '!=': x !== n }[op] ?? x >= n);
    const t = s => esc(String(s).slice(0, 14));
    d.insertAdjacentHTML('beforeend', `<svg viewBox="0 0 300 282" font-family="Inter,sans-serif" font-size="11" text-anchor="middle">
<defs><marker id="ar" viewBox="0 0 8 8" refX="6" refY="4" markerWidth="6" markerHeight="6" orient="auto"><path d="M0 0L8 4L0 8z" fill="#b9a8ee"/></marker></defs>
<g stroke="#b9a8ee" stroke-width="1.6" fill="none" marker-end="url(#ar)"><path d="M150 30V52"/><path d="M75 92H50V168"/><path d="M225 92H250V168"/></g>
<g stroke="#b9a8ee" stroke-width="1.6" fill="none"><path d="M50 212V244H150"/><path d="M250 212V244H150"/></g><path d="M150 244V254" stroke="#b9a8ee" stroke-width="1.6" marker-end="url(#ar)"/>
<rect x="105" y="6" width="90" height="24" rx="12" fill="#2a1d5c" stroke="#b9a8ee"/><text x="150" y="22" fill="#fff">Start</text>
<path d="M150 52L228 92L150 132L72 92Z" fill="#3a2377" stroke="#b05cff" stroke-width="1.6"/><text x="150" y="96" fill="#fff" font-weight="600">${esc(cond)}</text>
<text x="52" y="84" fill="#86efac">true</text><text x="248" y="84" fill="#fda4af">false</text>
<rect id="by" x="8" y="170" width="84" height="42" rx="10" fill="#064e3b" stroke="#34d399"/><text x="50" y="195" fill="#fff" font-weight="600">${t(yes)}</text>
<rect id="bn" x="208" y="170" width="84" height="42" rx="10" fill="#4c0519" stroke="#fb7185"/><text x="250" y="195" fill="#fff" font-weight="600">${t(no)}</text>
<rect x="105" y="254" width="90" height="22" rx="11" fill="#2a1d5c" stroke="#b9a8ee"/><text x="150" y="269" fill="#fff">End</text>
<circle id="ball" r="7" fill="#fbbf24" cx="150" cy="18"/></svg>
<div class="lzr" style="margin-top:4px"><span style="font-size:13px;min-width:92px"><b>${esc(v)}</b> = <b id="vv"></b></span><input type="range" min="${min}" max="${max}" value="${val}"></div>
<pre><span class="l" data-b="y">if (${esc(cond)}) {</span><span class="l" data-b="y">    printf("${esc(yes)}");</span><span class="l" data-b="n">} else {</span><span class="l" data-b="n">    printf("${esc(no)}");</span><span class="l">}</span></pre><div class="lzn" id="vr"></div>`);
    const $ = s => d.querySelector(s), ball = $('#ball'), rng = $('input'); let raf = 0;
    function run() {
      cancelAnimationFrame(raf); val = +rng.value; $('#vv').textContent = val; const ok = test(val), X = ok ? 50 : 250;
      const P = [[150, 18], [150, 92], [X, 92], [X, 190], [X, 244], [150, 244], [150, 265]];
      d.querySelectorAll('pre .l').forEach(e => e.classList.remove('on'));
      $('#by').setAttribute('opacity', .35); $('#bn').setAttribute('opacity', .35); $('#vr').innerHTML = '';
      const segs = P.slice(1).map((p, i) => Math.hypot(p[0] - P[i][0], p[1] - P[i][1])), tot = segs.reduce((x, y) => x + y), t0 = performance.now(), dur = 1700;
      (function f(now) {
        const k = Math.min((now - t0) / dur, 1); let dist = k * tot, i = 0; while (i < segs.length - 1 && dist > segs[i]) { dist -= segs[i]; i++; }
        const r = segs[i] ? dist / segs[i] : 1; ball.setAttribute('cx', P[i][0] + (P[i + 1][0] - P[i][0]) * r); ball.setAttribute('cy', P[i][1] + (P[i + 1][1] - P[i][1]) * r);
        if (k > .46) { $(ok ? '#by' : '#bn').setAttribute('opacity', 1); d.querySelectorAll(`pre .l[data-b="${ok ? 'y' : 'n'}"]`).forEach(e => e.classList.add('on')); $('#vr').innerHTML = `<b>${esc(v)} ${esc(op)} ${n}</b> is <b>${ok ? 'true' : 'false'}</b> for ${esc(v)} = ${val}, so the <b>${ok ? 'if' : 'else'}</b> block runs.`; }
        if (k < 1) raf = requestAnimationFrame(f);
      })(t0);
    }
    rng.oninput = run; run();
  };

  /* ---------- for loop stepper ---------- */
  W.loop = (a, d) => {
    const init = num(a.init, 0), lim = num(a.limit, 5), stp = num(a.step, 1) || 1, op = a.op || (stp > 0 ? '<' : '>');
    const ok = i => ({ '<': i < lim, '<=': i <= lim, '>': i > lim, '>=': i >= lim }[op] ?? i < lim), F = []; let i = init, out = '';
    F.push({ p: 'init', i, out, n: `Runs once: i starts at ${i}.` });
    for (let g = 0; g < 14; g++) { const c = ok(i); F.push({ p: 'cond', i, out, n: `Check i ${op} ${lim}: ${i} ${op} ${lim} is ${c}.` }); if (!c) { F.push({ p: 'end', i, out, n: 'Condition is false, so the loop ends.' }); break; } out += i + ' '; F.push({ p: 'body', i, out, n: `Body runs with i = ${i}; prints ${i}.` }); i += stp; F.push({ p: 'upd', i, out, n: `i ${stp > 0 ? '+' : '-'}= ${Math.abs(stp)} makes i = ${i}.` }); }
    d.insertAdjacentHTML('beforeend', `<pre><span class="l">for (<s data-p="init">int i = ${init};</s> <s data-p="cond">i ${esc(op)} ${lim};</s> <s data-p="upd">i ${stp === 1 ? '++' : stp === -1 ? '--' : (stp > 0 ? '+= ' : '-= ') + Math.abs(stp)}</s>) {</span><span class="l" data-p="body">    printf("%d ", i);</span><span class="l">}</span></pre>
<div class="lzr"><div style="padding:8px 14px;border-radius:12px;background:#7b4dff33;border:1.5px solid #b05cff;font-weight:700">i = <span id="iv"></span></div><div style="flex:1;font:13px ui-monospace,monospace;padding:8px 12px;border-radius:12px;background:#05030c;color:#86efac;min-height:36px">Output: <span id="ov"></span></div></div><div class="lzn" id="ln"></div>
<div class="lzr"><button class="lzb" id="st">Step</button><button class="lzb g" id="au">Auto</button><button class="lzb g" id="rs">Reset</button></div>`);
    const $ = s => d.querySelector(s); let k = 0, t = null;
    const show = () => { const f = F[k]; d.querySelectorAll('s,pre .l').forEach(e => e.classList.remove('on')); d.querySelectorAll(`[data-p="${f.p === 'end' ? 'cond' : f.p}"]`).forEach(e => e.classList.add('on')); $('#iv').textContent = f.i; $('#ov').textContent = f.out; $('#ln').innerHTML = `<b>Step ${k + 1}/${F.length}.</b> ${f.n}`; };
    const stop = () => { clearInterval(t); t = null; $('#au').textContent = 'Auto'; };
    $('#st').onclick = () => { stop(); k = Math.min(k + 1, F.length - 1); show(); };
    $('#rs').onclick = () => { stop(); k = 0; show(); };
    $('#au').onclick = () => { if (t) return stop(); $('#au').textContent = 'Pause'; if (k >= F.length - 1) k = 0; t = every(d, () => { if (k >= F.length - 1) return stop(); k++; show(); }, 1100); };
    show();
  };

  /* ---------- memory (3D variables + pointers) ---------- */
  W.memory = (a, d) => {
    const SZ = { char: 1, short: 2, int: 4, float: 4, long: 8, double: 8 };
    const vars = (a.vars || []).slice(0, 6).map((x, i) => ({ name: String(x.name || 'v' + i), type: String(x.type || 'int'), value: x.value ?? 0 }));
    const ptrs = (a.ptrs || []).filter(p => vars.some(v => v.name === p.from) && vars.some(v => v.name === p.to));
    let addr = 0x7ffd1000; vars.forEach(v => { v.size = v.type.includes('*') ? 8 : SZ[v.type] || 4; v.addr = addr; addr += Math.max(v.size, 4); });
    ptrs.forEach(p => { const f = vars.find(v => v.name === p.from), t = vars.find(v => v.name === p.to); f.value = '0x' + t.addr.toString(16); f.isPtr = true; f.to = t.name; });
    d.insertAdjacentHTML('beforeend', `<canvas></canvas><table class="vt"><tr><th>Name</th><th>Type</th><th>Value</th><th>Address</th></tr>${vars.map(v => `<tr><td><b>${esc(v.name)}</b></td><td>${esc(v.type)}</td><td>${esc(v.value)}</td><td style="font-family:ui-monospace,monospace">0x${v.addr.toString(16)}</td></tr>`).join('')}</table><div class="lzn">Drag to rotate. Each box is a variable in memory; the arrow shows a pointer holding another variable's address.</div>`);
    const cv = d.querySelector('canvas');
    loadT().then(() => {
      const T = window.THREE, w = cv.clientWidth || 320, h = 230, r = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true }); r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(w, h, false);
      const sc = new T.Scene(), cam = new T.PerspectiveCamera(45, w / h, .1, 100), g = new T.Group(); sc.add(g); sc.add(new T.AmbientLight(0xffffff, .7)); const dl = new T.DirectionalLight(0xffffff, .9); dl.position.set(3, 5, 5); sc.add(dl);
      const gap = 2.1, n = vars.length; cam.position.set(0, 1.8, Math.max(6, n * 1.45)); cam.lookAt(0, 0, 0);
      const pos = {}, lab = (t, s) => { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.textAlign = 'center'; x.fillStyle = '#fff'; x.font = 'bold 34px sans-serif'; x.fillText(String(t).slice(0, 12), 128, 38); x.fillStyle = '#c4b5fd'; x.font = '30px monospace'; x.fillText(String(s).slice(0, 12), 128, 80); const sp = new T.Sprite(new T.SpriteMaterial({ map: new T.CanvasTexture(c), transparent: true })); sp.scale.set(2, .75, 1); return sp; };
      vars.forEach((v, i) => { const s = .8 + Math.min(v.size, 8) * .09, m = new T.Mesh(new T.BoxGeometry(s, s, s), new T.MeshStandardMaterial({ color: v.isPtr ? 0xfbbf24 : 0x7b4dff, metalness: .3, roughness: .35 })); m.position.set((i - (n - 1) / 2) * gap, 0, 0); m.add(new T.LineSegments(new T.EdgesGeometry(m.geometry), new T.LineBasicMaterial({ color: 0xffffff, transparent: true, opacity: .3 }))); g.add(m); const l = lab(v.name, v.isPtr ? '&' + v.to : v.value); l.position.set(m.position.x, s / 2 + .75, 0); g.add(l); pos[v.name] = m.position.clone(); });
      ptrs.forEach(p => { const A = pos[p.from].clone().add(new T.Vector3(0, -.9, 0)), B = pos[p.to].clone().add(new T.Vector3(0, -.9, 0)), dir = B.clone().sub(A); if (dir.length() > .1) g.add(new T.ArrowHelper(dir.clone().normalize(), A, dir.length(), 0xfbbf24, .35, .22)); });
      let drag = false, px = 0; cv.onpointerdown = e => { drag = true; px = e.clientX; cv.setPointerCapture(e.pointerId); }; cv.onpointerup = () => drag = false; cv.onpointermove = e => { if (drag) { g.rotation.y += (e.clientX - px) * .01; px = e.clientX; } };
      (function loop(t) { if (!cv.isConnected) return r.dispose(); if (!drag) g.rotation.y = Math.sin((t || 0) / 2200) * .45; r.render(sc, cam); requestAnimationFrame(loop); })();
    }).catch(() => { cv.style.display = 'none'; });
  };

  /* ---------- array ---------- */
  W.array = (a, d) => {
    const nm = String(a.name || 'arr'), V = (a.values || [10, 20, 30, 40, 50]).slice(0, 10), ty = a.type || 'int', sz = ({ char: 1, short: 2, int: 4, float: 4, long: 8, double: 8 })[ty] || 4;
    d.insertAdjacentHTML('beforeend', `<div class="cells">${V.map((x, i) => `<div class="cell" data-i="${i}"><i>[${i}]</i><b>${esc(x)}</b></div>`).join('')}<div class="cell bad" data-i="${V.length}"><i>[${V.length}]</i><b>?</b></div></div><div class="lzn" id="ar"></div>`);
    const sel = i => { d.querySelectorAll('.cell').forEach(c => c.classList.toggle('on', +c.dataset.i === i)); const off = i * sz; d.querySelector('#ar').innerHTML = i < V.length ? `<b>${esc(nm)}[${i}] = ${esc(V[i])}</b><br>Address = base + ${i} x ${sz} bytes = base + ${off}. Indexing starts at 0 because the index is an offset from the start.` : `<b style="color:#fb7185">${esc(nm)}[${i}] is out of bounds.</b><br>C will not stop you. This is undefined behaviour: it reads or overwrites memory that is not yours.`; };
    d.querySelectorAll('.cell').forEach(c => c.onclick = () => sel(+c.dataset.i)); sel(0);
  };

  /* ---------- line-by-line trace ---------- */
  W.trace = (a, d) => {
    const code = (a.code || []).slice(0, 18).map(String), S = (a.steps || []).slice(0, 30); if (!code.length || !S.length) throw 0;
    const names = [...new Set(S.flatMap(s => Object.keys(s.vars || {})))].slice(0, 6);
    d.insertAdjacentHTML('beforeend', `<pre>${code.map((l, i) => `<span class="l" data-n="${i + 1}"><span style="color:#8f7fc9;display:inline-block;width:22px">${i + 1}</span>${esc(l)}</span>`).join('')}</pre><table class="vt"><tr>${names.map(n => `<th>${esc(n)}</th>`).join('')}</tr><tr id="vr">${names.map(() => '<td>-</td>').join('')}</tr></table><div class="lzn" id="tn"></div><div class="lzr"><button class="lzb g" id="pv">Back</button><button class="lzb" id="nx">Next</button><button class="lzb g" id="pl">Auto</button></div>`);
    const $ = s => d.querySelector(s); let k = 0, t = null, prev = {};
    const show = () => { const s = S[k]; d.querySelectorAll('pre .l').forEach(e => e.classList.toggle('on', +e.dataset.n === +s.line)); const cells = $('#vr').children, v = Object.assign({}, ...S.slice(0, k + 1).map(x => x.vars || {})); names.forEach((n, i) => { const nv = v[n] === undefined ? '-' : String(v[n]); if (cells[i].textContent !== nv) { cells[i].textContent = nv; cells[i].classList.remove('ch'); void cells[i].offsetWidth; cells[i].classList.add('ch'); } }); $('#tn').innerHTML = `<b>Step ${k + 1}/${S.length}.</b> ${esc(s.note || '')}${s.out ? `<br><span style="font-family:ui-monospace,monospace;color:#86efac">Output: ${esc(s.out)}</span>` : ''}`; };
    const stop = () => { clearInterval(t); t = null; $('#pl').textContent = 'Auto'; };
    $('#nx').onclick = () => { stop(); k = Math.min(k + 1, S.length - 1); show(); }; $('#pv').onclick = () => { stop(); k = Math.max(k - 1, 0); show(); };
    $('#pl').onclick = () => { if (t) return stop(); $('#pl').textContent = 'Pause'; if (k >= S.length - 1) k = 0; t = every(d, () => { if (k >= S.length - 1) return stop(); k++; show(); }, 1500); };
    show();
  };

  /* ---------- runnable code ---------- */
  W.code = (a, d) => {
    const lang = String(a.language || 'c');
    d.insertAdjacentHTML('beforeend', `<textarea spellcheck="false">${esc(a.code || '')}</textarea><div class="lzr"><button class="lzb" id="rn">Run ${esc(lang.toUpperCase())}</button><span class="lzn" style="margin:0">Edit the code, then run it. It compiles in a safe online sandbox.</span></div><div class="out" id="ot">Output appears here.</div>`);
    const ta = d.querySelector('textarea'), ot = d.querySelector('#ot'), b = d.querySelector('#rn');
    ta.onkeydown = e => { if (e.key === 'Tab') { e.preventDefault(); const s = ta.selectionStart; ta.setRangeText('    ', s, ta.selectionEnd, 'end'); } };
    b.onclick = async () => {
      b.disabled = true; ot.className = 'out'; ot.textContent = 'Compiling and running…';
      try { const r = await fetch('/api/run', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ language: lang, code: ta.value }) }), j = await r.json();
        if (!r.ok || j.error) { ot.className = 'out err'; ot.textContent = j.error || 'Run failed'; }
        else if (j.compile || j.stderr) { ot.className = 'out err'; ot.textContent = (j.compile || '') + (j.stderr || ''); }
        else ot.textContent = (j.stdout || '(no output)') + (j.status && j.status !== 'Accepted' ? '\n[' + j.status + ']' : ''); }
      catch (e) { ot.className = 'out err'; ot.textContent = 'Could not reach the compiler.'; }
      b.disabled = false;
    };
  };

  /* ---------- quiz ---------- */
  W.quiz = (a, d) => {
    const O = (a.options || []).slice(0, 4).map(String), ans = num(a.answer, 0);
    d.insertAdjacentHTML('beforeend', `<div style="font-size:14px;font-weight:600;line-height:1.45">${esc(a.q || a.question || '')}</div>${O.map((o, i) => `<button class="opt" data-i="${i}">${esc(o)}</button>`).join('')}<div class="lzn" id="qw"></div>`);
    d.querySelectorAll('.opt').forEach(b => b.onclick = () => { if (d.dataset.done) return; d.dataset.done = 1; const i = +b.dataset.i; b.classList.add(i === ans ? 'ok' : 'no'); d.querySelectorAll('.opt')[ans]?.classList.add('ok'); d.querySelector('#qw').innerHTML = `<b>${i === ans ? 'Correct.' : 'Not quite.'}</b> ${esc(a.why || '')}<div class="lzr"><button class="lzb" id="nx">Next concept</button></div>`; d.querySelector('#nx').onclick = () => ask('Next concept please'); });
  };

  const LABEL = { roadmap: 'ROADMAP', compile: 'COMPILATION', ifelse: 'DECISION', loop: 'LOOP', memory: 'MEMORY 3D', array: 'ARRAY', trace: 'TRACE', code: 'TRY IT', quiz: 'QUIZ' };
  function render(a, d) {
    const w = String(a.widget || a.type || '').toLowerCase().replace(/[^a-z]/g, ''), fn = W[w === 'if' || w === 'condition' ? 'ifelse' : w === 'for' || w === 'while' ? 'loop' : w === 'pointer' || w === 'variables' ? 'memory' : w === 'compiler' || w === 'compilation' ? 'compile' : w];
    if (!fn) return false;
    d.classList.add('lz'); d.insertAdjacentHTML('beforeend', `<div class="lzh"><span class="lzc">${LABEL[fn === W.ifelse ? 'ifelse' : Object.keys(W).find(k => W[k] === fn)] || 'LESSON'}</span><b>${esc(a.title || '')}</b></div>`);
    try { fn(a, d); } catch (e) { d.insertAdjacentHTML('beforeend', '<div class="lzn">Could not draw this widget.</div>'); }
    return true;
  }
  window.SiraLessons = { render };
})();
