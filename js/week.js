// 週 La semaine : lundi → dimanche. Sert au Palais de la semaine et à la Ligue (points de la semaine).
// Chaque lundi, tout repart de zéro : un nouveau départ (« fresh start ») pour tout le monde.
import * as S from './srs.js?v=20261218152243';
import { dayKey, DAY } from './util.js?v=20261218152243';

/** Lundi 0 h (heure locale) de la semaine de t */
export function weekStart(t = Date.now()) {
  const d = new Date(t); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
  return d.getTime();
}
/** Lundi suivant 0 h : fin de la semaine (changement d'heure compris) */
export function weekEnd(t = Date.now()) { const d = new Date(weekStart(t)); d.setDate(d.getDate() + 7); return d.getTime(); }
/** Identifiant de la semaine : la date de son lundi (AAAA-MM-JJ) */
export const weekId = (t = Date.now()) => dayKey(weekStart(t));
/** Les 7 jours de la semaine (clés de jour), du lundi au dimanche */
export const weekDays = (t = Date.now()) => { const s = weekStart(t); return Array.from({ length: 7 }, (_, i) => dayKey(s + i * DAY + DAY / 2)); };
/** Jours restants avant la fin de la semaine (aujourd'hui compris) */
export const daysLeft = (t = Date.now()) => Math.max(1, Math.ceil((weekEnd(t) - t) / DAY));
/** Temps restant lisible : « 3 j 4 h », « 5 h 12 min » */
export function timeLeft(t = Date.now()) {
  const ms = Math.max(0, weekEnd(t) - t), hrs = Math.floor(ms / 3600e3);
  if (hrs >= 24) return `${Math.floor(hrs / 24)} j ${hrs % 24} h`;
  return `${hrs} h ${String(Math.floor((ms % 3600e3) / 60e3)).padStart(2, '0')} min`;
}

/** Barème des points de la semaine (affiché dans la ligue) */
export const POINTS = { ok: 1, lesson: 10, game: 3, quest: 5, perfect: 10, boss: 40, pause: 3 };

/** Points gagnés cette semaine : bonnes réponses, leçons, parties, quêtes, palais, pauses blocus */
export function weekPoints(t = Date.now()) {
  const days = S.allStats().days || {};
  const quests = S.getExtra('quests', {}) || {};
  const blocus = S.getExtra('blocus', {}) || {};
  let p = 0;
  for (const k of weekDays(t)) {
    const d = days[k];
    if (d) p += (d.ok || 0) * POINTS.ok + (d.les || 0) * POINTS.lesson + (d.games || 0) * POINTS.game;
    const q = quests[k];
    if (q?.done) p += Object.keys(q.done).length * POINTS.quest + (q.bonus ? POINTS.perfect : 0);
    p += (blocus[k]?.p || 0) * POINTS.pause;
  }
  if ((S.getExtra('palace', {}) || {})[weekId(t)]?.win) p += POINTS.boss;
  return p;
}

/** Jours actifs de la semaine (révision, leçon ou partie) */
export function activeDays(t = Date.now()) {
  const days = S.allStats().days || {};
  return weekDays(t).filter(k => { const d = days[k]; return d && (d.rev > 0 || d.les > 0 || d.games > 0); }).length;
}
/** Révisions et leçons de la semaine */
export function weekTotals(t = Date.now()) {
  const days = S.allStats().days || {};
  let rev = 0, les = 0, ok = 0;
  for (const k of weekDays(t)) { rev += S.reviewedOn(k); les += days[k]?.les || 0; ok += days[k]?.ok || 0; }
  return { rev, les, ok, active: activeDays(t) };
}
