// Optional human-like voice via Groq Orpheus TTS. Falls back to browser voice if unavailable.
module.exports = async (req, res) => {
  if (req.method !== 'POST') return res.status(405).end();
  const key = process.env.GROQ_API_KEY;
  if (!key) return res.status(500).json({ error: 'GROQ_API_KEY missing' });
  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body;
    const r = await fetch('https://api.groq.com/openai/v1/audio/speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + key },
      body: JSON.stringify({
        model: process.env.GROQ_TTS_MODEL || 'canopylabs/orpheus-v1-english',
        voice: process.env.GROQ_TTS_VOICE || 'daniel',
        input: String(body.text || '').slice(0, 195),
        response_format: 'wav'
      })
    });
    if (!r.ok) return res.status(r.status).send(await r.text());
    res.setHeader('Content-Type', 'audio/wav');
    res.send(Buffer.from(await r.arrayBuffer()));
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
};
