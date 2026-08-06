const TelegramBot = require('node-telegram-bot-api');
const axios = require('axios');
require('dotenv').config();

const bot = new TelegramBot(process.env.TELEGRAM_BOT_TOKEN, { polling: true });

console.log('🤖 Telegram bot started with polling...');

// Direct Gemini AI function using axios instead of fetch
async function getGeminiResponse(message, userId, userName = 'User', language = 'en') {
  const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
  
  // Create a unique timestamp and user context to prevent caching
  const timestamp = new Date().toISOString();
  const sessionId = `${userId}_${Date.now()}`;
  
  const prompt = `You are Dr. Swasthya, an expert AI health assistant for Indian users. Provide personalized, accurate medical guidance in a caring, professional manner.

Context:
- User: ${userName} (ID: ${userId})
- Session: ${sessionId}
- Time: ${timestamp}
- Language: ${language}

Guidelines:
1. Give specific, actionable health advice
2. Include emergency numbers for serious symptoms
3. Suggest when to see a doctor
4. Provide Indian context (medicines, foods, practices)
5. Be empathetic and reassuring
6. Vary your responses - never repeat exactly

User Question: "${message}"

Your Response:`;

  try {
    const response = await axios.post(
      `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${GEMINI_API_KEY}`,
      {
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { 
          temperature: 0.8, // Increased for more variety
          maxOutputTokens: 1024,
          topP: 0.9,
          topK: 40
        }
      },
      {
        headers: { 'Content-Type': 'application/json' }
      }
    );

    const data = response.data;
    if (data.candidates && data.candidates[0] && data.candidates[0].content) {
      return data.candidates[0].content.parts[0].text;
    }
    throw new Error('Invalid response from Gemini');
  } catch (error) {
    console.error('Gemini Error:', error.message);
    return `I apologize for the technical issue. For immediate help:\n🚨 Emergency: 108\n🏥 Medical Emergency: 102\n📞 Health Helpline: 104\n\nPlease try asking your question again.`;
  }
}

// Handle /start command
bot.onText(/\/start/, async (msg) => {
  const chatId = msg.chat.id;
  const firstName = msg.from.first_name || 'User';
  
  const welcomeMessage = `🩺 Namaste ${firstName}! Welcome to Dr. Swasthya AI!

I'm your personal health assistant, available 24/7 to help with:

🌟 **What I can help with:**
• Symptom analysis & health advice
• Medicine information & dosage
• Home remedies & prevention tips
• Emergency guidance
• Diet & lifestyle recommendations
• Mental health support

💬 **How to use:**
Just type your health question in plain language!

🚨 **Emergency Numbers:**
• Ambulance: 108
• Medical Emergency: 102
• Health Helpline: 104
• COVID Helpline: 1075

Ready to help! What's your health concern today?`;

  await bot.sendMessage(chatId, welcomeMessage);
});

// Handle all messages
bot.on('message', async (msg) => {
  // Skip if it's a /start command (already handled above)
  if (msg.text && msg.text.startsWith('/start')) {
    return;
  }
  
  const chatId = msg.chat.id;
  const userMessage = msg.text;
  const userId = msg.from.id;
  const userName = msg.from.first_name || 'User';
  
  // Skip non-text messages
  if (!userMessage) return;
  
  console.log(`📱 Message from ${userName} (${userId}): ${userMessage}`);
  
  try {
    // Send typing indicator
    await bot.sendChatAction(chatId, 'typing');
    
    // Get AI response with user context
    const aiResponse = await getGeminiResponse(userMessage, userId, userName);
    console.log(`🤖 Sending to ${userName}: ${aiResponse.substring(0, 100)}...`);
    
    // Send response back
    await bot.sendMessage(chatId, aiResponse);
    
  } catch (error) {
    console.error('Error:', error.message);
    await bot.sendMessage(chatId, `Sorry ${userName}, I encountered an issue. Please try again!\n\n🚨 For emergencies: Call 108`);
  }
});

console.log('✅ Bot is ready! Send a message to test.');