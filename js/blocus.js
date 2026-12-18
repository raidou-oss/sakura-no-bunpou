// 集中 Mode blocus : en période d'examens, Sakura ne te vole pas de temps, il devient ta pause.
// Tu bosses tes cours par blocs (25, 50 ou 90 minutes) ; à la fin d'un bloc, sonnerie et « Pause Sakura » :
// 5 cartes, une partie rapide ou une minute de respiration, puis retour au bloc. Ton japonais avance
// chaque jour sans concurrencer tes examens, et ta série tient pendant tout le blocus.
// Avec : un rituel « quand… alors… » (plan d'action), et un rappel quotidien à ajouter à ton agenda.
import { h, toast, dayKey, reducedMotion, buzz } from './util.js?v=20261218152243';
import * as S from './srs.js?v=20261218152243';
import { play } from './sfx.js?v=20261218152243';

const K_RUN = 'sakura.blocus.run';
export const PRESETS = [[25, 5, 'Classique'], [50, 10, 'Long'], [90, 15, 'Marathon']];
const load = () => { try { return JSON.parse(localStorage.getItem(K_RUN) || 'null'); } catch { return null; } };
const store = st => { try { st ? localStorage.setItem(K_RUN, JSON.stringify(st)) : localStorage.removeItem(K_RUN); } catch {} };
let run = load();
let pill = null, tickT = null, flashT = null;
const baseTitle = () => document.title.replace(/^(⏰|▶) [^·]+ · /, '');

/** Compteurs du jour : blocs terminés (b) et pauses Sakura faites (p) */
export const todayCount = () => (S.getExtra('blocus', {}) || {})[dayKey()] || { b: 0, p: 0 };
function bump(field) {
  const all = { ...(S.getExtra('blocus', {}) || {}) };
  const d = { b: 0, p: 0, ...(all[dayKey()] || {}) };
  d[field] = (d[field] || 0) + 1;
  all[dayKey()] = d;
  Object.keys(all).sort().slice(0, -60).forEach(k => delete all[k]);
  S.setExtra('blocus', all);
}

// --- Minuteur ----------------------------------------------------------------------------------------
export function start(workMin, breakMin) {
  run = { phase: 'work', work: workMin, brk: breakMin, endsAt: Date.now() + workMin * 60e3, block: (todayCount().b || 0) + 1 };
  store(run); play('select'); refresh();
}
export function stop() { run = null; store(null); refresh(); }
function startBreak() {
  const d = S.todayStats();
  run = { ...run, phase: 'break', endsAt: Date.now() + run.brk * 60e3, g0: d.games || 0, r0: S.reviewedOn(dayKey()), l0: d.les || 0, paused: 0 };
  store(run);
}
/** Le bloc ou la pause est fini : on passe à la suite (sonnerie, notification, titre qui clignote) */
function advance() {
  if (!run) return;
  if (run.phase === 'work') {
    bump('b');
    startBreak();
    alertUser('⏰ Pause Sakura', 'Bloc terminé ! 5 minutes de japonais pour souffler ?', 'fanfare');
  } else if (run.phase === 'break') {
    run = { ...run, phase: 'ready', endsAt: 0 };
    store(run);
    alertUser('▶ Retour au bloc', 'La pause est finie : on reprend les révisions de tes cours.', 'ping');
  }
  refresh();
}
function alertUser(title, body, sound) {
  play(sound, { gap: 0 });
  buzz([120, 80, 120]);
  try { if ('Notification' in window && Notification.permission === 'granted' && document.hidden) new Notification(`${title} · 桜の文法`, { body, tag: 'sakura-blocus', icon: 'img/apple-touch-icon.png' }); } catch {}
  if (document.hidden) {
    clearInterval(flashT);
    let on = false; const t0 = baseTitle();
    flashT = setInterval(() => { on = !on; document.title = on ? `${title} · ${t0}` : t0; }, 1000);
    const stopFlash = () => { if (!document.hidden) { clearInterval(flashT); document.title = t0; document.removeEventListener('visibilitychange', stopFlash); } };
    document.addEventListener('visibilitychange', stopFlash);
  }
}
const left = () => Math.max(0, (run?.endsAt || 0) - Date.now());
const mmss = ms => { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };

// Une pause compte comme « pause Sakura » dès qu'on y fait du japonais (révisions, leçon, partie, séance express)
function checkPause() {
  if (run?.phase !== 'break' || run.paused) return;
  const d = S.todayStats();
  if ((d.games || 0) > (run.g0 || 0) || S.reviewedOn(dayKey()) >= (run.r0 || 0) + 3 || (d.les || 0) > (run.l0 ?? 99)) {
    run = { ...run, paused: 1 }; store(run); bump('p');
    toast('Pause Sakura validée 🌸 +3 pts de ligue');
  }
}

/** Petite pastille flottante (en bas à gauche) visible sur tout le site quand un blocus tourne */
function refresh() {
  if (!run) { pill?.remove(); pill = null; clearInterval(tickT); tickT = null; paintPage(); return; }
  if (run.phase !== 'ready' && left() <= 0) return advance();
  if (!pill) {
    pill = h('a.blocus-pill', { href: '#/blocus' });
    document.body.append(pill);
  }
  const phase = run.phase;
  pill.className = `blocus-pill ${phase}`;
  pill.replaceChildren(
    h('span.bp-k', { lang: 'ja', 'aria-hidden': 'true' }, phase === 'work' ? '集' : phase === 'break' ? '桜' : '▶'),
    h('span.bp-txt', h('small', phase === 'work' ? `Bloc ${run.block} · concentration` : phase === 'break' ? (run.paused ? 'Pause Sakura ✓' : 'Pause Sakura') : 'Pause finie'),
      h('b', phase === 'ready' ? 'Bloc suivant' : mmss(left()))));
  pill.setAttribute('aria-label', phase === 'work' ? `Bloc ${run.block} en cours, ${mmss(left())} restantes` : phase === 'break' ? `Pause Sakura, ${mmss(left())} restantes` : 'Pause terminée, lancer le bloc suivant');
  if (!tickT) tickT = setInterval(refresh, 1000);
  paintPage();
}
export function initBlocus() {
  refresh();
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  S.onChange(() => checkPause());
  window.addEventListener('sakura:session-end', () => setTimeout(checkPause, 300));
}

// --- Rituel (« quand… alors… ») et agenda -----------------------------------------------------------
export const WHEN = ['je termine un bloc de révision', 'je me lève', 'je finis de manger', 'je monte dans le bus ou le train', 'je me pose le soir', 'je me brosse les dents le soir'];
export const WHAT = ['je fais ma pause Sakura de 5 minutes', 'je fais mes révisions du jour', 'je fais une leçon', 'je joue une partie au 活用道場'];
const pad = n => String(n).padStart(2, '0');
const icsDate = d => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;
function firstOccurrence(time) {
  const [hh, mm] = (time || '20:00').split(':').map(Number);
  const d = new Date(); d.setHours(hh || 0, mm || 0, 0, 0);
  if (d.getTime() < Date.now()) d.setDate(d.getDate() + 1);
  return d;
}
const SITE = 'https://raidou-oss.github.io/sakura-no-bunpou/';
export function icsFile(r) {
  const d = firstOccurrence(r.time), end = new Date(d.getTime() + 10 * 60e3);
  const esc = s => s.replace(/[\\;,]/g, c => `\\${c}`).replace(/\n/g, '\\n');
  const desc = esc(`Quand ${r.when}, ${r.what}.\n${SITE}#/express`);
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Sakura no Bunpou//FR', 'CALSCALE:GREGORIAN', 'BEGIN:VEVENT',
    `UID:sakura-ritual-${Date.now()}@raidou-oss.github.io`, `DTSTAMP:${new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '')}`,
    `DTSTART:${icsDate(d)}`, `DTEND:${icsDate(end)}`, 'RRULE:FREQ=DAILY', `SUMMARY:${esc('🌸 Pause Sakura (japonais)')}`, `DESCRIPTION:${desc}`, `URL:${SITE}#/express`,
    'BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Pause Sakura', 'TRIGGER:-PT0M', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR', ''].join('\r\n');
}
export function googleLink(r) {
  const d = firstOccurrence(r.time), end = new Date(d.getTime() + 10 * 60e3);
  let tz = ''; try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
  const q = new URLSearchParams({ action: 'TEMPLATE', text: '🌸 Pause Sakura (japonais)', details: `Quand ${r.when}, ${r.what}.\n${SITE}#/express`, dates: `${icsDate(d)}/${icsDate(end)}`, recur: 'RRULE:FREQ=DAILY', ...(tz ? { ctz: tz } : {}) });
  return `https://calendar.google.com/calendar/render?${q}`;
}

// --- Page ------------------------------------------------------------------------------------------
let pageRoot = null;
function paintPage() { if (pageRoot?.isConnected) pageRoot.dispatchEvent(new Event('tick')); }

export function blocusPage(main) {
  const timerBox = h('section.bl-timer.glass');
  const ring = (frac, label, sub) => h('div.bl-ring', { style: { '--p': Math.round(frac * 100) } }, h('b', label), h('small', sub));
  let preset = S.getSettings().blocusPreset || 0;
  let breath = null;
  const paintTimer = () => {
    const c = todayCount();
    const counts = h('p.bl-counts', h('span', h('b', String(c.b || 0)), ` bloc${(c.b || 0) > 1 ? 's' : ''} aujourd’hui`), h('span', h('b', String(c.p || 0)), ` pause${(c.p || 0) > 1 ? 's' : ''} Sakura`));
    if (!run) {
      timerBox.replaceChildren(
        h('h2', 'Lance un bloc'),
        h('div.seg.bl-presets', { role: 'radiogroup', 'aria-label': 'Durée des blocs' }, PRESETS.map(([w, b, name], i) => h('button', { type: 'button', role: 'radio', 'aria-checked': String(i === preset), class: i === preset ? 'active' : null,
          onclick: () => { preset = i; S.setSettings({ blocusPreset: i }); paintTimer(); } }, h('b', `${w}/${b}`), h('small', name)))),
        ring(0, `${PRESETS[preset][0]}:00`, 'prêt'),
        h('div.actions', h('button.btn.primary.big', { type: 'button', onclick: () => start(PRESETS[preset][0], PRESETS[preset][1]) }, `▶ Commencer un bloc de ${PRESETS[preset][0]} min`)),
        h('p.small', `Tu travailles tes cours pendant ${PRESETS[preset][0]} minutes (garde cet onglet ouvert, même en arrière-plan). À la sonnerie : ${PRESETS[preset][1]} minutes de pause Sakura.`),
        counts, notifyBtn());
      return;
    }
    const total = (run.phase === 'work' ? run.work : run.brk) * 60e3;
    if (run.phase === 'work') {
      timerBox.replaceChildren(h('h2', `Bloc ${run.block} · concentration`), ring(1 - left() / total, mmss(left()), 'bosse tes cours'),
        h('p.bl-hint', 'Range ton téléphone, ferme les distractions. Sakura sonnera à la fin du bloc.'),
        h('div.actions', h('button.btn', { type: 'button', onclick: () => { run.endsAt = Date.now(); advance(); } }, 'Terminer le bloc maintenant'), h('button.btn.ghost', { type: 'button', onclick: stop }, 'Arrêter le blocus')), counts);
    } else if (run.phase === 'break') {
      timerBox.replaceChildren(h('h2', run.paused ? 'Pause Sakura validée ✓' : 'Pause Sakura 🌸'), ring(1 - left() / total, mmss(left()), 'de pause'),
        h('div.bl-break',
          h('a.bl-opt', { href: '#/express' }, h('span', { lang: 'ja' }, '五分'), h('strong', '5 cartes'), h('small', 'Mini-révision, ta série est sauvée')),
          h('a.bl-opt', { href: '#/jeux/katsuyou' }, h('span', { lang: 'ja' }, '活用'), h('strong', '90 s de conjugaison'), h('small', 'Le jeu le plus rapide')),
          h('button.bl-opt', { type: 'button', onclick: () => breathe() }, h('span', { lang: 'ja' }, '呼吸'), h('strong', 'Respirer 1 minute'), h('small', 'Pour vraiment décrocher'))),
        breath,
        h('div.actions', h('button.btn.ghost', { type: 'button', onclick: () => { run.endsAt = Date.now(); advance(); } }, 'Finir la pause'), h('button.btn.ghost', { type: 'button', onclick: stop }, 'Arrêter le blocus')), counts);
    } else {
      timerBox.replaceChildren(h('h2', 'Pause terminée'), ring(1, '▶', 'bloc suivant'),
        h('div.actions', h('button.btn.primary.big', { type: 'button', onclick: () => start(run.work, run.brk) }, `▶ Bloc suivant (${run.work} min)`), h('button.btn.ghost', { type: 'button', onclick: stop }, 'Arrêter pour aujourd’hui')), counts);
    }
  };
  function breathe() {
    if (reducedMotion()) { breath = h('p.bl-breath-txt', 'Inspire 4 secondes, expire 6 secondes, dix fois.'); return paintTimer(); }
    const txt = h('b', 'Inspire…');
    breath = h('div.bl-breath', h('i.bl-bubble'), txt);
    let n = 0;
    const iv = setInterval(() => { n++; txt.textContent = n % 2 ? 'Expire…' : 'Inspire…'; if (n >= 12 || !breath?.isConnected) { clearInterval(iv); if (breath?.isConnected) txt.textContent = 'Bien. Tu peux y retourner.'; } }, 5000);
    paintTimer();
  }
  function notifyBtn() {
    if (!('Notification' in window) || Notification.permission === 'granted') return null;
    if (Notification.permission === 'denied') return h('p.small', 'Notifications bloquées : la pastille et la sonnerie te préviendront (garde l’onglet ouvert).');
    return h('button.btn.small.ghost', { type: 'button', onclick: async () => { try { const p = await Notification.requestPermission(); toast(p === 'granted' ? 'Tu seras prévenu·e à la fin de chaque bloc' : 'Pas de notification : la sonnerie suffira'); } catch {} paintTimer(); } }, '🔔 Me prévenir par notification');
  }
  // Rituel
  const r = { when: WHEN[0], what: WHAT[0], time: '20:00', ...(S.getSettings().ritual || {}) };
  const selWhen = h('select', { 'aria-label': 'Quand' }, ...WHEN.map(w => h('option', { value: w, selected: w === r.when }, w)));
  const selWhat = h('select', { 'aria-label': 'Alors' }, ...WHAT.map(w => h('option', { value: w, selected: w === r.what }, w)));
  const time = h('input', { type: 'time', value: r.time, 'aria-label': 'Heure du rappel' });
  const preview = h('p.bl-plan');
  const links = h('div.actions.left');
  const cur = () => ({ when: selWhen.value, what: selWhat.value, time: time.value || '20:00' });
  const paintRitual = () => {
    const x = cur();
    preview.replaceChildren(h('span', 'Quand '), h('b', x.when), h('span', ', alors '), h('b', x.what), h('span', '.'));
    const saved = S.getSettings().ritual;
    links.replaceChildren(
      h('button.btn.primary', { type: 'button', onclick: () => { S.setSettings({ ritual: cur() }); toast('Rituel enregistré : il s’affiche sur l’accueil'); play('correct'); paintRitual(); } }, saved?.when === x.when && saved?.what === x.what && saved?.time === x.time ? 'Rituel enregistré ✓' : 'Enregistrer mon rituel'),
      h('button.btn', { type: 'button', onclick: () => {
        const a = h('a', { href: URL.createObjectURL(new Blob([icsFile(cur())], { type: 'text/calendar' })), download: 'pause-sakura.ics' });
        document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
        toast('Ouvre le fichier : ton agenda te rappellera la pause chaque jour');
      } }, '📅 Ajouter à mon agenda (.ics)'),
      h('a.btn', { href: googleLink(cur()), target: '_blank', rel: 'noopener' }, 'Google Agenda'));
  };
  [selWhen, selWhat, time].forEach(el => el.addEventListener('change', paintRitual));
  paintRitual();
  paintTimer();
  pageRoot = h('div.bl-page',
    h('header.page-head', h('h1', h('span.jp-head', { lang: 'ja' }, '集中'), 'Blocus'),
      h('p.section-note', 'En blocus, Sakura ne te vole pas de temps : il devient ta pause. Tu bosses tes cours par blocs, et entre deux blocs, cinq minutes de japonais. Ton japonais avance chaque jour, ta série tient, et tu reviens à tes cours l’esprit frais.')),
    timerBox,
    h('section.bl-ritual.glass',
      h('h2', h('span', { lang: 'ja' }, '約束'), ' Mon rituel'),
      h('p.small', 'Un plan précis « quand… alors… » aide énormément à passer à l’action sans y penser : la situation déclenche le geste. Choisis un moment qui existe déjà dans ta journée.'),
      h('div.bl-form', h('label', h('span', 'Quand'), selWhen), h('label', h('span', 'Alors'), selWhat), h('label', h('span', 'Rappel à'), time)),
      preview, links),
    h('section.bl-science.glass',
      h('h2', 'Pourquoi ça marche'),
      h('ul',
        h('li', h('strong', 'Se tester fait mieux retenir que relire. '), 'Chaque carte où tu cherches la réponse grave l’info plus profondément qu’une relecture : 5 cartes valent mieux que 20 minutes à relire.'),
        h('li', h('strong', 'Un plan « quand… alors… » déclenche l’action. '), 'Accrocher Sakura à un moment fixe (la fin d’un bloc) le rend automatique.'),
        h('li', h('strong', 'Rater un jour ne casse pas l’habitude. '), 'Ce qui compte, c’est de reprendre le lendemain : les お守り protègent ta série pour ça.'),
        h('li', h('strong', 'Une vraie pause recharge. '), 'Change d’activité ou respire : tu reviens plus concentré·e sur tes cours.'))),
    h('div.bl-heat'));
  import('./engage.js?v=20261218152243').then(m => pageRoot.querySelector('.bl-heat')?.replaceWith(m.activityHeatmap({ weeks: 12 }))).catch(() => {});
  // Chaque seconde : seul l'anneau bouge ; on ne redessine tout que si la phase change (les clics ne se perdent pas)
  let shown = `${run?.phase || 'idle'}|${run?.paused || 0}`;
  pageRoot.addEventListener('tick', () => {
    const sig = `${run?.phase || 'idle'}|${run?.paused || 0}`;
    if (sig !== shown) { shown = sig; return paintTimer(); }
    const rg = timerBox.querySelector('.bl-ring');
    if (!rg || !run || run.phase === 'ready') return;
    const total = (run.phase === 'work' ? run.work : run.brk) * 60e3;
    rg.style.setProperty('--p', Math.round((1 - left() / total) * 100));
    rg.querySelector('b').textContent = mmss(left());
  });
  main.replaceChildren(pageRoot);
}
