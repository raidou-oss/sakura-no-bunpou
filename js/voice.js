// Voix japonaises.
//  · Dans l'app Android : moteur de synthèse natif d'Android (pont window.SakuraApp), car la WebView n'a pas de voix.
//  · Ailleurs : synthèse vocale du navigateur (Web Speech API, voix ja-JP de l'appareil : Nanami/Keita sur Edge,
//    Google 日本語 sur Chrome, Kyoko/O-ren sur Apple…).
// Les textes longs sont découpés en phrases (Chrome coupe au-delà d'une quinzaine de secondes) ; les dialogues
// alternent deux voix (ou deux timbres s'il n'y a qu'une voix).
import { h, toast } from './util.js?v=20261217131558';
import * as S from './srs.js?v=20261217131558';

const app = typeof window !== 'undefined' && typeof window.SakuraApp?.speak === 'function' ? window.SakuraApp : null;
const synth = typeof window !== 'undefined' && 'speechSynthesis' in window ? window.speechSynthesis : null;
export const nativeTts = !!app;
export const supported = !!app || !!synth;
let voice = null, warned = false, token = 0;

// Classement des voix : les voix « naturelles » (neuronales) sont bien moins robotiques que les
// voix système classiques. Edge : « Microsoft Nanami Online (Natural) » ; Apple : « Kyoko (Premium /
// Enhanced) » ; Chrome : « Google 日本語 ». À qualité égale, on préfère une voix féminine, plus douce.
const SOFT = /Nanami|Kyoko|O-?ren|Haruka|Ayumi|Sayaka|Mizuki|Aoi|Shiori|Mayu|Nanako|Hikari/i;
const MALE = /Keita|Ichiro|Otoya|Hattori|Daichi|Naoki|Kenji|Takumi|Hiroshi/i;
function score(v) {
  if (v.quality != null) return v.quality + (v.network ? -5 : 0);       // voix natives Android (qualité 100 à 500)
  let s = 0;
  if (/Natural|Neural|Online/i.test(v.name)) s += 100;
  if (/Premium/i.test(v.name)) s += 90;
  if (/Enhanced|Siri/i.test(v.name)) s += 70;
  if (/Google/i.test(v.name)) s += 55;
  if (SOFT.test(v.name)) s += 25;
  if (MALE.test(v.name)) s -= 15;
  if (/compact|eloquence/i.test(v.name)) s -= 40;
  return s;
}
/** Qualité de la meilleure voix : 'natural' | 'good' | 'basic' | 'none' */
export function voiceQuality() {
  const v = japaneseVoices()[0];
  if (!v) return app ? (app.ttsReady?.() ? 'good' : 'none') : 'none';
  if (v.quality != null) return v.quality >= 400 ? 'natural' : 'good';
  const s = score(v);
  return s >= 90 ? 'natural' : s >= 50 ? 'good' : 'basic';
}
export function japaneseVoices() {
  if (app) { try { return JSON.parse(app.voices?.() || '[]').sort((a, b) => score(b) - score(a)); } catch { return []; } }
  return synth ? synth.getVoices().filter(v => /^ja[-_]?/i.test(v.lang)).sort((a, b) => score(b) - score(a)) : [];
}

function pickVoice() {
  const ja = japaneseVoices();
  if (!ja.length) return null;
  const wanted = S.getSettings().voiceName;
  const v = (wanted && ja.find(x => x.name === wanted)) || ja[0];
  if (app && v) app.setVoice?.(v.name);
  return v;
}
/** Seconde voix pour les dialogues (masculine si possible), sinon null */
function otherVoice() {
  const ja = japaneseVoices().filter(v => v.name !== voice?.name);
  return ja.find(v => MALE.test(v.name)) || ja[0] || null;
}
export function refreshVoice() { voice = pickVoice(); return voice; }
if (synth && !app) {
  voice = pickVoice();
  synth.addEventListener?.('voiceschanged', () => { voice = pickVoice(); });
}
// App Android : rappels de fin de lecture envoyés par le moteur natif
const pending = new Map();
if (app) {
  window.addEventListener('sakura:tts', e => {
    const { id, state } = e.detail || {};
    if (state === 'ready') { voice = pickVoice(); return; }
    const fn = pending.get(id);
    if (fn && state !== 'start') { pending.delete(id); fn(state); }
  });
  setTimeout(() => { voice = pickVoice(); }, 1200);
}

const clean = text => String(text).replace(/（[^）]*）/g, '').replace(/[[\]|]/g, '').replace(/[〜～]/g, '').replace(/[＿_]{2,}/g, '、');
/** Découpe un texte en morceaux courts (phrases, puis virgules) */
export function chunks(text) {
  const out = [];
  for (const p of clean(text).split(/(?<=[。！？!?\n])/).map(s => s.trim()).filter(Boolean)) {
    if ([...p].length <= 70) { out.push(p); continue; }
    let cur = '';
    for (const part of p.split(/(?<=[、，,])/)) {
      if ([...cur + part].length > 60 && cur) { out.push(cur); cur = ''; }
      cur += part;
    }
    if (cur) out.push(cur);
  }
  return out;
}

function rateOf(rate) { return rate || S.getSettings().voiceRate || 0.9; }
function pitchOf() { return S.getSettings().voicePitch ?? 1.06; }

/** Lit une liste de morceaux avec une voix ; `done` est appelé à la fin (ou à l'arrêt) */
function sayParts(parts, { rate, pitch, v = voice, done } = {}) {
  const my = token;
  if (!parts.length) { done?.(); return; }
  if (app) {
    if (!app.ttsReady?.()) { noVoice(); done?.(); return; }
    parts.forEach((p, i) => {
      const id = `u${my}_${i}_${Math.random().toString(36).slice(2, 7)}`;
      if (i === parts.length - 1) pending.set(id, () => { if (my === token) done?.(); });
      app.speak(p, rate, pitch, id, i > 0);
    });
    return;
  }
  parts.forEach((p, i) => {
    const u = new SpeechSynthesisUtterance(p);
    u.lang = 'ja-JP';
    if (v) u.voice = v;
    u.rate = rate; u.pitch = pitch; u.volume = 0.95;
    if (i === parts.length - 1) { u.onend = () => { if (my === token) done?.(); }; u.onerror = u.onend; }
    synth.speak(u);
  });
}
function noVoice() {
  if (warned) return;
  warned = true;
  if (app) toast('La voix japonaise d’Android n’est pas installée : Réglages › Voix et prononciation › Installer la voix.');
  else toast('Aucune voix japonaise n’est installée sur cet appareil (voir Réglages › Voix).');
}

/** Lit un texte japonais. Les lectures entre parenthèses et les marqueurs de phrase sont retirés. */
export function speak(text, { rate, onend } = {}) {
  if (!supported || !text) return false;
  stop();
  voice = voice || pickVoice();
  sayParts(chunks(text), { rate: rateOf(rate), pitch: pitchOf(), done: onend });
  if (!app && !voice) setTimeout(() => { if (!pickVoice()) noVoice(); }, 600);
  return true;
}

/**
 * Lit un dialogue : lines = [{ text, who: 0|1 }]. Deux voix différentes si l'appareil en a deux,
 * sinon deux timbres. onLine(i) est appelé quand la réplique i commence.
 */
export function speakLines(lines, { rate, onLine, onend } = {}) {
  if (!supported || !lines?.length) return false;
  stop();
  voice = voice || pickVoice();
  const my = token, other = app ? null : otherVoice(), r = rateOf(rate), p = pitchOf();
  const step = i => {
    if (my !== token) return;
    if (i >= lines.length) { onend?.(); return; }
    const L = lines[i];
    onLine?.(i);
    const b = L.who === 1;
    sayParts(chunks(L.text), { rate: b && !other ? r * 0.97 : r, pitch: b ? (other ? 1 : 0.8) : p, v: b ? other || voice : voice, done: () => setTimeout(() => step(i + 1), 280) });
  };
  step(0);
  return true;
}

export function stop() {
  token++;
  pending.clear();
  if (app) app.stopSpeak?.(); else synth?.cancel();
}

// --- Aide : comment obtenir une voix naturelle sur cet appareil ----------------------------------------
export function voiceHelp() {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  if (app) return { device: 'App Android', steps: ['Touche « Installer la voix » ci-dessous.', 'Choisis « Moteur Google » (Speech Services by Google), puis Installer les données vocales.', 'Télécharge « Japonais (Japon) » et reviens dans l’app.'], action: { label: 'Installer la voix', run: () => app.openTtsSettings?.() } };
  if (/Edg\//.test(ua)) return { device: 'Microsoft Edge', steps: ['Edge propose les meilleures voix gratuites : « Microsoft Nanami Online (Natural) » et « Keita Online (Natural) ».', 'Choisis-les dans la liste ci-dessus (marquées ★).'] };
  if (ios) return { device: 'iPhone / iPad', steps: ['Réglages › Accessibilité › Contenu énoncé › Voix › Japonais.', 'Télécharge « Kyoko (Premium) » ou « O-ren (Premium) » (et « Hattori » pour une voix d’homme).', 'Recharge la page, puis choisis la voix ici.'] };
  if (/Macintosh/.test(ua)) return { device: 'Mac', steps: ['Réglages Système › Accessibilité › Contenu énoncé › Voix du système › Gérer les voix.', 'Japonais : coche « Kyoko (Premium) » ou « O-ren (Premium) ».', 'Recharge la page, puis choisis la voix ici.'] };
  if (/Android/.test(ua)) return { device: 'Android', steps: ['Paramètres › Système › Langues › Synthèse vocale › Moteur Google.', 'Installer les données vocales › Japonais (Japon).', 'Ou installe l’app 桜の文法 : elle utilise directement cette voix.'] };
  if (/Windows/.test(ua)) return { device: 'Windows', steps: ['Le plus simple : ouvre le site avec Microsoft Edge (voix « Nanami Online (Natural) », gratuite).', 'Sinon : Paramètres › Heure et langue › Voix › Ajouter des voix › Japonais.', 'Sur Chrome, choisis « Google 日本語 ».'] };
  return { device: 'Cet appareil', steps: ['Installe une voix japonaise dans les réglages de synthèse vocale de ton système, ou utilise Microsoft Edge ou Chrome.'] };
}

const ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M4 9.5h3.2L12 5.6v12.8l-4.8-3.9H4z" fill="currentColor"/><path class="wave w1" d="M15.2 9.2a4 4 0 0 1 0 5.6" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/><path class="wave w2" d="M17.8 6.8a7.4 7.4 0 0 1 0 10.4" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round"/></svg>';

/** Bouton « écouter ». `text` peut être une fonction (lue au clic). Clic droit ou appui long : lentement. */
export function speakBtn(text, { label = 'Écouter', small = false, slow = true } = {}) {
  if (!supported) return null;
  let pressT = null, long = false;
  const read = rate => {
    const t = typeof text === 'function' ? text() : text;
    btn.classList.add('playing');
    speak(t, { rate, onend: () => btn.classList.remove('playing') });
  };
  const btn = h(`button.speak-btn${small ? '.small' : ''}`, {
    type: 'button', 'aria-label': label, title: slow ? `${label} (clic droit ou appui long : lentement)` : label, html: ICON,
    onclick: e => { e.preventDefault(); e.stopPropagation(); if (long) { long = false; return; } read(); },
    oncontextmenu: slow ? e => { e.preventDefault(); if (!long) read(0.62); } : null,
    onpointerdown: slow ? e => { if (e.pointerType !== 'touch') return; long = false; clearTimeout(pressT); pressT = setTimeout(() => { long = true; btn.classList.add('slow'); read(0.62); setTimeout(() => btn.classList.remove('slow'), 600); }, 450); } : null,
    onpointerup: () => clearTimeout(pressT), onpointerleave: () => clearTimeout(pressT),
  });
  return btn;
}
