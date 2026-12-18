// 熱 Ce qui donne envie de revenir, et de rester, en s'appuyant sur ce qu'on sait de la motivation :
//  • récompense variable : une bonne réponse du premier coup peut faire tomber des pétales (plus souvent
//    en combo et les jours de chance de l'おみくじ) : la surprise motive plus qu'un gain prévisible ;
//  • paliers de combo (1 MORE! / SHOWTIME! / ALL-OUT ATTACK!) façon Persona : l'élan devient visible ;
//  • « Et maintenant ? » en fin de séance : les objectifs les plus proches d'abord (plus on est près du but,
//    plus on accélère), et un bouton pour enchaîner 5 cartes de plus ;
//  • série en danger le soir (message positif : 2 minutes suffisent), « nouveau départ » après une pause ;
//  • calendrier d'activité (ne pas casser la chaîne) et ligue de la semaine entre élèves.
// Tout est gagné par de vraies bonnes réponses : on récompense l'apprentissage, jamais le temps passé.
import { h, reducedMotion, dayKey, today, DAY, buzz } from './util.js?v=20261218152243';
import * as S from './srs.js?v=20261218152243';
import * as C from './cloud.js?v=20261218152243';
import { play } from './sfx.js?v=20261218152243';
import { awardPetals, questState } from './quests.js?v=20261218152243';
import { luckToday, todayFortune, unlocked as omikujiUnlocked } from './omikuji.js?v=20261218152243';
import { dayInfo, defaultTrack, trackHref, trackSummary } from './review.js?v=20261218152243';
import { weekPoints, weekId, weekStart, timeLeft, POINTS } from './week.js?v=20261218152243';

// --- Pétales qui tombent (récompense variable) -------------------------------------------------------
const DROP_CAP = 150;                                  // pétales maximum par jour par ce biais
const AMOUNTS = [[3, .38], [5, .3], [8, .18], [12, .1], [25, .04]];
const weighted = list => { let x = Math.random(); for (const [v, p] of list) { if ((x -= p) <= 0) return v; } return list[0][0]; };
const dayRec = () => ((S.getExtra('quests', {}) || {})[dayKey()]) || {};
function addDrop(n) {
  const all = { ...(S.getExtra('quests', {}) || {}) };
  all[dayKey()] = { ...(all[dayKey()] || {}), drop: ((all[dayKey()] || {}).drop || 0) + n };
  S.setExtra('quests', all, { quiet: true });
  awardPetals(n);
}
/** Probabilité qu'une bonne réponse du premier coup fasse tomber des pétales */
export const dropChance = combo => Math.min(0.42, (0.07 + 0.012 * Math.min(combo, 12)) * luckToday());

function petalFx(card, n, { big = false } = {}) {
  if (!card?.isConnected) return;
  const r = card.getBoundingClientRect();
  const fx = h(`div.drop-fx${big ? '.big' : ''}`, { 'aria-hidden': 'true', style: { left: `${r.left + r.width * (0.55 + Math.random() * 0.3)}px`, top: `${r.top + Math.min(r.height * 0.35, 160)}px` } },
    h('b', `+${n}`), h('span', { lang: 'ja' }, '花びら'));
  if (!reducedMotion()) for (let i = 0; i < (big ? 14 : 8); i++) fx.append(h('i', { style: { '--dx': `${Math.random() * 160 - 80}px`, '--dy': `${-40 - Math.random() * 90}px`, '--r': `${Math.random() * 540 - 270}deg`, '--d': `${0.7 + Math.random() * 0.6}s` } }));
  document.body.append(fx);
  setTimeout(() => fx.remove(), 1700);
}

// Paliers de combo : bandeau en biais façon Persona, et quelques pétales garantis
const MILESTONES = { 5: ['1 MORE!', 5], 10: ['SHOWTIME!', 10], 15: ['1 MORE!!', 12], 20: ['ALL-OUT ATTACK!', 20], 30: ['ALL-OUT ATTACK!', 25], 40: ['LEGEND!', 30], 50: ['LEGEND!', 40] };
function milestone(combo, card) {
  const [word, bonus] = MILESTONES[combo];
  document.querySelector('.om-banner')?.remove();
  const el = h('div.om-banner', { 'aria-hidden': 'true' }, h('i.om-cut'), h('b', word), h('small', `COMBO ×${combo} · +${bonus} 花びら`));
  document.body.append(el);
  setTimeout(() => el.remove(), reducedMotion() ? 900 : 1500);
  play('slash', { gap: 0 });
  buzz(30);
  if ((dayRec().drop || 0) < DROP_CAP) { addDrop(bonus); setTimeout(() => petalFx(card, bonus, { big: true }), 250); }
}

function onAnswer(e) {
  const d = e.detail || {};
  if (!d.right || !d.clean) return;
  const cnt = S.getExtra('counters', {}) || {};
  if (d.combo > (cnt.combo || 0)) S.setExtra('counters', { ...cnt, combo: d.combo }, { quiet: true });
  if (MILESTONES[d.combo] && d.info?.kind !== 'boss') return milestone(d.combo, d.card);
  if ((dayRec().drop || 0) >= DROP_CAP) return;
  if (Math.random() < dropChance(d.combo)) {
    const n = weighted(AMOUNTS);
    addDrop(n);
    play('ping', { gap: 0 });
    petalFx(d.card, n, { big: n >= 12 });
  }
}

// --- « Et maintenant ? » : les objectifs les plus proches -------------------------------------------
/** Objectifs proches, du plus près du but au plus loin (effet de gradient d'objectif) */
export async function nextGoals({ track = defaultTrack() } = {}) {
  const out = [];
  const w = dayInfo(Date.now(), track);
  if (w.left > 0) out.push({ k: track === 'keigo' ? '敬' : '復', label: `Plus que ${w.left} révision${w.left > 1 ? 's' : ''} pour l’objectif du jour`, sub: `${w.done} / ${w.target}${track === 'keigo' ? ' · keigo' : ''}`, ratio: w.done / Math.max(1, w.target), href: trackHref(track) });
  try {
    for (const s of questState()) if (!s.done) out.push({ k: s.q.k, label: s.q.label(s.target), sub: `${s.n} / ${s.target} · +${s.q.reward} 花びら`, ratio: s.n / Math.max(1, s.target), href: s.q.href() || '#/' });
  } catch {}
  if (!todayFortune() && omikujiUnlocked()) out.push({ k: '籤', label: 'Ta おみくじ est débloquée', sub: 'Va secouer la boîte sur l’accueil', ratio: 1.01, href: '#/' });
  const P = await import('./palace.js?v=20261218152243').catch(() => null);
  const pg = P?.palaceGoal(); if (pg) out.push(pg);
  const st = await import('./stats5.js?v=20261218152243').then(m => m.closestRankUp()).catch(() => null);
  if (st) out.push({ k: st.k, label: `${st.name} : encore ${st.toNext} pt${st.toNext > 1 ? 's' : ''} avant le rang ${st.rank + 1}`, sub: `→ « ${st.next} »`, ratio: st.pct, href: C.enabled && C.currentUser() ? '#/profil' : '#/profil' });
  const lg = leagueGap();
  if (lg) out.push({ k: '戦', label: `+${lg.gap} pt${lg.gap > 1 ? 's' : ''} pour dépasser ${lg.name}`, sub: `Ligue de la semaine · tu es ${lg.pos}e`, ratio: lg.ratio, href: '#/communaute' });
  return out.sort((a, b) => b.ratio - a.ratio);
}
const goalRow = g => h('li', h('a.nu-item', { href: g.href },
  h('span.q-k', { lang: 'ja', 'aria-hidden': 'true' }, g.k),
  h('span.q-txt', h('strong', g.label), h('span.q-bar', h('i', { style: { width: `${Math.round(Math.min(1, g.ratio) * 100)}%` } })), h('small', g.sub)),
  h('span.q-go', '▶')));

async function onSessionEnd(e) {
  const { card, info, seen } = e.detail || {};
  if (!card || !seen || info?.kind === 'boss' || info?.kind === 'lesson') return;
  const track = info.track || defaultTrack();
  const [goals, sum] = await Promise.all([nextGoals({ track }), info.mode === 'srs' ? trackSummary(track) : null]);
  if (!card.isConnected) return;
  const more = sum && sum.available > 0;
  const block = h('div.next-up',
    h('p.nu-title', h('span', { lang: 'ja' }, '次は？'), ' Et maintenant ?'),
    goals.length ? h('ul.nu-list', goals.slice(0, 3).map(goalRow)) : null,
    more ? h('a.btn.primary.nu-more', { href: trackHref(track, 5) }, '⚡ Encore 5 cartes') : null);
  card.querySelector('.actions')?.before(block);
}

// --- Série : en danger le soir, nouveau départ après une pause ---------------------------------------
const activeOn = k => { const d = S.allStats().days?.[k]; return !!d && (d.rev > 0 || d.les > 0 || d.games > 0); };
export function streakBanner() {
  const n = S.streak(), hr = new Date().getHours();
  if (activeOn(dayKey())) return null;
  if (n > 0 && hr >= 17) {
    return h('a.streak-alert', { href: '#/express' },
      h('span.sa-k', { lang: 'ja', 'aria-hidden': 'true' }, '炎'),
      h('span', h('strong', `Ta série de ${n} jour${n > 1 ? 's' : ''} attend sa flamme du jour`), h('small', 'Deux minutes suffisent : une mini-séance et elle passe la nuit.')),
      h('span.sa-go', '⚡'));
  }
  // Une série s'est éteinte (plus de 2 jours sans venir) : on propose un nouveau départ, sans culpabiliser
  const last = S.streakDay();
  if (!n && last && (today() - new Date(`${last}T00:00:00`).getTime()) / DAY >= 2) {
    return h('a.streak-alert.fresh', { href: '#/express' },
      h('span.sa-k', { lang: 'ja', 'aria-hidden': 'true' }, '新'),
      h('span', h('strong', 'Nouveau départ : aujourd’hui, c’est le jour 1'), h('small', 'Le plus facile à gagner. Une mini-séance de 2 minutes et ta nouvelle série est lancée.')),
      h('span.sa-go', '⚡'));
  }
  return null;
}

// --- Calendrier d'activité (ne pas casser la chaîne) -------------------------------------------------
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
export function activityHeatmap({ weeks = 18 } = {}) {
  const days = S.allStats().days || {}, blocus = S.getExtra('blocus', {}) || {}, used = (S.getExtra('omamori', {}) || {}).used || {};
  const start = weekStart(today()) - (weeks - 1) * 7 * DAY;
  const cols = [];
  let total = 0, best = 0;
  for (let w = 0; w < weeks; w++) {
    const col = [];
    for (let d = 0; d < 7; d++) {
      const t = start + (w * 7 + d) * DAY + DAY / 2, k = dayKey(t);
      if (t > Date.now() + DAY / 2) { col.push(h('i.hm-day.future')); continue; }
      const x = days[k] || {};
      const score = S.reviewedOn(k) + (x.les || 0) * 5 + (x.games || 0) * 2 + (blocus[k]?.p || 0) * 2;
      if (score) total++;
      best = Math.max(best, score);
      const lvl = !score ? (used[k] ? 'om' : 0) : score < 6 ? 1 : score < 15 ? 2 : score < 35 ? 3 : 4;
      const date = new Date(t);
      col.push(h('i.hm-day', { class: `hm-day l${lvl}${k === dayKey() ? ' is-today' : ''}`, title: `${date.getDate()} ${MONTHS[date.getMonth()]} : ${score ? `${S.reviewedOn(k)} révision${S.reviewedOn(k) > 1 ? 's' : ''}${x.les ? `, ${x.les} leçon${x.les > 1 ? 's' : ''}` : ''}${x.games ? `, ${x.games} partie${x.games > 1 ? 's' : ''}` : ''}` : used[k] ? 'protégé par une お守り' : 'repos'}` }));
    }
    const first = new Date(start + w * 7 * DAY + DAY / 2);
    cols.push(h('div.hm-col', h('small.hm-m', first.getDate() <= 7 ? MONTHS[first.getMonth()] : ''), ...col));
  }
  return h('section.glass.heatmap',
    h('h2', h('span', { lang: 'ja' }, '軌跡'), ' Ton calendrier'),
    h('p.small', `${total} jour${total > 1 ? 's' : ''} actif${total > 1 ? 's' : ''} sur les ${weeks} dernières semaines. Chaque case allumée est un jour où ton japonais a avancé : ne casse pas la chaîne.`),
    h('div.hm-grid', { role: 'img', 'aria-label': `Calendrier d’activité : ${total} jours actifs` }, h('div.hm-wd', ...['L', '', 'M', '', 'V', '', 'D'].map(x => h('small', x))), ...cols),
    h('p.hm-legend', h('small', 'Moins'), ...[0, 1, 2, 3, 4].map(l => h('i.hm-day', { class: `hm-day l${l}` })), h('small', 'Plus'), h('i.hm-day.lom'), h('small', 'お守り')));
}

// --- Ligue de la semaine -----------------------------------------------------------------------------
let leagueCache = { at: 0, list: null };
/** Élèves classés par points de la semaine (moi compris, avec mes points à jour) */
export async function leagueList({ fresh = false } = {}) {
  if (!C.enabled || !C.currentUser()) return null;
  if (!fresh && leagueCache.list && Date.now() - leagueCache.at < 60000) return withMe(leagueCache.list);
  const all = await C.within(C.listProfiles(''), 8000).catch(() => null);
  if (!all) return leagueCache.list ? withMe(leagueCache.list) : null;
  leagueCache = { at: Date.now(), list: all };
  return withMe(all);
}
function withMe(all) {
  const me = C.currentUser()?.id, w = weekId();
  const rows = all.filter(p => p.scores?.week?.w === w && p.id !== me).map(p => ({ id: p.id, name: p.username, avatar: p.avatar_url, pts: p.scores.week.p || 0 }));
  const mine = all.find(p => p.id === me);
  rows.push({ id: me, name: mine?.username || C.currentProfile()?.username || 'Moi', avatar: mine?.avatar_url || C.currentProfile()?.avatar_url, pts: weekPoints(), me: true });
  rows.sort((a, b) => b.pts - a.pts || (a.me ? -1 : 1));
  return rows;
}
/** Écart avec l'élève juste devant (depuis le dernier chargement, sans réseau) */
function leagueGap() {
  if (!leagueCache.list) return null;
  const rows = withMe(leagueCache.list), i = rows.findIndex(r => r.me);
  if (i <= 0) return null;
  const above = rows[i - 1], gap = above.pts - rows[i].pts + 1;
  return { gap, name: above.name, pos: i + 1, ratio: rows[i].pts / Math.max(1, above.pts + 1) };
}
const initials = n => (n || '?').slice(0, 2).toUpperCase();
/** Tableau de la ligue (page Communauté) */
export async function leagueSection() {
  const rows = await leagueList({ fresh: true });
  if (!rows) return null;
  const medal = i => ['🥇', '🥈', '🥉'][i] || `${i + 1}`;
  return h('section.league.glass',
    h('header.lg-head', h('h2', h('span', { lang: 'ja' }, '週間リーグ'), ' Ligue de la semaine'),
      h('p.small', `Fin dans ${timeLeft()} · remise à zéro lundi. Points : +${POINTS.ok} par bonne réponse, +${POINTS.lesson} par leçon, +${POINTS.game} par partie, +${POINTS.quest} par quête, +${POINTS.boss} pour le boss du palais.`)),
    rows.length > 1 ? null : h('p.lg-solo', 'Personne d’autre n’a encore marqué de points cette semaine : prends la tête, et invite un·e ami·e à te rejoindre !'),
    h('ol.lg-list', rows.slice(0, 30).map((r, i) => h('li', { class: r.me ? 'me' : i < 3 ? 'top' : null },
      h('span.lg-pos', medal(i)),
      h('a.lg-who', { href: r.me ? '#/profil' : `#/profil/${r.id}` }, h('span.lg-av', r.avatar ? h('img', { src: r.avatar, alt: '' }) : initials(r.name)), h('strong', r.name), r.me ? h('em', 'toi') : null),
      h('b.lg-pts', `${r.pts} pts`)))));
}
/** Petite carte « ligue » de l'accueil (remplie quand la liste arrive) */
export function leagueMini() {
  if (!C.enabled || !C.currentUser()) return null;
  const box = h('a.lg-mini', { href: '#/communaute' }, h('span.q-k', { lang: 'ja', 'aria-hidden': 'true' }, '戦'), h('span.q-txt', h('strong', 'Ligue de la semaine'), h('small', 'Chargement…')));
  leagueList().then(rows => {
    if (!rows || !box.isConnected) return;
    const i = rows.findIndex(r => r.me), me = rows[i];
    const above = rows[i - 1];
    box.replaceChildren(h('span.q-k', { lang: 'ja', 'aria-hidden': 'true' }, i === 0 ? '冠' : '戦'),
      h('span.q-txt',
        h('strong', rows.length > 1 ? `${i + 1}e sur ${rows.length} · ${me.pts} pts` : `${me.pts} pts cette semaine`),
        h('small', above ? `+${above.pts - me.pts + 1} pts pour dépasser ${above.name} · fin dans ${timeLeft()}` : rows.length > 1 ? `En tête ! Garde ta place · fin dans ${timeLeft()}` : 'Seul·e en lice pour l’instant : prends de l’avance')),
      h('span.q-go', '▶'));
  });
  return box;
}

// --- Rituel (plan « quand… alors… ») sur l'accueil ----------------------------------------------------
export function ritualNote() {
  const r = S.getSettings().ritual;
  if (r?.when && r?.what) return h('a.ritual-note', { href: '#/blocus' }, h('span.rn-k', { lang: 'ja', 'aria-hidden': 'true' }, '約'),
    h('span', h('small', `Mon rituel${r.time ? ` · ${r.time}` : ''}`), h('strong', `Quand ${r.when}, ${r.what}.`)));
  return h('a.ritual-note.empty', { href: '#/blocus' }, h('span.rn-k', { lang: 'ja', 'aria-hidden': 'true' }, '約'),
    h('span', h('small', 'Mode blocus · rituel'), h('strong', 'Fixe ton rituel « quand… alors… » en 30 s')));
}

// --- Semaine de lancement (les 7 premiers jours, les plus fragiles) -----------------------------------
// Une carte à 8 cases dont la première est offerte : la progression déjà entamée pousse à finir.
// Chaque jour actif tamponne une case ; au 7e jour : お守り + 100 pétales.
const activeDaysTotal = () => Object.values(S.allStats().days || {}).filter(d => d.rev > 0 || d.les > 0 || d.games > 0).length;
export function launchCard() {
  const flags = S.getExtra('flags', {}) || {};
  if (flags.launch) return null;
  const n = activeDaysTotal();
  if (n >= 7) {
    S.setExtra('flags', { ...flags, launch: 1 });
    // Récompense seulement si la carte a été suivie (les anciens élèves n'ont rien à réclamer)
    if (flags.launchSeen) import('./quests.js?v=20261218152243').then(Q => {
      Q.awardPetals(100); const om = Q.giveOmamori();
      import('./celebrate.js?v=20261218152243').then(c => c.celebrate({ title: '開幕！', sub: 'Semaine de lancement réussie : 7 jours de japonais !', detail: `+100 花びら · ${om ? '+1 お守り' : 'お守り au max : +50 花びら'}`, tone: 'record' }));
    }).catch(() => {});
    return null;
  }
  if (!flags.launchSeen) S.setExtra('flags', { ...flags, launchSeen: 1 }, { quiet: true });
  const todayDone = activeOn(dayKey());
  return h('section.launch',
    h('div.ln-head', h('h2', h('span', { lang: 'ja' }, '開幕'), ' Ta semaine de lancement'),
      h('p.small', `${n} jour${n > 1 ? 's' : ''} sur 7 · au 7e : une お守り et 100 花びら. ${todayDone ? 'Case du jour tamponnée ✓ Reviens demain !' : 'Tamponne la case du jour : une révision, une leçon ou une partie.'}`)),
    h('ol.ln-stamps', h('li.on.gift', h('b', { lang: 'ja' }, '始'), h('small', 'Offerte')),
      ...Array.from({ length: 7 }, (_, i) => h('li', { class: i < n ? 'on' : i === n && !todayDone ? 'next' : null },
        h('b', { lang: 'ja' }, i < n ? '済' : i === 6 ? '守' : String(i + 1)), h('small', i === 6 ? 'Récompense' : `Jour ${i + 1}`)))),
    todayDone ? null : h('a.btn.primary.small', { href: '#/express' }, '⚡ Tamponner la case du jour (2 min)'));
}

// --- Bloc « engagement » de l'accueil -------------------------------------------------------------
function blocusCard() {
  const c = (S.getExtra('blocus', {}) || {})[dayKey()] || {};
  let running = null; try { running = JSON.parse(localStorage.getItem('sakura.blocus.run') || 'null'); } catch {}
  return h('a.lg-mini.bl-mini', { href: '#/blocus' }, h('span.q-k', { lang: 'ja', 'aria-hidden': 'true' }, '集'),
    h('span.q-txt', h('strong', running ? 'Blocus en cours' : 'Mode blocus'),
      h('small', c.b || c.p ? `${c.b || 0} bloc${(c.b || 0) > 1 ? 's' : ''} · ${c.p || 0} pause${(c.p || 0) > 1 ? 's' : ''} Sakura aujourd’hui` : 'Révise tes cours par blocs : Sakura devient ta pause')),
    h('span.q-go', '▶'));
}
export async function homeHub() {
  const [P, St, O] = await Promise.all([import('./palace.js?v=20261218152243'), import('./stats5.js?v=20261218152243'), import('./omikuji.js?v=20261218152243')]);
  const stats = await St.statsCard({ compact: true }).catch(() => null);
  return h('section.hub',
    launchCard(),
    h('div.hub-top', P.palaceCard(), O.omikujiCard()),
    h('div.hub-mid', stats, h('div.hub-side', leagueMini(), blocusCard(), h('a.lg-mini', { href: '#/profil' }, h('span.q-k', { lang: 'ja', 'aria-hidden': 'true' }, '軌'),
      h('span.q-txt', h('strong', 'Ton calendrier'), h('small', 'Chaque case allumée = un jour où tu as avancé')), h('span.q-go', '▶')))));
}

// --- Branchement ----------------------------------------------------------------------------------
let started = false;
export function initEngage() {
  if (started) return;
  started = true;
  window.addEventListener('sakura:answer', onAnswer);
  window.addEventListener('sakura:session-end', e => { onSessionEnd(e).catch(() => {}); import('./stats5.js?v=20261218152243').then(m => m.checkStats()).catch(() => {}); });
  // Une aptitude a pu monter pendant une leçon, une partie, une scène… : on vérifie de temps en temps
  let t = null;
  S.onChange(() => { clearTimeout(t); t = setTimeout(() => import('./stats5.js?v=20261218152243').then(m => m.checkStats()).catch(() => {}), 4000); });
  if (C.enabled) setTimeout(() => leagueList().catch(() => {}), 6000);
}
