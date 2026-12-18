// おみくじ Le tirage du jour, comme au temple : on secoue la boîte, une baguette sort, on déplie le papier.
// Il se débloque avec la première activité du jour (une révision, une leçon ou une partie) : la récompense
// vient de l'effort, pas de la simple visite. La fortune donne des pétales, un proverbe japonais à apprendre
// (avec furigana et traduction) et une « chance du jour » qui rend les pétales plus fréquents en révision.
// Un 凶 (malchance) ? Comme au Japon, on l'attache à l'arbre du temple et la malchance y reste.
import { h, ruby, reducedMotion, dayKey, buzz } from './util.js?v=20261218152243';
import * as S from './srs.js?v=20261218152243';
import { play } from './sfx.js?v=20261218152243';
import { awardPetals } from './quests.js?v=20261218152243';

// Du meilleur au moins bon ; `r` (6 → 1) est rangé dans la progression : la synchro garde le plus haut
export const FORTUNES = [
  { r: 6, jp: '大吉', kana: 'だいきち', fr: 'Grande chance', p: 0.08, petals: 50, luck: 2, tip: 'Jour béni : les pétales tombent deux fois plus souvent quand tu réussis du premier coup.' },
  { r: 5, jp: '吉', kana: 'きち', fr: 'Chance', p: 0.17, petals: 30, luck: 1.5, tip: 'Bonne étoile : +50 % de chances de faire tomber des pétales en révision aujourd’hui.' },
  { r: 4, jp: '中吉', kana: 'ちゅうきち', fr: 'Chance moyenne', p: 0.25, petals: 20, luck: 1.25, tip: 'Vent favorable : +25 % de pétales en révision aujourd’hui.' },
  { r: 3, jp: '小吉', kana: 'しょうきち', fr: 'Petite chance', p: 0.25, petals: 12, luck: 1.1, tip: 'Petite brise : +10 % de pétales en révision aujourd’hui.' },
  { r: 2, jp: '末吉', kana: 'すえきち', fr: 'Chance à venir', p: 0.18, petals: 8, luck: 1, tip: 'La chance arrive plus tard : c’est le travail d’aujourd’hui qui la prépare.' },
  { r: 1, jp: '凶', kana: 'きょう', fr: 'Malchance', p: 0.07, petals: 0, luck: 1, tip: 'Attache-la à l’arbre du temple : la malchance y reste, et toi tu repars léger.' },
];
// Proverbes (vrais proverbes japonais) : un petit morceau de japonais à garder pour la journée
const PROVERBS = {
  6: [['為（な）せば成（な）る。', 'Quand on agit, les choses se réalisent.'], ['好（す）きこそ物（もの）の上手（じょうず）なれ。', 'On devient bon dans ce qu’on aime.'], ['笑（わら）う門（かど）には福（ふく）来（きた）る。', 'Le bonheur entre dans les maisons où l’on rit.']],
  5: [['継続（けいぞく）は力（ちから）なり。', 'La persévérance est une force.'], ['千里（せんり）の道（みち）も一歩（いっぽ）から。', 'Un voyage de mille lieues commence par un pas.']],
  4: [['塵（ちり）も積（つ）もれば山（やま）となる。', 'Même la poussière, accumulée, devient montagne.'], ['習（なら）うより慣（な）れよ。', 'Mieux vaut s’habituer qu’apprendre : c’est en pratiquant qu’on retient.']],
  3: [['急（いそ）がば回（まわ）れ。', 'Si tu es pressé, fais le détour : hâte-toi lentement.'], ['初心（しょしん）忘（わす）るべからず。', 'N’oublie jamais ton cœur de débutant.']],
  2: [['石（いし）の上（うえ）にも三年（さんねん）。', 'Même sur une pierre froide, trois ans suffisent à la réchauffer : la patience paie.'], ['案（あん）ずるより産（う）むが易（やす）し。', 'C’est plus facile à faire qu’à redouter.']],
  1: [['七転（ななころ）び八起（やお）き。', 'Tomber sept fois, se relever huit.'], ['猿（さる）も木（き）から落（お）ちる。', 'Même les singes tombent des arbres : tout le monde se trompe.'], ['雨（あめ）降（ふ）って地（じ）固（かた）まる。', 'Après la pluie, le sol se raffermit.']],
};

const rec = (day = dayKey()) => (S.getExtra('omikuji', {}) || {})[day] || null;
const byR = r => FORTUNES.find(f => f.r === r) || null;
/** Fortune tirée aujourd'hui (ou null) */
export const todayFortune = () => { const x = rec(); return x?.r ? byR(x.r) : null; };
/** Multiplicateur de chance du jour (pétales en révision) */
export const luckToday = () => todayFortune()?.luck || 1;
/** Le tirage est-il débloqué ? (une activité aujourd'hui) */
export const unlocked = () => { const d = S.todayStats(); return d.rev > 0 || d.les > 0 || d.games > 0; };

function draw() {
  let x = Math.random();
  for (const f of FORTUNES) { if ((x -= f.p) <= 0) return f; }
  return FORTUNES[3];
}
function save(patch) {
  const all = { ...(S.getExtra('omikuji', {}) || {}) };
  all[dayKey()] = { ...(all[dayKey()] || {}), ...patch };
  Object.keys(all).sort().slice(0, -45).forEach(k => delete all[k]);   // on garde un mois et demi
  S.setExtra('omikuji', all);
}

/** Carte おみくじ de l'accueil (trois états : à débloquer, à tirer, tirée) */
export function omikujiCard() {
  const box = h('section.omk', { 'aria-label': 'おみくじ, la fortune du jour' });
  const head = h('header.omk-head', h('h2', h('span', { lang: 'ja' }, 'おみくじ'), ' Fortune du jour'));
  const paint = () => {
    const f = todayFortune();
    if (f) return box.replaceChildren(head, paper(f));
    if (!unlocked()) {
      return box.replaceChildren(head, h('div.omk-locked',
        h('div.omk-box.locked', { 'aria-hidden': 'true' }, h('span', { lang: 'ja' }, '御籤')),
        h('div',
          h('p', h('strong', 'Ton tirage t’attend. '), 'Fais une révision, une leçon ou une partie : la boîte se débloque.'),
          h('a.btn.small.primary', { href: '#/express' }, '⚡ 2 minutes pour la débloquer'))));
    }
    const shake = h('button.omk-box.ready', { type: 'button', 'aria-label': 'Secouer la boîte et tirer ta fortune' }, h('span', { lang: 'ja' }, '御籤'), h('i.omk-stick', { 'aria-hidden': 'true' }));
    shake.onclick = () => {
      shake.disabled = true;
      const f = draw();
      const prov = PROVERBS[f.r][Math.floor(Math.random() * PROVERBS[f.r].length)];
      save({ r: f.r, p: PROVERBS[f.r].indexOf(prov), t: Date.now() });
      if (f.petals) awardPetals(f.petals);
      if (f.r === 6) { const fl = { ...(S.getExtra('flags', {}) || {}) }; fl.daikichi = 1; S.setExtra('flags', fl, { quiet: true }); }
      play('card'); setTimeout(() => play('card'), 220); setTimeout(() => play('card'), 440);
      buzz([20, 60, 20, 60, 20]);
      shake.classList.add('shaking');
      setTimeout(() => {
        play(f.r >= 5 ? 'fanfare' : f.r === 1 ? 'back' : 'correct', { gap: 0 });
        box.replaceChildren(head, paper(f, true));
        window.dispatchEvent(new CustomEvent('sakura:omikuji', { detail: f }));
      }, reducedMotion() ? 200 : 1350);
    };
    box.replaceChildren(head, h('div.omk-ready', shake,
      h('div', h('p', h('strong', 'Débloqué ! '), 'Secoue la boîte : une baguette sort, et avec elle ta fortune du jour.'),
        h('p.small', 'Grande chance = pétales en pluie et chance du jour doublée en révision.'))));
  };
  function paper(f, fresh = false) {
    const x = rec() || {};
    const list = PROVERBS[f.r];
    const [jp, fr] = list[Math.max(0, Math.min(list.length - 1, x.p || 0))];
    const tied = !!x.tied;
    const tie = f.r === 1 && !tied ? h('button.btn.small', { type: 'button', onclick: () => {
      save({ tied: 1 }); awardPetals(15); play('select');
      box.querySelector('.omk-paper')?.classList.add('tying');
      setTimeout(paint, reducedMotion() ? 50 : 700);
    } }, h('span', { lang: 'ja' }, '結ぶ'), ' L’attacher à l’arbre (+15 花びら)') : null;
    return h(`div.omk-paper.r${f.r}${fresh ? '.fresh' : ''}${tied ? '.tied' : ''}`,
      h('div.omk-res', h('b', { lang: 'ja', html: ruby(`${f.jp}（${f.kana}）`, true) }), h('span', f.fr)),
      h('div.omk-text',
        h('p.omk-prov', { lang: 'ja', html: ruby(jp, true) }),
        h('p.omk-fr', `« ${fr} »`),
        h('p.omk-tip', tied ? 'Ta malchance est attachée à l’arbre du temple : elle reste là-bas. Toi, tu repars léger.' : f.tip),
        h('p.omk-gain', f.petals ? `+${f.petals} 花びら` : tied ? '+15 花びら' : 'Pas de pétales… pour l’instant', f.luck > 1 ? h('span', ` · chance ×${f.luck} en révision`) : null),
        tie));
  }
  paint();
  // La boîte se débloque toute seule dès la première activité du jour
  const born = Date.now();
  const off = S.onChange(() => {
    if (!box.isConnected) { if (Date.now() - born > 4000) off(); return; }
    if (!todayFortune() && unlocked() && box.querySelector('.omk-locked')) paint();
  });
  return box;
}
