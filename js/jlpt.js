// 試験 Centre JLPT : compte à rebours jusqu'à la prochaine session, objectif et plan quotidien,
// examens blancs au format officiel (漢字読み, 表記, 文脈規定, 文法形式, ★ 文の組み立て, 聴解), corrigés détaillés.
import { h, ruby, jr, esc, shuffle, sample, pick, toast, plain, kana, today, DAY } from './util.js?v=20261218152243';
import * as D from './data.js?v=20261218152243';
import * as S from './srs.js?v=20261218152243';
import { speak, supported as voiceOK, stop as stopVoice } from './voice.js?v=20261218152243';
import { play as sfx } from './sfx.js?v=20261218152243';
import { celebrate } from './celebrate.js?v=20261218152243';
import { progressByLevel, pct } from './level.js?v=20261218152243';
import { gauge } from './social.js?v=20261218152243';
import { noteBox, loadNotes } from './notes.js?v=20261218152243';

// --- Calendrier -------------------------------------------------------------------------------------
/** Premier dimanche du mois (m : 0 = janvier) */
export function firstSunday(y, m) { const d = new Date(y, m, 1); d.setDate(1 + (7 - d.getDay()) % 7); return d; }
/** Prochaines sessions (premier dimanche de juillet et de décembre), aujourd'hui compris */
export function sessions(n = 3) {
  const t = today(), y = new Date(t).getFullYear(), out = [];
  for (let k = 0; k < 8; k++) { const d = firstSunday(y + Math.floor(k / 2), k % 2 ? 11 : 6); if (d.getTime() >= t) out.push(d); }
  return out.sort((a, b) => a - b).slice(0, n);
}
export const daysUntil = d => Math.round((new Date(d).setHours(0, 0, 0, 0) - today()) / DAY);
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const fmtDate = d => new Date(d).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
/** Objectif choisi : { lv, d (AAAA-MM-JJ) } (la date passée bascule sur la session suivante) */
export function goal() {
  const g = S.getSettings().jlptGoal;
  const lv = D.LEVELS.includes(g?.lv) ? g.lv : (S.getSettings().grammarLevels?.[0] || 'N5');
  let d = g?.d && daysUntil(g.d) >= 0 ? new Date(`${g.d}T00:00:00`) : sessions(1)[0];
  return { lv, d, set: !!g?.lv };
}

// --- Barème officiel --------------------------------------------------------------------------------
const RULES = {
  N5: { pass: 80, split: 'low' }, N4: { pass: 90, split: 'low' },
  N3: { pass: 95, split: 'high' }, N2: { pass: 90, split: 'high' }, N1: { pass: 100, split: 'high' },
};
const DURATION = { N5: '90 min', N4: '115 min', N3: '140 min', N2: '155 min', N1: '165 min' };

// --- Types de questions -----------------------------------------------------------------------------
const TYPES = {
  yomi: { sec: 'moji', n: 1, jp: '漢字読（かんじよ）み', fr: 'Lecture des kanji', inst: '＿＿＿のことばは　ひらがなで　どう　かきますか。', instFr: 'Comment se lit le mot souligné ?' },
  hyouki: { sec: 'moji', n: 2, jp: '表記（ひょうき）', fr: 'Écriture', inst: '＿＿＿のことばは　どう　かきますか。', instFr: 'Comment s’écrit le mot souligné ?' },
  bunmyaku: { sec: 'moji', n: 3, jp: '文脈規定（ぶんみゃくきてい）', fr: 'Le mot juste', inst: '（　　）に　なにを　いれますか。', instFr: 'Quel mot va dans la parenthèse ?' },
  bunpou: { sec: 'bunpo', n: 4, jp: '文法形式（ぶんぽうけいしき）の判断（はんだん）', fr: 'La bonne forme', inst: '（　　）に　何（なに）を　入（い）れますか。', instFr: 'Quelle forme grammaticale va dans la parenthèse ?' },
  narabe: { sec: 'bunpo', n: 5, jp: '文（ぶん）の組（く）み立（た）て', fr: 'La phrase en ordre', inst: '★に　入（はい）る　ものは　どれですか。', instFr: 'Remets les morceaux dans l’ordre : lequel va sur l’étoile ★ ?' },
  chokai: { sec: 'chokai', n: 6, jp: '聴解（ちょうかい）', fr: 'Compréhension orale', inst: 'ぶんを　きいて、いみに　あう　ものを　えらんで　ください。', instFr: 'Écoute la phrase et choisis ce qu’elle veut dire.' },
};
const SECTIONS = { moji: '文字・語彙', bunpo: '文法', chokai: '聴解' };
export const FORMATS = {
  mini: { label: 'Mini-blanc', min: 15, plan: { yomi: 3, hyouki: 2, bunmyaku: 3, bunpou: 5, narabe: 2, chokai: 5 } },
  full: { label: 'Blanc complet', min: 40, plan: { yomi: 6, hyouki: 5, bunmyaku: 6, bunpou: 10, narabe: 5, chokai: 10 } },
};

// --- Lectures « pièges » pour 漢字読み (comme les vraies distracteurs du JLPT) ------------------------
const DAKU = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
const UNDAKU = Object.fromEntries(Object.entries(DAKU).map(([a, b]) => [b, a]));
const O_ROW = /[おこごそぞとどのほぼぽもよろょ]/, U_ROW = /[うくぐすずつづぬふぶぷむゆるゅ]/, E_ROW = /[えけげせぜてでねへべぺめれ]/;
const SMALL = { ゃ: 'や', ゅ: 'ゆ', ょ: 'よ' };
function twists(r) {
  const out = new Set(), ch = [...r];
  const put = arr => { const s = arr.join(''); if (s !== r && s.length >= 2) out.add(s); };
  ch.forEach((c, i) => {
    // Voyelle longue en trop / en moins
    if ((c === 'う' && i > 0 && (O_ROW.test(ch[i - 1]) || U_ROW.test(ch[i - 1]))) || (c === 'い' && i > 0 && E_ROW.test(ch[i - 1]))) put([...ch.slice(0, i), ...ch.slice(i + 1)]);
    if (O_ROW.test(c) && ch[i + 1] !== 'う' && i < ch.length - 1) put([...ch.slice(0, i + 1), 'う', ...ch.slice(i + 1)]);
    // っ en trop / en moins
    if (c === 'っ') put([...ch.slice(0, i), ...ch.slice(i + 1)]);
    if (i > 0 && /[かきくけこさしすせそたちつてとぱぴぷぺぽ]/.test(c) && ch[i - 1] !== 'っ' && !/[んっー]/.test(ch[i - 1])) put([...ch.slice(0, i), 'っ', ...ch.slice(i)]);
    // Son voisé ou non
    if (DAKU[c]) put([...ch.slice(0, i), DAKU[c], ...ch.slice(i + 1)]);
    if (UNDAKU[c]) put([...ch.slice(0, i), UNDAKU[c], ...ch.slice(i + 1)]);
    // Petit ゃゅょ ↔ grand
    if (SMALL[c]) put([...ch.slice(0, i), SMALL[c], ...ch.slice(i + 1)]);
  });
  return [...out];
}

// --- Construction d'un examen ------------------------------------------------------------------------
const hasKanji = s => /[㐀-鿿]/.test(s);
const cleanS = jp => jp.replace(/\|/g, '').replace(/\[([^\]]+)\]/, '$1');
const furiFor = lv => lv === 'N5' || lv === 'N4';
const kind = w => /[うくぐすつぬぶむる]$/.test(w) ? 'v' : /い$/.test(w) ? 'a' : 'n';

/** Phrase annotée où `target` (annoté) est remplacé par `html` ; les autres kanji gardent leurs furigana si `furi` */
function marked(text, target, html, furi) {
  const i = text.indexOf(target);
  if (i < 0) return null;
  return ruby(text.slice(0, i), furi) + html + ruby(text.slice(i + target.length), furi);
}

export async function buildExam(lv, fmtKey) {
  const fmt = FORMATS[fmtKey];
  const [gramAll, sentsAll, vocabLv] = await Promise.all([D.grammar(), D.sentences(), D.vocab(lv)]);
  const vocabEx = await D.load(`vocab_ex_${lv.toLowerCase()}`).catch(() => ({}));
  const gById = new Map(gramAll.map(g => [g.id, g]));
  const sentsLv = sentsAll.filter(s => s.lv === lv);
  const furi = furiFor(lv);
  const qs = [];
  const used = new Set();
  // Phrases où le mot apparaît tel quel (exemples de vocabulaire, puis phrases de grammaire)
  const contexts = v => {
    const ex = (vocabEx[v.f] || vocabEx[v.w] || []).map(e => ({ jp: e[0], fr: e[1] }));
    const fromG = sentsLv.filter(s => s.jp.includes(v.f || v.w)).slice(0, 3).map(s => ({ jp: cleanS(s.jp), fr: s.fr }));
    return [...ex, ...fromG].filter(c => c.jp.includes(v.f || v.w));
  };
  const kanjiWords = shuffle(vocabLv.filter(v => hasKanji(v.w) && v.f && v.f.includes('（') && !/[〜～]/.test(v.w)));
  const readingOf = v => kana(v.f);
  const sameLen = (list, n) => list.filter(x => Math.abs([...x].length - n) <= 1);

  // 1. 漢字読み
  for (const v of kanjiWords) {
    if (qs.filter(q => q.type === 'yomi').length >= fmt.plan.yomi) break;
    const r = readingOf(v);
    let opts = shuffle(twists(r)).slice(0, 3);
    if (opts.length < 3) opts = [...opts, ...sample(sameLen(vocabLv.filter(x => x.f).map(readingOf).filter(x => x !== r && !opts.includes(x)), [...r].length), 3 - opts.length)];
    if (opts.length < 3) continue;
    const ctx = contexts(v)[0];
    const stem = ctx ? marked(ctx.jp, v.f, `<u class="jx-u">${esc(v.w)}</u>`, furi) : `<u class="jx-u big">${esc(v.w)}</u>`;
    if (!stem) continue;
    used.add(v.w);
    qs.push({ type: 'yomi', stem, fr: ctx?.fr, options: shuffle([r, ...opts]), answer: r, v, explain: `${v.w} se lit ${r} : « ${D.shortMeaning(v.m)} ».` });
  }
  // 2. 表記 : homophones, puis mots qui partagent un kanji
  const allWords = [...vocabLv];
  for (const v of kanjiWords) {
    if (qs.filter(q => q.type === 'hyouki').length >= fmt.plan.hyouki) break;
    if (used.has(v.w)) continue;
    const r = readingOf(v);
    const homo = allWords.filter(x => x.w !== v.w && x.f && readingOf(x) === r && hasKanji(x.w)).map(x => x.w);
    const share = allWords.filter(x => x.w !== v.w && hasKanji(x.w) && [...x.w].length === [...v.w].length && [...x.w].some(c => /[㐀-鿿]/.test(c) && v.w.includes(c))).map(x => x.w);
    let opts = [...new Set([...shuffle(homo), ...shuffle(share)])].filter(x => x !== v.w).slice(0, 3);
    if (opts.length < 3) opts = [...opts, ...sample(allWords.filter(x => hasKanji(x.w) && x.w !== v.w && !opts.includes(x.w) && [...x.w].length === [...v.w].length).map(x => x.w), 3 - opts.length)];
    if (opts.length < 3) continue;
    const ctx = contexts(v)[0];
    const stem = ctx ? marked(ctx.jp, v.f, `<u class="jx-u">${esc(r)}</u>`, furi) : `<u class="jx-u big">${esc(r)}</u>`;
    if (!stem) continue;
    used.add(v.w);
    qs.push({ type: 'hyouki', stem, fr: ctx?.fr, options: shuffle([v.w, ...opts]), answer: v.w, v, explain: `${r} s’écrit ${v.w} : « ${D.shortMeaning(v.m)} ».` });
  }
  // 3. 文脈規定 : un mot dans son contexte (il faut une phrase)
  for (const v of shuffle(vocabLv.filter(x => !/[〜～]/.test(x.w) && [...x.w].length >= 2))) {
    if (qs.filter(q => q.type === 'bunmyaku').length >= fmt.plan.bunmyaku) break;
    if (used.has(v.w)) continue;
    const ctx = contexts(v)[0];
    if (!ctx) continue;
    const target = v.f || v.w;
    const stem = marked(ctx.jp, target, '<span class="jx-blank">（　　　）</span>', furi);
    if (!stem) continue;
    const k = kind(v.w);
    const opts = sample(vocabLv.filter(x => x.w !== v.w && kind(x.w) === k && D.shortMeaning(x.m) !== D.shortMeaning(v.m) && !/[〜～]/.test(x.w) && !ctx.jp.includes(x.w)), 3);
    if (opts.length < 3) continue;
    used.add(v.w);
    const show = x => x.f || x.w;
    qs.push({ type: 'bunmyaku', stem, fr: ctx.fr, options: shuffle([show(v), ...opts.map(show)]), answer: show(v), v, optFuri: furi,
      explain: `${v.w} (${readingOf(v)}) : « ${D.shortMeaning(v.m)} ». Les autres : ${opts.map(x => `${x.w} « ${D.shortMeaning(x.m)} »`).join(', ')}.` });
  }
  // 4. 文法形式の判断
  for (const s of shuffle(sentsLv.filter(s => s.d?.length >= 3))) {
    if (qs.filter(q => q.type === 'bunpou').length >= fmt.plan.bunpou) break;
    if (qs.some(q => q.g?.id === s.g)) continue;
    const disp = Object.fromEntries([[s.a, s.af || s.a], ...s.d.map((d, i) => [d, s.df?.[i] || d])]);
    const stem = ruby(s.jp.replace(/\|/g, ''), furi).replace(/\[[^\]]+\]/, '<span class="jx-blank">（　　　）</span>');
    qs.push({ type: 'bunpou', stem, fr: s.fr, options: shuffle([s.a, ...s.d.slice(0, 3)]), answer: s.a, disp, optFuri: furi, s, g: gById.get(s.g) });
  }
  // 5. ★ 文の組み立て : 4 morceaux consécutifs, l'étoile sur le 3e
  for (const s of shuffle(sentsLv.filter(s => s.jp.split('|').length >= 4))) {
    if (qs.filter(q => q.type === 'narabe').length >= fmt.plan.narabe) break;
    if (qs.some(q => q.s?.id === s.id)) continue;
    const parts = s.jp.replace(/\[([^\]]+)\]/, '$1').split('|').map(x => x.trim()).filter(Boolean);
    if (parts.length < 4 || new Set(parts).size !== parts.length) continue;
    const start = Math.floor(Math.random() * (parts.length - 3));
    const win = parts.slice(start, start + 4);
    const star = win[2];
    const blanks = win.map((_, i) => `<span class="jx-slot${i === 2 ? ' star' : ''}">${i === 2 ? '★' : ''}</span>`).join('');
    const stem = ruby(parts.slice(0, start).join(''), furi) + blanks + ruby(parts.slice(start + 4).join(''), furi);
    qs.push({ type: 'narabe', stem, fr: s.fr, options: shuffle(win), answer: star, optFuri: furi, s, g: gById.get(s.g), order: win });
  }
  // 6. 聴解 : la phrase est lue, on choisit sa traduction
  if (voiceOK) {
    const pool = shuffle(sentsLv.filter(s => plain(cleanS(s.jp)).length <= (lv === 'N5' ? 22 : lv === 'N4' ? 28 : 40)));
    for (const s of pool) {
      if (qs.filter(q => q.type === 'chokai').length >= fmt.plan.chokai) break;
      if (qs.some(q => q.s?.id === s.id)) continue;
      const others = sample(sentsLv.filter(x => x.id !== s.id && x.fr !== s.fr && x.g !== s.g), 3).map(x => x.fr);
      if (others.length < 3) continue;
      qs.push({ type: 'chokai', say: plain(cleanS(s.jp)), text: cleanS(s.jp), options: shuffle([s.fr, ...others]), answer: s.fr, s, g: gById.get(s.g) });
    }
  }
  // Ordre officiel : par type, dans l'ordre des épreuves
  return qs.sort((a, b) => TYPES[a.type].n - TYPES[b.type].n);
}

// --- Scores ----------------------------------------------------------------------------------------
/** Scores sur l'échelle officielle à partir des bonnes réponses par épreuve */
export function scaled(lv, res) {
  const r = RULES[lv];
  const rate = (...ks) => { let ok = 0, n = 0; ks.forEach(k => { ok += res[k]?.[0] || 0; n += res[k]?.[1] || 0; }); return n ? ok / n : 0; };
  const lang = rate('moji', 'bunpo'), listen = res.chokai?.[1] ? rate('chokai') : null;
  if (r.split === 'low') {
    const a = Math.round(lang * 120), b = listen == null ? null : Math.round(listen * 60);
    const total = a + (b ?? Math.round(lang * 60));
    return { parts: [['言語知識・読解', a, 120, 38], ['聴解', b, 60, 19]], total, pass: total >= r.pass && a >= 38 && (b == null || b >= 19), mark: r.pass, estimated: b == null };
  }
  const a = Math.round(lang * 60), b = listen == null ? null : Math.round(listen * 60);
  const total = a * 2 + (b ?? a);   // 読解 non simulé : estimé au niveau du 言語知識
  return { parts: [['言語知識', a, 60, 19], ['読解 (estimé)', a, 60, 19], ['聴解', b, 60, 19]], total, pass: total >= r.pass && a >= 19 && (b == null || b >= 19), mark: r.pass, estimated: true };
}

// --- Page du centre JLPT -----------------------------------------------------------------------------
export async function jlptPage(main) {
  const g = goal();
  const [prog] = await Promise.all([progressByLevel()]);
  const days = daysUntil(g.d);
  const p = prog[g.lv];
  const history = Object.values(S.getExtra('mock', {}) || {}).sort((a, b) => b.t - a.t);
  const lastLv = history.find(x => x.lv === g.lv);

  // Plan : ce qu'il reste à voir, réparti jusqu'à 3 semaines avant l'examen (révisions finales)
  const meta = await D.meta();
  const gLeft = Math.max(0, (meta.grammar[g.lv] || 0) - p.gSeen), vLeft = Math.max(0, (meta.vocab[g.lv] || 0) - p.vSeen);
  const studyDays = Math.max(1, days - 21);
  const perDayG = Math.ceil(gLeft / studyDays * 10) / 10, perDayV = Math.ceil(vLeft / studyDays);
  const lessonsWeek = Math.max(1, Math.ceil((gLeft + vLeft) / 17 / Math.max(1, studyDays / 7)));

  const lvRow = h('div.choice-row.jx-lv', D.LEVELS.map(l => h('button.btn.small', { 'aria-pressed': String(l === g.lv), onclick: () => { S.setSettings({ jlptGoal: { lv: l, d: iso(g.d) } }); sfx('select'); jlptPage(main); } }, l)));
  const sessRow = h('div.choice-row', sessions(3).map(d => h('button.btn.small', { 'aria-pressed': String(iso(d) === iso(g.d)), onclick: () => { S.setSettings({ jlptGoal: { lv: g.lv, d: iso(d) } }); sfx('select'); jlptPage(main); } },
    d.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' }))));

  const countdown = h('section.jx-count',
    h('div.jx-cal', { 'aria-hidden': 'true' },
      h('span.jx-cal-m', g.d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '').toUpperCase()),
      h('b.jx-cal-d', String(g.d.getDate())), h('span.jx-cal-w', { lang: 'ja' }, '日曜日')),
    h('div.jx-count-main',
      h('p.jx-count-k', { lang: 'ja' }, '本番まで'),
      h('p.jx-days', h('b', days > 0 ? String(days) : '今日'), days > 0 ? h('span', days > 1 ? 'jours' : 'jour') : null),
      h('p.jx-date', `JLPT ${g.lv} · ${fmtDate(g.d)}`),
      h('p.small', 'Le JLPT a lieu le premier dimanche de juillet et de décembre. En France, les inscriptions ouvrent début mars pour juillet et en septembre pour décembre (INALCO à Paris, universités en région) : les places partent vite.')));

  const plan = h('section.card.jx-plan',
    h('h2', 'Ton plan jusqu’au jour J'),
    h('p.small', 'Ton objectif'), lvRow, sessRow,
    gauge(p.grammar, `Grammaire ${g.lv}`, { kind: 'g', mark: 0.55, mastery: p.gMastery, detail: `${p.gSeen}/${p.gTotal} points vus` }),
    gauge(p.vocab, `Vocabulaire ${g.lv}`, { kind: 'v', mark: 0.45, mastery: p.vMastery, detail: `${p.vSeen}/${p.vTotal} mots vus` }),
    h('ul.jx-todo',
      h('li', h('b', `${perDayG > 0 ? String(perDayG).replace('.', ',') : 0}`), ' point', perDayG > 1 ? 's' : '', ' de grammaire et ', h('b', String(perDayV)), ` mot${perDayV > 1 ? 's' : ''} nouveaux par jour`, h('small', ` (≈ ${lessonsWeek} leçon${lessonsWeek > 1 ? 's' : ''} « Les deux » par semaine)`)),
      h('li', h('b', `${S.getSettings().revPerDay || 10}`), ' révisions par jour (réglable)'),
      h('li', 'Les 3 dernières semaines : révisions + un examen blanc tous les 2-3 jours'),
      lastLv ? h('li', 'Dernier blanc : ', h('b', `${lastLv.total}/180`), lastLv.pass ? ' · au-dessus du seuil ✓' : ` · seuil ${RULES[g.lv].pass}`) : h('li', 'Fais un premier examen blanc pour savoir où tu en es')),
    h('div.actions.left', h('a.btn.primary', { href: `#/lecons/${g.lv}` }, `Leçons ${g.lv}`), h('a.btn', { href: '#/revision' }, 'Révisions')));

  let fmtKey = 'mini', examLv = g.lv;
  const fmtRow = h('div.choice-row', Object.entries(FORMATS).map(([k, f]) => h('button.btn.small', { 'aria-pressed': String(k === fmtKey), onclick: e => {
    fmtKey = k; e.target.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.target))); sfx('cursor'); } }, `${f.label} · ${f.min} min`)));
  const exLvRow = h('div.choice-row', D.LEVELS.map(l => h('button.btn.small', { 'aria-pressed': String(l === examLv), onclick: e => {
    examLv = l; e.target.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.target))); sfx('cursor'); } }, l)));
  const mock = h('section.card.jx-mock',
    h('h2', h('span', { lang: 'ja', html: jr('模試') }), ' Examen blanc'),
    h('p', 'Les épreuves du vrai JLPT, dans l’ordre : lecture des kanji, écriture, mot juste, grammaire, phrase à remettre en ordre (★) et écoute. Pas de correction pendant l’épreuve, un chrono, puis un score sur l’échelle officielle et un corrigé détaillé.'),
    h('p.small', h('strong', 'Niveau')), exLvRow,
    h('p.small', h('strong', 'Format')), fmtRow,
    !voiceOK ? h('p.small.jx-warn', 'Pas de voix japonaise sur cet appareil : l’épreuve d’écoute sera retirée.') : null,
    h('div.actions.left', h('button.btn.primary.big', { onclick: () => runExam(main, examLv, fmtKey) }, '始め！ Commencer l’examen')),
    history.length ? h('div.jx-hist', h('p.kicker', 'Tes derniers blancs'), h('ol', history.slice(0, 6).map(x => h('li', { class: x.pass ? 'ok' : '' },
      h('b', x.lv), h('span', new Date(x.t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })), h('span', FORMATS[x.f]?.label || ''),
      h('strong', `${x.total} / 180`), h('i', x.pass ? '合格' : `seuil ${RULES[x.lv]?.pass}`))))) : null);

  const train = h('section.jx-train',
    h('h2', 'S’entraîner épreuve par épreuve'),
    h('div.jx-train-grid',
      trainCard('字', '文字・語彙', 'Kanji et vocabulaire', [['#/jeux/hanabira', 'Hanabira'], [`#/vocabulaire/${g.lv}`, 'Vocabulaire'], ['#/revision', 'Révisions']]),
      trainCard('文', '文法', 'Grammaire', [['#/jeux/katsuyou', '活用道場'], ['#/jeux/choix', 'Sentaku'], ['#/jeux/narabe', 'Narabe ★']]),
      trainCard('聴', '聴解', 'Écoute', [['#/jeux/chokai', '聴解 Dojo'], ['#/jeux/cafe', 'Kotoba Kōhī']]),
      trainCard('読', '読解', 'Lecture', [[`#/entrainement/${g.lv}`, 'Phrases à trous'], ['#/jeux/theme', 'Thème']])));

  const about = h('section.card.jx-about',
    h('h2', 'Le JLPT en bref'),
    h('table.jx-table', h('thead', h('tr', h('th', 'Niveau'), h('th', 'Durée'), h('th', 'Épreuves'), h('th', 'Seuil'))),
      h('tbody', D.LEVELS.map(l => h('tr', { class: l === g.lv ? 'cur' : null }, h('td', l), h('td', DURATION[l]),
        h('td', RULES[l].split === 'low' ? 'Langue + lecture /120 · Écoute /60' : 'Langue /60 · Lecture /60 · Écoute /60'),
        h('td', `${RULES[l].pass} / 180`))))),
    h('p.small', 'Il faut aussi un minimum dans chaque épreuve (38/120 et 19/60 au N5-N4, 19/60 partout du N3 au N1). Les scores de nos blancs sont une estimation : la lecture longue (読解) n’est pas encore simulée.'));

  main.replaceChildren(
    h('header.page-head', h('h1', h('span.jp-head', { lang: 'ja', html: jr('試験') }), 'JLPT'),
      h('p.section-note', 'Objectif, compte à rebours, plan de travail et examens blancs au format officiel.')),
    countdown, h('div.jx-grid', plan, mock), train, about);
}
function trainCard(k, jp, fr, links) {
  return h('article.jx-tc', h('span.jx-tc-k', { lang: 'ja', 'aria-hidden': 'true' }, k), h('div', h('h3', h('span', { lang: 'ja' }, jp), ' ', fr),
    h('div.jx-tc-links', links.map(([href, l]) => h('a.chip-btn', { href }, l)))));
}

// --- Passage de l'examen -----------------------------------------------------------------------------
async function runExam(main, lv, fmtKey) {
  main.replaceChildren(h('div.card.jx-loading', h('p', { lang: 'ja' }, '問題を準備中…'), h('p.small', 'Préparation des questions')));
  await loadNotes();
  const qs = await buildExam(lv, fmtKey);
  if (!qs.length) { toast('Pas assez de données pour ce niveau'); return jlptPage(main); }
  const fmt = FORMATS[fmtKey];
  const answers = new Array(qs.length).fill(null);
  const plays = new Array(qs.length).fill(0);
  let i = 0, left = fmt.min * 60, done = false;
  const started = Date.now();
  const furi = furiFor(lv);
  const timeEl = h('b.jx-time');
  const paintTime = () => { timeEl.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`; timeEl.classList.toggle('low', left <= 60); };
  paintTime();
  const timer = setInterval(() => { if (done) return; left--; paintTime(); if (left <= 0) finish(true); }, 1000);
  const cleanup = () => { clearInterval(timer); document.removeEventListener('keydown', keyFn); stopVoice?.(); };
  window.addEventListener('hashchange', () => { done = true; cleanup(); }, { once: true });

  const dots = h('nav.jx-dots', { 'aria-label': 'Questions' });
  const stage = h('section.card.jx-q');
  const prevB = h('button.btn', { onclick: () => go(i - 1) }, '← Précédent');
  const nextB = h('button.btn.primary', { onclick: () => (i < qs.length - 1 ? go(i + 1) : confirmEnd()) });
  const endB = h('button.btn.small.ghost', { onclick: () => confirmEnd() }, 'Terminer');
  main.replaceChildren(h('div.jx-exam',
    h('header.jx-bar', h('span.jx-lvl', lv), h('span.jx-fmt', fmt.label), h('span.jx-timer', '⏱ ', timeEl), endB),
    dots, stage, h('div.actions.jx-nav', prevB, nextB)));

  function paintDots() {
    dots.replaceChildren(...qs.map((q, k) => {
      const first = k === 0 || qs[k - 1].type !== q.type;
      return h('button.jx-dot', { type: 'button', class: `jx-dot${k === i ? ' on' : ''}${answers[k] != null ? ' ans' : ''}${first ? ' first' : ''}`, 'data-sec': first ? TYPES[q.type].jp.replace(/（[^）]*）/g, '') : null,
        'aria-label': `Question ${k + 1}${answers[k] != null ? ', répondue' : ''}`, onclick: () => go(k) }, String(k + 1));
    }));
  }
  function show() {
    const q = qs[i], T = TYPES[q.type];
    paintDots();
    prevB.disabled = i === 0;
    nextB.textContent = i < qs.length - 1 ? 'Suivant →' : 'Terminer l’examen';
    const opts = q.options.map((o, k) => h('button.jx-opt', { type: 'button', 'aria-pressed': String(answers[i] === o), onclick: () => { answers[i] = o; sfx('cursor'); show(); } },
      h('span.jx-n', String(k + 1)),
      h('span.jx-ot', { lang: q.type === 'chokai' ? null : 'ja', html: q.type === 'chokai' ? esc(o) : ruby(q.disp?.[o] || o, !!q.optFuri && q.type !== 'yomi' && q.type !== 'hyouki') })));
    const body = q.type === 'chokai'
      ? h('div.jx-listen', h('button.jx-play', { type: 'button', onclick: e => {
        if (plays[i] >= 2) return; plays[i]++; e.currentTarget.classList.add('playing');
        const btn = e.currentTarget; speak(q.say, { rate: 0.92, onend: () => btn.classList.remove('playing') }); show(); } , disabled: plays[i] >= 2 },
        h('span', { html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>' }), plays[i] ? (plays[i] >= 2 ? 'Écoutes épuisées' : 'Réécouter (1 fois)') : 'Écouter'),
        h('p.small', 'Comme au vrai examen, pas de texte : deux écoutes maximum.'))
      : h('div.jx-stem', { lang: 'ja', html: q.stem });
    stage.replaceChildren(...[
      h('p.jx-inst', h('span.jx-pb', { lang: 'ja' }, `問題${T.n}`), h('span', { lang: 'ja', html: ruby(T.jp, true) }), h('small', T.fr)),
      h('p.jx-instjp', { lang: 'ja', html: ruby(T.inst, true) }), h('p.small.jx-instfr', T.instFr),
      body,
      q.type === 'narabe' ? h('p.small.jx-fr', `Sens : ${q.fr}`) : null,
      h('div.jx-opts', opts)].filter(Boolean));
    stage.classList.remove('jx-in'); void stage.offsetWidth; stage.classList.add('jx-in');
  }
  function go(k) { if (k < 0 || k >= qs.length) return; i = k; show(); window.scrollTo({ top: 0, behavior: 'smooth' }); }
  function confirmEnd() {
    const blank = answers.filter(a => a == null).length;
    if (blank && !confirmEnd.armed) { confirmEnd.armed = true; toast(`${blank} question${blank > 1 ? 's' : ''} sans réponse : clique encore sur Terminer pour rendre ta copie`); setTimeout(() => { confirmEnd.armed = false; }, 4000); return; }
    finish(false);
  }
  const keyFn = e => {
    if (done || e.target.closest('input, textarea')) return;
    const n = Number(e.key);
    if (n >= 1 && n <= 4) { e.preventDefault(); answers[i] = qs[i].options[n - 1]; sfx('cursor'); show(); }
    if (e.key === 'ArrowRight') go(i + 1);
    if (e.key === 'ArrowLeft') go(i - 1);
  };
  document.addEventListener('keydown', keyFn);

  function finish(timeout) {
    if (done) return;
    done = true; cleanup();
    const res = { moji: [0, 0], bunpo: [0, 0], chokai: [0, 0] };
    const byType = {};
    qs.forEach((q, k) => {
      const sec = TYPES[q.type].sec, ok = answers[k] === q.answer;
      res[sec][1]++; if (ok) res[sec][0]++;
      byType[q.type] = byType[q.type] || [0, 0]; byType[q.type][1]++; if (ok) byType[q.type][0]++;
    });
    const sc = scaled(lv, res);
    // Les erreurs partent dans les révisions
    let added = 0;
    qs.forEach((q, k) => {
      if (answers[k] === q.answer) return;
      const key = q.v ? D.vocabKey(q.v) : q.g ? `g:${q.g.id}` : null;
      if (key && S.addCard(key)) added++;
      if (key) S.recordPractice(key, false);
    });
    qs.forEach((q, k) => { if (answers[k] === q.answer) { const key = q.v ? D.vocabKey(q.v) : q.g ? `g:${q.g.id}` : null; if (key) S.recordPractice(key, true); } });
    const rec = { t: Date.now(), lv, f: fmtKey, total: sc.total, pass: sc.pass, s: res, dur: Math.round((Date.now() - started) / 1000) };
    S.setExtra('mock', { ...(S.getExtra('mock', {}) || {}), [rec.t]: rec });
    S.recordGame();
    window.dispatchEvent(new CustomEvent('sakura:progress', { detail: { kind: 'mock', pass: sc.pass, lv } }));
    results(main, { lv, fmtKey, qs, answers, sc, byType, added, timeout, rec });
  }
  show();
}

function results(main, { lv, fmtKey, qs, answers, sc, byType, added, timeout, rec }) {
  const furi = furiFor(lv);
  const ok = answers.filter((a, k) => a === qs[k].answer).length;
  if (sc.pass) celebrate({ title: '合格！', sub: `Seuil du ${lv} dépassé`, detail: `${sc.total} / 180 (estimation)` });
  else sfx('back');
  const parts = h('div.jx-parts', sc.parts.map(([name, v, max, min]) => h('div.jx-part', { class: `jx-part ${v == null ? 'na' : v >= min ? 'ok' : 'ko'}` },
    h('p', h('span', { lang: 'ja' }, name), h('b', v == null ? '—' : `${v}`), h('small', ` / ${max}`)),
    h('div.jx-pbar', h('i', { style: { width: `${v == null ? 0 : Math.round(v / max * 100)}%` } }), h('em', { style: { left: `${Math.round(min / max * 100)}%` }, title: `Minimum : ${min}` })),
    h('small', v == null ? 'Non évalué (pas de voix japonaise)' : v >= min ? `Minimum ${min} atteint` : `Sous le minimum (${min})`))));
  const typeRows = Object.entries(byType).map(([t, [g, n]]) => h('li', h('span', { lang: 'ja', html: ruby(TYPES[t].jp, true) }), h('small', TYPES[t].fr), h('b', `${g}/${n}`),
    h('i.jx-tbar', h('i', { style: { width: `${Math.round(g / n * 100)}%` } }))));
  const corr = qs.map((q, k) => [q, k]).filter(([q, k]) => answers[k] !== q.answer).map(([q, k]) => correction(q, answers[k], furi));
  main.replaceChildren(h('div.jx-results',
    h('section.card.jx-res-head', { class: `card jx-res-head ${sc.pass ? 'pass' : 'fail'}` },
      h('div.jx-stamp', { lang: 'ja' }, sc.pass ? '合格' : '不合格'),
      h('div',
        h('p.kicker', `Examen blanc ${lv} · ${FORMATS[fmtKey].label}${timeout ? ' · temps écoulé' : ''}`),
        h('h2', `${sc.total} / 180`),
        h('p', `${ok} bonne${ok > 1 ? 's' : ''} réponse${ok > 1 ? 's' : ''} sur ${qs.length} · seuil de réussite ${sc.mark} points${sc.estimated ? ' (score estimé)' : ''}.`),
        h('p.small', sc.pass ? 'Au-dessus du seuil : continue sur cette lancée, et refais un blanc complet dans quelques jours.' : 'Pas encore au seuil : le corrigé ci-dessous te montre exactement quoi retravailler.'))),
    parts,
    h('section.card.jx-types', h('h2', 'Par épreuve'), h('ul', typeRows)),
    added ? h('p.jx-added', `✓ ${added} élément${added > 1 ? 's' : ''} raté${added > 1 ? 's' : ''} ajouté${added > 1 ? 's' : ''} à tes révisions.`) : null,
    corr.length ? h('section.jx-corr', h('h2', `Corrigé (${corr.length} erreur${corr.length > 1 ? 's' : ''})`), ...corr) : h('p.card', 'Aucune erreur : sans faute !'),
    h('div.actions', h('button.btn.primary', { onclick: () => runExam(main, lv, fmtKey) }, 'Refaire un blanc'), h('a.btn', { href: '#/jlpt' }, 'Centre JLPT'), h('a.btn.ghost', { href: '#/revision' }, 'Réviser mes erreurs'))));
  void rec;
}

function correction(q, given, furi) {
  const T = TYPES[q.type];
  const ans = o => q.type === 'chokai' ? esc(o) : ruby(q.disp?.[o] || o, true);
  let stem;
  if (q.type === 'bunpou') stem = ruby(q.s.jp.replace(/\|/g, ''), furi).replace(/\[([^\]]+)\]/, (_, x) => `<mark class="filled ok">${x}</mark>`);
  else if (q.type === 'narabe') stem = ruby(cleanS(q.s.jp), furi);
  else if (q.type === 'chokai') stem = ruby(q.text, true);
  else stem = q.stem;
  return h('details.jx-c',
    h('summary', h('span.jx-pb', { lang: 'ja' }, `問題${T.n}`), h('span', T.fr), h('span.jx-c-ans', { lang: 'ja', html: `${given == null ? '<i>sans réponse</i>' : `<s>${ans(given)}</s>`} → <b>${ans(q.answer)}</b>` })),
    h('div.jx-c-body',
      h('p.jx-stem', { lang: 'ja', html: stem }),
      q.fr || q.s?.fr ? h('p.small', q.fr || q.s.fr) : null,
      q.type === 'narabe' ? h('p.small', { lang: 'ja', html: `Ordre : ${q.order.map((x, k) => k === 2 ? `<b>★ ${ruby(x, true)}</b>` : ruby(x, true)).join(' → ')}` }) : null,
      q.explain ? h('p.small', q.explain) : null,
      q.g ? noteBox(q.g, { mode: 'compact' }) : null,
      q.g ? h('a.gram-link', { href: `#/point/${q.g.id}` }, h('span', { lang: 'ja', html: ruby(D.gramLabel(q.g), true) }), ` — ${q.g.s}`) : null,
      q.type === 'chokai' ? h('button.chip-btn', { type: 'button', onclick: () => speak(q.say) }, '▶ Réécouter') : null));
}

/** Ticket « JLPT dans N jours » pour l'accueil */
export function jlptTicket() {
  const g = goal(), d = daysUntil(g.d);
  return h('a.jx-ticket', { href: '#/jlpt', 'aria-label': `JLPT ${g.lv} dans ${d} jours : plan et examens blancs` },
    h('span.jx-tk-k', { lang: 'ja', 'aria-hidden': 'true' }, '試験'),
    h('span.jx-tk-d', h('b', d > 0 ? String(d) : '今日'), h('small', d > 0 ? 'jours' : '')),
    h('span.jx-tk-t', h('strong', `JLPT ${g.lv}`), h('small', g.set ? g.d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }) : 'Choisis ton objectif')),
    h('span.jx-tk-go', 'Plan & examens blancs ▶'));
}
