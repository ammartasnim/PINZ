const { sendAlertMailQuietly, sendMailQuietly, buildAlertHtml } = require('../config/email');

const sendNewContactAlert = (entry) =>
  sendAlertMailQuietly({
    subject: `📮 New contact message from ${entry.name}`,
    title: `📮 New Contact Entry #${entry.id}`,
    rows: [
      { label: 'From', value: entry.name },
      { label: 'Email', value: entry.email },
      { label: 'Subject', value: entry.subject },
      { label: 'Message', value: entry.message },
      { label: 'Received', value: new Date(entry.created_at).toLocaleString() }
    ],
    footer: 'Someone submitted the contact form on the PINZ website.'
  });

const sendNewOrderAlert = (order) => {
  const itemsHtml = (order.items || []).length
    ? order.items.map((i) => `• ${i.pinLabel} × ${i.quantity}`).join('<br>')
    : '—';

  const deliveryRow = order.delivery_method === 'HAND_TO_HAND'
    ? { label: 'Meetup', value: order.delivery_address || '—' }
    : { label: 'Address', value: `${order.delivery_address}, ${order.delegation}, ${order.gouvernorat}` };

  return sendAlertMailQuietly({
    subject: `🛒 New order #${order.id} — ${order.customer_name}`,
    title: `🛒 New Website Order #${order.id}`,
    rows: [
      { label: 'Customer', value: order.customer_name },
      { label: 'Phone', value: order.customer_number },
      { label: 'Email', value: order.customer_email },
      { label: 'Delivery', value: order.delivery_method },
      deliveryRow,
      { label: 'Items', value: itemsHtml },
      { label: 'Total', value: `${order.total} TND` },
      { label: 'Payment', value: order.payment ? order.payment.payment_method : '—' },
      { label: 'Placed', value: new Date(order.created_at).toLocaleString() }
    ],
    footer: 'A customer just placed an order on the PINZ website.'
  });
};

const sendNewAccountAlert = (user) =>
  sendAlertMailQuietly({
    subject: `👤 New account: ${user.username}`,
    title: `👤 New Account Registered`,
    rows: [
      { label: 'Username', value: user.username },
      { label: 'Full name', value: user.full_name || '—' },
      { label: 'Email', value: user.email },
      { label: 'Phone', value: user.phone || '—' },
      { label: 'Provider', value: user.auth_provider || 'LOCAL' },
      { label: 'Registered', value: new Date(user.created_at).toLocaleString() }
    ],
    footer: 'A new account was created on the PINZ website.'
  });

const sendContactReply = (entry, replyMessage) => {
  const html = buildAlertHtml(
    `✉️ Re: ${entry.subject || 'Your message'}`,
    [
      { label: 'From', value: 'FunkyPinzz Support' },
      { label: 'Your message', value: entry.message },
      { label: 'Our reply', value: replyMessage }
    ],
    'This email was sent in reply to your message on the PINZ website.'
  );

  return sendMailQuietly({
    to: entry.email,
    subject: `Re: ${entry.subject || 'Your message'}`,
    html
  });
};

const sendPasswordResetEmail = (user, rawCode, rawToken) => {
  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const resetLink = `${frontendUrl}/reset-password/${rawToken}`;

  const html = buildAlertHtml(
    '🔑 Reset Your Password',
    [
      { label: 'Username', value: user.username },
      { label: 'Your code', value: `<strong style="font-size: 18px; letter-spacing: 3px; color: #003c74;">${rawCode}</strong>` },
      { label: 'Reset link', value: `<a href="${resetLink}" style="color: #0050ee;">Click here to reset your password</a>` },
      { label: 'Expires', value: '10 minutes' }
    ],
    'If you did not request a password reset, you can safely ignore this email. Your password will not change.'
  );

  return sendMailQuietly({
    to: user.email,
    subject: '🔑 Reset your PINZ password',
    html
  });
};

const sendOrderStatusMail = (order, status) => {
  const to = order.customer_email;
  if (!to) {
    console.log(`[email] Order #${order.id} has no customer email — skipping status email.`);
    return;
  }

  const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
  const orderLink = `${frontendUrl}/orders/${order.id}`;

  const messages = {
    CONFIRMED: {
      subject: `📦 PINZ order #${order.id} confirmed`,
      title: `🗂️ Order #${order.id} Confirmed`,
      summary: `Your order <strong>#${order.id}</strong> has been confirmed and is being packed.`,
      footer: 'You can track your order anytime by signing in to PINZ.'
    },
    DELIVERED: {
      subject: '🎉 Your PINZ order has been delivered',
      title: '✅ Order Delivered',
      summary: 'Your order has been delivered. Thank you for purchasing!!',
      footer: 'We hope you enjoy your pins!'
    },
    CANCELLED: {
      subject: `PINZ order #${order.id} cancelled`,
      title: `Order #${order.id} Cancelled`,
      summary: `Your order <strong>#${order.id}</strong> has been cancelled.`,
      footer: 'Contact support if you have any questions about this order.'
    }
  };

  const m = messages[status];
  if (!m) return;

  const html = buildAlertHtml(
    m.title,
    [
      { label: 'Order', value: `<a href="${orderLink}" style="color: #0050ee;">#${order.id}</a>` },
      { label: 'Status', value: status },
      { label: 'Summary', value: m.summary },
      { label: 'Total', value: `${order.total} TND` }
    ],
    m.footer
  );

  return sendMailQuietly({ to, subject: m.subject, html });
};

module.exports = {
  sendNewContactAlert,
  sendNewOrderAlert,
  sendNewAccountAlert,
  sendContactReply,
  sendPasswordResetEmail,
  sendOrderStatusMail
};
