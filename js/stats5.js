// 能力 Les cinq aptitudes, façon « Social Stats » de Persona : chacune mesure une vraie compétence,
// calculée à partir de ce que tu fais vraiment (aucun point gratuit). Cinq rangs par aptitude,
// avec un grand bandeau « RANK UP » quand l'une d'elles monte. Les rangs atteints sont gardés
// dans la progression du compte (ils ne redescendent jamais) et montrés sur le profil.
import { h, reducedMotion, buzz } from './util.js?v=20261218152243';
import * as D from './data.js?v=20261218152243';
import * as S from './srs.js?v=20261218152243';
import { itemScore } from './level.js?v=20261218152243';
import { play } from './sfx.js?v=20261218152243';

export const STATS = [
  { id: 'know', k: '知識', name: 'Savoir', ranks: ['Page blanche', 'Carnet ouvert', 'Bibliothèque', 'Encyclopédie', 'Sage du dojo'], steps: [10, 40, 120, 300],
    how: 'Grammaire et vocabulaire vraiment installés en mémoire : valide des leçons et réussis tes révisions.' },
  { id: 'grit', k: '根気', name: 'Persévérance', ranks: ['Étincelle', 'Flamme', 'Feu de camp', 'Brasier', 'Volcan'], steps: [5, 15, 40, 100],
    how: 'Chaque jour où tu viens compte, et ta série en cours compte double. Même 5 minutes.' },
  { id: 'guts', k: '勇気', name: 'Courage', ranks: ['Souris', 'Renard', 'Loup', 'Tigre', 'Dragon'], steps: [10, 40, 100, 220],
    how: 'Affronter ce qui fait peur : examens blancs, boss du palais, cartes tenaces enfin vaincues, niveaux N3 et plus.' },
  { id: 'charm', k: '魅力', name: 'Charme', ranks: ['Bonjour timide', 'Bonnes manières', 'Élégance', 'Prestance', 'Grâce impériale'], steps: [8, 30, 80, 180],
    how: 'Le keigo : leçons, révisions keigo et scènes de jeu de rôle.' },
  { id: 'skill', k: '器用さ', name: 'Habileté', ranks: ['Pinceau neuf', 'Main sûre', 'Doigts de fée', 'Virtuose', 'Main divine'], steps: [20, 80, 220, 500],
    how: 'Les réflexes : conjugaisons au 活用道場, écoutes au 聴解 Dojo, parties de jeu.' },
];
export const MAX_RANK = 5;

/** Rang (1 à 5) et avancée vers le suivant pour une valeur */
export function rankOf(st, v) {
  let r = 1;
  st.steps.forEach(s => { if (v >= s) r++; });
  const lo = r === 1 ? 0 : st.steps[r - 2], hi = st.steps[r - 1];
  return { rank: r, pct: r >= MAX_RANK ? 1 : Math.max(0, Math.min(1, (v - lo) / (hi - lo))), toNext: r >= MAX_RANK ? 0 : Math.max(1, Math.ceil(hi - v)), next: r >= MAX_RANK ? null : st.ranks[r] };
}

let gradeLv = null;
async function levels() {
  if (!gradeLv) gradeLv = new Map((await D.grammar()).map(g => [`g:${g.id}`, g.lv]));
  return gradeLv;
}

/** Valeurs brutes des cinq aptitudes */
export async function rawStats(now = Date.now()) {
  const lv = await levels();
  const cards = S.allCards(), gm = S.practiceStats(), stats = S.allStats().days || {};
  let know = 0, charm = 0, guts = 0;
  for (const k of new Set([...Object.keys(cards), ...Object.keys(gm)])) {
    if (k.startsWith('k:')) continue;                    // kana : comptés dans l'habileté
    const sc = itemScore(cards[k], gm[k], now);
    if (!sc) continue;
    const kLv = k.startsWith('g:') ? lv.get(k) : k.split(':')[1];
    if (kLv === 'keigo') { charm += sc * 3; continue; }
    know += k.startsWith('g:') ? sc : sc * 0.25;
    if (['N3', 'N2', 'N1'].includes(kLv) && cards[k]?.s) guts += k.startsWith('g:') ? 0.5 : 0.1;
    const c = cards[k];
    if (c && (c.l || 0) >= 2 && (c.r || 0) >= 2) guts += 2;   // carte tenace finalement vaincue
  }
  const active = Object.values(stats).filter(d => d.rev > 0 || d.les > 0 || d.games > 0).length;
  const grit = active + 2 * S.streak();
  const mocks = Object.values(S.getExtra('mock', {}) || {});
  guts += mocks.length * 10 + mocks.filter(m => m.pass).length * 15 + Object.keys(S.getExtra('treasures', {}) || {}).length * 15;
  charm += Object.keys(S.getExtra('keigoScenes', {}) || {}).length * 8;
  const cnt = S.getExtra('counters', {}) || {};
  const games = Object.values(stats).reduce((a, d) => a + (d.games || 0), 0);
  const kana = Object.entries(gm).filter(([k, g]) => k.startsWith('k:') && g.ok >= 3).length;
  const skill = (cnt.conj || 0) * 0.5 + (cnt.listen || 0) + games * 2 + kana * 0.2;
  return { know, grit, guts, charm, skill };
}

/** Les cinq aptitudes : valeur, rang, avancée, prochain titre */
export async function computeStats() {
  const raw = await rawStats();
  return STATS.map(st => ({ ...st, v: raw[st.id], ...rankOf(st, raw[st.id]) }));
}

/** L'aptitude la plus proche de son prochain rang (pour « ton prochain objectif ») */
export async function closestRankUp() {
  const list = (await computeStats()).filter(s => s.rank < MAX_RANK);
  list.sort((a, b) => b.pct - a.pct);
  return list[0] || null;
}

// --- Rangs atteints, bandeau RANK UP ---------------------------------------------------------
let checking = false;
/** Compare aux rangs enregistrés : un rang gagné → bandeau. La toute première fois, on enregistre sans fanfare. */
export async function checkStats({ silent = false } = {}) {
  if (checking) return [];
  checking = true;
  try {
    const list = await computeStats();
    const saved = { ...(S.getExtra('stats5', {}) || {}) };
    const first = !saved.v;
    const ups = list.filter(s => s.rank > (saved[s.id] || 1));
    if (!ups.length && !first) return [];
    for (const s of list) saved[s.id] = Math.max(saved[s.id] || 1, s.rank);
    saved.v = 1;
    S.setExtra('stats5', saved);
    if (!first && !silent) ups.forEach((s, i) => setTimeout(() => rankUpBanner(s), 700 + i * 3800));
    return first ? [] : ups;
  } finally { checking = false; }
}

/** Grand bandeau « 知識 RANK UP » en biais, façon Persona 5 */
export function rankUpBanner(s) {
  document.querySelector('.s5-up')?.remove();
  const el = h('div.s5-up', { role: 'status', 'aria-label': `${s.name} : rang ${s.rank}, ${s.ranks[s.rank - 1]}` },
    h('i.s5-up-flash', { 'aria-hidden': 'true' }),
    h('div.s5-up-band',
      h('span.s5-up-k', { lang: 'ja', 'aria-hidden': 'true' }, s.k),
      h('div.s5-up-t',
        h('small', 'APTITUDE · 能力'),
        h('strong', s.name, h('b', ' RANK UP!')),
        h('em', `Rang ${s.rank} : « ${s.ranks[s.rank - 1]} »`)),
      h('span.s5-up-pips', { 'aria-hidden': 'true' }, ...Array.from({ length: MAX_RANK }, (_, k) => h('i', { class: k < s.rank - 1 ? 'on' : k === s.rank - 1 ? 'new' : null })))));
  document.body.append(el);
  play('fanfare', { gap: 0 });
  buzz([30, 40, 60]);
  const close = () => { el.classList.add('out'); setTimeout(() => el.remove(), 450); };
  el.addEventListener('click', close);
  setTimeout(close, reducedMotion() ? 2600 : 3400);
}

// --- Affichage ---------------------------------------------------------------------------------
/** Radar en pentagone (SVG) : chaque branche = une aptitude (rang + avancée) */
export function radarSVG(list, { size = 220 } = {}) {
  const c = size / 2, R = size / 2 - 30;
  const ang = i => -Math.PI / 2 + i * 2 * Math.PI / 5;
  const pt = (i, f) => [c + Math.cos(ang(i)) * R * f, c + Math.sin(ang(i)) * R * f];
  const poly = f => list.map((_, i) => pt(i, f).map(n => n.toFixed(1)).join(',')).join(' ');
  const grid = [0.2, 0.4, 0.6, 0.8, 1].map(f => `<polygon class="rg" points="${poly(f)}"/>`).join('');
  const axes = list.map((_, i) => { const [x, y] = pt(i, 1); return `<line class="ra" x1="${c}" y1="${c}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}"/>`; }).join('');
  const val = s => 0.2 + 0.8 * ((s.rank - 1 + (s.rank >= MAX_RANK ? 0 : s.pct)) / (MAX_RANK - 1));
  const shape = list.map((s, i) => pt(i, val(s)).map(n => n.toFixed(1)).join(',')).join(' ');
  const labels = list.map((s, i) => { const [x, y] = pt(i, 1.2); return `<text class="rl" x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle" lang="ja">${s.k}</text>`; }).join('');
  const dots = list.map((s, i) => { const [x, y] = pt(i, val(s)); return `<circle class="rd" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4"/>`; }).join('');
  return `<svg class="s5-radar" viewBox="0 0 ${size} ${size}" role="img" aria-label="Radar des cinq aptitudes"><defs><linearGradient id="s5g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#46D9FF" stop-opacity=".75"/><stop offset="1" stop-color="#FF94CB" stop-opacity=".75"/></linearGradient></defs>${grid}${axes}<polygon class="rs" points="${shape}" fill="url(#s5g)"/>${dots}${labels}</svg>`;
}

const pips = (n, cls = '') => h(`span.s5-pips${cls}`, { 'aria-label': `Rang ${n} sur ${MAX_RANK}` }, ...Array.from({ length: MAX_RANK }, (_, k) => h('i', { class: k < n ? 'on' : null })));

/** Carte des aptitudes (accueil : compacte ; profil : détaillée) */
export async function statsCard({ compact = false } = {}) {
  const list = await computeStats();
  checkStats();                                     // rang gagné depuis la dernière fois ? (bandeau)
  const best = [...list].filter(s => s.rank < MAX_RANK).sort((a, b) => b.pct - a.pct)[0];
  return h(`section.s5-card${compact ? '.compact' : ''}`,
    h('header.s5-head', h('h2', h('span', { lang: 'ja' }, '能力'), ' Tes 5 aptitudes'),
      best ? h('p.s5-next', 'Prochain RANK UP : ', h('b', `${best.k} ${best.name}`), ` → « ${best.next} » (encore ${best.toNext} pt${best.toNext > 1 ? 's' : ''})`) : h('p.s5-next', 'Toutes tes aptitudes sont au sommet. Légendaire.')),
    h('div.s5-body',
      h('div.s5-radar-wrap', { html: radarSVG(list, { size: compact ? 200 : 240 }) }),
      h('ul.s5-list', list.map(s => h('li', { title: s.how },
        h('span.s5-k', { lang: 'ja', 'aria-hidden': 'true' }, s.k),
        h('span.s5-txt',
          h('strong', s.name, h('em', s.ranks[s.rank - 1])),
          h('span.s5-bar', h('i', { style: { width: `${Math.round((s.rank >= MAX_RANK ? 1 : s.pct) * 100)}%` } })),
          compact ? null : h('small', s.rank >= MAX_RANK ? 'Rang maximum' : `${s.toNext} pt${s.toNext > 1 ? 's' : ''} avant « ${s.next} » · ${s.how}`)),
        pips(s.rank))))));
}

/** Rangs d'un autre élève (profil public) */
export function publicStats(st) {
  if (!st || !Object.keys(st).some(k => k !== 'v')) return null;
  return h('section.glass.s5-public',
    h('h2', h('span', { lang: 'ja' }, '能力'), ' Aptitudes'),
    h('ul.s5-plist', STATS.map(s => { const r = Math.max(1, Math.min(MAX_RANK, st[s.id] || 1)); return h('li',
      h('span.s5-k', { lang: 'ja', 'aria-hidden': 'true' }, s.k), h('span', h('strong', s.name), h('small', s.ranks[r - 1])), pips(r)); })));
}
