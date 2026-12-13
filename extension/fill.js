// Remplit le formulaire de candidature de la page ouverte.
// Exécutée dans la page par l'extension, au clic de l'utilisateur. Ne clique jamais sur « Envoyer ».
// Ne remplace jamais un champ déjà rempli.
function postulFill(data) {
  const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const labelOf = el => {
    let t = '';
    if (el.id) { const l = document.querySelector(`label[for="${CSS.escape(el.id)}"]`); if (l) t += ' ' + l.textContent; }
    const wrap = el.closest('label'); if (wrap) t += ' ' + wrap.textContent;
    for (const id of (el.getAttribute('aria-labelledby') || '').split(/\s+/)) { const x = id && document.getElementById(id); if (x) t += ' ' + x.textContent; }
    t += ' ' + [el.getAttribute('aria-label'), el.placeholder, el.name, el.id, el.getAttribute('autocomplete'), el.getAttribute('data-testid')].filter(Boolean).join(' ');
    if (!t.trim()) { const prev = el.parentElement?.previousElementSibling; if (prev) t += ' ' + prev.textContent; }
    return ' ' + norm(t).replace(/[_-]/g, ' ') + ' ';
  };
  const visible = el => {
    const r = el.getBoundingClientRect(); const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none';
  };
  const setVal = (el, v) => {
    const proto = el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
    Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, v); // compatible React / Vue
    for (const t of ['input', 'change', 'blur']) el.dispatchEvent(new Event(t, { bubbles: true }));
  };
  const mark = el => { if (el && el.style) { el.style.outline = '3px solid #e4002b'; el.style.outlineOffset = '2px'; } };

  const w = data.who || {};
  const full = `${w.prenom || ''} ${w.nom || ''}`.trim();
  const rules = [
    ['e-mail', (el, l) => el.type === 'email' || /e ?mail|courriel|adresse electronique/.test(l), w.email],
    ['téléphone', (el, l) => el.type === 'tel' || /telephone|phone|mobile|portable|[^a-z]tel[^a-z]/.test(l), w.telephone],
    ['nom complet', (el, l) => /nom complet|full ?name|nom et prenom|prenom et nom|nom prenom|prenom nom/.test(l), full],
    ['prénom', (el, l) => /prenom|first ?name|given ?name|firstname/.test(l), w.prenom],
    ['nom', (el, l) => /[^a-z]nom[^a-z]|last ?name|family ?name|surname|lastname/.test(l) && !/entreprise|societe|utilisateur|ecole|poste/.test(l), w.nom],
    ['ville', (el, l) => /ville|[^a-z]city[^a-z]|localite|town|commune/.test(l), w.ville],
    ['nom complet', (el, l) => /[^a-z]name[^a-z]|votre nom/.test(l) && !/user ?name|company|entreprise/.test(l), full],
  ];

  const filled = [];
  const fields = [...document.querySelectorAll('input, textarea')].filter(el =>
    !el.disabled && !el.readOnly && visible(el) &&
    (el.tagName === 'TEXTAREA' || ['text', 'email', 'tel', ''].includes((el.getAttribute('type') || '').toLowerCase())));

  for (const el of fields) {
    if (el.tagName === 'TEXTAREA' || el.value.trim()) continue;
    const l = labelOf(el);
    for (const [name, test, val] of rules) {
      if (val && test(el, l)) { setVal(el, val); mark(el); filled.push(name); break; }
    }
  }

  // Lettre de motivation dans une zone de texte
  const areas = fields.filter(el => el.tagName === 'TEXTAREA' && !el.value.trim());
  const area = areas.find(el => /lettre|motivation|cover|message|presentation|pourquoi|why/.test(labelOf(el))) || (areas.length === 1 ? areas[0] : null);
  if (area && data.lettre) { setVal(area, data.lettre); mark(area); filled.push('lettre (texte)'); }

  // Pièces jointes : CV et lettre en PDF
  const toFile = f => {
    const bin = atob(f.b64); const u8 = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
    return new File([u8], f.name, { type: 'application/pdf' });
  };
  const inputs = [...document.querySelectorAll('input[type=file]')].filter(el => !el.disabled && !(el.files && el.files.length));
  let cvDone = false, letterDone = false;
  for (const el of inputs) {
    const l = labelOf(el);
    let f = null;
    if (!letterDone && data.letter && /lettre|motivation|cover/.test(l)) { f = data.letter; letterDone = true; }
    else if (!cvDone && data.cv && (/[^a-z]cv[^a-z]|resume|curriculum/.test(l) || inputs.length === 1 || !l.trim())) { f = data.cv; cvDone = true; }
    if (!f) continue;
    try {
      const dt = new DataTransfer(); dt.items.add(toFile(f)); el.files = dt.files;
      for (const t of ['input', 'change']) el.dispatchEvent(new Event(t, { bubbles: true }));
      mark(el.closest('label') || (el.getClientRects().length ? el : el.parentElement));
      filled.push(f === data.cv ? 'CV (PDF)' : 'lettre (PDF)');
    } catch (e) { /* champ protégé par le site : à faire à la main */ }
  }
  return { filled, host: location.hostname };
}
