const express = require("express");
const helmet = require("helmet");
const rateLimit = require("express-rate-limit");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: "12kb" }));
app.use(express.static(path.join(__dirname, "public")));

const sendLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 6,
  standardHeaders: "draft-7",
  legacyHeaders: false
});

const allowedServices = new Set(["Cash App", "Chime", "Apple Pay", "Zelle", "Venmo", "Other"]);

function clean(value, maxLength) {
  return String(value || "").trim().slice(0, maxLength);
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, ch => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

app.get("/health", (_req, res) => res.json({ ok: true }));

app.post("/api/send", sendLimiter, async (req, res) => {
  const recipient = clean(req.body.recipient, 254);
  const service = clean(req.body.service, 40);
  const subject = clean(req.body.subject, 120);
  const message = clean(req.body.message, 2500);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(recipient)) {
    return res.status(400).json({ error: "Enter a valid recipient email address." });
  }
  if (!allowedServices.has(service)) {
    return res.status(400).json({ error: "Choose a service from the list." });
  }
  if (!subject || !message) {
    return res.status(400).json({ error: "Subject and message are required." });
  }

  const apiKey = process.env.RESEND_API_KEY;
  const fromEmail = process.env.FROM_EMAIL;
  const fromName = clean(process.env.FROM_NAME, 60) || "Independent Payment Notice";

  if (!apiKey || !fromEmail) {
    return res.status(503).json({
      error: "Email delivery is not configured yet. The site owner must add RESEND_API_KEY and FROM_EMAIL in hosting settings."
    });
  }

  const appName = "Independent Payment Notice";
  const safeMessage = escapeHtml(message).replace(/\n/g, "<br>");

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        from: `${fromName} <${fromEmail}>`,
        to: [recipient],
        subject,
        text: `${message}\n\nThis is an independent message, not an official notification from ${service}. It does not verify or confirm any payment.`,
        html: `<div style="font-family:Arial,sans-serif;max-width:600px;margin:auto;padding:24px;color:#172033"><p style="font-size:12px;letter-spacing:1px;color:#64748b">INDEPENDENT PAYMENT NOTICE</p><h2>${escapeHtml(subject)}</h2><p>${safeMessage}</p><hr style="border:0;border-top:1px solid #e2e8f0"><p style="font-size:12px;color:#64748b">Sent using ${appName}. This is not an official message from ${escapeHtml(service)} and does not confirm that a payment was made or received.</p></div>`
      })
    });

    const result = await response.json().catch(() => ({}));
    if (!response.ok) {
      console.error("Email provider error:", response.status, result);
      return res.status(502).json({ error: "The email provider could not send this message. Check the email provider setup." });
    }

    return res.json({ ok: true, message: "Email request accepted by the email provider." });
  } catch (error) {
    console.error("Send error:", error.message);
    return res.status(502).json({ error: "Unable to contact the email provider. Please try again later." });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Independent Payment Notice running on port ${PORT}`);
});