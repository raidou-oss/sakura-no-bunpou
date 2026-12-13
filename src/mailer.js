// Envoi de la candidature par e-mail (SMTP), CV et lettre en pièces jointes.
const nodemailer = require('nodemailer');

let transport = null;

function enabled() {
  return Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);
}

function getTransport() {
  if (!transport) {
    const port = Number(process.env.SMTP_PORT || 465);
    transport = nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    });
  }
  return transport;
}

async function sendApplication({ to, replyTo, fromName, subject, text, attachments }) {
  const from = process.env.SMTP_FROM || process.env.SMTP_USER;
  const info = await getTransport().sendMail({
    from: fromName ? `"${fromName.replace(/"/g, '')}" <${from}>` : from,
    to,
    replyTo,
    subject,
    text,
    attachments,
  });
  return info.messageId;
}

module.exports = { enabled, sendApplication };
