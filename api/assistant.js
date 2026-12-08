export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Méthode non autorisée' });
  const token = String(req.headers.authorization || '').replace(/^Bearer\\s+/i, '');
  if (!token || !process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) return res.status(401).json({ error: 'Connexion requise.' });
  try {
    const auth = await fetch(`${process.env.SUPABASE_URL}/auth/v1/user`, {
      headers: { apikey: process.env.SUPABASE_ANON_KEY, Authorization: `Bearer ${token}` }
    });
    if (!auth.ok || !(await auth.json()).id) return res.status(401).json({ error: 'Session invalide.' });
    if (!process.env.OPENAI_API_KEY) return res.status(503).json({ error: 'Service IA non configuré.' });
    const question = String(req.body?.question || '').trim().slice(0, 1200);
    if (question.length < 2) return res.status(400).json({ error: 'Question trop courte.' });
    const products = Array.isArray(req.body?.products) ? req.body.products.slice(0, 12).map(p => ({
      name: String(p.name || '').slice(0, 120), price: Number(p.price) || null, source: String(p.source || 'unknown')
    })) : [];
    const response = await fetch('https://api.openai.com/v1/responses', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.OPENAI_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4.1-mini',
        instructions: 'Tu es Radar AI, assistant de comparaison de prix. Réponds en français, clairement et sans pression commerciale. Ne prétends jamais connaître un prix en direct sans source et date explicites. Distingue données de démonstration et offres réelles. Ne garantis jamais une baisse future. Conseille de vérifier livraison, disponibilité, vendeur et prix final.',
        input: `Question : ${question}\\nProduits suivis (données du navigateur, non vérifiées indépendamment) : ${JSON.stringify(products)}`
      }),
      signal: AbortSignal.timeout(20000)
    });
    const data = await response.json();
    if (!response.ok) return res.status(502).json({ error: 'Le service IA ne répond pas pour le moment.' });
    const answer = data.output?.flatMap(item => item.content || []).filter(c => c.type === 'output_text').map(c => c.text).join('\\n').trim();
    if (!answer) return res.status(502).json({ error: 'Réponse IA vide.' });
    return res.status(200).json({ answer });
  } catch {
    return res.status(502).json({ error: 'Impossible de joindre le copilote pour le moment.' });
  }
}