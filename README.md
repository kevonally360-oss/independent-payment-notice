# Independent Payment Notice (v2)

A small Node.js website for sending clearly identified, independent personal email notices.

## Deploy to Render
- Create a new GitHub repository and upload all files, preserving the `public/index.html` path.
- Create a Render Web Service connected to that repository.
- Build command: `npm install`
- Start command: `npm start`
- Select the Free plan if available.

## Configure email
This version uses the Resend HTTPS API, not Gmail SMTP. In Render Environment, add:
- `RESEND_API_KEY`: your private Resend API key
- `FROM_EMAIL`: a sender address/domain verified in Resend
- `FROM_NAME`: `Independent Payment Notice` (optional)

Never put API keys in GitHub or in the browser. Do not share them in chat. Resend may require domain verification and recipient restrictions while an account is in testing mode.

## Important limits
This site is not affiliated with Cash App, Chime, Apple Pay, Zelle, or Venmo. It does not process or verify payments and must not be used to imitate provider emails or issue fake payment confirmations.
