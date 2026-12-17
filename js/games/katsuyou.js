// 活用道場 Katsuyō Dōjō : conjugue verbes et adjectifs (N5 → N3) ou passe-les en keigo.
// Chrono : 90 s, chaque bonne réponse rapporte des points et 2 s ; sans chrono : on prend son temps, la règle s'affiche à chaque fois.
// Les formes les moins réussies reviennent plus souvent (statistiques gardées avec le compte).
import { play as sfx } from '../sfx.js?v=20261217125248';
import { burst } from '../celebrate.js?v=20261217125248';
import { h, ruby, jr, shuffle, pick, toast, answerRegex, normJa, kanaKeyboardToggle, hitFx, HIT_WORDS, reducedMotion } from '../util.js?v=20261217125248';
import * as S from '../srs.js?v=20261217125248';
import { speak, speakBtn } from '../voice.js?v=20261217125248';
import { VERBS, ADJS, FORMS, LEVEL_FORMS, makeItem, formsFor, keigoItems, groupLabel, plainOf, kanaOf } from '../conj.js?v=20261217125248';

const LEVELS = [['N5', 'N5'], ['N4', 'N4'], ['N3', 'N3'], ['keigo', '敬語 Keigo']];
const TIME = 90, BONUS = 2;
const RANK = ['N5', 'N4', 'N3'];
const stats = () => S.getExtra('conj', {}) || {};
function record(form, ok) {
  const all = { ...stats() };
  const s = { ok: 0, ko: 0, ...(all[form] || {}) };
  if (ok) s.ok++; else s.ko++;
  all[form] = s; S.setExtra('conj', all, { quiet: true });
  window.dispatchEvent(new CustomEvent('sakura:progress', { detail: { kind: 'conj', ok } }));
}
const acc = f => { const s = stats()[f]; return s && s.ok + s.ko ? s.ok / (s.ok + s.ko) : null; };

export default async function katsuyou(root, { params, settings, saveBest }) {
  let lv = params?.get('lv') || (settings.studyFocus === 'keigo' ? 'keigo' : settings.grammarLevels?.[0] || 'N5');
  if (!LEVELS.some(l => l[0] === lv)) lv = 'N5';
  let mode = params?.get('mode') === 'zen' ? 'zen' : 'chrono';
  let chosen = null;      // formes cochées (null = toutes celles du niveau)
  let retry = null;       // erreurs à revoir
  const head = hud => h('header.game-head', h('h1', h('span.jp-head', { lang: 'ja', html: ruby('活用道場（かつようどうじょう）', true) }), 'Dōjō'), hud);
  const romaji = { get: () => { try { return S.getSettings().romaji ?? localStorage.getItem('sakura.theme.romaji') === '1'; } catch { return false; } },
    set: on => { try { localStorage.setItem('sakura.theme.romaji', on ? '1' : '0'); } catch {} S.setSettings({ romaji: on }); } };

  const levelForms = () => LEVEL_FORMS[lv];
  const activeForms = () => (chosen && chosen.size ? [...chosen] : levelForms());

  function menu() {
    retry = null;
    const formsBox = h('div.kt-forms');
    const paintForms = () => formsBox.replaceChildren(...levelForms().map(f => {
      const on = !chosen || chosen.has(f), a = acc(f);
      return h('button.kt-chip', { type: 'button', 'aria-pressed': String(on), class: `kt-chip${a != null && a < 0.7 ? ' weak' : ''}`, title: a != null ? `Réussite : ${Math.round(a * 100)} %` : 'Pas encore travaillée',
        onclick: () => { chosen = chosen || new Set(levelForms()); chosen.has(f) ? chosen.delete(f) : chosen.add(f); if (!chosen.size) chosen = null; sfx('cursor'); paintForms(); } },
        h('b', { lang: 'ja', html: ruby(FORMS[f].jp, true) }), h('small', FORMS[f].fr), a != null ? h('i', `${Math.round(a * 100)} %`) : null);
    }));
    const lvRow = h('div.choice-row', LEVELS.map(([v, l]) => h('button.btn.small', { 'aria-pressed': String(v === lv), onclick: () => { lv = v; chosen = null; sfx('select'); menu(); } }, l)));
    const modeRow = h('div.choice-row', [['chrono', `Chrono ${TIME} s`], ['zen', 'Sans chrono']].map(([v, l]) => h('button.btn.small', { 'aria-pressed': String(v === mode), onclick: e => {
      mode = v; e.target.parentNode.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b === e.target))); sfx('cursor'); } }, l)));
    const weak = levelForms().map(f => [f, acc(f)]).filter(([, a]) => a != null && a < 0.7).sort((a, b) => a[1] - b[1]).slice(0, 3);
    paintForms();
    root.replaceChildren(head(null), h('section.card.game-intro.kt-intro',
      h('p', lv === 'keigo'
        ? 'Un verbe neutre apparaît : écris sa forme de respect (尊敬語, quand l’autre agit) ou d’humilité (謙譲語, quand c’est toi). Verbes spéciaux et formes régulières お〜になる・お〜する.'
        : 'Un verbe ou un adjectif, une forme à produire : écris-la en japonais (kana ou kanji). C’est LA compétence qui débloque toute la grammaire du JLPT.'),
      h('p.small', `Chrono : ${TIME} secondes, +${BONUS} s et des points à chaque bonne réponse, multiplicateur en série. Sans chrono : la règle s’affiche après chaque réponse.`),
      h('p', h('strong', 'Niveau')), lvRow,
      h('p', h('strong', 'Mode')), modeRow,
      h('p', h('strong', 'Formes travaillées'), h('span.small', ' (touche pour en retirer ou en remettre)')), formsBox,
      weak.length ? h('p.small.kt-weak', '⚠ À travailler : ', ...weak.map(([f, a], i) => h('span', { lang: 'ja' }, `${i ? '、' : ''}${FORMS[f].jp} (${Math.round(a * 100)} %)`))) : null,
      h('div.actions.left', h('button.btn.primary.big', { onclick: () => play() }, '始め！ C’est parti'))));
  }

  // Tirage : les formes ratées reviennent plus souvent
  function draw(pool) {
    if (retry?.length) return retry.shift();
    if (lv === 'keigo') return pick(pool);
    for (let k = 0; k < 30; k++) {
      const forms = activeForms();
      const weights = forms.map(f => { const a = acc(f); return a == null ? 1.4 : 0.6 + (1 - a) * 2; });
      let r = Math.random() * weights.reduce((x, y) => x + y, 0), f = forms[0];
      for (let i = 0; i < forms.length; i++) { r -= weights[i]; if (r <= 0) { f = forms[i]; break; } }
      const words = pool.filter(w => formsFor(w, [f]).length);
      if (!words.length) continue;
      const it = makeItem(pick(words), f);
      if (it) return it;
    }
    return null;
  }

  async function play(list = null) {
    retry = list ? [...list] : null;
    const maxLv = RANK.indexOf(lv);
    const pool = lv === 'keigo'
      ? keigoItems().filter(it => activeForms().includes(it.form))
      : [...VERBS, ...ADJS].filter(w => RANK.indexOf(w.lv) <= maxLv);
    if (!pool.length) { toast('Choisis au moins une forme'); return menu(); }
    const zen = mode === 'zen' || !!list;
    let score = 0, combo = 0, good = 0, answered = 0, left = TIME, ended = false, cur = null, locked = false, timer = null;
    const misses = [];
    const scoreEl = h('b', '0'), timeEl = h('b.kt-time', zen ? '∞' : String(TIME)), comboEl = h('span.combo'), multEl = h('span.kt-mult');
    const word = h('p.kt-word', { lang: 'ja' }), meaning = h('p.kt-mean'), formEl = h('div.kt-form'), group = h('p.kt-group');
    const fb = h('div.kt-fb', { 'aria-live': 'polite' });
    const input = h('input.type-answer', { type: 'text', lang: 'ja', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false', placeholder: '活用', 'aria-label': 'Ta réponse' });
    const send = h('button.bar-btn.send', { type: 'button', 'aria-label': 'Valider', onclick: () => (locked ? next() : check()),
      html: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 4.5l17 7.5-17 7.5 3-7.5z M6.5 12h7" fill="currentColor" stroke="currentColor" stroke-width="1.2" stroke-linejoin="round"/></svg>' });
    const bar = h('div.answer-bar', input, send);
    const hintBtn = h('button.chip-btn', { type: 'button', onclick: () => { group.hidden = false; group.classList.add('shown'); hintBtn.disabled = true; input.focus(); } }, 'Indice : groupe');
    const skipBtn = h('button.chip-btn.ghost', { type: 'button', onclick: () => answer(false, true) }, 'Je ne sais pas');
    const card = h('div.card.question.kt-card', h('span.type-wm', { lang: 'ja', 'aria-hidden': 'true' }, '活'),
      h('div.kt-top', word, h('div.kt-say')), meaning, h('div.kt-arrow', { 'aria-hidden': 'true' }, '▼'), formEl, group, bar,
      h('div.type-tools', hintBtn, skipBtn, kanaKeyboardToggle(input, romaji)), fb);
    const log = h('ol.kt-log', { 'aria-label': 'Dernières réponses' });
    root.replaceChildren(head(h('div.hud', h('span', zen ? 'Questions ' : 'Temps ', zen ? h('b', '0') : timeEl), h('span', 'Score ', scoreEl), multEl, comboEl)), card, log);
    const qCount = zen ? root.querySelector('.hud span b') : null;

    const mult = () => combo >= 10 ? 3 : combo >= 5 ? 2 : 1;
    const paintHud = () => {
      scoreEl.textContent = score;
      comboEl.textContent = combo >= 3 ? `série ×${combo}` : '';
      multEl.textContent = mult() > 1 ? `×${mult()}` : '';
      multEl.classList.toggle('on', mult() > 1);
      if (qCount) qCount.textContent = answered;
    };
    if (!zen) timer = setInterval(() => {
      if (ended) return;
      left -= 1; timeEl.textContent = String(Math.max(0, left));
      timeEl.classList.toggle('low', left <= 10);
      if (left <= 0) end();
    }, 1000);
    const stop = () => { clearInterval(timer); ended = true; };
    window.addEventListener('hashchange', stop, { once: true });

    function next() {
      if (ended) return;
      if (zen && list && !retry?.length) return end();
      cur = draw(pool);
      if (!cur) return end();
      locked = false;
      const v = cur.v || { w: cur.w, m: cur.m };
      word.innerHTML = ruby(v.w, true);
      meaning.textContent = `« ${v.m} »`;
      const F = FORMS[cur.form];
      formEl.replaceChildren(h('b', { lang: 'ja', html: ruby(F.jp, true) }), h('span', F.fr));
      formEl.className = `kt-form ${cur.form}`;
      group.textContent = cur.v ? `${groupLabel(cur.v)}${cur.v.trap ? ' ⚠ piège' : ''}` : cur.special ? 'Verbe spécial : forme à connaître par cœur' : `Forme régulière : ${cur.rule}`;
      group.hidden = !zen; group.classList.remove('shown');
      hintBtn.disabled = zen; hintBtn.hidden = zen;
      card.querySelector('.kt-say').replaceChildren(speakBtn(kanaOf(v.w), { label: 'Écouter le mot', small: true }) || '');
      input.value = ''; input.readOnly = false; input.classList.remove('ok', 'ko'); bar.classList.remove('done');
      fb.replaceChildren();
      card.classList.remove('hit', 'missed');
      void card.offsetWidth; card.classList.add('fresh');
      setTimeout(() => card.classList.remove('fresh'), 350);
      input.focus();
    }

    function check() {
      if (locked || ended) return;
      const val = input.value.trim();
      if (!val) { input.focus(); return; }
      const right = cur.accept.some(a => answerRegex(a).test(normJa(val)));
      answer(right, false);
    }

    function answer(right, gaveUp) {
      if (locked || ended) return;
      locked = true; answered++;
      record(cur.form, right);
      input.readOnly = true; bar.classList.add('done'); input.classList.add(right ? 'ok' : 'ko');
      const sol = cur.accept[0];
      const v = cur.v || { w: cur.w };
      if (right) {
        good++; combo++; score += 10 * mult(); if (!zen) { left += BONUS; timeEl.textContent = String(left); }
        sfx('correct', { gap: 0 });
        card.classList.add('hit');
        if (!reducedMotion()) hitFx(bar, { card, stamp: combo >= 5 ? `×${mult()} COMBO` : pick(HIT_WORDS) });
        else burst(card, { count: 10 });
      } else {
        combo = 0; sfx(gaveUp ? 'back' : 'wrong', { gap: 0 });
        card.classList.add('missed');
        misses.push(cur);
      }
      paintHud();
      const alt = cur.accept.slice(1).filter(a => !/ます$/.test(a) || /ます$/.test(sol)).slice(0, 2);
      fb.replaceChildren(
        h('p.kt-sol', right ? '○ ' : '× ', h('strong', { lang: 'ja', html: ruby(sol, true) }),
          alt.length ? h('span.small', { lang: 'ja' }, `  (aussi : ${alt.map(plainOf).join('、')})`) : null),
        (zen || !right) && (cur.rule || cur.special) ? h('p.kt-rule', cur.special ? 'Verbe spécial du keigo : à apprendre par cœur.' : cur.rule) : null,
        zen || !right ? h('p.small.kt-next', 'Entrée pour continuer') : null);
      log.prepend(h('li', { class: right ? 'ok' : 'ko' }, h('span', { lang: 'ja', html: `${ruby(v.w, true)} → ${ruby(sol, true)}` }), h('small', FORMS[cur.form].jp)));
      while (log.children.length > 6) log.lastChild.remove();
      if (right && S.getSettings().autoSpeak !== false && zen) speak(kanaOf(sol));
      if (right && !zen) setTimeout(next, 420);
    }

    input.addEventListener('keydown', e => {
      if (e.key !== 'Enter' || e.isComposing) return;
      e.preventDefault();
      if (locked) next(); else check();
    });

    function end() {
      if (ended && !timer) return;
      stop(); timer = null;
      const rec = !zen ? saveBest(score, lv === 'keigo' ? 'Keigo · chrono' : `${lv} · chrono`) : (saveBest(0), false);
      const rate = answered ? Math.round(good / answered * 100) : 0;
      const uniq = [...new Map(misses.map(m => [`${m.v?.w || m.w}|${m.form}`, m])).values()];
      root.replaceChildren(head(null), h('section.card.finish.kt-end',
        h('p.kicker', zen ? 'Entraînement terminé' : 'Temps écoulé'),
        h('h2', zen ? `${good} / ${answered} réussies` : `${score} points`),
        h('p', `${good} bonne${good > 1 ? 's' : ''} réponse${good > 1 ? 's' : ''} sur ${answered} (${rate} %).`),
        rec ? h('p.kt-record', '新記録！ Nouveau record') : null,
        uniq.length ? h('div.kt-miss', h('p.kicker', 'À retenir'), h('ul', uniq.slice(0, 12).map(m => h('li',
          h('span', { lang: 'ja', html: `${ruby(m.v?.w || m.w, true)} <b>→</b> ${ruby(m.accept[0], true)}` }),
          h('small', `${FORMS[m.form].fr}${m.rule ? ` · ${m.rule}` : ''}`))))) : h('p.small', 'Aucune erreur : impeccable.'),
        h('div.actions',
          h('button.btn.primary', { onclick: () => play() }, 'Rejouer'),
          uniq.length ? h('button.btn', { onclick: () => { mode = 'zen'; play(shuffle(uniq)); } }, `Revoir mes ${uniq.length} erreur${uniq.length > 1 ? 's' : ''}`) : null,
          h('button.btn', { onclick: menu }, 'Changer de niveau'), h('a.btn.ghost', { href: '#/jeux' }, 'Autres jeux'))));
      if (rec) toast('新記録！');
    }
    paintHud();
    next();
  }

  menu();
}
