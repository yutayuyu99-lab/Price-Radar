export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'public, max-age=60, stale-while-revalidate=300');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  if (req.method !== 'GET') {
    res.setHeader('Allow', 'GET');
    return res.status(405).json({ error: 'Méthode non autorisée.' });
  }
  let target;
  try { target = new URL(String(req.query?.url || '')); }
  catch { return res.status(400).json({ error: 'Adresse de site invalide.' }); }
  if (target.protocol !== 'https:' || target.username || target.password) {
    return res.status(400).json({ error: 'Seules les adresses HTTPS publiques sont acceptées.' });
  }
  const host = target.hostname.toLowerCase();
  if (!host.includes('.') || host === 'localhost' || /^\d{1,3}(\.\d{1,3}){3}$/.test(host)) {
    return res.status(400).json({ error: 'Nom de domaine non pris en charge.' });
  }

  const [threatResult, rdapResult] = await Promise.allSettled([
    fetch('https://api.destroy.tools/v1/check?domain=' + encodeURIComponent(host), {
      headers: { Accept: 'application/json' }, signal: AbortSignal.timeout(8000)
    }),
    fetch('https://rdap.org/domain/' + encodeURIComponent(host), {
      headers: { Accept: 'application/rdap+json, application/json' }, signal: AbortSignal.timeout(8000)
    })
  ]);
  const checks = [];
  let threat = null, domainCreated = null;
  if (threatResult.status === 'fulfilled' && threatResult.value.ok) {
    try {
      const data = await threatResult.value.json();
      threat = data;
      if (data.threat === true) {
        checks.push({ name: 'PhishDestroy — menaces répertoriées', status: 'threat', detail: 'Ce domaine correspond à une menace répertoriée. Niveau : ' + String(data.severity || 'non précisé') + (Number.isFinite(Number(data.risk_score)) ? ' · score : ' + data.risk_score + '/100.' : '.') });
      } else if (data.suspicious === true) {
        checks.push({ name: 'PhishDestroy — signal heuristique', status: 'caution', detail: 'Des caractéristiques suspectes ont été relevées. Ce signal demande une vérification humaine.' });
      } else {
        checks.push({ name: 'PhishDestroy — base de menaces', status: 'no_match', detail: 'Aucune correspondance connue dans les données consultées. Cela ne prouve pas que le vendeur est fiable.' });
      }
      if (Array.isArray(data.lists) && data.lists.length) {
        checks.push({ name: 'Listes correspondantes', status: 'info', detail: data.lists.map((x) => typeof x === 'string' ? x : x.name || '').filter(Boolean).join(', ') });
      }
    } catch {
      checks.push({ name: 'PhishDestroy', status: 'unknown', detail: 'Réponse de sécurité illisible.' });
    }
  } else {
    checks.push({ name: 'PhishDestroy', status: 'unknown', detail: 'Service de menaces indisponible pour le moment.' });
  }

  if (rdapResult.status === 'fulfilled' && rdapResult.value.ok) {
    try {
      const record = await rdapResult.value.json();
      const event = Array.isArray(record.events) && record.events.find((e) =>
        ['registration', 'registered'].includes(String(e.eventAction || '').toLowerCase())
      );
      if (event?.eventDate) domainCreated = event.eventDate;
      checks.push({ name: 'Registre RDAP', status: domainCreated ? 'available' : 'unknown',
        detail: domainCreated ? 'Date d’enregistrement : ' + domainCreated : 'Date de création non communiquée.' });
    } catch {
      checks.push({ name: 'Registre RDAP', status: 'unknown', detail: 'Réponse du registre illisible.' });
    }
  } else {
    checks.push({ name: 'Registre RDAP', status: 'unknown', detail: 'Registre de domaines indisponible.' });
  }

  const ageDays = domainCreated ? Math.max(0, Math.floor((Date.now() - new Date(domainCreated).getTime()) / 86400000)) : null;
  if (ageDays !== null) checks.push({
    name: 'Ancienneté du domaine',
    status: ageDays < 30 ? 'caution' : 'info',
    detail: ageDays < 30 ? 'Domaine récent : prudence renforcée recommandée.' : 'Domaine enregistré depuis ' + ageDays + ' jours.'
  });
  const verdict = threat?.threat === true ? 'danger'
    : threat?.suspicious === true ? 'caution'
    : threatResult.status === 'fulfilled' && threatResult.value.ok ? 'no_known_match'
    : 'incomplete';
  return res.status(200).json({
    domain: host, https: true, verdict, domain_created: domainCreated, checks,
    disclaimer: 'Contrôle gratuit fondé sur des listes de menaces et les données du registre. Un résultat sans correspondance ne garantit ni l’honnêteté du vendeur, ni la qualité du produit, ni la livraison.'
  });
}