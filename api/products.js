export default async function handler(req, res) {
  res.setHeader('Cache-Control', 's-maxage=300, stale-while-revalidate=600');
  if (req.method !== 'GET') return res.status(405).json({ error: 'Méthode non autorisée' });
  const q = String(req.query.q || '').trim().slice(0, 100);
  const country = String(req.query.country || 'FR').toUpperCase();
  if (q.length < 2) return res.status(400).json({ error: 'La recherche doit contenir au moins deux caractères.' });
  if (!/^[A-Z]{2}$/.test(country)) return res.status(400).json({ error: 'Pays invalide.' });
  if (!process.env.CLICKWISE_API_KEY) return res.status(503).json({ demo: true, error: 'Source de catalogue non configurée.', products: [] });
  try {
    const url = new URL('https://partners.clickwise.net/api/v1/publisher/products/');
    url.searchParams.set('q', q); url.searchParams.set('country', country); url.searchParams.set('limit', '30');
    const upstream = await fetch(url, { headers: { 'X-API-Key': process.env.CLICKWISE_API_KEY }, signal: AbortSignal.timeout(12000) });
    const body = await upstream.json();
    if (!upstream.ok) return res.status(upstream.status).json({ error: body?.error?.message || 'La source de prix a refusé la demande.' });
    const products = (body.products || []).map(p => ({
      id: String(p.id || p.gtin || ''), gtin: p.gtin || null, title: p.title || 'Produit sans nom',
      brand: p.brand || p.merchant?.name || '', category: p.category || 'Divers',
      price: Number(p.price), currency: p.currency || 'EUR', image: p.image || null,
      merchant: p.merchant?.name || 'Marchand partenaire', availability: p.availability || 'unknown',
      updated_at: p.updated_at || null, url: p.url || null
    })).filter(p => Number.isFinite(p.price) && p.price >= 0 && p.url);
    return res.status(200).json({ source: 'clickwise', country, products });
  } catch {
    return res.status(502).json({ error: 'La source de prix est temporairement indisponible.' });
  }
}