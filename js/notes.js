// 解説 Fiches « Comment ça marche » des points de grammaire : construction, explication, piège.
// Données : data/grammar_notes.json (N5, N4… compilé par tools/build_grammar_notes.py) ; le keigo garde son champ x.
import { h, ruby } from './util.js?v=20261218152243';
import * as D from './data.js?v=20261218152243';

let notesP = null;
/** Charge les fiches (une seule fois) ; renvoie {} si le fichier manque */
export const loadNotes = () => (notesP = notesP || D.load('grammar_notes').catch(() => ({})));
let cache = null;
loadNotes().then(n => { cache = n; });

/** Fiche d'un point : { c, e, p } ou null (synchrone si déjà chargée) */
export function noteOf(g) {
  if (!g) return null;
  const n = cache?.[g.id];
  if (n) return { c: n[0], e: n[1], p: n[2] || '' };
  if (g.x) return { c: '', e: g.x, p: '' };
  return null;
}
export async function noteFor(g) { await loadNotes(); return noteOf(g); }

// ✘forme fautive → barrée en rouge ; « citation » → mise en valeur
const fmt = text => ruby(text, true)
  .replace(/✘([^\s,;:.)→]+)/g, '<span class="gn-bad">✘$1</span>')
  .replace(/→ (?=<ruby>|[぀-ヿ一-鿿])/g, '<b class="gn-arrow">→</b> ');

/**
 * Encadré de la fiche. mode 'full' (leçon, fiche du point) ou 'compact' (correction d'un exercice :
 * construction + piège, l'explication se déplie).
 */
export function noteBox(g, { mode = 'full', note = null } = {}) {
  const n = note || noteOf(g);
  if (!n) return null;
  const row = (k, label, text, cls) => text ? h(`div.gn-row.${cls}`,
    h('span.gn-k', { lang: 'ja', 'aria-hidden': 'true' }, k),
    h('div.gn-txt', h('small', label), h('p', { html: fmt(text) }))) : null;
  if (mode === 'compact') {
    const more = n.e && (n.c || n.p) ? h('details.gn-more', h('summary', 'Comment ça marche'), h('p', { html: fmt(n.e) })) : null;
    return h('div.gnote.compact', { role: 'note' },
      row('形', 'Construction', n.c, 'gn-c'),
      !n.c && !n.p ? row('意', 'Comment ça marche', n.e, 'gn-e') : null,
      row('注', 'Attention', n.p, 'gn-p'), more);
  }
  return h('div.gnote', { role: 'note' },
    h('p.gn-head', h('span', { lang: 'ja' }, '解説'), 'Comment ça marche'),
    row('形', 'Construction', n.c, 'gn-c'),
    row('意', 'Sens et usage', n.e, 'gn-e'),
    row('注', 'Attention', n.p, 'gn-p'));
}
