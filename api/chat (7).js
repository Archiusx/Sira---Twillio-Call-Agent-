// Sira brain: Groq + free keyless tools (search, weather, news, wikipedia, currency, calculator)
const UA = { 'User-Agent': 'Mozilla/5.0 (Sira personal agent)' };
const dec = s => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const j = async (u) => (await fetch(u, { headers: UA })).json();
const t = async (u) => (await fetch(u, { headers: UA })).text();

// Live web search through Groq's built-in Compound system (uses the same GROQ_API_KEY).
async function compoundSearch(query) {
  const key = process.env.GROQ_API_KEY;
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), 4000);
  try {
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      signal: ctl.signal,
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model: process.env.GROQ_SEARCH_MODEL || 'groq/compound-mini',
        messages: [
          { role: 'system', content: 'Search the web and reply with the current, factual answer in at most 4 short sentences. Include key numbers and dates. No markdown, no links.' },
          { role: 'user', content: query }
        ],
        max_tokens: 500
      })
    });
    const d = await r.json();
    const srcs = [];
    (d.choices?.[0]?.message?.executed_tools || []).forEach(t => (t.search_results?.results || []).forEach(x => x.url && srcs.push({ title: x.title || x.url, url: x.url })));
    return { text: d.choices?.[0]?.message?.content || '', sources: srcs.slice(0, 8) };
  } finally { clearTimeout(timer); }
}

const TOOLS = {
  async web_search({ query }, h = {}) {
    try {
      const c = await compoundSearch(query);
      if (c.text) { h.sources = c.sources; return c.text; }
    } catch (e) {}
    try {
      const html = await t('https://html.duckduckgo.com/html/?q=' + encodeURIComponent(query));
      const links = [...html.matchAll(/class="result__a"[^>]*>([\s\S]*?)<\/a>/g)].map(m => dec(m[1]));
      const snips = [...html.matchAll(/class="result__snippet"[^>]*>([\s\S]*?)<\/a>/g)].map(m => dec(m[1]));
      const out = links.slice(0, 5).map((l, i) => `${l}: ${snips[i] || ''}`);
      if (out.length) return out.join('\n');
    } catch (e) {}
    const w = await j('https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=4&srsearch=' + encodeURIComponent(query));
    return w.query.search.map(r => `${r.title}: ${dec(r.snippet)}`).join('\n') || 'No results.';
  },
  async news({ topic }) {
    const x = await t('https://news.google.com/rss/search?hl=en-IN&gl=IN&ceid=IN:en&q=' + encodeURIComponent(topic || 'India'));
    return [...x.matchAll(/<item>[\s\S]*?<title>([\s\S]*?)<\/title>/g)].slice(0, 6).map(m => dec(m[1].replace(/<!\[CDATA\[|\]\]>/g, ''))).join('\n') || 'No news found.';
  },
  async weather({ city }) {
    const g = (await j('https://geocoding-api.open-meteo.com/v1/search?count=1&name=' + encodeURIComponent(city))).results?.[0];
    if (!g) return 'City not found.';
    const w = await j(`https://api.open-meteo.com/v1/forecast?latitude=${g.latitude}&longitude=${g.longitude}&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=3`);
    return JSON.stringify({ place: g.name + ', ' + (g.country || ''), now: w.current, days: w.daily }) + ' (weather_code: WMO code, 0 clear, 1-3 cloudy, 45-48 fog, 51-67 rain, 71-77 snow, 80-82 showers, 95+ thunderstorm)';
  },
  async wikipedia({ topic }) {
    const s = await j('https://en.wikipedia.org/w/api.php?action=query&list=search&format=json&srlimit=1&srsearch=' + encodeURIComponent(topic));
    const title = s.query.search[0]?.title;
    if (!title) return 'Nothing found.';
    return (await j('https://en.wikipedia.org/api/rest_v1/page/summary/' + encodeURIComponent(title))).extract;
  },
  async currency({ amount = 1, from, to }) {
    const r = await j(`https://api.frankfurter.app/latest?amount=${+amount}&from=${String(from).toUpperCase()}&to=${String(to).toUpperCase()}`);
    return JSON.stringify(r);
  },
  async calculator({ expression }) {
    const e = String(expression).replace(/\^/g, '**');
    if (!/^[0-9+\-*/().%\s*]+$/.test(e)) return 'Unsupported expression.';
    return String(Function('"use strict";return (' + e + ')')());
  }
};

const TOOL_PROMPT = `
TOOLS (live data). When you need current or factual info you don't reliably know, call ONE tool by replying ONLY with {"tool":"<name>","args":{...}} and nothing else. You will then receive the result and can call another tool or give your final answer in the normal {"reply","actions"} format.
- web_search {"query"}: live web search (Groq Compound): prices, sports, scores, anything current
- news {"topic"}: latest headlines
- weather {"city"}: current weather and 3-day forecast
- wikipedia {"topic"}: encyclopedic summary
- currency {"amount","from":"USD","to":"INR"}: live exchange rate
- calculator {"expression"}: exact arithmetic
ANSWER FAST. For general knowledge, explanations, definitions, advice, chit-chat, planning, reminders and tasks, answer directly from your own knowledge with NO tool. Use a tool ONLY for live data (weather, news, prices, scores, exchange rates, today's events). Keep the spoken reply to 1-2 short sentences, EXCEPT when explaining a concept or topic: then give a full 6-10 sentence explanation with 2-3 different show actions. Visual requests (checklist, diagram, image, 3D, chart) are NOT tools: never call a tool for them, put them in actions as type show. Summarize tool results briefly unless he asked for an explanation.`;

// llama-3.3-70b-versatile was retired by Groq on 16 Aug 2026. Override with GROQ_MODEL in Vercel.
const MODELS = ['openai/gpt-oss-120b'];
const isGpt = m => m.startsWith('openai/gpt-oss');

const loose = t => { t = String(t || '').replace(/```json|```/g, '').trim(); try { return JSON.parse(t); } catch (e) {} const m = t.match(/\{[\s\S]*\}/); if (m) { try { return JSON.parse(m[0]); } catch (e) {} } return null; };
const wrap = obj => ({ choices: [{ message: { content: JSON.stringify(obj) } }] });

async function callGroq(key, messages) {
  let last;
  for (const model of MODELS) {
    const payload = { model, messages, temperature: 0.7, response_format: { type: 'json_object' } };
    if (isGpt(model)) { payload.reasoning_effort = 'low'; payload.max_completion_tokens = 4000; }
    else payload.max_tokens = 800;
    const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify(payload)
    });
    let data = await r.json();
    if (r.ok) return { ok: true, data };
    // gpt-oss sometimes emits imperfect JSON: salvage it, else retry once without strict JSON mode
    if (data?.error?.code === 'json_validate_failed') {
      const fixed = loose(data.error.failed_generation);
      if (fixed && (fixed.reply || fixed.tool)) return { ok: true, data: wrap(fixed) };
      delete payload.response_format;
      const r2 = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify(payload)
      });
      const d2 = await r2.json();
      if (r2.ok) {
        const txt = d2.choices?.[0]?.message?.content || '';
        const o = loose(txt);
        return { ok: true, data: wrap(o && (o.reply || o.tool) ? o : { reply: txt.trim() || 'Sorry, say that again?', actions: [] }) };
      }
      data = d2;
    }
    last = { ok: false, status: r.status, data };
    const code = data?.error?.code || '';
    // only try the next model if this one is missing / retired / not permitted
    if (!(r.status === 404 || r.status === 403 || /model_not_found|model_decommissioned|model_permission/i.test(code))) break;
  }
  return last;
}

const LABELS = { web_search: 'Searched the web', news: 'Read the latest news', weather: 'Checked the weather', wikipedia: 'Looked up Wikipedia', currency: 'Checked exchange rates', calculator: 'Ran a calculation' };

const VIS = /(checklist|check list|diagram|flow ?chart|flow|chart|graph|3d|3 d|image|picture|photo|draw|visuali[sz]e|illustrat|show me|order of|timeline|schedule|mind ?map|flash ?cards?|quiz|planner|podcast|simulat)/i;
const VIS_HINT = `\nVISUAL REQUIRED: the user wants something shown. You MUST include at least one {"type":"show",...} action with real content. Example: {"reply":"Here it is, sir.","actions":[{"type":"show","kind":"checklist","title":"Today","items":["8:00 Morning focus","13:00 Lunch","16:00 Deep work"]}]}. Use kind flow for diagrams, timelines and processes, chart for numbers, image for pictures, 3d for 3D objects. Items and steps must be plain strings.`;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.GROQ_API_KEY;
  if (!key) return res.status(500).json({ error: 'GROQ_API_KEY is not set in Vercel env variables' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const messages = body.messages.map(m => ({ ...m }));
    if (messages[0]?.role === 'system') messages[0].content += TOOL_PROMPT;
    const lastU = [...messages].reverse().find(m => m.role === 'user')?.content || '';
    if (messages[0]?.role === 'system' && VIS.test(lastU)) messages[0].content += VIS_HINT;
    let data; const steps = [];
    for (let step = 0; step < 4; step++) {
      const out = await callGroq(key, messages);
      data = out.data;
      if (!out.ok) return res.status(out.status).json(data);
      let p; try { p = JSON.parse(data.choices[0].message.content); } catch (e) { break; }
      if (!p.tool || !TOOLS[p.tool] || step === 3) break;
      const h = {}; let result;
      try { result = await TOOLS[p.tool](p.args || {}, h); } catch (e) { result = 'Tool failed: ' + e.message; }
      steps.push({ tool: p.tool, label: LABELS[p.tool], detail: p.args?.query || p.args?.topic || p.args?.city || p.args?.expression || (p.args?.from ? p.args.from + ' to ' + p.args.to : ''), sources: h.sources || [] });
      messages.push({ role: 'assistant', content: data.choices[0].message.content });
      messages.push({ role: 'user', content: `TOOL_RESULT ${p.tool}: ${String(result).slice(0, 3500)}\nNow answer in the final JSON format {"reply","actions"}.` });
    }
    data.steps = steps;
    res.status(200).json(data);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
};
