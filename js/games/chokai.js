// 聴解 Dojo : l'oreille, comme à l'épreuve d'écoute du JLPT.
//  · 意味 Sens : une phrase est lue, choisis ce qu'elle veut dire ;
//  · 応答 Réponse : une réplique est lue, choisis la bonne réaction (即時応答 du JLPT) ;
//  · 書取 Dictée : un mot est lu, écris-le ;
//  · 影 Shadowing : écoute, puis répète au micro : la reconnaissance vocale compare ta phrase.
import { play as sfx } from '../sfx.js?v=20261218152243';
import { burst } from '../celebrate.js?v=20261218152243';
import { h, ruby, shuffle, sample, pick, toast, plain, kana, toHira, answerRegex, normJa, kanaKeyboardToggle } from '../util.js?v=20261218152243';
import * as D from '../data.js?v=20261218152243';
import * as S from '../srs.js?v=20261218152243';
import { speak, stop as stopVoice, supported as voiceOK } from '../voice.js?v=20261218152243';

const LIVES = 3;
const Rec = typeof window !== 'undefined' ? window.SpeechRecognition || window.webkitSpeechRecognition : null;
const MODES = [['sens', '意味', 'Sens'], ['reponse', '応答', 'Réponse'], ['dictee', '書取', 'Dictée'], ['shadow', '影', 'Shadowing']];

// 即時応答 : [niveau, réplique, bonne réaction, piège 1, piège 2, traduction de la réplique, traduction de la réaction]
const PAIRS = [
  ['N5', 'ありがとうございます。', 'いいえ、どういたしまして。', 'はい、ありがとうございます。', 'いただきます。', 'Merci beaucoup.', 'Je vous en prie.'],
  ['N5', 'お先（さき）に失礼（しつれい）します。', 'お疲（つか）れさまでした。', 'いってらっしゃい。', 'おかえりなさい。', 'Je m’en vais avant vous (au travail).', 'Bon travail, à demain.'],
  ['N5', 'いってきます。', 'いってらっしゃい。', 'ただいま。', 'おかえりなさい。', 'J’y vais (en partant de la maison).', 'À tout à l’heure.'],
  ['N5', 'ただいま。', 'おかえりなさい。', 'いってらっしゃい。', 'おやすみなさい。', 'Je suis rentré.', 'Bon retour.'],
  ['N5', 'はじめまして。田中（たなか）です。', 'はじめまして。どうぞよろしくお願（ねが）いします。', 'おひさしぶりです。', 'いいえ、どういたしまして。', 'Enchanté, je suis Tanaka.', 'Enchanté, ravi de faire votre connaissance.'],
  ['N5', 'すみません、今（いま）何時（なんじ）ですか。', '３時半（さんじはん）です。', '３時間（さんじかん）ぐらいです。', '毎日（まいにち）３時（さんじ）です。', 'Pardon, quelle heure est-il ?', 'Il est 3 h 30.'],
  ['N5', 'お茶（ちゃ）でもいかがですか。', 'ありがとうございます。いただきます。', 'はい、お茶（ちゃ）です。', 'いいえ、いかがです。', 'Un thé, peut-être ?', 'Merci, avec plaisir.'],
  ['N5', '窓（まど）を開（あ）けてもいいですか。', 'ええ、どうぞ。', 'はい、開（あ）けました。', 'いいえ、窓（まど）です。', 'Je peux ouvrir la fenêtre ?', 'Oui, je vous en prie.'],
  ['N5', '明日（あした）、一緒（いっしょ）に映画（えいが）を見（み）に行（い）きませんか。', 'いいですね。行（い）きましょう。', 'はい、見（み）に行（い）きませんでした。', 'いいえ、映画（えいが）です。', 'Ça te dit d’aller voir un film demain ?', 'Bonne idée, allons-y.'],
  ['N5', '日本語（にほんご）がお上手（じょうず）ですね。', 'いいえ、まだまだです。', 'はい、上手（じょうず）です。', 'ありがとう、上手（じょうず）ですね。', 'Vous parlez bien japonais !', 'Oh non, j’ai encore beaucoup à apprendre.'],
  ['N5', 'いただきます。', 'どうぞ、召（め）し上（あ）がってください。', 'ごちそうさまでした。', 'おかえりなさい。', 'Bon appétit (je me sers).', 'Je vous en prie, servez-vous.'],
  ['N5', '遅（おく）れてすみません。', 'いいえ、大丈夫（だいじょうぶ）ですよ。', 'はい、遅（おく）れました。', 'どういたしまして。', 'Désolé du retard.', 'Ce n’est pas grave.'],
  ['N5', 'この席（せき）、空（あ）いていますか。', 'ええ、空（あ）いていますよ。どうぞ。', 'はい、座（すわ）りました。', 'いいえ、席（せき）です。', 'Cette place est libre ?', 'Oui, elle est libre, allez-y.'],
  ['N5', 'コーヒーと紅茶（こうちゃ）、どちらがいいですか。', 'コーヒーをお願（ねが）いします。', 'はい、いいです。', 'コーヒーと紅茶（こうちゃ）です。', 'Café ou thé, lequel préférez-vous ?', 'Un café, s’il vous plaît.'],
  ['N5', 'もしもし、山田（やまだ）さんのお宅（たく）ですか。', 'はい、そうです。', 'はい、もしもしです。', 'いいえ、お宅（たく）です。', 'Allô, je suis bien chez les Yamada ?', 'Oui, c’est bien ça.'],
  ['N5', 'これ、どうぞ。', 'わあ、ありがとうございます。', 'はい、どうぞ。', 'いいえ、これです。', 'Tenez, c’est pour vous.', 'Oh, merci beaucoup !'],
  ['N4', '駅（えき）までどのくらいかかりますか。', '歩（ある）いて１０分（ぷん）ぐらいです。', '駅（えき）は１０時（じ）です。', '１０分前（ぷんまえ）に行（い）きました。', 'Il faut combien de temps jusqu’à la gare ?', 'Une dizaine de minutes à pied.'],
  ['N4', '手伝（てつだ）いましょうか。', 'ありがとうございます。お願（ねが）いします。', 'はい、手伝（てつだ）います。', 'いいえ、手伝（てつだ）いました。', 'Voulez-vous que je vous aide ?', 'Merci, volontiers.'],
  ['N4', '熱（ねつ）があるんです。', 'それはいけませんね。早（はや）く休（やす）んでください。', 'それはよかったですね。', 'じゃあ、熱（ねつ）を出（だ）してください。', 'J’ai de la fièvre.', 'Oh mince, reposez-vous vite.'],
  ['N4', '雨（あめ）が降（ふ）りそうですね。', '傘（かさ）を持（も）って行（い）ったほうがいいですよ。', '雨（あめ）が降（ふ）ってよかったですね。', 'はい、晴（は）れそうです。', 'On dirait qu’il va pleuvoir.', 'Tu ferais mieux de prendre un parapluie.'],
  ['N4', '宿題（しゅくだい）、もう終（お）わった？', 'ううん、まだ。', 'うん、まだ終（お）わらない。', 'もう始（はじ）まったよ。', 'Tu as déjà fini tes devoirs ?', 'Non, pas encore.'],
  ['N4', '試験（しけん）、どうだった？', '思（おも）ったより簡単（かんたん）だったよ。', '明日（あした）、試験（しけん）があるよ。', '試験（しけん）に行（い）ってきます。', 'Alors, cet examen ?', 'Plus facile que prévu.'],
  ['N4', 'ちょっと手（て）を貸（か）してくれない？', 'いいよ、何（なに）？', 'うん、手（て）はあるよ。', '手（て）を洗（あら）ってくる。', 'Tu peux me donner un coup de main ?', 'Oui, qu’est-ce qu’il y a ?'],
  ['N4', '静（しず）かにしてください。', 'あ、すみません。', 'はい、静（しず）かです。', 'どうぞ、静（しず）かに。', 'Silence, s’il vous plaît.', 'Oh, pardon.'],
  ['N4', 'お大事（だいじ）に。', 'ありがとうございます。', 'どういたしまして。', 'お大事（だいじ）にしてください。', 'Prenez soin de vous (à un malade).', 'Merci.'],
  ['N4', 'これ、つまらないものですが…。', 'わあ、ありがとうございます。', 'はい、つまらないですね。', 'いいえ、つまりません。', 'Voici un petit quelque chose…', 'Oh, merci beaucoup !'],
  ['N4', '少々（しょうしょう）お待（ま）ちください。', 'はい、わかりました。', 'はい、待（ま）ってください。', 'いいえ、少々（しょうしょう）です。', 'Un instant, je vous prie.', 'D’accord.'],
  ['N3', '先日（せんじつ）はお世話（せわ）になりました。', 'こちらこそ、ありがとうございました。', 'はい、お世話（せわ）をしました。', 'いいえ、世話（せわ）はありません。', 'Merci pour l’autre jour.', 'C’est moi qui vous remercie.'],
  ['N3', '今度（こんど）の週末（しゅうまつ）、空（あ）いてる？', 'うん、土曜日（どようび）なら大丈夫（だいじょうぶ）だよ。', 'うん、週末（しゅうまつ）は空（あ）いたよ。', '先週（せんしゅう）の週末（しゅうまつ）だった。', 'Tu es libre ce week-end ?', 'Oui, samedi ça me va.'],
  ['N3', '最近（さいきん）、元気（げんき）ないね。', 'うん、ちょっと疲（つか）れてて。', 'うん、元気（げんき）になったよ。', 'じゃあ、元気（げんき）を出（だ）さない。', 'Tu n’as pas l’air en forme ces temps-ci.', 'Oui, je suis un peu fatigué.'],
  ['keigo', '社長（しゃちょう）はいらっしゃいますか。', '申（もう）し訳（わけ）ございません。ただいま席（せき）を外（はず）しております。', 'はい、社長（しゃちょう）はいらっしゃいません。', 'いいえ、いらっしゃいます。', 'Le directeur est-il là ?', 'Je suis désolé, il s’est absenté pour le moment.'],
  ['keigo', 'お名前（なまえ）を伺（うかが）ってもよろしいでしょうか。', '鈴木（すずき）と申（もう）します。', '鈴木（すずき）さんでございます。', 'はい、伺（うかが）います。', 'Puis-je vous demander votre nom ?', 'Je m’appelle Suzuki.'],
  ['keigo', 'こちらでお召（め）し上（あ）がりですか。', 'はい、店内（てんない）でお願（ねが）いします。', 'はい、召（め）し上（あ）がります。', 'いいえ、いただきません。', 'C’est pour consommer sur place ?', 'Oui, sur place s’il vous plaît.'],
  ['keigo', '何（なに）かご質問（しつもん）はございますか。', 'いいえ、特（とく）にありません。', 'はい、ございません。', 'いいえ、ご質問（しつもん）です。', 'Avez-vous des questions ?', 'Non, pas particulièrement.'],
  ['keigo', 'お忙（いそが）しいところ、申（もう）し訳（わけ）ありません。', 'いいえ、とんでもないです。', 'はい、忙（いそが）しいです。', 'それは申（もう）し訳（わけ）ないですね。', 'Désolé de vous déranger alors que vous êtes occupé.', 'Pas du tout, je vous en prie.'],
];

// Ressemblance de deux textes (0 à 1) : plus longue sous-suite commune
function similarity(a, b) {
  a = [...a]; b = [...b];
  if (!a.length || !b.length) return 0;
  const dp = Array(b.length + 1).fill(0);
  for (let i = 1; i <= a.length; i++) {
    let prev = 0;
    for (let j = 1; j <= b.length; j++) { const t = dp[j]; dp[j] = a[i - 1] === b[j - 1] ? prev + 1 : Math.max(dp[j], dp[j - 1]); prev = t; }
  }
  return 2 * dp[b.length] / (a.length + b.length);
}
const bare = s => normJa(String(s)).replace(/[、。！？!?「」]/g, '');

export default async function chokai(root, { params, settings, saveBest }) {
  let lv = params?.get('lv') || (settings.studyFocus === 'keigo' ? 'keigo' : settings.grammarLevels?.[0] || 'N5');
  if (!['N5', 'N4', 'N3', 'N2', 'N1', 'keigo'].includes(lv)) lv = 'N5';
  let mode = params?.get('mode') || 'sens';
  const head = hud => h('header.game-head', h('h1', h('span.jp-head', { lang: 'ja', html: ruby('聴解（ちょうかい）', true) }), 'Dojo'), hud);
  const romaji = { get: () => { try { return S.getSettings().romaji ?? localStorage.getItem('sakura.theme.romaji') === '1'; } catch { return false; } },
    set: on => { try { localStorage.setItem('sakura.theme.romaji', on ? '1' : '0'); } catch {} S.setSettings({ romaji: on }); } };

  function menu() {
    const modeBox = h('div.ck-modes', MODES.map(([k, jp, fr]) => {
      const off = (k === 'shadow' && !Rec);
      return h('button.ck-mode', { type: 'button', 'aria-pressed': String(k === mode), disabled: off || null, onclick: () => { mode = k; sfx('select'); menu(); } },
        h('b', { lang: 'ja' }, jp), h('span', fr), off ? h('small', 'Pas de micro ici (Chrome, Edge ou Safari)') : null);
    }));
    const levels = mode === 'reponse' ? ['N5', 'N4', 'N3', 'keigo'] : mode === 'dictee' ? ['N5', 'N4', 'N3'] : ['N5', 'N4', 'N3', 'N2', 'N1', 'keigo'];
    if (!levels.includes(lv)) lv = levels[0];
    const lvRow = h('div.choice-row', levels.map(l => h('button.btn.small', { 'aria-pressed': String(l === lv), onclick: () => { lv = l; sfx('cursor'); menu(); } }, l === 'keigo' ? '敬語' : l)));
    const desc = {
      sens: 'Une phrase est lue : choisis ce qu’elle veut dire. Deux écoutes, comme à l’examen.',
      reponse: 'Quelqu’un te dit une phrase : choisis la bonne réaction. C’est l’épreuve 即時応答 du JLPT, où les pièges sont des réponses qui « sonnent » juste.',
      dictee: 'Un mot est lu : écris-le en kana ou en kanji. Idéal pour les sons proches (っ, ー, petits kana).',
      shadow: 'Écoute la phrase, puis répète-la au micro le plus fidèlement possible. La reconnaissance vocale te donne un score : le meilleur exercice pour la prononciation et l’oreille.',
    }[mode];
    root.replaceChildren(head(null), h('section.card.game-intro.ck-intro',
      !voiceOK ? h('p.jx-warn', 'Pas de voix japonaise sur cet appareil : ce jeu a besoin d’une voix (Réglages › Voix).') : null,
      h('p', h('strong', 'Exercice')), modeBox,
      h('p.ck-desc', desc),
      h('p', h('strong', 'Niveau')), lvRow,
      h('p.small', `${LIVES} erreurs et la partie s’arrête (sauf en shadowing). Le texte et la traduction s’affichent après chaque réponse : c’est là qu’on apprend.`),
      h('div.actions.left', h('button.btn.primary.big', { disabled: !voiceOK || null, onclick: () => play() }, '始め！ C’est parti'))));
  }

  async function pool() {
    if (mode === 'reponse') return shuffle(PAIRS.filter(p => p[0] === lv || (lv === 'N3' && p[0] === 'N4')));
    if (mode === 'dictee') return shuffle((await D.vocab(lv)).filter(v => v.f && !/[〜～]/.test(v.w) && [...kana(v.f)].length >= 2 && [...kana(v.f)].length <= 7));
    const sents = (await D.sentences()).filter(s => s.lv === lv);
    const max = { N5: 24, N4: 30, keigo: 40 }[lv] || 38;
    return shuffle(sents.filter(s => plain(s.jp).replace(/[[\]|]/g, '').length <= max));
  }

  async function play() {
    const list = await pool();
    const allFr = (await D.sentences()).filter(s => s.lv === lv).map(s => s.fr);
    let lives = LIVES, score = 0, combo = 0, good = 0, n = 0, idx = 0, plays = 0, locked = false, goFn = null;
    const clearGo = () => { if (goFn) document.removeEventListener('keydown', goFn); goFn = null; };
    window.addEventListener('hashchange', clearGo, { once: true });
    const scoreEl = h('b', '0'), livesEl = h('b.lives'), comboEl = h('span.combo');
    const paintLives = () => { livesEl.textContent = mode === 'shadow' ? '∞' : '♥'.repeat(lives) + '♡'.repeat(LIVES - lives); };
    paintLives();
    const card = h('div.card.question.ck-card');
    root.replaceChildren(head(h('div.hud', h('span', 'Vies ', livesEl), h('span', 'Score ', scoreEl), comboEl)), card);
    window.addEventListener('hashchange', () => stopVoice(), { once: true });
    const keyFn = e => { const k = Number(e.key); const b = card.querySelectorAll('.ck-opt'); if (k >= 1 && k <= b.length && !locked) { e.preventDefault(); b[k - 1].click(); } if (e.key === ' ' && !e.target.closest('input')) { e.preventDefault(); card.querySelector('.ck-play')?.click(); } };
    document.addEventListener('keydown', keyFn);
    window.addEventListener('hashchange', () => document.removeEventListener('keydown', keyFn), { once: true });

    const playBtn = (say, { max = 2 } = {}) => {
      const big = h('button.ck-play', { type: 'button', onclick: () => {
        if (plays >= max && mode !== 'shadow') return;
        plays++; big.classList.add('playing'); speak(say, { onend: () => big.classList.remove('playing') });
        big.querySelector('small').textContent = mode === 'shadow' ? 'Réécouter' : plays >= max ? 'Plus d’écoute' : `Réécouter (${max - plays})`;
        if (plays >= max && mode !== 'shadow') big.disabled = true;
      } }, h('span.ck-wave', { 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i'), h('i')), h('small', 'Écouter'));
      const slow = h('button.chip-btn.ck-slow', { type: 'button', onclick: () => { speak(say, { rate: 0.62 }); } }, '🐢 Lentement');
      return [big, slow];
    };

    function next() {
      clearGo();
      if (idx >= list.length) idx = 0;
      locked = false; plays = 0;
      const it = list[idx++];
      n++;
      if (mode === 'reponse') return askReponse(it);
      if (mode === 'dictee') return askDictee(it);
      if (mode === 'shadow') return askShadow(it);
      return askSens(it);
    }

    function askSens(s) {
      const say = plain(s.jp).replace(/[[\]|]/g, '');
      const opts = shuffle([s.fr, ...sample(allFr.filter(f => f !== s.fr), 3)]);
      const [big, slow] = playBtn(say);
      card.replaceChildren(h('p.kicker', `意味 · Qu’as-tu entendu ? · ${lv === 'keigo' ? '敬語' : lv}`), h('div.ck-listen', big, slow),
        h('div.ck-opts', opts.map((o, i) => h('button.ck-opt', { type: 'button', 'data-v': o, onclick: e => answer(o === s.fr, e.currentTarget, s.fr, () =>
          reveal(ruby(s.jp.replace(/\|/g, '').replace(/\[([^\]]+)\]/, '$1'), true), s.fr, say)) }, h('span.jx-n', String(i + 1)), h('span', o)))),
        h('div.ck-fb'));
      setTimeout(() => big.click(), 350);
    }
    function askReponse(p) {
      const [, q, ok, w1, w2, frQ, frA] = p;
      const say = plain(q);
      const opts = shuffle([ok, w1, w2]);
      const [big, slow] = playBtn(say);
      card.replaceChildren(h('p.kicker', '応答 · Quelle est la bonne réaction ?'), h('div.ck-listen', big, slow),
        h('div.ck-opts.three', opts.map((o, i) => h('button.ck-opt', { type: 'button', lang: 'ja', 'data-v': o, onclick: e => answer(o === ok, e.currentTarget, ok, () =>
          reveal(`<b>A :</b> ${ruby(q, true)}<br><b>B :</b> ${ruby(ok, true)}`, `A : ${frQ} — B : ${frA}`, null)) },
          h('span.jx-n', String(i + 1)), h('span', { html: ruby(o, true) })))),
        h('div.ck-fb'));
      setTimeout(() => big.click(), 350);
    }
    function askDictee(v) {
      const r = kana(v.f);
      const [big, slow] = playBtn(r, { max: 3 });
      const input = h('input.type-answer', { type: 'text', lang: 'ja', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', placeholder: 'ひらがな', 'aria-label': 'Ce que tu as entendu' });
      const send = h('button.bar-btn.send', { type: 'button', 'aria-label': 'Valider', onclick: () => check(),
        html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 4.5l17 7.5-17 7.5 3-7.5z M6.5 12h7" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>' });
      send.onclick = () => (locked ? (lives > 0 ? next() : end()) : check());
      const check = () => {
        if (locked) return;
        const val = input.value.trim(); if (!val) return input.focus();
        const right = answerRegex(v.f).test(normJa(val)) || toHira(normJa(val)) === toHira(normJa(r));
        input.readOnly = true; input.classList.add(right ? 'ok' : 'ko');
        answer(right, null, r, () => reveal(ruby(v.f, true), v.m, r));
      };
      input.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!locked) { e.stopPropagation(); check(); } } });
      card.replaceChildren(h('p.kicker', `書取 · Écris le mot entendu · ${lv}`), h('div.ck-listen', big, slow),
        h('div.answer-bar', input, send), h('div.type-tools', kanaKeyboardToggle(input, romaji)), h('div.ck-fb'));
      setTimeout(() => { big.click(); input.focus(); }, 350);
    }
    function askShadow(s) {
      const text = s.jp.replace(/\|/g, '').replace(/\[([^\]]+)\]/, '$1');
      const say = plain(text);
      const [big, slow] = playBtn(say, { max: 99 });
      const mic = h('button.ck-mic', { type: 'button' }, h('span', { 'aria-hidden': 'true' }, '🎙'), h('b', 'Répéter'));
      const heard = h('p.ck-heard', { lang: 'ja' });
      const fb = h('div.ck-fb');
      let rec = null;
      mic.onclick = () => {
        if (rec) { rec.stop(); return; }
        stopVoice();
        rec = new Rec(); rec.lang = 'ja-JP'; rec.interimResults = true; rec.maxAlternatives = 3;
        mic.classList.add('on'); mic.querySelector('b').textContent = 'J’écoute… (touche pour finir)';
        let best = '', bestSim = 0;
        const target = bare(say), targetK = toHira(bare(kana(text)));
        rec.onresult = e => {
          const res = e.results[e.results.length - 1];
          for (let k = 0; k < res.length; k++) {
            const t = res[k].transcript;
            const sim = Math.max(similarity(bare(t), target), similarity(toHira(bare(t)), targetK));
            if (sim >= bestSim) { bestSim = sim; best = t; }
          }
          heard.textContent = best || res[0].transcript;
        };
        rec.onerror = ev => { if (ev.error === 'not-allowed') toast('Autorise le micro pour le shadowing'); };
        rec.onend = () => {
          mic.classList.remove('on'); mic.querySelector('b').textContent = 'Recommencer';
          rec = null;
          if (!best) { fb.replaceChildren(h('p.small', 'Je n’ai rien entendu : approche-toi du micro et réessaie.')); return; }
          const pctv = Math.round(bestSim * 100);
          const pts = Math.round(bestSim * 10);
          score += pts; scoreEl.textContent = score; good += bestSim >= 0.85 ? 1 : 0;
          S.recordGame();
          window.dispatchEvent(new CustomEvent('sakura:progress', { detail: { kind: 'listen', ok: bestSim >= 0.65 } }));
          sfx(bestSim >= 0.85 ? 'correct' : bestSim >= 0.65 ? 'select' : 'wrong', { gap: 0 });
          if (bestSim >= 0.85) burst(card, { count: 16 });
          fb.replaceChildren(h('p.ck-score', { class: `ck-score ${bestSim >= 0.85 ? 'ok' : bestSim >= 0.65 ? 'mid' : 'ko'}` }, h('b', `${pctv} %`), h('span', { lang: 'ja' }, bestSim >= 0.85 ? '完璧！' : bestSim >= 0.65 ? 'いいね！' : 'もう一回！')),
            h('div.actions', h('button.btn.primary', { type: 'button', onclick: next }, 'Phrase suivante'), h('button.btn.small.ghost', { type: 'button', onclick: end }, 'Terminer')));
        };
        rec.start();
        setTimeout(() => { try { rec?.stop(); } catch {} }, 9000);
      };
      card.replaceChildren(h('p.kicker', `影 · Écoute et répète · ${lv === 'keigo' ? '敬語' : lv}`),
        h('p.ck-text', { lang: 'ja', html: ruby(text, true) }), h('p.small.ck-tr', s.fr),
        h('div.ck-listen', big, slow), h('div.ck-microw', mic), heard, fb);
      setTimeout(() => big.click(), 350);
    }

    function reveal(html, fr, say) {
      const fb = card.querySelector('.ck-fb');
      fb.replaceChildren(h('div.ck-reveal', h('p.ck-text', { lang: 'ja', html }), h('p.small', fr),
        say ? h('button.chip-btn', { type: 'button', onclick: () => speak(say) }, '▶ Réécouter') : null),
        h('div.actions', h('button.btn.primary', { type: 'button', onclick: () => (lives > 0 ? next() : end()) }, lives > 0 ? 'Suivant' : 'Voir le score'), h('span.small', 'Entrée')));
      clearGo();
      const go = e => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); clearGo(); lives > 0 ? next() : end(); } };
      goFn = go;
      setTimeout(() => { if (goFn === go) document.addEventListener('keydown', go); }, 60);
    }

    function answer(right, btn, sol, show) {
      if (locked) return;
      locked = true;
      card.querySelectorAll('.ck-opt').forEach(b => { b.disabled = true; if (b.dataset.v === sol) b.classList.add('correct'); });
      if (btn && !right) btn.classList.add('wrong');
      window.dispatchEvent(new CustomEvent('sakura:progress', { detail: { kind: 'listen', ok: right } }));
      if (right) { good++; combo++; score += 1 + Math.floor(combo / 5); sfx('correct', { gap: 0 }); burst(btn || card, { count: 12 }); }
      else { combo = 0; lives--; paintLives(); sfx('wrong', { gap: 0 }); }
      scoreEl.textContent = score; comboEl.textContent = combo >= 3 ? `série ×${combo}` : '';
      show();
    }

    function end() {
      stopVoice(); clearGo();
      document.removeEventListener('keydown', keyFn);
      const rec = saveBest(score, `${MODES.find(m => m[0] === mode)[2]} · ${lv}`);
      root.replaceChildren(head(null), h('section.card.finish',
        h('h2', mode === 'shadow' ? 'Séance terminée' : 'Plus de vies'),
        h('p', `${score} points · ${good} réussite${good > 1 ? 's' : ''} sur ${n}.`),
        rec ? h('p.kt-record', '新記録！ Nouveau record') : null,
        h('div.actions', h('button.btn.primary', { onclick: play }, 'Rejouer'), h('button.btn', { onclick: menu }, 'Changer d’exercice'), h('a.btn.ghost', { href: '#/jeux' }, 'Autres jeux'))));
    }
    next();
  }

  menu();
}
