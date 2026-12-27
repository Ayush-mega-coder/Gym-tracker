// Vercel serverless function: estimates nutrition for foods the app doesn't know,
// using the Claude API. Optional — without ANTHROPIC_API_KEY the app falls back to
// Open Food Facts (packaged foods) and manual entry.
//
// Environment variables (Vercel → Project → Settings → Environment Variables):
//   ANTHROPIC_API_KEY   your key from console.anthropic.com
//   SUPABASE_URL        same as in config.js
//   SUPABASE_ANON_KEY   same as in config.js
//   ANTHROPIC_MODEL     optional, defaults to claude-haiku-5-5

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });

  const key = process.env.ANTHROPIC_API_KEY;
  if (!key) return res.status(501).json({ error: 'not_configured' });

  // only signed-in users of this app may use it, so strangers can't spend your credits
  const sbUrl = process.env.SUPABASE_URL, sbAnon = process.env.SUPABASE_ANON_KEY;
  if (!sbUrl || !sbAnon) return res.status(500).json({ error: 'Supabase env vars missing' });
  const auth = req.headers.authorization || '';
  if (!auth.startsWith('Bearer ')) return res.status(401).json({ error: 'Log in first' });
  const who = await fetch(sbUrl + '/auth/v1/user', { headers: { apikey: sbAnon, Authorization: auth } });
  if (!who.ok) return res.status(401).json({ error: 'Log in first' });

  let body = req.body;
  if (typeof body === 'string') { try { body = JSON.parse(body); } catch { body = {}; } }
  const items = Array.isArray(body?.items) ? body.items.filter(x => typeof x === 'string' && x.trim()).slice(0, 10).map(x => x.trim().slice(0, 120)) : [];
  if (!items.length) return res.status(400).json({ error: 'No items' });

  const prompt = `Estimate the nutrition of each food below as commonly eaten in India (home-style unless a brand or restaurant is named).
Each line may include an amount (like "2", "150 g", "1 plate"). If no amount is given, assume one typical serving.
Give values for the WHOLE amount on that line.
Reply with only a JSON array, one object per line, in the same order:
[{"name": short food name, "serving": the amount in words, "kcal": number, "protein": grams, "carbs": grams, "fat": grams}]

Foods:
${items.map((x, i) => `${i + 1}. ${x}`).join('\n')}`;

  try {
    const r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': key, 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({
        model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
        max_tokens: 1200,
        messages: [{ role: 'user', content: prompt }]
      })
    });
    if (!r.ok) return res.status(502).json({ error: 'Estimate service error ' + r.status });
    const data = await r.json();
    const text = (data.content || []).map(c => c.text || '').join('');
    const m = text.match(/\[[\s\S]*\]/);
    if (!m) return res.status(502).json({ error: 'Could not read the estimate' });
    const arr = JSON.parse(m[0]);
    const n = v => Math.max(0, Math.round((+v || 0) * 10) / 10);
    const out = items.map((raw, i) => {
      const o = arr[i] || {};
      return { raw, name: String(o.name || raw).slice(0, 60), serving: String(o.serving || '1 serving').slice(0, 40), kcal: n(o.kcal), protein: n(o.protein), carbs: n(o.carbs), fat: n(o.fat) };
    });
    return res.status(200).json({ items: out });
  } catch (e) {
    return res.status(500).json({ error: 'Estimate failed' });
  }
}
