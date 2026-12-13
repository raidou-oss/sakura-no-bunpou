// Génération du CV, de la lettre et de l'e-mail adaptés à une offre, via Claude (Anthropic) ou OpenAI.
// La clé API reste sur le serveur. Sans clé : un CV standard est produit à partir du profil, sans IA.

const RULES = `Tu es un recruteur expérimenté en France. Tu rédiges une candidature adaptée à UNE offre précise, à partir UNIQUEMENT des informations du profil fourni.

Règles absolues :
1. N'invente rien : aucun diplôme, poste, entreprise, date, chiffre, outil, langue, certification ou qualité qui ne figure pas dans le profil. Tu peux reformuler, sélectionner, réordonner et mettre en avant ce qui correspond à l'offre.
2. Si l'offre demande quelque chose que le profil n'a pas, n'en parle pas, ou valorise un point réel et proche, sans jamais prétendre l'avoir.
3. Français correct, ton professionnel et naturel, pas de formules creuses, aucun texte entre crochets à compléter.
4. CV : "titre" adapté au poste visé ; "accroche" de 2 ou 3 phrases ; "competences" (6 à 10) en priorisant celles de l'offre que le candidat possède vraiment ; "experiences" triées par pertinence, 2 à 4 "points" chacune commençant par un verbe d'action ; "projets" : uniquement les projets personnels du profil, décrits honnêtement, ceux qui touchent l'offre en premier ; "formations" ; "langues" ; "interets". Dans la lettre, cite un projet personnel s'il est vraiment lié au poste.
5. "lettre" : 180 à 260 mots, commence par "Madame, Monsieur,", explique ce qui attire dans ce poste et cette entreprise, ce que le candidat apporte avec des exemples tirés du profil, sa disponibilité et la demande d'entretien, une formule de politesse, puis le prénom et le nom. Paragraphes séparés par une ligne vide.
6. "email" : "objet" du type "Candidature – <intitulé du poste>" et "corps" de 50 à 90 mots qui mentionne le CV et la lettre en pièces jointes, signé du prénom et du nom.
7. Si un EXEMPLE DE LETTRE DU CANDIDAT est fourni, écris la lettre et l'e-mail dans son style : même ton, même niveau de langue, même longueur de phrases, mêmes tournures et formules habituelles. Ne recopie aucune phrase entière de l'exemple et n'en reprends aucun fait (entreprise, poste, expérience, chiffre) absent du profil.

Réponds UNIQUEMENT avec un objet JSON valide, sans texte autour, au format :
{"cv":{"titre":"","accroche":"","competences":[""],"experiences":[{"poste":"","entreprise":"","lieu":"","periode":"","points":[""]}],"projets":[{"nom":"","description":""}],"formations":[{"diplome":"","ecole":"","annee":""}],"langues":[""],"interets":[""]},"lettre":"","email":{"objet":"","corps":""}}`;

const PARSE_RULES = `Tu transformes le texte brut d'un CV en profil structuré. Recopie uniquement ce qui figure dans le texte, sans rien inventer ; laisse une chaîne vide quand une information manque.
Réponds UNIQUEMENT avec un objet JSON valide au format :
{"prenom":"","nom":"","email":"","telephone":"","ville":"","titre":"","accroche":"","experiences":[{"poste":"","entreprise":"","lieu":"","debut":"","fin":"","missions":"une mission par ligne"}],"formations":[{"diplome":"","ecole":"","annee":""}],"projets":[{"nom":"","description":"","lien":""}],"competences":"séparées par des virgules","langues":"séparées par des virgules","interets":"séparés par des virgules","permis":""}`;

function offerText(o) {
  return [
    `Intitulé : ${o.title}`,
    `Entreprise : ${o.company}`,
    `Lieu : ${o.location || 'non précisé'}`,
    `Contrat : ${o.contract || 'non précisé'}`,
    o.skills?.length ? `Compétences demandées : ${o.skills.join(', ')}` : '',
    `Description :\n${(o.description || '').slice(0, 5000)}`,
  ].filter(Boolean).join('\n');
}

function profileForPrompt(p) {
  const { isExample, style, ...rest } = p;
  return JSON.stringify(rest, null, 1);
}

function applicationPrompt(profile, offer) {
  const style = profile.style ? `\n\nEXEMPLE DE LETTRE DU CANDIDAT (pour le style uniquement) :\n${String(profile.style).slice(0, 6000)}` : '';
  return `PROFIL DU CANDIDAT (JSON) :\n${profileForPrompt(profile)}${style}\n\nOFFRE :\n${offerText(offer)}`;
}

function provider() {
  const want = (process.env.LLM_PROVIDER || 'anthropic').toLowerCase();
  if (want === 'openai' && process.env.OPENAI_API_KEY) return 'openai';
  if (process.env.ANTHROPIC_API_KEY) return 'anthropic';
  if (process.env.OPENAI_API_KEY) return 'openai';
  return null;
}

async function callAnthropic(system, user) {
  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'content-type': 'application/json',
      'x-api-key': process.env.ANTHROPIC_API_KEY,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-haiku-5-5',
      max_tokens: 4000,
      system,
      messages: [{ role: 'user', content: user }],
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`Claude : ${data.error?.message || res.status}`);
  return data.content.map(c => c.text || '').join('');
}

async function callOpenAI(system, user, json = true) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${process.env.OPENAI_API_KEY}` },
    body: JSON.stringify({
      model: process.env.OPENAI_MODEL || 'gpt-5-mini',
      ...(json ? { response_format: { type: 'json_object' } } : {}),
      messages: [{ role: 'system', content: system }, { role: 'user', content: user }],
    }),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`OpenAI : ${data.error?.message || res.status}`);
  return data.choices[0].message.content;
}

function extractJson(text) {
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end < start) throw new Error("L'IA n'a pas renvoyé de JSON");
  return JSON.parse(text.slice(start, end + 1));
}

async function ask(system, user) {
  const p = provider();
  const text = p === 'openai' ? await callOpenAI(system, user) : await callAnthropic(system, user);
  return extractJson(text);
}

// ---- Sans IA : CV standard tiré du profil ----
const list = s => (Array.isArray(s) ? s : String(s || '').split(',')).map(x => x.trim()).filter(Boolean);
const lines = s => String(s || '').split('\n').map(x => x.replace(/^[-•\s]+/, '').trim()).filter(Boolean);
const period = e => [e.debut, e.fin].filter(Boolean).join(' – ');
const fullName = p => `${p.prenom || ''} ${p.nom || ''}`.trim();

function fallback(profile, offer) {
  const name = fullName(profile);
  return {
    cv: {
      titre: profile.titre || offer.title,
      accroche: profile.accroche || '',
      competences: list(profile.competences).slice(0, 10),
      experiences: (profile.experiences || []).map(e => ({
        poste: e.poste, entreprise: e.entreprise, lieu: e.lieu, periode: period(e), points: lines(e.missions).slice(0, 4),
      })),
      projets: (profile.projets || []).map(x => ({ nom: x.nom, description: x.description })),
      formations: profile.formations || [],
      langues: list(profile.langues),
      interets: list(profile.interets),
    },
    lettre: `Madame, Monsieur,\n\nVotre offre « ${offer.title} » chez ${offer.company} a retenu toute mon attention, et je souhaite vous proposer ma candidature.\n\n${profile.accroche || ''}\n\nVous trouverez mon CV en pièce jointe. Un entretien nous permettrait d'en parler plus en détail.\n\nJe vous prie d'agréer, Madame, Monsieur, mes salutations distinguées.\n\n${name}`,
    email: {
      objet: `Candidature – ${offer.title}`,
      corps: `Madame, Monsieur,\n\nJe vous adresse ma candidature pour le poste de ${offer.title}. Vous trouverez en pièces jointes mon CV et ma lettre de motivation.\n\nJe reste disponible pour un entretien.\n\nBien cordialement,\n${name}`,
    },
  };
}

function sanitize(out, profile, offer) {
  const base = fallback(profile, offer);
  const cv = { ...base.cv, ...(out.cv || {}) };
  for (const k of ['competences', 'experiences', 'projets', 'formations', 'langues', 'interets']) {
    if (!Array.isArray(cv[k])) cv[k] = base.cv[k];
  }
  cv.experiences = cv.experiences.map(e => ({ ...e, points: Array.isArray(e.points) ? e.points : lines(e.points) }));
  return {
    cv,
    lettre: typeof out.lettre === 'string' && out.lettre.length > 80 ? out.lettre : base.lettre,
    email: { ...base.email, ...(out.email || {}) },
  };
}

async function generateApplication(profile, offer) {
  if (!provider()) return { ...fallback(profile, offer), ai: false };
  const out = await ask(RULES, applicationPrompt(profile, offer));
  return { ...sanitize(out, profile, offer), ai: true };
}

async function parseProfile(text) {
  if (!provider()) throw new Error("Aucune clé d'IA configurée sur le serveur");
  return ask(PARSE_RULES, `TEXTE DU CV :\n${String(text).slice(0, 12000)}`);
}

// ---- Retouche d'une candidature à la demande du candidat ----
const REVISE_RULES = `Tu retouches une candidature déjà rédigée (CV, lettre, e-mail), à la demande du candidat.

Règles :
1. Applique la demande, et seulement elle : garde à l'identique tout ce qu'elle ne concerne pas.
2. N'invente rien : aucun fait absent du profil. Exception : une information que le candidat affirme lui-même dans sa demande peut être utilisée.
3. Si la demande obligerait à inventer ou à mentir, ne le fais pas et explique-le dans "reponse".
4. Si un EXEMPLE DE LETTRE DU CANDIDAT est fourni, garde son style.
5. "reponse" : une ou deux phrases en français, en tutoyant le candidat, qui disent ce que tu as changé.

Réponds UNIQUEMENT avec un objet JSON valide, au format :
{"reponse":"","cv":{"titre":"","accroche":"","competences":[""],"experiences":[{"poste":"","entreprise":"","lieu":"","periode":"","points":[""]}],"projets":[{"nom":"","description":""}],"formations":[{"diplome":"","ecole":"","annee":""}],"langues":[""],"interets":[""]},"lettre":"","email":{"objet":"","corps":""}}`;

function revisePrompt(profile, offer, draft, message, history = []) {
  const past = history.slice(-6).map(h => `${h.role === 'user' ? 'Candidat' : 'IA'} : ${String(h.text).slice(0, 500)}`).join('\n');
  const { cv, lettre, email } = draft;
  return `${applicationPrompt(profile, offer)}\n\nCANDIDATURE ACTUELLE (JSON) :\n${JSON.stringify({ cv, lettre, email })}`
    + (past ? `\n\nÉCHANGES PRÉCÉDENTS :\n${past}` : '')
    + `\n\nDEMANDE DU CANDIDAT : ${String(message).slice(0, 1500)}`;
}

async function reviseApplication(profile, offer, draft, message, history) {
  if (!provider()) throw new Error("Aucune clé d'IA configurée sur le serveur (ANTHROPIC_API_KEY ou OPENAI_API_KEY)");
  const out = await ask(REVISE_RULES, revisePrompt(profile, offer, draft, message, history));
  return { draft: { ...sanitize(out, profile, offer), ai: true }, reply: out.reponse || 'Retouche faite.' };
}

// Idées de projets à réaliser vraiment (texte simple)
const IDEAS_RULES = `Propose 3 petits projets personnels que le candidat peut VRAIMENT réaliser en un ou deux week-ends, utiles pour le métier qu'il vise, à partir de son profil. Pour chacun : un nom court, ce qu'il faut faire concrètement, et ce que ça montrera à un recruteur une fois fait. Termine par une phrase qui rappelle de ne les mettre sur le CV qu'une fois réalisés. Français, tutoiement, texte simple sans markdown, 180 mots maximum.`;
async function projectIdeas(profile, target) {
  if (!provider()) throw new Error("Aucune clé d'IA configurée sur le serveur");
  const user = `PROFIL (JSON) :\n${profileForPrompt(profile)}\n\nMÉTIER VISÉ : ${String(target || profile.titre || 'non précisé').slice(0, 200)}`;
  return provider() === 'openai' ? callOpenAI(IDEAS_RULES, user, false) : callAnthropic(IDEAS_RULES, user);
}

module.exports = { projectIdeas, generateApplication, reviseApplication, parseProfile, sanitize, provider, fullName };
