# Twilio Setup (WhatsApp, SMS, Voice)

Use these exact steps to wire Twilio to your local backend using the LocalTunnel public URL.

## Prerequisites
- Backend running: http://localhost:5000/health shows `{ status: "OK" }`
- Public URL (keep process running): in `backend` folder run `npm run start-localtunnel` → copy the printed URL
- Your public URL (example): `https://shiny-carrots-check.loca.lt`

## WhatsApp (Twilio Sandbox)
1. Twilio Console → Messaging → Try it out → WhatsApp Sandbox
2. From your mobile, send the join code to `+1 415 523 8886` (the sandbox number)
3. Under Sandbox Settings → "When a message comes in" set:
   - `https://<PUBLIC_URL>/api/sms/webhook`
4. In `backend/.env` set one of:
   - `TWILIO_WHATSAPP_NUMBER=+14155238886` (or)
   - `TWILIO_WHATSAPP_FROM=whatsapp:+14155238886`
5. Save `.env`, restart backend if changed.
6. Test: from your WhatsApp, send "hi" to `+14155238886`. You should receive an AI reply (not Twilio's default message).

## SMS (Your Number +19786222408)
1. Twilio Console → Phone Numbers → Manage → Active Numbers → `+19786222408`
2. Messaging → A MESSAGE COMES IN → set to:
   - `https://<PUBLIC_URL>/api/sms/webhook`
3. If this number is attached to a Messaging Service, set the webhook on the Messaging Service (Inbound Settings → Request URL) or detach it.
4. Test: send "hi" to `+19786222408` from your phone. Expect an AI reply.

## Voice (Your Number +19786222408)
1. Twilio Console → Phone Numbers → Manage → Active Numbers → `+19786222408`
2. Voice & Fax → A CALL COMES IN → Webhook (HTTP POST):
   - `https://<PUBLIC_URL>/api/voice/webhook`
3. Test: call `+19786222408`. You should hear a Hindi greeting, then speak your question to get an AI response.

## Troubleshooting
- If WhatsApp shows: "You said: hi. Configure your WhatsApp Sandbox's Inbound URL..." → Your Sandbox "When a message comes in" URL is not set to your public URL. Fix it as above.
- If SMS/Voice still hit Twilio demo URLs → Update the number's webhooks as above and Save.
- Keep the LocalTunnel process running; the URL changes if restarted. Update Twilio webhooks when it changes.
- Backend logs each inbound event. Watch the terminal running `npm start` for details.
