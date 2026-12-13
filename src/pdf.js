// CV et lettre en PDF (pdfkit, polices standard : accents français pris en charge).
const PDFDocument = require('pdfkit');

const RED = '#e4002b';
const INK = '#111111';
const GREY = '#666666';

function toBuffer(build) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'A4', margin: 48 });
    const chunks = [];
    doc.on('data', c => chunks.push(c));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);
    build(doc);
    doc.end();
  });
}

function clean(s) {
  // Les polices standard ne gèrent pas les emoji ni certains symboles : on les retire.
  return String(s || '').replace(/[^\u0000-ɏ–—‘’“”…€Œœ]/g, '');
}

function contactLine(p) {
  return [p.email, p.telephone, p.ville, p.permis ? `Permis ${p.permis}` : ''].filter(Boolean).map(clean).join('   ·   ');
}

function section(doc, title) {
  doc.moveDown(0.8);
  doc.font('Helvetica-Bold').fontSize(11.5).fillColor(INK).text(title, { characterSpacing: 0.3 });
  const y = doc.y + 2;
  doc.moveTo(doc.page.margins.left, y).lineTo(doc.page.width - doc.page.margins.right, y).lineWidth(1.2).strokeColor(RED).stroke();
  doc.moveDown(0.5);
}

function cvPdf(profile, cv) {
  return toBuffer(doc => {
    const name = clean(`${profile.prenom || ''} ${profile.nom || ''}`.trim());
    doc.font('Helvetica-Bold').fontSize(24).fillColor(INK).text(name);
    doc.font('Helvetica-Bold').fontSize(13).fillColor(RED).text(clean(cv.titre));
    doc.moveDown(0.3);
    doc.font('Helvetica').fontSize(9.5).fillColor(GREY).text(contactLine(profile));
    if (cv.accroche) {
      doc.moveDown(0.8);
      doc.font('Helvetica').fontSize(10.5).fillColor(INK).text(clean(cv.accroche), { lineGap: 2 });
    }

    if (cv.experiences?.length) {
      section(doc, 'Expériences');
      for (const e of cv.experiences) {
        doc.font('Helvetica-Bold').fontSize(10.5).fillColor(INK)
          .text(clean([e.poste, e.entreprise].filter(Boolean).join(' — ')), { continued: Boolean(e.periode) });
        if (e.periode) doc.font('Helvetica').fillColor(GREY).text(`   ${clean(e.periode)}`);
        if (e.lieu) doc.font('Helvetica').fontSize(9.5).fillColor(GREY).text(clean(e.lieu));
        doc.font('Helvetica').fontSize(10).fillColor(INK);
        for (const pt of e.points || []) doc.text(`•  ${clean(pt)}`, { indent: 8, lineGap: 1.5 });
        doc.moveDown(0.5);
      }
    }

    if (cv.projets?.length) {
      section(doc, 'Projets personnels');
      for (const pr of cv.projets) {
        doc.font('Helvetica-Bold').fontSize(10.5).fillColor(INK).text(clean(pr.nom));
        if (pr.description) doc.font('Helvetica').fontSize(10).fillColor(INK).text(clean(pr.description), { lineGap: 1.5 });
        doc.moveDown(0.4);
      }
    }

    if (cv.formations?.length) {
      section(doc, 'Formation');
      for (const f of cv.formations) {
        doc.font('Helvetica-Bold').fontSize(10.5).fillColor(INK).text(clean(f.diplome), { continued: Boolean(f.annee) });
        if (f.annee) doc.font('Helvetica').fillColor(GREY).text(`   ${clean(f.annee)}`);
        if (f.ecole) doc.font('Helvetica').fontSize(10).fillColor(GREY).text(clean(f.ecole));
        doc.moveDown(0.3);
      }
    }

    if (cv.competences?.length) {
      section(doc, 'Compétences');
      doc.font('Helvetica').fontSize(10).fillColor(INK).text(cv.competences.map(clean).join('   ·   '), { lineGap: 2 });
    }
    if (cv.langues?.length) {
      section(doc, 'Langues');
      doc.font('Helvetica').fontSize(10).fillColor(INK).text(cv.langues.map(clean).join('   ·   '));
    }
    if (cv.interets?.length) {
      section(doc, "Centres d'intérêt");
      doc.font('Helvetica').fontSize(10).fillColor(INK).text(cv.interets.map(clean).join('   ·   '));
    }
  });
}

function letterPdf(profile, offer, lettre) {
  return toBuffer(doc => {
    const name = clean(`${profile.prenom || ''} ${profile.nom || ''}`.trim());
    doc.font('Helvetica-Bold').fontSize(11).fillColor(INK).text(name);
    doc.font('Helvetica').fontSize(10).fillColor(GREY);
    for (const l of [profile.ville, profile.email, profile.telephone].filter(Boolean)) doc.text(clean(l));
    doc.moveDown(1.5);
    doc.font('Helvetica-Bold').fontSize(10.5).fillColor(INK).text(clean(offer.company), { align: 'right' });
    if (offer.location) doc.font('Helvetica').fontSize(10).text(clean(offer.location), { align: 'right' });
    doc.moveDown(1);
    const date = new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
    doc.font('Helvetica').fontSize(10).text(`${clean(profile.ville || '')}${profile.ville ? ', le ' : 'Le '}${date}`, { align: 'right' });
    doc.moveDown(1.2);
    doc.font('Helvetica-Bold').fontSize(10.5).text(`Objet : candidature au poste de ${clean(offer.title)}`);
    doc.moveDown(1);
    const body = clean(lettre).replace(/\r/g, '').replace(/\n\s*\n+/g, '\n').trim();
    doc.font('Helvetica').fontSize(10.5).fillColor(INK).text(body, { align: 'justify', lineGap: 3, paragraphGap: 10 });
  });
}

module.exports = { cvPdf, letterPdf };
