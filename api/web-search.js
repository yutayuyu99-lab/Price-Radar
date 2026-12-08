export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }
  const q = String(req.query?.q || '').trim().slice(0, 300);
  const country = String(req.query?.country || 'ALL').trim().toUpperCase();
  const language = String(req.query?.language || 'fr').trim().toLowerCase();
  if (q.length < 2) return res.status(400).json({ error: 'Saisissez au moins deux caractères.' });
  if (!(country === 'ALL' || /^[A-Z]{2}$/.test(country))) return res.status(400).json({ error: 'Pays invalide.' });
  if (!/^[a-z]{2,3}$/.test(language)) return res.status(400).json({ error: 'Langue invalide.' });
  if (!process.env.BRAVE_SEARCH_API_KEY) {
    return res.status(503).json({
      provider: 'brave',
      configured: false,
      error: 'La recherche Web mondiale n’est pas encore connectée.',
      results: []
    });
  }
  try {
    const url = new URL('https://api.search.brave.com/res/v1/web/search');
    url.searchParams.set('q', q);
    url.searchParams.set('country', country);
    url.searchParams.set('search_lang', language);
    url.searchParams.set('count', '20');
    url.searchParams.set('safesearch', 'strict');
    url.searchParams.set('result_filter', 'web');
    const upstream = await fetch(url, {
      headers: { 'X-Subscription-Token': process.env.BRAVE_SEARCH_API_KEY, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000)
    });
    let body;
    try { body = await upstream.json(); }
    catch { return res.status(502).json({ error: 'Le moteur Web a renvoyé une réponse illisible.' }); }
    if (!upstream.ok) {
      return res.status(upstream.status === 429 ? 503 : 502).json({
        error: upstream.status === 401 || upstream.status === 403
          ? 'La clé du moteur Web est invalide ou inactive.'
          : upstream.status === 429
            ? 'Limite de recherches Web atteinte.'
            : 'Le moteur Web est momentanément indisponible.'
      });
    }
    const results = (Array.isArray(body?.web?.results) ? body.web.results : []).map((r) => {
      let parsed;
      try { parsed = new URL(String(r.url || '')); } catch { return null; }
      if (parsed.protocol !== 'https:') return null;
      return {
        title: String(r.title || 'Page sans titre').slice(0, 220),
        url: parsed.href,
        domain: parsed.hostname,
        description: String(r.description || '').slice(0, 600),
        age: r.age || null,
        fetched_at: r.page_age || null
      };
    }).filter(Boolean);
    return res.status(200).json({
      provider: 'Brave Search',
      configured: true,
      scope: country === 'ALL' ? 'index mondial, résultats classés' : country,
      results
    });
  } catch (error) {
    return res.status(502).json({
      error: error?.name === 'TimeoutError' || error?.name === 'AbortError'
        ? 'La recherche Web a dépassé le délai autorisé.'
        : 'Impossible de joindre le moteur Web.'
    });
  }
}