// Study widgets: mindmap, diagram, flashcards, adaptive quiz, planner, podcast, simulation
(() => {
  const C = ['#a855f7', '#22c55e', '#38bdf8', '#f472b6', '#fbbf24', '#f87171'];
  const el = (tag, css, text) => { const e = document.createElement(tag); if (css) e.style.cssText = css; if (text != null) e.textContent = text; return e; };
  const add = (p, ...a) => p.appendChild(el(...a));
  const btn = (p, text, fn) => { const b = add(p, 'button', 'margin:6px 6px 0 0;padding:8px 12px;border:0;border-radius:10px;background:#7c3aed;color:#fff;cursor:pointer', text); b.onclick = fn; return b; };
  const box = 'padding:10px;margin-top:6px;border:1.5px solid var(--line);border-radius:12px;';
  const list = x => Array.isArray(x) ? x : [];
  const W = {
    mindmap(a, d) {
      add(d, 'div', box + 'text-align:center;font-weight:700', a.center || a.title);
      list(a.branches).forEach((b, i) => {
        const g = add(d, 'div', `border-left:4px solid ${C[i % 6]};padding-left:10px;margin-top:10px`);
        add(g, 'b', `color:${C[i % 6]}`, b.name);
        list(b.items).forEach(t => add(g, 'div', 'padding:2px 0 2px 12px', '• ' + t));
      });
    },
    diagram(a, d) {
      const n = list(a.nodes);
      n.forEach((x, i) => {
        const shape = x.shape === 'start' ? 'border-radius:40px;' : x.shape === 'io' ? 'transform:skewX(-10deg);' : x.shape === 'decision' ? 'border-style:dashed;' : '';
        add(d, 'div', box + shape + `border-color:${C[i % 6]};text-align:center`, `${x.icon || ''} ${x.shape === 'decision' ? '◆ ' : ''}${x.label}`);
        if (i < n.length - 1) add(d, 'div', 'text-align:center;font-size:12px', '↓ ' + (x.edge || ''));
      });
      if (a.cycle) add(d, 'div', 'text-align:center', '↺ back to the start');
    },
    flashcards(a, d) {
      let q = list(a.cards).slice(), back = false;
      const card = add(d, 'div', box + 'min-height:110px;display:grid;place-items:center;text-align:center;cursor:pointer;background:#7c3aed33');
      const info = add(d, 'small');
      const show = () => { card.textContent = q.length ? q[0][back ? 'a' : 'q'] : 'All cards mastered'; info.textContent = q.length + ' left. Tap the card to flip.'; };
      card.onclick = () => { back = !back; show(); };
      add(d, 'div');
      btn(d, 'I know this', () => { q.shift(); back = false; show(); });
      btn(d, 'Again', () => { if (q.length) q.push(q.shift()); back = false; show(); });
      show();
    },
    quizset(a, d) {
      // Harder after a correct answer, easier after a wrong one
      const pool = list(a.questions).slice(), area = add(d, 'div');
      let level = 2, score = 0, count = 0;
      const next = () => {
        area.textContent = '';
        if (!pool.length) return add(area, 'b', '', `Score: ${score} of ${count}`);
        pool.sort((x, y) => Math.abs((x.level || 2) - level) - Math.abs((y.level || 2) - level));
        const q = pool.shift(); let done = false;
        add(area, 'b', '', q.q);
        list(q.options).forEach((o, i) => add(area, 'div', box + 'cursor:pointer', o).onclick = () => {
          if (done) return; done = true; count++;
          const ok = i === +q.answer; if (ok) score++;
          level = Math.max(1, Math.min(3, level + (ok ? 1 : -1)));
          add(area, 'p', '', (ok ? 'Correct. ' : `Answer: ${q.options[q.answer]}. `) + (q.why || ''));
          btn(area, 'Next', next);
        });
      };
      next();
    },
    planner(a, d) {
      list(a.topics).forEach((t, i) => {
        add(d, 'b', 'display:block;margin-top:8px', t);
        add(d, 'div', 'font-size:13px', [1, 3, 7, 14, 30].map(n => new Date(Date.now() + (n + i) * 864e5).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })).join('  →  '));
      });
    },
    podcast(a, d) {
      const lines = list(a.lines);
      btn(d, '▶ Play', async () => {
        for (const l of lines) { const id = speakId; await speak(l); if (speakId !== id + 1) break; }
      });
      btn(d, '■ Stop', () => stopSpeech());
      lines.forEach(l => add(d, 'p', 'font-size:13px', l));
    },
    sim(a, d) {
      const type = ['projectile', 'pendulum', 'spring'].includes(a.model) ? a.model : 'projectile';
      const cv = add(d, 'canvas', 'width:100%;background:#0b0718;border-radius:12px'); cv.width = 320; cv.height = 200;
      const [label, min, max, start] = { projectile: ['Angle (degrees)', 10, 80, 45], pendulum: ['Length (m)', .5, 3, 1.5], spring: ['Stiffness (N/m)', 2, 40, 10] }[type];
      const info = add(d, 'div'), s = add(d, 'input', 'width:100%');
      Object.assign(s, { type: 'range', min, max, step: .1, value: start });
      const g = cv.getContext('2d'); let t0 = performance.now(), seen = false;
      s.oninput = () => t0 = performance.now();
      const dot = (x, y) => { g.fillStyle = '#fbbf24'; g.beginPath(); g.arc(x, y, 9, 0, 7); g.fill(); };
      const frame = now => {
        if (cv.isConnected) seen = true; else if (seen) return;
        const v = +s.value, t = (now - t0) / 1000; info.textContent = `${label}: ${v.toFixed(1)}`;
        g.clearRect(0, 0, 320, 200); g.strokeStyle = '#a855f7'; g.beginPath();
        if (type === 'projectile') {
          const r = v * Math.PI / 180, u = 20, T = 2 * u * Math.sin(r) / 9.8, tt = t % T;
          const p = k => [10 + u * Math.cos(r) * k * 7, 185 - (u * Math.sin(r) * k - 4.9 * k * k) * 7];
          for (let k = 0; k <= T; k += .05) g.lineTo(...p(k)); g.stroke(); dot(...p(tt));
        } else if (type === 'pendulum') {
          const q = .5 * Math.cos(Math.sqrt(9.8 / v) * t), x = 160 + Math.sin(q) * v * 55, y = 10 + Math.cos(q) * v * 55;
          g.moveTo(160, 10); g.lineTo(x, y); g.stroke(); dot(x, y);
        } else {
          const w = Math.sqrt(v), y = k => 100 + 60 * Math.cos(w * k);
          for (let x = 40; x < 320; x++) g.lineTo(x, y(t - (x - 40) / 80)); g.stroke(); dot(40, y(t));
        }
        requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    }
  };
  window.SiraStudio = {
    render(a, d) {
      if (!W[a.kind]) return false;
      add(d, 'b', 'display:block;margin-bottom:6px', a.title || { mindmap: 'Mind map', diagram: 'Diagram', flashcards: 'Flashcards', quizset: 'Quiz', planner: 'Study plan', podcast: 'Audio script', sim: 'Simulation' }[a.kind]);
      W[a.kind](a, d); return true;
    }
  };
})();
