# Submission Checklist (Swasthya AI)

Use this to validate the demo end-to-end before submission.

## Backend Reachability
- [ ] Run backend: `npm start` (in `backend` folder)
- [ ] Open http://localhost:5000/health in a browser → shows JSON OK

## Public URL (Webhook)
- [ ] In `backend`: `npm run start-localtunnel` → keep running
- [ ] Copy the HTTPS URL and update Twilio webhooks (below)
- [ ] (Optional) `npm run webhooks` prints the exact endpoints

## Twilio Webhooks
- [ ] WhatsApp Sandbox → `https://<PUBLIC_URL>/api/sms/webhook`
- [ ] SMS (+19786222408) → `https://<PUBLIC_URL>/api/sms/webhook`
- [ ] Voice (+19786222408) → `https://<PUBLIC_URL>/api/voice/webhook`
- [ ] If attached to a Messaging Service, set the Inbound Request URL on the service

## Live Tests
- [ ] WhatsApp: Send "hi" to `+14155238886` (after joining sandbox) → receive AI reply
- [ ] SMS: Send "hi" to `+19786222408` → receive AI reply
- [ ] Voice: Call `+19786222408` → Hindi IVR → speak → hear AI answer

## Email Chatbot
- [ ] Set SMTP env (backend/.env): SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, EMAIL_FROM
- [ ] POST `/api/email/send` with { to, subject, text } → email arrives
- [ ] Set provider inbound webhook to `/api/email/inbound` → sends AI reply to sender

## Frontend
- [ ] `npm start` (frontend)
- [ ] Landing page shows contact channels including Telegram link
- [ ] Web chat works (if included in your flow)

## Optional NLP
- [ ] RASA_URL points to a running Rasa server (`docker` or local) OR fallback AI is answering

## Notes
- Keep the tunnel running during tests; if URL changes, update webhooks.
- Rotate any shared API keys before public submission.
