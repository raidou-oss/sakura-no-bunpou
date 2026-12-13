// API « Offres d'emploi v2 » de France Travail (https://francetravail.io).
// Authentification OAuth2 « client credentials » : l'identifiant et le secret restent sur le serveur.

const TOKEN_URL = 'https://entreprise.francetravail.fr/connexion/oauth2/access_token?realm=%2Fpartenaire';
const SEARCH_URL = 'https://api.francetravail.io/partenaire/offresdemploi/v2/offres/search';
const SCOPE = 'api_offresdemploiv2 o2dsoffre';

let token = null;
let tokenExpires = 0;

function enabled() {
  return Boolean(process.env.FT_CLIENT_ID && process.env.FT_CLIENT_SECRET);
}

async function getToken() {
  if (token && Date.now() < tokenExpires - 60_000) return token;
  const body = new URLSearchParams({
    grant_type: 'client_credentials',
    client_id: process.env.FT_CLIENT_ID,
    client_secret: process.env.FT_CLIENT_SECRET,
    scope: SCOPE,
  });
  const res = await fetch(TOKEN_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body,
  });
  if (!res.ok) throw new Error(`France Travail : authentification refusée (${res.status})`);
  const data = await res.json();
  token = data.access_token;
  tokenExpires = Date.now() + (data.expires_in || 1400) * 1000;
  return token;
}

// Ville -> code INSEE de la commune (API publique geo.api.gouv.fr, sans clé)
const inseeCache = new Map();
async function communeCode(city) {
  const key = city.trim().toLowerCase();
  if (!key) return null;
  if (inseeCache.has(key)) return inseeCache.get(key);
  const url = `https://geo.api.gouv.fr/communes?nom=${encodeURIComponent(city)}&fields=code&boost=population&limit=1`;
  try {
    const res = await fetch(url);
    const [first] = await res.json();
    const code = first?.code || null;
    inseeCache.set(key, code);
    return code;
  } catch {
    return null;
  }
}

const EMAIL_RE = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i;

function normalize(o) {
  const contact = o.contact || {};
  // Le champ « courriel » contient parfois une phrase avec un lien : on n'en garde qu'une vraie adresse.
  const fields = [contact.courriel, contact.coordonnees1, contact.coordonnees2, contact.coordonnees3]
    .filter(Boolean).join(' ');
  const email = (fields.match(EMAIL_RE) || [])[0] || null;
  // Offre rediffusée par un site partenaire (HelloWork, etc.) : on garde son nom et son lien
  const partner = (o.origineOffre?.partenaires || [])[0] || null;
  const applyUrl = contact.urlPostulation || partner?.url || o.origineOffre?.urlOrigine
    || `https://candidat.francetravail.fr/offres/recherche/detail/${o.id}`;
  return {
    id: `ft-${o.id}`,
    source: 'francetravail',
    via: partner?.nom || null,
    title: o.intitule,
    company: o.entreprise?.nom || 'Entreprise non communiquée',
    location: o.lieuTravail?.libelle || '',
    contract: o.typeContratLibelle || o.typeContrat || '',
    time: o.dureeTravailLibelleConverti || '',
    salary: o.salaire?.libelle || o.salaire?.commentaire || '',
    description: o.description || '',
    skills: (o.competences || []).map(c => c.libelle).slice(0, 6),
    experience: o.experienceLibelle || '',
    postedAt: o.dateCreation,
    applyMethod: email ? 'email' : 'external',
    applyEmail: email,
    applyUrl,
    sourceUrl: `https://candidat.francetravail.fr/offres/recherche/detail/${o.id}`,
  };
}

const CONTRACTS = { CDI: { typeContrat: 'CDI' }, CDD: { typeContrat: 'CDD' }, 'Intérim': { typeContrat: 'MIS' }, Alternance: { alternance: 'true' } };

async function search({ q = '', city = '', contract = '', time = '', page = 1 } = {}) {
  if (!enabled()) return [];
  const start = (page - 1) * 150;
  if (start > 3000) return []; // limite de l'API
  const params = new URLSearchParams({ range: `${start}-${start + 149}`, sort: '1' });
  if (q) params.set('motsCles', q);
  const code = city ? await communeCode(city) : null;
  if (code) { params.set('commune', code); params.set('distance', '20'); }
  for (const [k, v] of Object.entries(CONTRACTS[contract] || {})) params.set(k, v);
  if (time) params.set('tempsPlein', time === 'plein' ? 'true' : 'false');

  const res = await fetch(`${SEARCH_URL}?${params}`, {
    headers: { Authorization: `Bearer ${await getToken()}`, Accept: 'application/json' },
  });
  if (res.status === 204) return [];
  if (!res.ok) throw new Error(`France Travail : recherche impossible (${res.status})`);
  const data = await res.json();
  return (data.resultats || []).map(normalize);
}

module.exports = { enabled, search };
