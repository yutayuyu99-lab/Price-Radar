export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=30, stale-while-revalidate=120');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }
  const q = String(req.query?.q || '').trim().slice(0, 200);
  const country = String(req.query?.country || 'FR').trim().toUpperCase();
  const limit = Math.min(30, Math.max(1, Number(req.query?.limit) || 20));
  if (q.length < 2) return res.status(400).json({ error: 'Saisissez au moins deux caractères.' });
  if (!/^[A-Z]{2}$/.test(country)) return res.status(400).json({ error: 'Code pays invalide.' });

  try {
    const upstream = await fetch('https://pricelists.org/api/agent/v1/search', {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query: q,
        limit,
        currency: 'EUR',
        locale: 'fr-FR',
        rankings: ['cheapest', 'best']
      }),
      signal: AbortSignal.timeout(12000)
    });
    let body;
    try { body = await upstream.json(); }
    catch { return res.status(502).json({ error: 'Le catalogue public a renvoyé une réponse illisible.' }); }
    if (!upstream.ok) {
      return res.status(upstream.status === 429 ? 503 : 502).json({
        error: upstream.status === 429
          ? 'Limite temporaire du catalogue gratuit atteinte. Attendez avant de réessayer.'
          : 'Le catalogue public est momentanément indisponible.'
      });
    }
    const rankings = body?.rankings || {};
    const allOffers = [
      ...(Array.isArray(rankings.best?.offers) ? rankings.best.offers : []),
      ...(Array.isArray(rankings.cheapest?.offers) ? rankings.cheapest.offers : [])
    ];
    const seen = new Set();
    const products = allOffers.map((offer) => {
      const product = offer?.product || {};
      const merchant = offer?.merchant || {};
      const pricing = offer?.pricing || {};
      const links = offer?.links || {};
      let url = null, image = null;
      try { const u = new URL(String(links.offerUrl || links.checkoutUrl || '')); if (u.protocol === 'https:') url = u.href; } catch {}
      try { const u = new URL(String(product.imageUrl || '')); if (u.protocol === 'https:') image = u.href; } catch {}
      const price = Number(pricing.itemPrice);
      const currency = String(pricing.currency || '').toUpperCase();
      const id = String(offer.offerId || product.id || '');
      if (!id || seen.has(id) || !product.title || !url || !Number.isFinite(price) || price < 0 || currency !== 'EUR') return null;
      seen.add(id);
      return {
        id,
        product_id: String(product.id || ''),
        name: String(product.title).slice(0, 200),
        brand: '',
        category: 'Divers',
        price,
        currency,
        image,
        merchant: String(merchant.name || 'Marchand référencé').slice(0, 120),
        merchant_id: String(merchant.id || ''),
        merchant_country: String(merchant.country || ''),
        credibility_score: Number.isFinite(Number(merchant.credibilityScore)) ? Number(merchant.credibilityScore) : null,
        rating_avg: Number.isFinite(Number(merchant.signals?.ratingAvg)) ? Number(merchant.signals.ratingAvg) : null,
        rating_count: Number.isFinite(Number(merchant.signals?.ratingCount)) ? Number(merchant.signals.ratingCount) : 0,
        availability: String(offer.availability?.status || 'unknown'),
        updated_at: offer.availability?.checkedAt || null,
        historical_low: Number.isFinite(Number(pricing.historicalLow)) ? Number(pricing.historicalLow) : null,
        url,
        country: merchant.country || null
      };
    }).filter(Boolean);
    return res.status(200).json({
      provider: 'Pricelists.org public API',
      configured: true,
      destination_country: country,
      products,
      count: products.length,
      source_result_groups: Object.keys(rankings),
      source_offer_counts: Object.fromEntries(Object.entries(rankings).map(([key, value]) => [key, Array.isArray(value?.offers) ? value.offers.length : 0])),
      note: 'Offres issues du catalogue public. Le nombre de vendeurs et de pays dépend de la couverture réelle de la base.'
    });
  } catch (error) {
    return res.status(502).json({
      error: error?.name === 'TimeoutError' || error?.name === 'AbortError'
        ? 'Le catalogue met trop de temps à répondre.'
        : 'Impossible de joindre le catalogue public.'
    });
  }
}