const $ = s => document.querySelector(s);
let server = 'http://localhost:3000';
let apps = [];
let tab = null;

const say = (t, bad) => { $('#msg').textContent = t; $('#msg').style.color = bad ? '#e4002b' : ''; };

async function api(path, opts) {
  const r = await fetch(server + path, opts);
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || `Erreur ${r.status}`);
  return j;
}

async function pdfB64(url) {
  if (!url) return null;
  const buf = new Uint8Array(await (await fetch(server + url)).arrayBuffer());
  let s = '';
  for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
  return btoa(s);
}

const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };

async function refresh() {
  [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  try {
    const list = await api('/api/applications');
    apps = list.filter(a => a.status === 'to_finish' || a.status === 'prepared');
    $('#status').textContent = 'connecté à Postul';
  } catch {
    apps = [];
    $('#status').textContent = 'Postul injoignable';
    say('Lance Postul sur ton ordinateur (npm start), puis rouvre cette fenêtre.', true);
  }
  const here = host(tab?.url);
  $('#app').innerHTML = '';
  for (const a of apps) {
    const o = document.createElement('option');
    o.value = a.id;
    o.textContent = `${a.offer.title} · ${a.offer.company}`;
    if (here && host(a.offer.applyUrl) === here) o.selected = true; // offre du site ouvert
    $('#app').append(o);
  }
  if (!apps.length && $('#status').textContent === 'connecté à Postul') {
    const o = document.createElement('option'); o.textContent = 'Aucune candidature à finaliser'; $('#app').append(o);
  }
  $('#fill').disabled = $('#done').disabled = !apps.length;
}

const current = () => apps.find(a => a.id === $('#app').value);

$('#fill').addEventListener('click', async () => {
  const a = current(); if (!a || !tab) return;
  $('#fill').disabled = true; say('Remplissage…');
  try {
    const name = `${a.who?.prenom || ''} ${a.who?.nom || ''}`.trim() || 'candidat';
    const [cv, letter] = await Promise.all([pdfB64(a.cvUrl), pdfB64(a.letterUrl)]);
    const data = {
      who: a.who, lettre: a.lettre,
      cv: cv && { b64: cv, name: `CV ${name}.pdf` },
      letter: letter && { b64: letter, name: `Lettre de motivation ${name}.pdf` },
    };
    const results = await chrome.scripting.executeScript({ target: { tabId: tab.id, allFrames: true }, func: postulFill, args: [data] });
    const filled = results.flatMap(r => r.result?.filled || []);
    say(filled.length
      ? `Rempli : ${[...new Set(filled)].join(', ')}. Vérifie, puis envoie depuis le site.`
      : "Rien à remplir ici : les champs sont déjà remplis, ou le formulaire n'est pas encore affiché (avance jusqu'à lui, puis réessaie).", !filled.length);
  } catch (e) {
    say(`Impossible ici : ${e.message}`, true);
  }
  $('#fill').disabled = false;
});

$('#done').addEventListener('click', async () => {
  const a = current(); if (!a) return;
  try { await api(`/api/applications/${encodeURIComponent(a.id)}/done`, { method: 'POST' }); say('Noté comme postulée.'); await refresh(); }
  catch (e) { say(e.message, true); }
});

$('#grab').addEventListener('click', async () => {
  if (!tab) return;
  try {
    const [r] = await chrome.scripting.executeScript({
      target: { tabId: tab.id },
      func: () => ({ text: document.body.innerText.slice(0, 20000), url: location.href, title: document.title }),
    });
    await api('/api/inbox', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(r.result) });
    say('Page envoyée. Dans Postul, onglet Profil : « Remplir mon profil avec ».');
  } catch (e) { say(`Envoi impossible : ${e.message}`, true); }
});

$('#save').addEventListener('click', async () => {
  server = $('#server').value.trim().replace(/\/+$/, '') || 'http://localhost:3000';
  await chrome.storage.local.set({ server });
  say(''); refresh();
});

(async () => {
  const st = await chrome.storage.local.get('server');
  if (st.server) server = st.server;
  $('#server').value = server;
  refresh();
})();
