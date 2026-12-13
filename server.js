require('dotenv').config();
const path = require('path');
const crypto = require('crypto');
const express = require('express');

const franceTravail = require('./src/sources/franceTravail');
const adzuna = require('./src/sources/adzuna');
const demo = require('./src/sources/demo');
const llm = require('./src/llm');
const pdf = require('./src/pdf');
const mailer = require('./src/mailer');
const store = require('./src/store');

const app = express();
app.use(express.json({ limit: '1mb' }));

// L'appli téléphone parle au serveur depuis une autre origine : on l'autorise.
app.use((req, res, next) => {
  res.set('Access-Control-Allow-Origin', '*');
  res.set('Access-Control-Allow-Headers', 'content-type, x-postul-token');
  res.set('Access-Control-Allow-Methods', 'GET, POST, DELETE, OPTIONS');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// Code d'accès : obligatoire dès que le serveur est joignable depuis le Wi-Fi ou Internet.
const TOKEN = process.env.ACCESS_TOKEN || '';
function guard(req, res, next) {
  if (!TOKEN || req.path === '/status') return next();
  const given = req.get('x-postul-token') || req.query.t || '';
  const a = Buffer.from(String(given)), b = Buffer.from(TOKEN);
  if (a.length === b.length && crypto.timingSafeEqual(a, b)) return next();
  res.status(401).json({ error: "Code d'accès manquant ou faux (Profil → Réglages)." });
}

app.use(express.static(path.join(__dirname, 'public')));
app.use('/api', guard);
app.use('/files', guard, express.static(store.FILES));

const DAILY_LIMIT = Number(process.env.DAILY_LIMIT || 25);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const realSources = () => franceTravail.enabled() || adzuna.enabled();

app.get('/api/status', (req, res) => {
  res.json({
    backend: true,
    mode: realSources() ? 'live' : 'demo',
    sources: { francetravail: franceTravail.enabled(), adzuna: adzuna.enabled() },
    ai: llm.provider(),
    email: mailer.enabled(),
    testRecipient: process.env.TEST_RECIPIENT || null,
    dailyLimit: DAILY_LIMIT,
    sentToday: store.sentToday(),
    auth: Boolean(TOKEN),
  });
});

const key = o => `${o.title} ${o.company}`.toLowerCase().replace(/[^a-z0-9àâçéèêëîïôûùüÿœ]+/g, ' ').trim();

app.get('/api/offers', async (req, res) => {
  const page = Math.max(1, Math.min(30, Number(req.query.page) || 1));
  const query = { q: String(req.query.q || ''), city: String(req.query.city || ''), contract: String(req.query.contract || ''), time: ['plein', 'partiel'].includes(req.query.time) ? req.query.time : '', page };
  const directOnly = req.query.directOnly === '1';
  const warnings = [];
  let offers = [];

  if (realSources()) {
    const results = await Promise.allSettled([franceTravail.search(query), adzuna.search(query)]);
    for (const r of results) {
      if (r.status === 'fulfilled') offers.push(...r.value);
      else warnings.push(r.reason.message);
    }
    const seen = new Set();
    offers = offers.filter(o => !seen.has(key(o)) && seen.add(key(o)));
    offers.sort((a, b) => new Date(b.postedAt) - new Date(a.postedAt));
  } else {
    offers = page === 1 ? demo.search(query) : [];
  }
  if (directOnly) offers = offers.filter(o => o.applyMethod === 'email');
  const applied = new Set(store.all().filter(x => x.status !== 'prepared').map(x => x.offer.id));
  offers = offers.filter(o => !applied.has(o.id));
  res.json({ offers, warnings });
});

app.post('/api/ideas', async (req, res) => {
  try { res.json({ text: await llm.projectIdeas(req.body.profile || {}, req.body.target) }); }
  catch (e) { res.status(400).json({ error: e.message }); }
});

app.post('/api/profile/parse', async (req, res) => {
  try {
    res.json({ profile: await llm.parseProfile(req.body.text || '') });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

function checkProfile(p) {
  if (!p) return 'Profil manquant';
  if (p.isExample) return "C'est encore le profil d'exemple : remplis et enregistre ton profil avant de postuler.";
  if (!p.prenom || !p.nom) return 'Ajoute ton prénom et ton nom dans ton profil.';
  if (!EMAIL_RE.test(p.email || '')) return 'Ajoute un e-mail valide dans ton profil : les recruteurs y répondront.';
  return null;
}

// Vérifications communes avant de rédiger ou d'envoyer
function precheck(req, res) {
  const { profile, offer } = req.body || {};
  if (!offer?.id) { res.status(400).json({ error: 'Offre manquante' }); return null; }
  const problem = offer.source === 'demo' ? null : checkProfile(profile);
  if (problem) { res.status(400).json({ error: problem }); return null; }
  if (store.alreadyApplied(offer.id)) { res.status(409).json({ error: 'Tu as déjà postulé à cette offre.' }); return null; }
  return { profile, offer };
}

// 1. Brouillon : CV, lettre et e-mail rédigés, rien n'est envoyé
app.post('/api/draft', async (req, res) => {
  const ok = precheck(req, res); if (!ok) return;
  try {
    res.json(await llm.generateApplication(ok.profile, ok.offer));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: `Rédaction impossible : ${e.message}` });
  }
});

// 2. Retouche demandée par le candidat
app.post('/api/revise', async (req, res) => {
  const { profile, offer, draft, message, history } = req.body || {};
  if (!offer?.id || !draft?.cv || !message) return res.status(400).json({ error: 'Demande incomplète' });
  try {
    res.json(await llm.reviseApplication(profile, offer, draft, message, Array.isArray(history) ? history : []));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message });
  }
});

// 3. Envoi de la version validée par le candidat
app.post('/api/apply', async (req, res) => {
  const ok = precheck(req, res); if (!ok) return;
  const { profile, offer } = ok;
  const isDemo = offer.source === 'demo';
  const validated = req.body.draft?.cv && typeof req.body.draft.lettre === 'string' ? req.body.draft : null;

  const willEmail = !isDemo && offer.applyMethod === 'email' && EMAIL_RE.test(offer.applyEmail || '') && mailer.enabled();
  if (willEmail && store.sentToday() >= DAILY_LIMIT) {
    return res.status(429).json({ error: `Limite de ${DAILY_LIMIT} candidatures par jour atteinte.` });
  }

  try {
    const gen = validated
      ? { ...llm.sanitize(validated, profile, offer), ai: Boolean(validated.ai) }
      : await llm.generateApplication(profile, offer);
    const id = crypto.randomUUID().slice(0, 8);
    const slug = (offer.company || 'offre').toLowerCase().normalize('NFD').replace(/[^a-z0-9]+/g, '-').slice(0, 30);
    const name = llm.fullName(profile);
    const cvBuf = await pdf.cvPdf(profile, gen.cv);
    const letterBuf = await pdf.letterPdf(profile, offer, gen.lettre);
    const cvFile = `CV-${(profile.nom || 'candidat').replace(/[^\w-]/g, '')}-${slug}-${id}.pdf`;
    const letterFile = `Lettre-${(profile.nom || 'candidat').replace(/[^\w-]/g, '')}-${slug}-${id}.pdf`;

    const entry = {
      id,
      at: new Date().toISOString(),
      offer: {
        id: offer.id, source: offer.source, title: offer.title, company: offer.company,
        location: offer.location, contract: offer.contract, applyUrl: offer.applyUrl || null,
      },
      who: { prenom: profile.prenom, nom: profile.nom, email: profile.email, telephone: profile.telephone, ville: profile.ville },
      ai: gen.ai,
      cv: gen.cv,
      lettre: gen.lettre,
      email: gen.email,
      cvUrl: store.saveFile(cvFile, cvBuf),
      letterUrl: store.saveFile(letterFile, letterBuf),
    };

    if (isDemo && offer.applyMethod === 'email') {
      entry.status = 'simulated';
      entry.message = 'Mode démo : candidature simulée, rien n’a été envoyé.';
    } else if (willEmail) {
      const to = process.env.TEST_RECIPIENT || offer.applyEmail;
      await mailer.sendApplication({
        to,
        replyTo: profile.email,
        fromName: name,
        subject: gen.email.objet,
        text: gen.email.corps,
        attachments: [
          { filename: `CV ${name}.pdf`, content: cvBuf },
          { filename: `Lettre de motivation ${name}.pdf`, content: letterBuf },
        ],
      });
      entry.status = 'sent';
      entry.to = to;
      entry.testMode = Boolean(process.env.TEST_RECIPIENT);
      entry.message = entry.testMode
        ? `Mode test : envoyée à ${to} (et non au recruteur).`
        : `Envoyée à ${to}.`;
    } else if (offer.applyMethod === 'email') {
      entry.status = 'prepared';
      entry.message = "CV et lettre prêts, mais l'envoi d'e-mails n'est pas configuré (SMTP dans .env) : rien n'a été envoyé.";
    } else {
      entry.status = 'to_finish';
      entry.message = "Cette offre se postule sur le site du recruteur : connecte-toi, puis l'extension Postul remplit le formulaire et joint ton CV et ta lettre. C'est toi qui cliques sur Envoyer.";
    }

    res.json(store.add(entry));
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: `Échec : ${e.message}` });
  }
});

app.get('/api/applications', (req, res) => res.json(store.all()));

// Boîte de réception : texte d'une page envoyé par l'extension (profil Indeed, LinkedIn…) pour remplir le profil
const fs = require('fs');
const INBOX = path.join(__dirname, 'data', 'inbox.json');
app.post('/api/inbox', (req, res) => {
  const { text, url, title } = req.body || {};
  if (!text || String(text).trim().length < 40) return res.status(400).json({ error: 'Page vide ou illisible' });
  const item = { text: String(text).slice(0, 20000), url: String(url || ''), title: String(title || ''), at: new Date().toISOString() };
  fs.writeFileSync(INBOX, JSON.stringify(item));
  res.json({ ok: true });
});
app.get('/api/inbox', (req, res) => {
  try { res.json(JSON.parse(fs.readFileSync(INBOX, 'utf8'))); } catch { res.json(null); }
});
app.delete('/api/inbox', (req, res) => { try { fs.unlinkSync(INBOX); } catch {} res.json({ ok: true }); });

// Le candidat a fini de postuler sur le site du recruteur
app.post('/api/applications/:id/done', (req, res) => {
  const entry = store.update(req.params.id, { status: 'site', doneAt: new Date().toISOString() });
  if (!entry) return res.status(404).json({ error: 'Candidature introuvable' });
  res.json(entry);
});

const PORT = Number(process.env.PORT || 3000);
app.listen(PORT, () => {
  const mode = realSources() ? 'offres réelles' : 'démo (offres d’exemple)';
  // Adresses à taper dans l'appli téléphone (même Wi-Fi que l'ordinateur)
  const ips = Object.values(require('os').networkInterfaces()).flat()
    .filter(i => i && i.family === 'IPv4' && !i.internal).map(i => `http://${i.address}:${PORT}`);
  if (ips.length) console.log(`Depuis le téléphone : ${ips.join('  ou  ')}`);
  if (!TOKEN) console.log("Attention : pas de code d'accès (ACCESS_TOKEN). Toute personne sur ton Wi-Fi peut utiliser ce serveur.");
  console.log(`Postul tourne sur http://localhost:${PORT} — ${mode}`);
  console.log(`IA : ${llm.provider() || 'aucune (CV standard)'} · Envoi e-mail : ${mailer.enabled() ? 'oui' : 'non'}${process.env.TEST_RECIPIENT ? ` · MODE TEST -> ${process.env.TEST_RECIPIENT}` : ''}`);
});
