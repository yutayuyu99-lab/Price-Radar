export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }

  const q = String(req.query?.q || '').trim().slice(0, 200);
  const country = String(req.query?.country || 'FR').trim().toUpperCase();
  const limit = Math.min(30, Math.max(1, Number(req.query?.limit) || 20));
  const offset = Math.max(0, Number(req.query?.offset) || 0);

  if (q.length < 3) return res.status(400).json({ error: 'Saisissez au moins trois caractères.' });
  if (!/^[A-Z]{2}$/.test(country)) return res.status(400).json({ error: 'Code pays invalide.' });
  if (!process.env.CLICKWISE_API_KEY) {
    return res.status(503).json({
      provider: 'clickwise',
      configured: false,
      error: 'Le catalogue marchand n’est pas connecté. Les offres réelles ne peuvent pas encore être affichées.',
      products: []
    });
  }

  try {
    const url = new URL('https://partners.clickwise.net/api/v1/publisher/products/');
    url.searchParams.set('q', q);
    url.searchParams.set('country', country);
    url.searchParams.set('limit', String(limit));
    url.searchParams.set('offset', String(offset));
    const upstream = await fetch(url, {
      headers: { 'X-API-Key': process.env.CLICKWISE_API_KEY, Accept: 'application/json' },
      signal: AbortSignal.timeout(12000)
    });
    let body;
    try { body = await upstream.json(); }
    catch { return res.status(502).json({ error: 'Le catalogue marchand a renvoyé une réponse illisible.' }); }

    if (!upstream.ok) {
      const status = upstream.status === 429 ? 503 : upstream.status;
      return res.status(status).json({
        error: upstream.status === 401 || upstream.status === 403
          ? 'La clé du catalogue est invalide ou ne possède pas les droits nécessaires.'
          : upstream.status === 429
            ? 'Limite de recherches atteinte. Réessayez plus tard.'
            : 'Le catalogue marchand est momentanément indisponible.'
      });
    }
    if (!Array.isArray(body?.products)) return res.status(502).json({ error: 'Format de catalogue inattendu.' });

    const products = body.products.map((p) => {
      let offerUrl = null;
      try {
        const parsed = new URL(String(p.url || ''));
        if (parsed.protocol === 'https:') offerUrl = parsed.href;
      } catch {}
      const price = Number(p.price);
      const merchant = typeof p.merchant === 'string' ? p.merchant : p.merchant?.name;
      return {
        id: String(p.id || p.gtin || offerUrl || ''),
        gtin: p.gtin ? String(p.gtin) : null,
        title: String(p.title || 'Produit sans nom').slice(0, 200),
        brand: String(p.brand || '').slice(0, 100),
        category: String(p.category || 'Divers').slice(0, 80),
        price,
        currency: String(p.currency || ''),
        image: p.image || p.image_link || null,
        merchant: String(merchant || 'Marchand partenaire').slice(0, 120),
        availability: String(p.availability || 'unknown'),
        updated_at: p.updated_at || null,
        url: offerUrl,
        country
      };
    }).filter((p) => p.id && Number.isFinite(p.price) && p.price >= 0 && p.currency === 'EUR' && p.url);

    return res.status(200).json({
      provider: 'clickwise',
      configured: true,
      country,
      products,
      next_offset: body.next_offset ?? null,
      note: 'Offres issues des programmes marchands accessibles à ce compte, pas de tout Internet.'
    });
  } catch (error) {
    return res.status(502).json({
      error: error?.name === 'TimeoutError' || error?.name === 'AbortError'
        ? 'Le catalogue met trop de temps à répondre.'
        : 'Impossible de joindre le catalogue marchand.'
    });
  }
}