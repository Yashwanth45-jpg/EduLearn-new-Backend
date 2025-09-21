const nodemailer = require('nodemailer');

// Configure the email transporter using your SMTP credentials
const transporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: process.env.SMTP_PORT,
  secure: true, // true for 465, false for other ports
  auth: {
    user: process.env.SMTP_USER, // Your email address
    pass: process.env.SMTP_PASS, // Your email password or app-specific password
  },
});

/**
 * Sends an admin access request email to the site owner.
 * @param {object} user - The user object requesting access.
 * @param {string} approvalLink - The link to approve the request.
 */
const sendAdminRequestEmail = async (user, approvalLink) => {
  const mailOptions = {
    from: `"EduLearn Platform" <${process.env.SMTP_USER}>`,
    to: process.env.ADMIN_OWNER_EMAIL, // The admin who will approve requests
    subject: 'New Admin Access Request',
    html: `
      <h1>Admin Access Request</h1>
      <p>A user has requested admin privileges on EduLearn.</p>
      <ul>
        <li><strong>Name:</strong> ${user.name}</li>
        <li><strong>Email:</strong> ${user.email}</li>
      </ul>
      <p>Click the link below to approve their request. This link will automatically upgrade their role to admin.</p>
      <a href="${approvalLink}" style="padding: 10px 20px; background-color: #4f46e5; color: white; text-decoration: none; border-radius: 5px;">
        Approve Admin Access
      </a>
      <p>If you do not want to approve this request, simply ignore this email.</p>
    `,
  };

  await transporter.sendMail(mailOptions);
};

module.exports = { sendAdminRequestEmail };