// Offres d'exemple : utilisées quand aucune source réelle n'est configurée.
// Les adresses en .example sont réservées et ne mènent nulle part : en démo, rien n'est envoyé.
const offers = require('./demo-offers.json');

function search({ q = '', contract = '', time = '' } = {}) {
  const words = q.toLowerCase().split(/\s+/).filter(Boolean);
  const now = Date.now();
  let list = offers.map(o => ({
    ...o,
    source: 'demo',
    postedAt: new Date(now - o.daysAgo * 864e5).toISOString(),
    sourceUrl: o.applyUrl || null,
  }));
  if (contract) list = list.filter(o => o.contract === contract);
  if (time) list = list.filter(o => o.time.toLowerCase().includes(time));
  if (words.length) {
    const hit = list.filter(o => {
      const text = `${o.title} ${o.company} ${o.description} ${o.skills.join(' ')}`.toLowerCase();
      return words.some(w => text.includes(w));
    });
    if (hit.length) list = hit; // si rien ne correspond, on garde tout pour que la démo reste jouable
  }
  return list;
}

module.exports = { search };
