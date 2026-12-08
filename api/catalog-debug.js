export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') return res.status(405).json({ error: 'GET only' });
  const q = String(req.query?.q || 'iphone').slice(0, 120);
  try {
    const url = new URL('https://pricelists.org/api/v1/search');
    url.searchParams.set('q', q);
    const upstream = await fetch(url, { headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(10000) });
    const text = await upstream.text();
    let data;
    try { data = JSON.parse(text); } catch { data = null; }
    const keys = data && typeof data === 'object' ? Object.keys(data) : [];
    const arrays = {};
    for (const [key, value] of Object.entries(data || {})) if (Array.isArray(value)) arrays[key] = { count: value.length, first: value[0] || null };
    return res.status(200).json({ upstream_status: upstream.status, keys, arrays, sample: data && !Object.keys(arrays).length ? data : undefined, raw_preview: !data ? text.slice(0, 500) : undefined });
  } catch (e) { return res.status(502).json({ error: String(e?.message || e) }); }
}