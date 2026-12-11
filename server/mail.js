import nodemailer from 'nodemailer';

const { MAIL_USER, MAIL_PASS } = process.env;
const transport = MAIL_USER && MAIL_PASS
  ? nodemailer.createTransport({
      service: 'gmail',
      auth: { user: MAIL_USER, pass: MAIL_PASS },
      connectionTimeout: 10000,
    })
  : null;

// Returns true if the mail was sent. A mail problem never breaks the request.
export async function sendMail(to, subject, text) {
  if (!transport) {
    console.log(`Email not set up. Skipped "${subject}"`);
    return false;
  }
  try {
    await transport.sendMail({ from: `"Online Job Portal" <${MAIL_USER}>`, to, subject, text });
    return true;
  } catch (e) {
    console.error('Email failed:', e.message);
    return false;
  }
}
