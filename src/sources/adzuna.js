// API Adzuna (https://developer.adzuna.com) : agrégateur, chaque annonce renvoie vers sa page d'origine.
// Pas d'e-mail de contact : ces offres sont « à finaliser sur le site ».

function enabled() {
  return Boolean(process.env.ADZUNA_APP_ID && process.env.ADZUNA_APP_KEY);
}

function stripHtml(s = '') {
  return s.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
}

function money(n) {
  return Math.round(n).toLocaleString('fr-FR');
}

function normalize(o) {
  let salary = '';
  if (o.salary_min && o.salary_max && !o.salary_is_predicted) {
    salary = o.salary_min === o.salary_max
      ? `${money(o.salary_min)} € / an`
      : `${money(o.salary_min)} à ${money(o.salary_max)} € / an`;
  }
  const contract = o.contract_type === 'permanent' ? 'CDI' : o.contract_type === 'contract' ? 'CDD' : '';
  return {
    id: `az-${o.id}`,
    source: 'adzuna',
    title: stripHtml(o.title),
    company: o.company?.display_name || 'Entreprise non communiquée',
    location: o.location?.display_name || '',
    contract,
    time: o.contract_time === 'full_time' ? 'Temps plein' : o.contract_time === 'part_time' ? 'Temps partiel' : '',
    salary,
    description: stripHtml(o.description),
    skills: [],
    postedAt: o.created,
    applyMethod: 'external',
    applyEmail: null,
    applyUrl: o.redirect_url,
    sourceUrl: o.redirect_url,
  };
}

async function search({ q = '', city = '', contract = '', time = '', page = 1 } = {}) {
  if (!enabled()) return [];
  const params = new URLSearchParams({
    app_id: process.env.ADZUNA_APP_ID,
    app_key: process.env.ADZUNA_APP_KEY,
    results_per_page: '50',
    'content-type': 'application/json',
    sort_by: 'date',
  });
  let what = q;
  if (contract === 'CDI') params.set('permanent', '1');
  else if (contract === 'CDD') params.set('contract', '1');
  else if (contract) what = `${q} ${contract.toLowerCase()}`.trim();
  if (what) params.set('what', what);
  if (time === 'plein') params.set('full_time', '1'); else if (time === 'partiel') params.set('part_time', '1');
  if (city) { params.set('where', city); params.set('distance', '20'); }

  const res = await fetch(`https://api.adzuna.com/v1/api/jobs/fr/search/${page}?${params}`);
  if (!res.ok) throw new Error(`Adzuna : recherche impossible (${res.status})`);
  const data = await res.json();
  return (data.results || []).map(normalize);
}

module.exports = { enabled, search };
