# 🩺 AI-Driven Public Health Chatbot

**Smart India Hackathon 2025 Project**

An intelligent multilingual health assistant designed for rural healthcare accessibility across India.

## 🌟 Features

- 🤖 **AI-Powered Health Assistant** - Google Gemini integration
- 🌐 **10+ Indian Languages** - Hindi, English, Telugu, Tamil, Bengali, etc.
- 📱 **Multi-Channel Access** - WhatsApp, SMS, Voice, Web Dashboard
- 🧠 **Memory & Context** - Remembers previous health conversations
- 🚨 **Emergency Integration** - Direct access to 108, 1075 helplines
- 🎯 **Interactive Health Quiz** - Gamified health assessments
- 👑 **Admin Portal** - Complete system management
- 🔒 **Privacy Focused** - Secure and confidential health data

## 🚀 Live Demo

- **Web App:** [Your Deployed URL]
- **Telegram Bot:** 

## 🛠️ Tech Stack

- **Frontend:** React.js + TailwindCSS
- **Backend:** Node.js + Express.js
- **AI Engine:** Google Gemini 1.5 Flash
- **Database:** PostgreSQL
- **Messaging:** Telegram Bot API
- **Translation:** Bhashini API
- **Hosting:** Render.com (Free Tier)

## 📱 Quick Start

### Prerequisites
- Node.js 18+
- npm or yarn
- Git

### Installation

1. **Clone the repository**
```bash
git clone https://github.com/YOUR_USERNAME/.git
cd 
```

2. **Install Backend Dependencies**
```bash
cd backend
npm install
```

3. **Install Frontend Dependencies**
```bash
cd ../frontend
npm install
```

4. **Environment Setup**
```bash
# Create .env file in backend folder
GEMINI_API_KEY=your_gemini_api_key
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
```

5. **Start the Application**
```bash
# Terminal 1: Start Backend
cd backend
npm start

# Terminal 2: Start Frontend
cd frontend
npm start

# Terminal 3: Start Telegram Bot
cd backend
node telegram-bot.js
```

## 🎯 Usage

### Web Interface
1. Visit `http://localhost:3000`
2. Register/Login with demo credentials
3. Start chatting with Dr. Swasthya AI

### Telegram Bot
1. Search ` on Telegram
2. Send `/start` to begin
3. Ask health questions in any Indian language

## 🏥 Health Features

- **Symptom Analysis** - AI-powered symptom checking
- **Medication Guidance** - Safe medication recommendations
- **Disease Prevention** - Preventive healthcare tips
- **Vaccination Updates** - Real-time vaccination alerts
- **Emergency Support** - Quick access to emergency services

## 🌍 Impact

- **Target:** 700M+ rural Indians
- **Languages:** 10+ Indian languages
- **Accessibility:** Works on basic phones via SMS
- **Cost:** Completely free for end users
- **Availability:** 24/7 health assistance

## 👥 Team

- **Team Name:** [Your Team Name]
- **Members:** [Team Member Names]
- **Institution:** [Your College/Institution]

## 🏆 SIH 2025

This project addresses the challenge of healthcare accessibility in rural India through AI-driven multilingual health assistance.


## 🤝 Contributing

1. Fork the repository
2. Create feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit changes (`git commit -m 'Add AmazingFeature'`)
4. Push to branch (`git push origin feature/AmazingFeature`)
5. Open Pull Request

## 📞 Support

- **Emergency:** 108
- **COVID Helpline:** 1075


---

Made with ❤️ for Smart India Hackathon 2025

## 📚 API Reference (selected)

### GET /api/chat/history

- Description: Returns recent chat history for a specific user.
- Query params:
	- `userId` (required): ID of the user whose history to fetch
	- `_` (optional): cache-busting timestamp
- Response: Array of items in chronological order (oldest to newest)
	- Each item: `{ id?, user: string, ai: string, timestamp: ISO, timestampMs?: number }`
- Persistence behavior:
	- If `FIREBASE_DATABASE_URL` is set, history is stored and served from Firebase Realtime Database.
	- If not set, the server maintains an in-memory buffer per user (non-persistent, resets on restart).

### GET /api/chat/recent

- Description: Returns a cross-user list of recent chat snippets (admin/overview usage).
- Response: Array of up to 25 recent items possibly including `{ userId, user, ai, timestamp }`.

### GET /api/emergency

- Description: Provides emergency numbers and a hospitals map link, optionally based on lat/lon.
- Query params: `lat`, `lon` (optional)
- Response: `{ numbers: { ambulance, healthHelpline, womenHelpline }, hospitalsMap }`

## 🔐 Enable Chat Persistence (Firebase)

To persist chat history across restarts (used by `/api/chat/history`):

1. Create a Firebase project and Realtime Database
2. Generate a Service Account key (JSON)
3. Place the JSON at `backend/ai-chatbot-<...>.json` (the repo already includes a sample filename path)
4. Add to `backend/.env`:

```env
FIREBASE_DATABASE_URL=https://<your-project-id>.firebaseio.com
```

That’s it. When this variable is present, the server will automatically write and serve chat history from Firebase; otherwise it falls back to an in-memory buffer.