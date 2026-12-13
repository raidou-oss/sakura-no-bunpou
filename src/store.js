// Historique des candidatures et fichiers générés, dans le dossier data/ (local, jamais commité).
const fs = require('fs');
const path = require('path');

const DIR = path.join(__dirname, '..', 'data');
const FILES = path.join(DIR, 'files');
const DB = path.join(DIR, 'applications.json');

fs.mkdirSync(FILES, { recursive: true });

function all() {
  try { return JSON.parse(fs.readFileSync(DB, 'utf8')); } catch { return []; }
}

function add(entry) {
  const list = all();
  list.unshift(entry);
  fs.writeFileSync(DB, JSON.stringify(list, null, 2));
  return entry;
}

function update(id, patch) {
  const list = all();
  const entry = list.find(a => a.id === id);
  if (!entry) return null;
  Object.assign(entry, patch);
  fs.writeFileSync(DB, JSON.stringify(list, null, 2));
  return entry;
}

function alreadyApplied(offerId) {
  return all().some(a => a.offer.id === offerId && ['sent', 'simulated', 'site'].includes(a.status));
}

function sentToday() {
  const today = new Date().toDateString();
  return all().filter(a => a.status === 'sent' && new Date(a.at).toDateString() === today).length;
}

function saveFile(name, buffer) {
  fs.writeFileSync(path.join(FILES, name), buffer);
  return `/files/${name}`;
}

module.exports = { all, add, update, alreadyApplied, sentToday, saveFile, FILES };
