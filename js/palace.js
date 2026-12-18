// 城 Le Palais de la semaine, façon Persona 5 : chaque lundi, un nouveau palais gardé par une Ombre (un yōkai).
// On l'infiltre en travaillant pendant la semaine (révisions, leçons, jours actifs) ; à 75 % d'infiltration,
// on envoie la carte de visite (予告状) et on affronte le boss : une série de questions tirées de ce qu'on a
// appris, en commençant par les cartes qui résistent le plus (les « Ombres »). Victoire = trésor + お守り.
// Raté ? Aucune pénalité : lundi, un nouveau palais (nouveau départ pour tout le monde).
import { h, shuffle, dayKey, buzz } from './util.js?v=20261218152243';
import * as S from './srs.js?v=20261218152243';
import { weekId, weekTotals, timeLeft, weekDays } from './week.js?v=20261218152243';
import { dailyTarget, defaultTrack, learnedKeys, questionFor, runSession } from './review.js?v=20261218152243';
import { play } from './sfx.js?v=20261218152243';
import { celebrate } from './celebrate.js?v=20261218152243';
import { awardPetals, giveOmamori } from './quests.js?v=20261218152243';

export const BOSSES = [
  { k: '鬼', name: 'Oni', title: 'L’Ogre des particules' },
  { k: '天狗', name: 'Tengu', title: 'Le Tengu orgueilleux' },
  { k: '河童', name: 'Kappa', title: 'Le Kappa farceur' },
  { k: '九尾', name: 'Kyūbi', title: 'Le Renard à neuf queues' },
  { k: '大蛇', name: 'Orochi', title: 'Le Serpent à huit têtes' },
  { k: '雪女', name: 'Yuki-onna', title: 'La Dame des neiges' },
  { k: '般若', name: 'Hannya', title: 'Le Masque de la jalousie' },
  { k: '鵺', name: 'Nue', title: 'La Chimère de la nuit' },
  { k: '土蜘蛛', name: 'Tsuchigumo', title: 'L’Araignée des terres' },
  { k: '牛鬼', name: 'Ushi-oni', title: 'Le Démon-taureau' },
];
const hash = s => [...s].reduce((a, c) => (a * 33 + c.charCodeAt(0)) >>> 0, 5381);
export const bossIndex = (w = weekId()) => hash(`palais-${w}`) % BOSSES.length;
export const bossOf = (w = weekId()) => BOSSES[bossIndex(w)];
const BOSS_HP = 10, HEARTS = 3, UNLOCK = 0.75, REWARD = 100;

const record = (w = weekId()) => (S.getExtra('palace', {}) || {})[w] || {};
function saveRecord(patch, w = weekId()) {
  const all = { ...(S.getExtra('palace', {}) || {}) };
  all[w] = { ...(all[w] || {}), ...patch };
  Object.keys(all).sort().slice(0, -20).forEach(k => delete all[k]);
  S.setExtra('palace', all);
}

/** Objectifs d'infiltration de la semaine et avancée (0 → 1) */
export function infiltration() {
  const t = weekTotals();
  const revT = 5 * dailyTarget(defaultTrack());
  const goals = [
    { id: 'scout', k: '偵', label: 'Repérage du palais', sub: 'Offert : tu as trouvé l’entrée', n: 1, target: 1, href: null },
    { id: 'rev', k: '復', label: `${revT} révisions dans la semaine`, n: t.rev, target: revT, href: '#/revision' },
    { id: 'les', k: '授', label: '3 leçons validées dans la semaine', n: t.les, target: 3, href: S.getSettings().studyFocus === 'keigo' ? '#/lecons/keigo' : '#/lecons' },
    { id: 'days', k: '日', label: 'Actif 5 jours sur 7', n: t.active, target: 5, href: '#/express' },
  ].map(g => ({ ...g, ratio: Math.min(1, g.n / g.target), done: g.n >= g.target }));
  const pct = goals.reduce((a, g) => a + g.ratio, 0) / goals.length;
  return { goals, pct, unlocked: pct >= UNLOCK - 1e-9, won: !!record().win };
}

// --- Petits éléments communs ----------------------------------------------------------------------
const mask = (b, cls = '') => h(`div.pal-mask${cls}`, { 'aria-hidden': 'true' }, h('span', { lang: 'ja' }, b.k));
const meter = pct => h('div.pal-meter', { role: 'img', 'aria-label': `Infiltration : ${Math.round(pct * 100)} %` },
  h('i', { style: { width: `${Math.round(pct * 100)}%` } }), h('b.pal-mark', { style: { left: `${UNLOCK * 100}%` } }, h('span', '予告状')));

/** Carte du palais pour l'accueil */
export function palaceCard() {
  const b = bossOf(), st = infiltration();
  const pct = Math.round(st.pct * 100);
  return h('a.pal-card', { href: '#/palais', class: `pal-card${st.won ? ' won' : st.unlocked ? ' ready' : ''}` },
    mask(b),
    h('div.pal-card-txt',
      h('small', h('span', { lang: 'ja' }, '今週のパレス'), ` Palais de la semaine · fin dans ${timeLeft()}`, new Date().getDay() === 1 ? h('b.pal-new', 'NOUVEAU') : null),
      h('strong', st.won ? `${b.name} vaincu ✓ Trésor volé` : `${b.title}`),
      meter(st.pct),
      h('span.pal-card-sub', st.won ? 'Reviens lundi : un nouveau palais t’attend.' : st.unlocked ? 'Infiltration réussie : envoie la carte de visite !' : `Infiltration ${pct} % · carte de visite à 75 %`)),
    h('span.pal-go', st.won ? '宝' : st.unlocked ? '予' : '▶'));
}

// --- Page du palais --------------------------------------------------------------------------------
export function palacePage(main) {
  const b = bossOf(), st = infiltration(), rec = record();
  const pct = Math.round(st.pct * 100);
  const treasures = S.getExtra('treasures', {}) || {};
  const calling = st.won
    ? h('div.pal-call.won', h('p.pal-call-k', { lang: 'ja' }, '宝'), h('div', h('strong', 'Trésor volé !'), h('p', `${b.name} est vaincu. Ton trésor est dans la collection ci-dessous. Un nouveau palais ouvre lundi.`)))
    : st.unlocked
      ? h('a.pal-call.ready', { href: '#/palais/boss' },
        h('p.pal-call-k', { lang: 'ja' }, '予告状'),
        h('div', h('strong', 'Envoyer la carte de visite'), h('p', `« Nous allons voler ton trésor, ${b.name}. » Affronte le boss : ${BOSS_HP} coups pour le vaincre, ${HEARTS} vies. Les questions viennent de ce que tu as appris, en commençant par ce qui te résiste.`),
          rec.tries ? h('small', `Tentatives : ${rec.tries} · meilleur score : ${rec.best || 0}/${BOSS_HP}`) : null),
        h('span.pal-call-go', '▶'))
      : h('div.pal-call.locked', h('p.pal-call-k', { lang: 'ja' }, '予告状'),
        h('div', h('strong', `Encore ${Math.max(1, Math.round((UNLOCK - st.pct) * 100))} % d’infiltration`), h('p', 'Remplis les objectifs de la semaine : à 75 %, la carte de visite s’envoie et le boss t’attend.')));
  main.replaceChildren(h('div.pal-page',
    h('header.page-head', h('h1', h('span.jp-head', { lang: 'ja' }, '城'), 'Palais')),
    h('section.pal-hero',
      mask(b, '.big'),
      h('div.pal-hero-txt',
        h('p.pal-kicker', h('span', { lang: 'ja' }, '今週のシャドウ'), ' · Ombre de la semaine'),
        h('h2', b.title),
        h('p.pal-name', { lang: 'ja' }, `${b.k} · ${b.name}`),
        h('p.pal-dead', h('b', `⏳ ${timeLeft()}`), ' avant la fermeture du palais (dimanche minuit)'),
        meter(st.pct),
        h('p.small', `Infiltration : ${pct} %`))),
    lastWeek(),
    h('ol.pal-goals', st.goals.map(g => h('li', { class: g.done ? 'done' : null },
      (g.href && !g.done ? (...x) => h('a.pal-goal', { href: g.href }, ...x) : (...x) => h('div.pal-goal', ...x))(
        h('span.q-k', { lang: 'ja', 'aria-hidden': 'true' }, g.k),
        h('span.q-txt', h('strong', g.label), h('span.q-bar', h('i', { style: { width: `${Math.round(g.ratio * 100)}%` } })), h('small', g.sub || `${Math.min(g.n, g.target)} / ${g.target}`)),
        g.done ? h('span.q-done', { lang: 'ja' }, '済') : h('span.q-go', '▶'))))),
    calling,
    h('section.pal-treasures',
      h('h2', h('span', { lang: 'ja' }, '宝物'), ` Trésors · ${Object.keys(treasures).length}/${BOSSES.length} Ombres`),
      h('ul.pal-tgrid', BOSSES.map((x, i) => {
        const got = Object.entries(treasures).find(([, t]) => t.b === i + 1);
        return h('li', { class: got ? 'on' : 'off', title: got ? `${x.title} · vaincu la semaine du ${new Date(`${got[0]}T12:00:00`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}` : 'Ombre pas encore vaincue' },
          h('span.pal-tk', { lang: 'ja' }, got ? x.k : '？'), h('small', got ? x.name : '???'));
      }))),
    h('p.small.pal-rules', 'Chaque lundi, un nouveau palais et une nouvelle Ombre. Raté ? Aucune pénalité : la semaine suivante repart de zéro. Le boss pioche dans ce que tu as appris (grammaire, vocabulaire, keigo) en commençant par les cartes que tu rates le plus : le battre, c’est vraiment progresser.')));
}

/** Bilan de la semaine dernière (une fois la page tournée : fierté du chemin fait, puis nouveau départ) */
function lastWeek() {
  const t = Date.now() - 7 * 864e5, w = weekId(t), x = weekTotals(t);
  if (!x.active) return null;
  const b = bossOf(w), won = !!record(w).win;
  return h('p.pal-last', h('b', 'Semaine dernière'), ` · ${x.active} jour${x.active > 1 ? 's' : ''} actif${x.active > 1 ? 's' : ''}, ${x.rev} révision${x.rev > 1 ? 's' : ''}, ${x.les} leçon${x.les > 1 ? 's' : ''} · `,
    won ? h('span.ok', `${b.name} vaincu ✓`) : h('span', `${b.name} s’est échappé : cette semaine, revanche !`));
}

// --- Combat contre le boss ------------------------------------------------------------------------
async function bossItems(n = 16) {
  const keys = await learnedKeys(null);
  const cards = S.allCards();
  const week = new Set(weekDays());
  const seenThisWeek = k => { const c = cards[k]; return !!c?.s && week.has(dayKey(c.s)); };
  // Les Ombres d'abord (cartes souvent ratées), puis ce qui a été vu cette semaine, puis le reste
  const shadows = keys.filter(k => (cards[k]?.l || 0) >= 1).sort((a, b) => (cards[b].l || 0) - (cards[a].l || 0)).slice(0, 7);
  const recent = shuffle(keys.filter(k => !shadows.includes(k) && seenThisWeek(k))).slice(0, 5);
  const rest = shuffle(keys.filter(k => !shadows.includes(k) && !recent.includes(k)));
  const picked = shuffle([...shadows, ...recent]).concat(rest).slice(0, n + 6);
  const items = [];
  for (const k of picked) {
    if (items.length >= n) break;
    const it = await questionFor(k).catch(() => null);
    if (it) items.push({ ...it, shadow: shadows.includes(k) });
  }
  return items;
}

export async function bossPage(main) {
  const b = bossOf(), st = infiltration();
  if (!st.unlocked && !st.won) { location.hash = '#/palais'; return; }
  const items = await bossItems();
  if (items.length < 6) {
    main.replaceChildren(h('div.card.empty', mask(b), h('h2', 'Pas encore assez d’armes'),
      h('p', 'Le boss pioche dans ce que tu as appris : valide quelques leçons de plus, puis reviens l’affronter.'),
      h('div.actions', h('a.btn.primary', { href: '#/lecons' }, 'Aller aux Leçons'), h('a.btn', { href: '#/palais' }, 'Retour au palais'))));
    return;
  }
  let hp = BOSS_HP, hearts = HEARTS, dealt = 0, over = false;
  const hpBar = h('div.boss-hp', ...Array.from({ length: BOSS_HP }, () => h('i')));
  const heartBox = h('div.boss-hearts', { 'aria-label': `${HEARTS} vies` }, ...Array.from({ length: HEARTS }, () => h('i', '♥')));
  const face = mask(b, '.boss-face');
  const hud = h('div.boss-hud', { role: 'status' },
    face,
    h('div.boss-info', h('strong', b.title), h('small', { lang: 'ja' }, `${b.k} · ${b.name}`), hpBar),
    heartBox);
  const arena = h('div.boss-arena');
  main.replaceChildren(h('div.boss-page', hud, arena));
  const paint = () => {
    [...hpBar.children].forEach((x, i) => x.classList.toggle('lost', i >= hp));
    [...heartBox.children].forEach((x, i) => x.classList.toggle('lost', i >= hearts));
    heartBox.setAttribute('aria-label', `${hearts} vie${hearts > 1 ? 's' : ''}`);
  };
  const floatTxt = (txt, cls) => { const f = h(`span.boss-float.${cls}`, txt); hud.append(f); setTimeout(() => f.remove(), 1200); };
  const onAns = e => {
    const d = e.detail;
    if (d?.info?.kind !== 'boss' || over) return;
    if (d.right) {
      const crit = d.clean && d.combo >= 3;
      const dmg = Math.min(hp, crit ? 2 : 1);
      hp -= dmg; dealt += dmg;
      face.classList.remove('hit'); void face.offsetWidth; face.classList.add('hit');
      floatTxt(crit ? `1 MORE! −${dmg}` : `−${dmg}`, crit ? 'crit' : 'dmg');
      if (crit) play('slash', { gap: 0 });
    } else {
      hearts -= 1;
      hud.classList.remove('hurt'); void hud.offsetWidth; hud.classList.add('hurt');
      floatTxt('−♥', 'hurt');
      buzz(80);
    }
    paint();
  };
  window.addEventListener('sakura:answer', onAns);
  window.addEventListener('hashchange', () => window.removeEventListener('sakura:answer', onAns), { once: true });
  saveRecord({ tries: (record().tries || 0) + 1 });
  play('slash');
  runSession(arena, {
    mode: 'practice', items, kind: 'boss', title: 'Boss du palais', celebrateEnd: false,
    stopWhen: () => hp <= 0 || hearts <= 0,
    onDone: () => {
      over = true;
      window.removeEventListener('sakura:answer', onAns);
      const win = hp <= 0;
      const best = Math.max(record().best || 0, dealt);
      saveRecord({ best });
      if (win && !record().win) {
        saveRecord({ win: 1 });
        const tr = { ...(S.getExtra('treasures', {}) || {}) };
        tr[weekId()] = { b: bossIndex() + 1, t: Date.now() };
        S.setExtra('treasures', tr);
        awardPetals(REWARD);
        const om = giveOmamori();
        setTimeout(() => celebrate({ title: '怪盗団 勝利！', sub: `Trésor volé : ${b.title} est vaincu !`, detail: `+${REWARD} 花びら · ${om ? '+1 お守り' : 'お守り au max : +50 花びら'} · +40 pts de ligue`, tone: 'record' }), 200);
      } else if (win) setTimeout(() => celebrate({ title: '勝利！', sub: `${b.name} vaincu à nouveau`, detail: `${dealt} coups portés` }), 200);
      arena.replaceChildren(h(`div.card.boss-end.${win ? 'win' : 'lose'}`,
        mask(b, win ? '.defeated' : ''),
        h('h2', win ? 'Trésor volé !' : hearts <= 0 ? 'Repli stratégique…' : 'L’Ombre s’est enfuie…'),
        h('p', win ? `Tu as vaincu ${b.title}. Le trésor rejoint ta collection, et une お守り protège ta série.`
          : `${dealt}/${BOSS_HP} coups portés. Les questions ratées sont tes Ombres : révise-les, puis reviens. Tu peux retenter autant que tu veux cette semaine.`),
        h('div.actions',
          win ? h('a.btn.primary', { href: '#/palais' }, 'Voir le trésor') : h('a.btn.primary', { href: '#/palais/boss' }, 'Retenter'),
          h('a.btn', { href: '#/revision' }, 'Réviser'),
          h('a.btn.ghost', { href: '#/' }, 'Accueil'))));
    },
  });
}

/** Rappel des points forts du palais pour l'objectif le plus proche (fin de séance) */
export function palaceGoal() {
  const st = infiltration();
  if (st.won) return null;
  const b = bossOf();
  if (st.unlocked) return { k: '予', label: `Le boss ${b.name} t’attend`, sub: 'Carte de visite prête : lance l’attaque', ratio: 0.99, href: '#/palais/boss' };
  return { k: '城', label: `Palais : ${Math.round(st.pct * 100)} % d’infiltration`, sub: `Carte de visite à 75 % · fin dans ${timeLeft()}`, ratio: st.pct / UNLOCK, href: '#/palais' };
}
