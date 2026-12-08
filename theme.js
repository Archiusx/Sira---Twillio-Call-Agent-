(() => {
  const root = document.documentElement, app = document.getElementById('app'), msgs = document.getElementById('msgs');
  const b = document.createElement('button');
  b.className = 'ib'; b.id = 'themeBtn';
  const set = t => {
    root.dataset.theme = t; b.textContent = t === 'light' ? '☾' : '☀';
    b.setAttribute('aria-label', t === 'light' ? 'Switch to dark mode' : 'Switch to light mode');
    try { localStorage.setItem('sira.theme', t); } catch (e) {}
  };
  b.onclick = () => set(root.dataset.theme === 'light' ? 'dark' : 'light');
  const head = app.querySelector('header'); head.insertBefore(b, document.getElementById('clearBtn'));
  let saved; try { saved = localStorage.getItem('sira.theme'); } catch (e) {}
  set(saved || 'light');
  // Shrink the orb once a conversation exists
  const mini = () => app.classList.toggle('mini', msgs.children.length > 0);
  new MutationObserver(mini).observe(msgs, { childList: true }); mini();
})();
