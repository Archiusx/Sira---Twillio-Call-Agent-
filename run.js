// Runs learner code in a remote sandbox (Judge0). Never executes code on Vercel itself.
const LANG = { c: 50, cpp: 54, python: 71, javascript: 63, java: 62 };
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body || {};
    const lang = String(body.language || 'c').toLowerCase().replace('c++', 'cpp');
    const id = LANG[lang], code = String(body.code || '');
    if (!id) return res.status(400).json({ error: 'Language not supported' });
    if (!code.trim() || code.length > 8000) return res.status(400).json({ error: 'Code is empty or too long' });
    const base = (process.env.JUDGE0_URL || 'https://ce.judge0.com').replace(/\/$/, '');
    const headers = { 'Content-Type': 'application/json' };
    if (process.env.JUDGE0_KEY) { headers['X-RapidAPI-Key'] = process.env.JUDGE0_KEY; headers['X-RapidAPI-Host'] = process.env.JUDGE0_HOST || new URL(base).host; }
    const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 15000);
    const r = await fetch(base + '/submissions?base64_encoded=false&wait=true', { method: 'POST', headers, signal: ctl.signal, body: JSON.stringify({ source_code: code, language_id: id, stdin: String(body.stdin || '').slice(0, 1000), cpu_time_limit: 3, wall_time_limit: 8, memory_limit: 128000 }) });
    clearTimeout(t);
    const d = await r.json();
    if (!r.ok) return res.status(502).json({ error: d.error || d.message || 'Sandbox error ' + r.status });
    res.status(200).json({ stdout: d.stdout || '', stderr: d.stderr || '', compile: d.compile_output || '', status: d.status?.description || '', time: d.time });
  } catch (e) {
    res.status(500).json({ error: e.name === 'AbortError' ? 'Sandbox timed out' : 'Sandbox unreachable' });
  }
};
