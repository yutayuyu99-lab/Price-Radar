export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store');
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

  const checks = [];
  let domainCreated = null;
  try {
    const rdap = await fetch('https://rdap.org/domain/' + encodeURIComponent(host), {
      headers: { Accept: 'application/rdap+json, application/json' },
      signal: AbortSignal.timeout(7000)
    });
    if (rdap.ok) {
      const record = await rdap.json();
      const event = Array.isArray(record.events) && record.events.find((e) =>
        ['registration', 'registered'].includes(String(e.eventAction || '').toLowerCase())
      );
      if (event?.eventDate) domainCreated = event.eventDate;
      checks.push({ name: 'Enregistrement du domaine', status: domainCreated ? 'available' : 'unknown',
        detail: domainCreated ? 'Date d’enregistrement trouvée dans le registre RDAP.' : 'Date non communiquée par le registre.' });
    } else {
      checks.push({ name: 'Enregistrement du domaine', status: 'unknown', detail: 'Registre RDAP indisponible pour ce domaine.' });
    }
  } catch {
    checks.push({ name: 'Enregistrement du domaine', status: 'unknown', detail: 'Vérification RDAP impossible actuellement.' });
  }

  let threatStatus = 'unknown';
  if (process.env.GOOGLE_WEBRISK_API_KEY) {
    try {
      const riskUrl = new URL('https://webrisk.googleapis.com/v1/uris:search');
      riskUrl.searchParams.set('uri', target.href);
      riskUrl.searchParams.append('threatTypes', 'MALWARE');
      riskUrl.searchParams.append('threatTypes', 'SOCIAL_ENGINEERING');
      riskUrl.searchParams.append('threatTypes', 'UNWANTED_SOFTWARE');
      riskUrl.searchParams.set('key', process.env.GOOGLE_WEBRISK_API_KEY);
      const response = await fetch(riskUrl, { signal: AbortSignal.timeout(7000) });
      if (response.ok) {
        const data = await response.json();
        threatStatus = data.threat ? 'threat' : 'no_match';
        checks.push({ name: 'Base de menaces Web Risk', status: threatStatus,
          detail: data.threat ? 'Correspondance avec une menace répertoriée.' : 'Aucune correspondance trouvée dans les catégories interrogées.' });
      } else {
        checks.push({ name: 'Base de menaces Web Risk', status: 'unknown', detail: 'Service de vérification indisponible ou clé non autorisée.' });
      }
    } catch {
      checks.push({ name: 'Base de menaces Web Risk', status: 'unknown', detail: 'Vérification des menaces impossible actuellement.' });
    }
  } else {
    checks.push({ name: 'Base de menaces Web Risk', status: 'not_configured', detail: 'Source de sécurité non connectée.' });
  }

  const ageDays = domainCreated ? Math.max(0, Math.floor((Date.now() - new Date(domainCreated).getTime()) / 86400000)) : null;
  if (ageDays !== null) checks.push({
    name: 'Ancienneté du domaine',
    status: ageDays < 30 ? 'caution' : 'info',
    detail: ageDays < 30 ? 'Domaine récent : prudence renforcée recommandée.' : 'Domaine enregistré depuis ' + ageDays + ' jours.'
  });
  const verdict = threatStatus === 'threat' ? 'danger'
    : threatStatus === 'no_match' ? 'no_known_match'
    : 'incomplete';
  return res.status(200).json({
    domain: host,
    https: true,
    verdict,
    domain_created: domainCreated,
    checks,
    disclaimer: 'Cette vérification ne certifie pas un vendeur. L’absence de menace connue ne garantit pas la fiabilité, l’honnêteté ni la livraison du produit.'
  });
}