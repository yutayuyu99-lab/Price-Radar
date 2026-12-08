export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=120, stale-while-revalidate=300');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  const q = String(req.query?.q || '').trim().slice(0, 100);
  const country = String(req.query?.country || 'FR').trim().toUpperCase();

  if (q.length < 2) {
    return res.status(400).json({ error: 'La recherche doit contenir au moins deux caractères.' });
  }
  if (!/^[A-Z]{2}$/.test(country)) {
    return res.status(400).json({ error: 'Code pays invalide.' });
  }
  if (!process.env.CLICKWISE_API_KEY) {
    return res.status(503).json({
      demo: true,
      error: 'Le catalogue de prix réel n’est pas encore configuré.',
      products: []
    });
  }

  try {
    const url = new URL('https://partners.clickwise.net/api/v1/publisher/products/');
    url.searchParams.set('q', q);
    url.searchParams.set('country', country);
    url.searchParams.set('limit', '30');

    const upstream = await fetch(url, {
      headers: { 'X-API-Key': process.env.CLICKWISE_API_KEY, Accept: 'application/json' },
      signal: AbortSignal.timeout(10000)
    });

    let body;
    try {
      body = await upstream.json();
    } catch {
      return res.status(502).json({ error: 'La source de prix a renvoyé une réponse illisible.' });
    }

    if (!upstream.ok) {
      const status = upstream.status === 429 ? 503 : 502;
      return res.status(status).json({
        error: upstream.status === 429
          ? 'La source de prix est temporairement limitée. Réessayez plus tard.'
          : 'La source de prix a refusé la demande.'
      });
    }

    if (!Array.isArray(body?.products)) {
      return res.status(502).json({ error: 'Le format du catalogue reçu est invalide.' });
    }

    const products = body.products.map((p) => {
      let offerUrl = null;
      try {
        const parsed = new URL(String(p.url || ''));
        if (parsed.protocol === 'https:') offerUrl = parsed.href;
      } catch {}

      const price = Number(p.price);
      return {
        id: String(p.id || p.gtin || offerUrl || ''),
        gtin: p.gtin || null,
        title: String(p.title || 'Produit sans nom').slice(0, 200),
        brand: String(p.brand || p.merchant?.name || '').slice(0, 100),
        category: String(p.category || 'Divers').slice(0, 80),
        price,
        currency: p.currency || 'EUR',
        image: p.image || null,
        merchant: String(p.merchant?.name || 'Marchand partenaire').slice(0, 120),
        availability: p.availability || 'unknown',
        updated_at: p.updated_at || null,
        url: offerUrl
      };
    }).filter((p) =>
      p.id && Number.isFinite(p.price) && p.price >= 0 &&
      p.currency === 'EUR' && p.url
    );

    return res.status(200).json({ source: 'clickwise', country, products });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return res.status(502).json({
      error: timedOut
        ? 'La source de prix met trop de temps à répondre. Réessayez.'
        : 'La source de prix est temporairement indisponible.'
    });
  }
}