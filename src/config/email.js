const nodemailer = require('nodemailer');

let transporter = null;

const getTransporter = () => {
  if (transporter) return transporter;

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST || 'smtp.gmail.com',
    port: parseInt(process.env.SMTP_PORT, 10) || 465,
    secure: true,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS
    }
  });

  return transporter;
};

const sendMail = async ({ to, subject, html }) => {
  const t = getTransporter();
  return t.sendMail({
    from: `"FunkyPinzz" <${process.env.SMTP_USER}>`,
    to,
    subject,
    html
  });
};

const buildAlertHtml = (title, rows, footer) => `
  <div style="font-family: Tahoma, Arial, sans-serif; background: #ece9d8; padding: 24px;">
    <div style="max-width: 520px; margin: 0 auto; border: 2px solid #003c74; border-radius: 6px; overflow: hidden;">
      <div style="background: linear-gradient(90deg, #0050ee, #316ac5); padding: 10px 16px; color: #fff; font-weight: bold; font-size: 15px;">
        ${title}
      </div>
      <div style="background: #fff; padding: 16px; font-size: 13px; color: #222;">
        ${rows.map((row) => `
          <p style="margin: 6px 0;">
            <strong style="display: inline-block; min-width: 110px; color: #003c74;">${row.label}</strong>
            <span>${row.value}</span>
          </p>
        `).join('')}
      </div>
      <div style="background: #ece9d8; padding: 8px 16px; font-size: 11px; color: #555;">
        ${footer || 'Sent automatically by FunkyPinzz.'}
      </div>
    </div>
  </div>
`;

const sendAlertMail = async ({ subject, title, rows }) => {
  const to = process.env.NOTIFICATION_EMAIL;
  if (!to) {
    console.error('[email] NOTIFICATION_EMAIL is not set. Skipping email send.');
    return;
  }
  return sendMail({ to, subject, html: buildAlertHtml(title, rows) });
};

const sendAlertMailQuietly = async (payload) => {
  try {
    await sendAlertMail(payload);
  } catch (error) {
    console.error(`[email] Failed to send "${payload.subject}":`, error.message);
  }
};

const sendMailQuietly = async ({ to, subject, html }) => {
  try {
    await sendMail({ to, subject, html });
  } catch (error) {
    console.error(`[email] Failed to send "${subject}" to ${to}:`, error.message);
  }
};

module.exports = {
  getTransporter,
  sendMail,
  buildAlertHtml,
  sendAlertMail,
  sendAlertMailQuietly,
  sendMailQuietly
};
