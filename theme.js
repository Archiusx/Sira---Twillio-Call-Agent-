(() => {
  const $ = id => document.getElementById(id), root = document.documentElement, app = $('app'), msgs = $('msgs');
  const svg = p => `<svg viewBox="0 0 24 24">${p}</svg>`;
  const I = {
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>', grid: '<rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>', moon: '<path d="M20 14.5A8.5 8.5 0 019.5 4a8.5 8.5 0 1010.5 10.500z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M10 3h4l.5 2.500 2 1 2.300-1 2 3.500-2 1.700v2.600l2 1.700-2 3.500-2.300-1-2 1-.5 2.500h-4l-.5-2.500-2-1-2.300 1-2-3.500 2-1.700v-2.600l-2-1.700 2-3.500 2.300 1 2-1z"/>',
    Clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', 'Sticky Note': '<path d="M4 4h16v10l-6 6H4zM14 20v-6h6"/>', Calendar: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M8 3v4M16 3v4"/>',
    Notepad: '<path d="M11 4H5v17h14v-7M9 15l1-4 8-8 3 3-8 8z"/>', 'To-do List': '<path d="M11 6h9M11 12h9M11 18h9M3 6l2 2 3-3M3 16l2 2 3-3"/>', Stopwatch: '<circle cx="12" cy="14" r="7"/><path d="M12 14l3-3M10 3h4M12 3v4"/>',
    'Clear chat': '<path d="M5 7h14M9 7V4h6v3M7 7l1 13h8l1-13"/>', copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V4H4v12h4"/>', user: '<circle cx="12" cy="8" r="4"/><path d="M5 21a7 7 0 0114 0"/>'
  };
  const el = (tag, cls, html) => { const e = document.createElement(tag); e.className = cls || ''; e.innerHTML = html || ''; return e; };
  const load = k => { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  const save = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const two = n => String(n).padStart(2, '0');
  const every = (node, fn, ms) => { fn(); const t = setInterval(() => node.isConnected ? fn() : clearInterval(t), ms); };

  // Header
  const head = app.querySelector('header'), menuBtn = $('menuBtn'), menu = el('div', 'wmenu');
  const hb = (icon, label, fn) => { const b = el('button', 'ib', svg(I[icon])); b.setAttribute('aria-label', label); b.onclick = fn; head.appendChild(b); };
  const theme = t => { root.dataset.theme = t; save('sira.theme', t); };
  menuBtn.innerHTML = svg(I.menu); $('clearBtn').style.display = 'none';
  head.appendChild(el('b', 'title', 'New Chat'));
  hb('grid', 'Widgets', () => menu.classList.toggle('show'));
  hb('sun', 'Light mode', () => theme('light'));
  hb('moon', 'Dark mode', () => theme('dark'));
  hb('gear', 'Settings', () => menuBtn.click());
  theme(load('sira.theme') || 'light');
  app.appendChild(menu);

  // Widgets
  const W = {
    Clock(b) { const t = el('div', 'big'), d = el('small'); b.append(t, d); every(b, () => { const n = new Date(); t.textContent = n.toLocaleTimeString('en-GB'); d.textContent = n.toDateString(); }, 1000); },
    'Sticky Note'(b) { text(b, 'sira.sticky', 'Jot something down...'); b.parentNode.classList.add('sticky'); },
    Notepad(b) { text(b, 'sira.note', 'Quick notes...'); },
    Calendar(b, date = new Date()) {
      let y = date.getFullYear(), m = date.getMonth();
      const draw = () => {
        const first = new Date(y, m, 1).getDay(), days = new Date(y, m + 1, 0).getDate(), now = new Date();
        b.innerHTML = `<div class="calh"><b>${new Date(y, m).toLocaleString('en', { month: 'long', year: 'numeric' })}</b><span><button>‹</button><button>›</button></span></div><div class="cal">${[...'SMTWTFS'].map(x => `<b>${x}</b>`).join('')}${'<i></i>'.repeat(first)}${Array.from({ length: days }, (_, i) => `<i class="${new Date(y, m, i + 1).toDateString() === now.toDateString() ? 'today' : ''}">${i + 1}</i>`).join('')}</div>`;
        b.querySelectorAll('button').forEach((x, i) => x.onclick = () => { const n = new Date(y, m + (i ? 1 : -1)); y = n.getFullYear(); m = n.getMonth(); draw(); });
      };
      draw();
    },
    'To-do List'(b) {
      let list; try { list = JSON.parse(load('sira.todo')) || []; } catch (e) { list = []; }
      const input = el('input'), ul = el('div'); input.placeholder = 'Add a task, press Enter';
      const draw = () => { save('sira.todo', JSON.stringify(list)); ul.textContent = list.length ? '' : 'No tasks yet.'; list.forEach((t, i) => { const r = el('div', 'task'); r.textContent = '○ ' + t; r.onclick = () => { list.splice(i, 1); draw(); }; ul.appendChild(r); }); };
      input.onkeydown = e => { if (e.key === 'Enter' && input.value.trim()) { list.push(input.value.trim()); input.value = ''; draw(); } };
      b.append(input, ul); draw();
    },
    Stopwatch(b) {
      const t = el('div', 'big'), go = el('button', 'pill', 'Start'), reset = el('button', 'pill', 'Reset');
      let total = 0, since = 0;
      go.onclick = () => { if (since) { total += Date.now() - since; since = 0; } else since = Date.now(); go.textContent = since ? 'Pause' : 'Start'; };
      reset.onclick = () => { total = 0; since = 0; go.textContent = 'Start'; };
      b.append(t, go, reset);
      every(b, () => { const s = (total + (since ? Date.now() - since : 0)) / 1000; t.textContent = `${two(s / 60 | 0)}:${two(s % 60 | 0)}.${s * 10 % 10 | 0}`; }, 100);
    }
  };
  function text(b, key, hint) { const a = el('textarea'); a.placeholder = hint; a.value = load(key); a.oninput = () => save(key, a.value); b.appendChild(a); }
  function open(name, arg) {
    app.querySelector(`[data-w="${name}"]`)?.remove();
    const w = el('div', 'widget', `<header>${svg(I[name])}<b>${name}</b><button>×</button></header><div></div>`);
    w.dataset.w = name; app.appendChild(w); W[name](w.lastChild, arg);
    w.querySelector('button').onclick = () => w.remove();
    const h = w.firstChild;
    h.onpointerdown = e => { if (e.target.closest('button')) return; const x = e.clientX - w.offsetLeft, y = e.clientY - w.offsetTop; h.setPointerCapture(e.pointerId); h.onpointermove = m => { w.style.left = m.clientX - x + 'px'; w.style.top = m.clientY - y + 'px'; }; h.onpointerup = () => h.onpointermove = null; };
  }
  [...Object.keys(W), 'Clear chat'].forEach(n => {
    const b = el('button', '', svg(I[n]) + n); menu.appendChild(b);
    b.onclick = () => { menu.classList.remove('show'); if (W[n]) open(n); else $('clearBtn').click(); };
  });

  // Analog countdown card
  function timer(sec) {
    const c = el('div', 'viz timer', `<div class="dial"><i></i></div><div class="big"></div><small>Live countdown</small>`);
    msgs.appendChild(c);
    const end = Date.now() + sec * 1000;
    const t = setInterval(() => {
      const left = Math.max(0, (end - Date.now()) / 1000), s = Math.ceil(left);
      c.firstChild.style.setProperty('--p', (1 - left / sec) * 360 + 'deg');
      c.firstChild.firstChild.style.transform = `rotate(${(sec - left) * 6}deg)`;
      c.children[1].textContent = two(s / 60 | 0) + ':' + two(s % 60);
      if (!left || !c.isConnected) { clearInterval(t); if (!left) c.lastChild.textContent = 'Done'; }
    }, 100);
  }

  function decorate(m) {
    const q = m.textContent, meta = el('span', 'meta');
    if (m.classList.contains('u')) {
      const copy = el('button', '', svg(I.copy)); copy.setAttribute('aria-label', 'Copy'); copy.onclick = () => navigator.clipboard?.writeText(q);
      meta.appendChild(copy); m.appendChild(el('span', 'avatar', svg(I.user)));
      head.querySelector('.title').textContent = q;
      const t = q.match(/timer\D*(\d+)\s*(sec|min|hour)/i);
      if (t) timer(+t[1] * { sec: 1, min: 60, hour: 3600 }[t[2].toLowerCase()]);
      if (/\b(open|show)\b.*calend[ae]r/i.test(q)) {
        const y = q.match(/20\d\d/), mo = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'].findIndex(x => new RegExp('\\b' + x, 'i').test(q));
        open('Calendar', new Date(y ? +y[0] : new Date().getFullYear(), mo < 0 ? new Date().getMonth() : mo));
      }
    }
    meta.append(new Date().toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' }));
    m.appendChild(meta);
  }
  const mini = () => { app.classList.toggle('mini', msgs.children.length > 0); if (!msgs.children.length) head.querySelector('.title').textContent = 'New Chat'; };
  new MutationObserver(list => {
    list.forEach(r => r.addedNodes.forEach(n => { if (n.matches?.('.m.u,.m.a')) decorate(n); }));
    mini();
  }).observe(msgs, { childList: true });
  mini();
})();
