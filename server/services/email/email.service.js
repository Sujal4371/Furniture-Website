import nodemailer from 'nodemailer';
import env from '../../config/env.js';

let transporter = null;

function getTransporter() {
  if (transporter) return transporter;
  if (!env.email.user || !env.email.pass) {
    return null;
  }
  transporter = nodemailer.createTransport({
    host: env.email.host,
    port: env.email.port,
    secure: env.email.port === 465,
    auth: {
      user: env.email.user,
      pass: env.email.pass,
    },
  });
  return transporter;
}

export async function sendEmail({ to, subject, html, text }) {
  const mailer = getTransporter();
  if (!mailer) {
    if (env.nodeEnv !== 'test') {
      console.info(`[Email Preview - SMTP unconfigured] To: ${to} | Subject: ${subject}`);
    }
    return { delivered: false, preview: true };
  }

  const info = await mailer.sendMail({
    from: `"${env.company.name}" <${env.email.from}>`,
    to,
    subject,
    text,
    html,
  });

  return { delivered: true, messageId: info.messageId };
}

export async function sendOrderConfirmationEmail(user, order) {
  return sendEmail({
    to: user.email,
    subject: `Order Confirmed: ${order.orderNumber} — ${env.company.name}`,
    text: `Thank you for your order ${order.orderNumber}. Total: ₹${order.totalAmount.toLocaleString('en-IN')}.`,
    html: `
      <div style="font-family: Georgia, serif; color: #262422; max-width: 600px; margin: auto;">
        <h2 style="color: #5C4033;">${env.company.name} — Order Confirmation</h2>
        <p>Dear ${user.name},</p>
        <p>Your order <strong>${order.orderNumber}</strong> has been received.</p>
        <p><strong>Total Amount:</strong> ₹${order.totalAmount.toLocaleString('en-IN')}</p>
        <p><strong>Payment Method:</strong> ${order.paymentMethod} (${order.paymentStatus})</p>
        <p>We will notify you when your furniture is dispatched.</p>
      </div>
    `,
  });
}

export async function sendPasswordResetEmail(user, resetUrl) {
  return sendEmail({
    to: user.email,
    subject: `Reset Your Password — ${env.company.name}`,
    text: `Reset your password using this link (valid for 30 minutes): ${resetUrl}`,
    html: `
      <div style="font-family: Georgia, serif; color: #262422; max-width: 600px; margin: auto;">
        <h2 style="color: #5C4033;">Password Reset Request</h2>
        <p>Hello ${user.name},</p>
        <p>Click the link below to reset your password. This link expires in 30 minutes.</p>
        <p><a href="${resetUrl}" style="background:#5C4033;color:#fff;padding:10px 18px;text-decoration:none;border-radius:4px;">Reset Password</a></p>
      </div>
    `,
  });
}
