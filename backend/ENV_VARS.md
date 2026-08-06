# Backend environment variables

Required for running and testing channels:

- PORT=5000
- GEMINI_API_KEY= (optional; fallback used if empty)
- TWILIO_ACCOUNT_SID=
- TWILIO_AUTH_TOKEN=
- TWILIO_PHONE_NUMBER=
  # If using Twilio WhatsApp (sandbox or approved senders):
  # TWILIO_WHATSAPP_NUMBER=+14155238886
- WHATSAPP_ACCESS_TOKEN=
- WHATSAPP_PHONE_NUMBER_ID=
- WHATSAPP_VERIFY_TOKEN=
  # Example
  # WHATSAPP_PHONE_NUMBER_ID=123456789012345
  # WHATSAPP_ACCESS_TOKEN=EAAG...longtoken
  # WHATSAPP_VERIFY_TOKEN=health_bot_verify_123
- TELEGRAM_BOT_TOKEN=
 - FIREBASE_DATABASE_URL=
 - AI4BHARAT_API_KEY= (optional for translation)
  # Email (SMTP) for email chatbot
  # SMTP_HOST=smtp.gmail.com
  # SMTP_PORT=587
  # SMTP_SECURE=false
  # SMTP_USER=you@example.com
  # SMTP_PASS=app-password-or-secret
  # EMAIL_FROM=Swasthya AI <no-reply@draibot.in>

Copy .env.example to .env and fill the values. On Windows PowerShell, set temporary env vars with:

  $env:PORT="5000"; $env:TWILIO_ACCOUNT_SID="..."; $env:TWILIO_AUTH_TOKEN="..."

New endpoints added:

- GET /api/outbreaks?state=&district=
- GET /api/outbreaks/stats
- GET /api/outbreaks/vaccination
- GET /api/outbreaks/faq
- POST /api/reminders { to, channel, message, when }
- GET /api/reminders
- GET /api/tts?text=Hello&lang=hi

## BACKEND_PUBLIC_URL

Set `BACKEND_PUBLIC_URL` to the public HTTPS base URL of your backend (for tunneling use ngrok). This is used only for documentation and building webhook URLs you can copy. Example:

  BACKEND_PUBLIC_URL=https://abcd1234.ngrok-free.app

With this value, the webhook endpoints to configure are:

| Channel   | Endpoint Path            | Full URL Example                                     |
|----------:|--------------------------|------------------------------------------------------|
| WhatsApp  | `/api/whatsapp/webhook` | `https://abcd1234.ngrok-free.app/api/whatsapp/webhook` |
| SMS       | `/api/sms/webhook`      | `https://abcd1234.ngrok-free.app/api/sms/webhook`      |
| Voice     | `/api/voice/webhook`    | `https://abcd1234.ngrok-free.app/api/voice/webhook`    |
| Telegram  | `/api/telegram/webhook` | `https://abcd1234.ngrok-free.app/api/telegram/webhook` |
| Email     | provider → `/api/email/inbound` | Configure your email provider webhook to POST inbound emails |

Notes:
- WhatsApp requires setting the Verify Token to `WHATSAPP_VERIFY_TOKEN` from `.env`.
- Twilio SMS/Voice will POST to the respective URLs; ensure your Twilio phone number webhooks point there.
- Twilio WhatsApp (Sandbox): set your sandbox number as `TWILIO_WHATSAPP_NUMBER` (e.g., +14155238886) and point the sandbox inbound webhook to `/api/sms/webhook`. In WhatsApp, join the sandbox by sending the code to the sandbox number.
- Telegram webhooks are optional; you can also use long polling. If using webhooks, set it with:
  `https://api.telegram.org/bot<TELEGRAM_BOT_TOKEN>/setWebhook?url=<BACKEND_PUBLIC_URL>/api/telegram/webhook`
 - Email chatbot: configure SMTP variables to enable `/api/email/send` and set your inbound parsing provider (e.g., Mailgun, SendGrid, AWS SES) to POST inbound to `/api/email/inbound` with JSON { from, subject, text }.
