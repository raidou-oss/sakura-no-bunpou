// 任務 Quêtes du jour, 花びら (pétales), お守り (protège la série) et 実績 (succès).
// Tout est rangé dans la progression du compte avec des compteurs qui ne font que monter,
// pour que la synchro entre appareils garde toujours le plus grand (aucune perte, aucun doublon).
import { h, toast, dayKey, today, DAY, reducedMotion } from './util.js?v=20261218152243';
import * as S from './srs.js?v=20261218152243';
import { play as sfx } from './sfx.js?v=20261218152243';
import { celebrate } from './celebrate.js?v=20261218152243';
import { dayInfo, dailyTarget, trackHref } from './review.js?v=20261218152243';

// --- Quêtes -----------------------------------------------------------------------------------------
// Les révisions de base et de keigo sont deux files séparées : chacune a sa quête
const focusKeigo = () => S.getSettings().studyFocus === 'keigo';
const mainTrack = () => (focusKeigo() ? 'keigo' : 'base');
export const QUESTS = {
  rev: { k: '復', label: n => (focusKeigo() ? `Faire ${n} révisions de keigo` : `Faire ${n} révisions`), target: () => dailyTarget(mainTrack()), prog: () => dayInfo(Date.now(), mainTrack()).done, href: () => '#/revision', reward: 20 },
  krev: { k: '敬', label: n => `Faire ${n} révisions de keigo`, target: () => Math.min(10, dailyTarget('keigo')), prog: () => dayInfo(Date.now(), 'keigo').done, href: () => trackHref('keigo'), reward: 20 },
  lesson: { k: '授', label: () => 'Valider une leçon', target: () => 1, prog: () => S.todayStats().les || 0, href: () => (focusKeigo() ? '#/lecons/keigo' : '#/lecons'), reward: 25 },
  conj: { k: '活', label: n => `Réussir ${n} conjugaisons au 活用道場`, target: () => 15, prog: c => c.conj || 0, href: () => '#/jeux/katsuyou', reward: 20 },
  listen: { k: '聴', label: n => `Réussir ${n} écoutes au 聴解 Dojo`, target: () => 8, prog: c => c.listen || 0, href: () => '#/jeux/chokai', reward: 20 },
  games: { k: '遊', label: n => `Terminer ${n} parties de jeu`, target: () => 2, prog: () => S.todayStats().games || 0, href: () => '#/jeux', reward: 15 },
  mock: { k: '試', label: () => 'Faire un examen blanc JLPT', target: () => 1, prog: c => c.mock || 0, href: () => '#/jlpt', reward: 30 },
  scene: { k: '場', label: () => 'Jouer une scène de keigo', target: () => 1, prog: c => c.scene || 0, href: () => '#/lecons/keigo', reward: 25 },
  study: { k: '勉', label: n => `Étudier ${n} minutes (minuteur)`, target: () => 20, prog: () => Math.floor(((S.getExtra('study', {}) || {})[dayKey()] || 0) / 60), href: () => null, reward: 20 },
};
const seeded = seed => () => { seed = (seed * 1103515245 + 12345) >>> 0; return seed / 4294967296; };
const hash = s => [...s].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);
/** Les 3 quêtes du jour (toujours les mêmes pour un jour donné) */
/** Le keigo était-il déjà commencé avant aujourd'hui ? (la liste des quêtes ne doit pas changer en cours de journée) */
function keigoStarted(day) {
  const start = new Date(`${day}T00:00:00`).getTime();
  return Object.entries(S.getExtra('lessonsDone', {}) || {}).some(([k, t]) => k.startsWith('keigo:') && Number(t) < start);
}
export function todayQuests(day = dayKey()) {
  const pool = focusKeigo() ? ['lesson', 'scene', 'conj', 'listen', 'study'] : ['lesson', 'conj', 'listen', 'games', 'mock', 'study', ...(keigoStarted(day) ? ['krev', 'krev'] : [])];
  const rnd = seeded(hash(day + (focusKeigo() ? 'k' : '')));
  const picked = ['rev'];
  while (picked.length < 3) { const q = pool[Math.floor(rnd() * pool.length)]; if (!picked.includes(q)) picked.push(q); }
  return picked;
}
const dayRec = () => (S.getExtra('quests', {}) || {})[dayKey()] || {};
function saveDay(rec) {
  const all = { ...(S.getExtra('quests', {}) || {}) };
  all[dayKey()] = rec;
  // On ne garde que les 30 derniers jours
  Object.keys(all).sort().slice(0, -30).forEach(k => delete all[k]);
  S.setExtra('quests', all);
}
export const petals = () => { const p = S.getExtra('petals', {}) || {}; return Math.max(0, (p.earned || 0) - (p.spent || 0)); };
const addPetals = n => { const p = { earned: 0, spent: 0, ...(S.getExtra('petals', {}) || {}) }; p.earned += n; S.setExtra('petals', p); };
/** Pétales gagnés ailleurs (combos, おみくじ, palais…) */
export const awardPetals = n => { if (n > 0) { addPetals(Math.round(n)); setTimeout(() => window.dispatchEvent(new CustomEvent('sakura:quests')), 0); } };
export const omamori = () => { const o = S.getExtra('omamori', {}) || {}; return Math.max(0, (o.earned || 0) - (o.spent || 0)); };
export const OM_MAX = 3, OM_PRICE = 120;
/** お守り gagnée (palais…) : au maximum, elle se change en 50 pétales */
export const giveOmamori = () => grantOmamori();
function grantOmamori() {
  if (omamori() >= OM_MAX) { addPetals(50); return false; }
  const o = { earned: 0, spent: 0, used: {}, ...(S.getExtra('omamori', {}) || {}) }; o.earned++; S.setExtra('omamori', o); return true;
}
export function buyOmamori() {
  if (petals() < OM_PRICE || omamori() >= OM_MAX) return false;
  const p = { earned: 0, spent: 0, ...(S.getExtra('petals', {}) || {}) }; p.spent += OM_PRICE; S.setExtra('petals', p);
  const o = { earned: 0, spent: 0, used: {}, ...(S.getExtra('omamori', {}) || {}) }; o.earned++; S.setExtra('omamori', o);
  return true;
}

/** État des quêtes du jour : [{ id, q, n, target, done }] */
export function questState() {
  const rec = dayRec();
  return todayQuests().map(id => {
    const q = QUESTS[id], target = q.target(), n = Math.min(target, q.prog(rec));
    return { id, q, n, target, done: !!rec.done?.[id] || n >= target };
  });
}

let checking = false;
/** Vérifie les quêtes et les succès ; distribue les récompenses */
export function checkAll() {
  if (checking) return;
  checking = true;
  try {
    const rec = { ...dayRec(), done: { ...(dayRec().done || {}) } };
    let changed = false;
    for (const s of questState()) {
      if (s.n >= s.target && !rec.done[s.id]) {
        rec.done[s.id] = 1; changed = true;
        addPetals(s.q.reward);
        questPop(s);
      }
    }
    const allDone = todayQuests().every(id => rec.done[id]);
    if (allDone && !rec.bonus) {
      rec.bonus = 1; changed = true;
      const got = grantOmamori();
      setTimeout(() => celebrate({ title: '任務完了！', sub: 'Les 3 quêtes du jour sont faites', detail: got ? '+1 お守り : elle protégera ta série un jour d’absence' : 'お守り au maximum : +50 花びら' }), 900);
    }
    if (changed) { saveDay(rec); window.dispatchEvent(new CustomEvent('sakura:quests')); }
    checkBadges();
  } finally { checking = false; }
}

function questPop(s) {
  sfx('correct', { gap: 0 });
  pop('任務達成', `${s.q.label(s.target)}`, `+${s.q.reward} 花びら`, s.q.k);
}

// --- お守り : protège la série ---------------------------------------------------------------------------
const active = k => { const d = S.allStats().days?.[k]; return !!d && (d.rev > 0 || d.les > 0 || d.games > 0); };
/** Au lancement : si des jours ont été manqués juste avant aujourd'hui, une お守り par jour garde la série en vie */
export function protectStreak() {
  const o = { earned: 0, spent: 0, used: {}, ...(S.getExtra('omamori', {}) || {}) };
  const avail = Math.max(0, o.earned - o.spent);
  if (!avail) return;
  const t = today();
  const missed = [];
  for (let d = 1; d <= 3; d++) {
    const k = dayKey(t - d * DAY);
    if (active(k) || o.used?.[k]) break;
    missed.push(k);
  }
  if (!missed.length) return;
  const before = dayKey(t - (missed.length + 1) * DAY);
  if (!active(before) && !o.used?.[before]) return;          // pas de série à sauver
  if (missed.length > avail) return;                          // pas assez d'お守り
  o.used = { ...(o.used || {}) };
  missed.forEach(k => { o.used[k] = 1; });
  o.spent += missed.length;
  S.setExtra('omamori', o);
  setTimeout(() => pop('お守り', missed.length > 1 ? `${missed.length} お守り utilisées` : 'Une お守り a été utilisée', 'Ta série est sauvée ✓', '守'), 1500);
}

// --- Succès -----------------------------------------------------------------------------------------
const sumDays = f => Object.values(S.allStats().days || {}).reduce((a, d) => a + (f(d) || 0), 0);
const lessonsDone = () => Object.keys(S.getExtra('lessonsDone', {}) || {}).length;
const counter = k => (S.getExtra('counters', {}) || {})[k] || 0;
const mocks = () => Object.values(S.getExtra('mock', {}) || {});
const passed = lvs => mocks().some(m => m.pass && lvs.includes(m.lv));
const perfectDays = () => Object.values(S.getExtra('quests', {}) || {}).filter(r => r.bonus).length;
const studyTotal = () => Object.values(S.getExtra('study', {}) || {}).reduce((a, b) => a + b, 0);
export const BADGES = [
  ['first-lesson', '初', 'Première leçon', 'Valider ta première leçon', () => lessonsDone() >= 1],
  ['lessons-10', '十', 'Dix leçons', 'Valider 10 leçons', () => lessonsDone() >= 10],
  ['lessons-50', '学', 'Cinquante leçons', 'Valider 50 leçons', () => lessonsDone() >= 50],
  ['rev-100', '百', 'Cent révisions', 'Répondre à 100 révisions', () => sumDays(d => d.rev) >= 100],
  ['rev-1000', '千', 'Mille révisions', 'Répondre à 1 000 révisions', () => sumDays(d => d.rev) >= 1000],
  ['streak-3', '火', 'Ça chauffe', '3 jours d’affilée', () => S.streak() >= 3],
  ['streak-7', '週', 'Une semaine', '7 jours d’affilée', () => S.streak() >= 7],
  ['streak-30', '月', 'Un mois', '30 jours d’affilée', () => S.streak() >= 30],
  ['streak-100', '炎', 'Cent jours', '100 jours d’affilée', () => S.streak() >= 100],
  ['conj-100', '活', 'Maître du 活用', 'Réussir 100 conjugaisons', () => counter('conj') >= 100],
  ['listen-50', '耳', 'Oreille fine', 'Réussir 50 écoutes', () => counter('listen') >= 50],
  ['mock-1', '試', 'Premier examen blanc', 'Faire un examen blanc', () => mocks().length >= 1],
  ['mock-pass', '合', '合格 !', 'Dépasser le seuil d’un examen blanc', () => mocks().some(m => m.pass)],
  ['mock-n4', '綻', 'Niveau N4', 'Réussir un examen blanc N4 ou plus', () => passed(['N4', 'N3', 'N2', 'N1'])],
  ['mock-n3', '咲', 'Niveau N3', 'Réussir un examen blanc N3 ou plus', () => passed(['N3', 'N2', 'N1'])],
  ['mock-n2', '満', 'Niveau N2', 'Réussir un examen blanc N2 ou N1', () => passed(['N2', 'N1'])],
  ['scene-1', '場', 'Premier rôle', 'Jouer une scène de keigo', () => Object.keys(S.getExtra('keigoScenes', {}) || {}).length >= 1],
  ['scene-all', '敬', 'Maître du keigo', 'Jouer les 10 scènes de keigo', () => Object.keys(S.getExtra('keigoScenes', {}) || {}).length >= 10],
  ['quest-day', '任', 'Journée parfaite', 'Finir les 3 quêtes d’un jour', () => perfectDays() >= 1],
  ['quest-7', '皆', 'Sept journées parfaites', 'Finir les quêtes 7 jours', () => perfectDays() >= 7],
  ['omamori', '守', 'Sauvé par la お守り', 'Une お守り a protégé ta série', () => Object.keys((S.getExtra('omamori', {}) || {}).used || {}).length >= 1],
  ['study-10h', '勉', 'Dix heures d’étude', '10 heures au minuteur d’études', () => studyTotal() >= 36000],
  ['night', '夜', 'Oiseau de nuit', 'Travailler entre minuit et 4 h', () => !!(S.getExtra('flags', {}) || {}).night],
  ['early', '朝', 'Lève-tôt', 'Travailler avant 7 h du matin', () => !!(S.getExtra('flags', {}) || {}).early],
  ['combo-10', '連', 'Combo ×10', '10 bonnes réponses du premier coup d’affilée', () => counter('combo') >= 10],
  ['combo-25', '舞', 'Combo ×25', '25 bonnes réponses du premier coup d’affilée', () => counter('combo') >= 25],
  ['palace-1', '城', 'Premier palais', 'Vaincre le boss d’un palais de la semaine', () => Object.keys(S.getExtra('treasures', {}) || {}).length >= 1],
  ['palace-4', '宝', 'Chasseur de trésors', 'Rapporter 4 trésors de palais', () => Object.keys(S.getExtra('treasures', {}) || {}).length >= 4],
  ['daikichi', '吉', 'Grande chance', 'Tirer un 大吉 à l’おみくじ', () => !!(S.getExtra('flags', {}) || {}).daikichi],
  ['blocus-10', '集', 'Blocus maîtrisé', 'Faire 10 pauses Sakura en mode blocus', () => Object.values(S.getExtra('blocus', {}) || {}).reduce((a, d) => a + (d.p || 0), 0) >= 10],
  ['stat-5', '極', 'Aptitude au sommet', 'Monter une aptitude au rang 5', () => Object.values(S.getExtra('stats5', {}) || {}).some(v => v >= 5)],
];
export const unlocked = () => S.getExtra('badges', {}) || {};
function checkBadges() {
  const got = { ...unlocked() };
  const fresh = BADGES.filter(([id, , , , test]) => !got[id] && (() => { try { return test(); } catch { return false; } })());
  if (!fresh.length) return;
  fresh.forEach(([id]) => { got[id] = Date.now(); });
  S.setExtra('badges', got);
  fresh.forEach(([, k, title, desc], i) => setTimeout(() => pop('実績解除', title, desc, k, 'badge'), 600 + i * 1400));
}

// --- Bandeau « quête accomplie / succès débloqué » façon Persona -----------------------------------------
export function pop(kicker, title, sub, k, kind = 'quest') {
  const el = h(`div.q-pop.${kind}`, { role: 'status' },
    h('span.q-pop-k', { lang: 'ja', 'aria-hidden': 'true' }, k),
    h('span.q-pop-t', h('small', { lang: 'ja' }, kicker), h('strong', title), h('em', sub)));
  document.body.append(el);
  if (kind === 'badge') sfx('fanfare', { gap: 0 });
  setTimeout(() => el.classList.add('out'), reducedMotion() ? 2600 : 3400);
  setTimeout(() => el.remove(), 4200);
}

// --- Événements ---------------------------------------------------------------------------------------
export function initQuests() {
  window.addEventListener('sakura:progress', e => {
    const { kind, ok } = e.detail || {};
    const rec = { ...dayRec() };
    const cnt = { ...(S.getExtra('counters', {}) || {}) };
    if ((kind === 'conj' || kind === 'listen') && ok) { rec[kind] = (rec[kind] || 0) + 1; cnt[kind] = (cnt[kind] || 0) + 1; }
    if (kind === 'mock' || kind === 'scene') rec[kind] = (rec[kind] || 0) + 1;
    const hr = new Date().getHours();
    if (hr < 7) { const f = { ...(S.getExtra('flags', {}) || {}) }; if (hr < 4) f.night = 1; else f.early = 1; S.setExtra('flags', f, { quiet: true }); }
    S.setExtra('counters', cnt, { quiet: true });
    saveDay(rec);
    checkAll();
  });
  let t = null;
  S.onChange(() => { clearTimeout(t); t = setTimeout(checkAll, 1200); });
  setInterval(checkAll, 60000);
  protectStreak();
  setTimeout(checkAll, 2500);
}

// --- Panneau de l'accueil ----------------------------------------------------------------------------
export function questsPanel() {
  const st = questState();
  const n = st.filter(s => s.done).length;
  const shop = petals() >= OM_PRICE && omamori() < OM_MAX
    ? h('button.btn.small', { type: 'button', onclick: e => { if (buyOmamori()) { sfx('correct'); toast('お守り achetée : ta série est protégée'); e.currentTarget.closest('.quests').replaceWith(questsPanel()); } } }, `Acheter une お守り (${OM_PRICE} 花びら)`)
    : null;
  const el = h('section.quests',
    h('header.q-head',
      h('h2', h('span', { lang: 'ja' }, '今日の任務'), ' Quêtes du jour', h('small', `${n}/3`)),
      h('div.q-wallet',
        h('span.q-petals', { title: 'Pétales : gagnés avec les quêtes' }, h('i', { 'aria-hidden': 'true' }, '🌸'), h('b', String(petals())), h('small', { lang: 'ja' }, '花びら')),
        h('span.q-om', { title: 'お守り : protège ta série si tu manques un jour (3 au maximum)' }, h('i', { lang: 'ja', 'aria-hidden': 'true' }, '守'), h('b', `×${omamori()}`), h('small', { lang: 'ja' }, 'お守り')))),
    h('ol.q-list', st.map(s => {
      const href = s.q.href();
      const body = [h('span.q-k', { lang: 'ja', 'aria-hidden': 'true' }, s.q.k),
        h('span.q-txt', h('strong', s.q.label(s.target)), h('span.q-bar', h('i', { style: { width: `${Math.round(s.n / s.target * 100)}%` } })), h('small', `${s.n} / ${s.target} · +${s.q.reward} 花びら`)),
        s.done ? h('span.q-done', { lang: 'ja' }, '済') : href ? h('span.q-go', '▶') : null];
      return h('li', href && !s.done ? h('a.q-item', { href }, ...body) : h('div.q-item', { class: `q-item${s.done ? ' done' : ''}` }, ...body));
    })),
    h('p.small.q-foot', n === 3 ? 'Les 3 quêtes sont faites : お守り gagnée. Reviens demain pour de nouvelles quêtes !' : 'Les 3 quêtes = 1 お守り : elle protège ta série si tu manques un jour.', ' ', shop));
  // Le panneau se met à jour tout seul quand une quête avance
  const refresh = () => { if (el.isConnected) el.replaceWith(questsPanel()); else window.removeEventListener('sakura:quests', refresh); };
  window.addEventListener('sakura:quests', refresh, { once: true });
  return el;
}

/** Bouton « 5 minutes » de l'accueil */
export function expressButton() {
  return h('a.express-btn', { href: '#/express' }, h('span.ex-k', { lang: 'ja', 'aria-hidden': 'true' }, '五分'), h('span', h('strong', '5 minutes chrono'), h('small', 'Pas le temps ? Une mini-séance, et ta série est sauvée.')), h('span.ex-go', '⚡'));
}

// --- Séance express ----------------------------------------------------------------------------------
export async function expressPage(main) {
  const R = await import('./review.js?v=20261218152243');
  const D = await import('./data.js?v=20261218152243');
  const { queue } = await R.buildSrsQueue({ extra: 4 });
  const end = [h('a.btn.primary', { href: '#/jeux/katsuyou' }, 'Encore 90 s : 活用道場'), h('a.btn', { href: '#/' }, 'Accueil')];
  if (queue.length) return R.runSession(main, { mode: 'srs', queue: queue.slice(0, 8), title: '5 minutes', extraActions: end });
  const lv = focusKeigo() ? 'keigo' : S.getSettings().grammarLevels?.[0] || 'N5';
  const [grammar, sents] = await Promise.all([D.grammar(), D.sentences()]);
  const byId = new Map(grammar.map(g => [g.id, g]));
  const items = R.practiceItems(sents.filter(s => s.lv === lv), byId).slice(0, 8);
  R.runSession(main, { mode: 'practice', items, title: '5 minutes', extraActions: end });
}

/** Grille des succès (profil) */
export function badgesSection() {
  const got = unlocked();
  const n = Object.keys(got).length;
  return h('section.glass.badges-box',
    h('h2', h('span', { lang: 'ja' }, '実績'), ` Succès · ${n}/${BADGES.length}`),
    h('ul.badge-grid', BADGES.map(([id, k, title, desc]) => h('li', { class: got[id] ? 'on' : 'off', title: got[id] ? `Débloqué le ${new Date(got[id]).toLocaleDateString('fr-FR')}` : 'À débloquer' },
      h('span.b-k', { lang: 'ja', 'aria-hidden': 'true' }, got[id] ? k : '？'), h('strong', title), h('small', desc)))));
}
