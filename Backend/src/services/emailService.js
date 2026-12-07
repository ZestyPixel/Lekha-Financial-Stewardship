const MailComposer = require("nodemailer/lib/mail-composer");
const { gmail } = require("../config/gmail");

async function sendEmail({ to, subject, html }) {
  const mail = new MailComposer({
    from: `"Hisaab: Your Finance Assistant" <${process.env.GMAIL_USER}>`,
    to,
    subject,
    html,
  });

  const msg = await mail.compile().build();
  const encodedMessage = Buffer.from(msg)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");

  await gmail.users.messages.send({
    userId: "me",
    requestBody: { raw: encodedMessage },
  });
}

module.exports = { sendEmail };
