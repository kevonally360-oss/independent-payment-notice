const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");

const app = express();
app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "10kb" }));
app.use(express.static(path.join(__dirname, "public")));

app.get("/health", (req, res) => {
  res.json({ ok: true });
});

app.post("/api/send", rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 5
}), async (req, res) => {
  try {
    const { recipientName, recipient, service, subject, message } = req.body;

    if (!recipientName || !recipient || !service || !subject || !message) {
      return res.status(400).json({ error: "Please complete every field." });
    }

    const apiKey = process.env.RESEND_API_KEY;
    const fromEmail = process.env.FROM_EMAIL;
    const fromName = process.env.FROM_NAME || "Independent Payment Notice";

    if (!apiKey || !fromEmail) {
      return res.status(500).json({ error: "Email service is not configured." });
    }

    const emailResponse = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: [recipient],
        subject,
        text: `Hello ${recipientName},\n\n${message}\n\nService mentioned: ${service}\n\nThis is an independent personal email, not an official payment notification.`
      })
    });

    const result = await emailResponse.json();

    if (!emailResponse.ok) {
      return res.status(400).json({ error: result.message || "Email could not be sent." });
    }

    res.json({ ok: true, message: "Email accepted by the email service." });
  } catch (error) {
    res.status(500).json({ error: "Something went wrong while sending the email." });
  }
});

const port = process.env.PORT || 3000;
app.listen(port, () => console.log(`Server running on port ${port}`));
