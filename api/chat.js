// Sira brain: Groq + free keyless tools (search, weather, news, wikipedia, currency, calculator)
const UA = { 'User-Agent': 'Mozilla/5.0 (Sira personal agent)' };
const dec = s => String(s).replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;|&#39;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').trim();
const j = async (u) => (await fetch(u, { headers: UA })).json();
const t = async (u) => (await fetch(u, { headers: UA })).text();

const TOOLS = {
  async web_search({ query }) {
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
TOOLS (free, live data). When you need current or factual info you don't reliably know, call ONE tool by replying ONLY with {"tool":"<name>","args":{...}} and nothing else. You will then receive the result and can call another tool or give your final answer in the normal {"reply","actions"} format.
- web_search {"query"}: general web lookup, prices, sports, anything current
- news {"topic"}: latest headlines
- weather {"city"}: current weather and 3-day forecast
- wikipedia {"topic"}: encyclopedic summary
- currency {"amount","from":"USD","to":"INR"}: live exchange rate
- calculator {"expression"}: exact arithmetic
Do not use tools for chit-chat, planning, reminders or tasks. Summarize results in one or two spoken sentences.`;

module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  const key = process.env.GROQ_API_KEY;
  if (!key) return res.status(500).json({ error: 'GROQ_API_KEY is not set in Vercel env variables' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const messages = body.messages.map(m => ({ ...m }));
    if (messages[0]?.role === 'system') messages[0].content += TOOL_PROMPT;
    let data;
    for (let step = 0; step < 4; step++) {
      const r = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
        body: JSON.stringify({
          model: process.env.GROQ_MODEL || 'llama-3.3-70b-versatile',
          messages, temperature: 0.7, max_tokens: 600,
          response_format: { type: 'json_object' }
        })
      });
      data = await r.json();
      if (!r.ok) return res.status(r.status).json(data);
      let p; try { p = JSON.parse(data.choices[0].message.content); } catch (e) { break; }
      if (!p.tool || !TOOLS[p.tool] || step === 3) break;
      let result;
      try { result = await TOOLS[p.tool](p.args || {}); } catch (e) { result = 'Tool failed: ' + e.message; }
      messages.push({ role: 'assistant', content: data.choices[0].message.content });
      messages.push({ role: 'user', content: `TOOL_RESULT ${p.tool}: ${String(result).slice(0, 3500)}\nNow answer in the final JSON format {"reply","actions"}.` });
    }
    res.status(200).json(data);
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
};
