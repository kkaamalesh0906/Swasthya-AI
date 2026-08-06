# Swasthya AI – Multilingual AI Chatbot for Preventive Healthcare

## Proposed Solution (Executive Summary)
Swasthya AI is an AI-powered multilingual chatbot accessible via WhatsApp, SMS, Voice, Telegram, and Web. It provides disease awareness, preventive tips, vaccination reminders, and real-time outbreak alerts in regional languages. Built with Node.js/Express backend, React frontend, and integrations with Twilio (SMS/Voice/WA), Google TTS, Firebase, and optional Rasa for NLU.

## Key Capabilities
- Multilingual (English, Hindi, Odia, and more)
- Multi-channel: WhatsApp, SMS, Voice (IVR), Telegram, Web
- AI symptom guidance; nearest facility info
- Reliable sources: MoHFW, ICMR, WHO data; Odisha state data
- Personalized reminders via Firebase; Twilio programmable messaging
- Government dashboard to track queries, outbreaks, vaccination awareness
- NLP via Rasa/Dialogflow/HF; Gemini fallback; Google TTS

## Architecture & Technical Approach
1. Channels in → Twilio (SMS/WhatsApp/Voice), Telegram, Web UI
2. NLP → Rasa primary, fallback to Gemini
3. Knowledge base → MoHFW, ICMR, WHO APIs + Odisha data; Firebase for reminders and chat history
4. Response generation → localized text/voice; Google TTS for IVR
5. Outbound → Twilio API (SMS/WA), IVR TwiML; Email via SMTP
6. Analytics/Dashboard → React Admin view; metrics endpoint; Firebase persistence

## Steps to Train & Configure Channels (Twilio)
- WhatsApp (Sandbox): Join sandbox from your device by sending the join code to `+14155238886`. Set Sandbox "When a message comes in" to `https://<PUBLIC_URL>/api/sms/webhook`.
- SMS (Number `+19786222408`): Set "A MESSAGE COMES IN" to `https://<PUBLIC_URL>/api/sms/webhook`.
- Voice (Number `+19786222408`): Set "A CALL COMES IN" (HTTP POST) to `https://<PUBLIC_URL>/api/voice/webhook`.

## Feasibility & Benefits
- Inclusive access for rural/low-literacy users via SMS/IVR
- Verified information reduces misinformation
- Real-time outbreak alerts from government sources
- Low cost, scalable cloud-native approach

## Risks & Mitigations
- Language dialects → Indic NLP + fine-tuning; human-in-loop for FAQs
- Data privacy → encrypted transport; minimal data retention; consent gates
- Connectivity gaps → SMS/IVR fallbacks; offline guidance where possible

## Research & References
- MoHFW, ICMR, CoWIN, WHO portals
- Rasa Open Source, Twilio WhatsApp/SMS, Google TTS
- Papers: PubMed, WHO Digital Health Strategy, NIH resources

## Demo Checklist
- Backend health OK, tunnel active
- Twilio webhooks configured
- Live tests for WA/SMS/Voice pass
- SMTP send/inbound verified
- Frontend shows contact channels including Telegram
