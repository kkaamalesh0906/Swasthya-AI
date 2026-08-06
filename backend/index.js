// backend/index.js
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const axios = require('axios');
const { NlpManager } = require('node-nlp');
const multer = require('multer');

const app = express();
app.use(cors());
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: false }));

// File upload configuration
const upload = multer({ dest: 'uploads/' });

const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

// Enhanced bot store with more features
const bots = {}; // { id: { id, name, description, category, languages, manager, intents: [], analytics: {} } }
const conversations = {}; // Store conversation history

// Utility to clear old messages and update year
function clearOldConversations() {
  for (const key in conversations) {
    conversations[key] = conversations[key].filter(msg => {
      // Remove messages before 2025
      const year = new Date(msg.timestamp).getFullYear();
      return year >= 2025;
    });
    // Update any 2024 year to 2025 in timestamp
    conversations[key] = conversations[key].map(msg => {
      if (msg.timestamp && msg.timestamp.includes('2024')) {
        msg.timestamp = msg.timestamp.replace('2024', '2025');
      }
      return msg;
    });
  }
}

// Call this utility on server start
clearOldConversations();
const healthData = {}; // Store health-related data and templates

// Load existing bots on startup
function loadExistingBots() {
  try {
    const files = fs.readdirSync(DATA_DIR).filter(f => f.endsWith('.meta.json'));
    files.forEach(file => {
      const data = JSON.parse(fs.readFileSync(path.join(DATA_DIR, file), 'utf8'));
      const manager = new NlpManager({ languages: data.languages || ['en'], forceNER: true });
      const bot = {
        ...data,
        manager,
        analytics: data.analytics || { totalMessages: 0, successfulResponses: 0 }
      };
      
      // Restore intents
      if (data.intents) {
        data.intents.forEach(({ intent, examples, answers, language }) => {
          examples.forEach(example => manager.addDocument(language || 'en', example, intent));
          answers.forEach(ans => manager.addAnswer(language || 'en', intent, ans));
        });
      }
      
      bots[data.id] = bot;
    });
    console.log(`Loaded ${Object.keys(bots).length} existing bots`);
  } catch (error) {
    console.error('Error loading existing bots:', error);
  }
}

// Helper functions
function saveBotMeta(bot) {
  const metaData = {
    id: bot.id,
    name: bot.name,
    description: bot.description,
    category: bot.category,
    languages: bot.languages,
    intents: bot.intents,
    analytics: bot.analytics,
    createdAt: bot.createdAt,
    updatedAt: new Date().toISOString()
  };
  fs.writeFileSync(path.join(DATA_DIR, `${bot.id}.meta.json`), JSON.stringify(metaData, null, 2));
}

function escapeXml(unsafe) {
  if (!unsafe) return '';
  return unsafe.replace(/[<>&'"]/g, function (c) {
    switch (c) {
      case '<': return '&lt;';
      case '>': return '&gt;';
      case '&': return '&amp;';
      case '\'': return '&apos;';
      case '"': return '&quot;';
    }
  });
}

function logConversation(botId, from, message, response) {
  const key = `${botId}_${from}`;
  if (!conversations[key]) {
    conversations[key] = [];
  }
  conversations[key].push({
    timestamp: new Date().toISOString(),
    userMessage: message,
    botResponse: response,
    platform: from.includes('whatsapp') ? 'whatsapp' : from.includes('+') ? 'sms' : 'telegram'
  });
  
  // Keep only last 100 messages per conversation
  if (conversations[key].length > 100) {
    conversations[key] = conversations[key].slice(-100);
  }
}

/* =========================
   Health Data Templates
   ========================= */

const healthTemplates = {
  'symptom.fever': {
    name: 'Fever Management',
    examples: [
      'I have fever',
      'My temperature is high',
      'I feel hot',
      'Fever symptoms',
      'What to do for fever',
      'High temperature treatment'
    ],
    answers: [
      'For fever, rest and drink plenty of fluids. If temperature exceeds 102°F (38.9°C) or persists for more than 3 days, consult a doctor immediately.',
      'Take paracetamol as directed, stay hydrated, and monitor your temperature. Seek medical help if fever is very high or accompanied by severe symptoms.'
    ]
  },
  'vaccination.schedule': {
    name: 'Vaccination Information',
    examples: [
      'When should I get vaccinated?',
      'Vaccination schedule',
      'What vaccines do I need?',
      'COVID vaccine',
      'Child vaccination',
      'Immunization schedule'
    ],
    answers: [
      'Please consult your local health center for the latest vaccination schedule. Common vaccines include COVID-19, Hepatitis B, and seasonal flu vaccines.',
      'For children, follow the national immunization schedule. Adults should get annual flu shots and stay updated on COVID-19 boosters.'
    ]
  },
  'prevention.hygiene': {
    name: 'Disease Prevention',
    examples: [
      'How to prevent diseases?',
      'Hygiene tips',
      'Disease prevention',
      'Stay healthy',
      'Avoid infection',
      'Health precautions'
    ],
    answers: [
      'Maintain good hygiene: wash hands frequently with soap, wear masks in crowded places, maintain social distance, and eat nutritious food.',
      'Practice regular handwashing, avoid touching your face, get adequate sleep, exercise regularly, and maintain a balanced diet to boost immunity.'
    ]
  },
  'emergency.symptoms': {
    name: 'Emergency Symptoms',
    examples: [
      'Emergency symptoms',
      'When to see doctor',
      'Serious symptoms',
      'Medical emergency',
      'Urgent care needed'
    ],
    answers: [
      'Seek immediate medical attention for: difficulty breathing, chest pain, severe headache, high fever (>103°F), persistent vomiting, or loss of consciousness.',
      'Call emergency services (108) for severe symptoms like heart attack signs, stroke symptoms, severe allergic reactions, or major injuries.'
    ]
  }
};

/* =========================
   API: Bot management
   ========================= */

// List bots with enhanced information
app.get('/api/bots', (req, res) => {
  const list = Object.values(bots).map(b => ({
    id: b.id,
    name: b.name,
    description: b.description,
    category: b.category,
    languages: b.languages,
    intentCount: b.intents.length,
    analytics: b.analytics,
    createdAt: b.createdAt
  }));
  res.json(list);
});

// Get specific bot details
app.get('/api/bots/:id', (req, res) => {
  const bot = bots[req.params.id];
  if (!bot) return res.status(404).json({ error: 'Bot not found' });
  
  res.json({
    id: bot.id,
    name: bot.name,
    description: bot.description,
    category: bot.category,
    languages: bot.languages,
    intents: bot.intents,
    analytics: bot.analytics,
    createdAt: bot.createdAt
  });
});

// Create bot with enhanced features
app.post('/api/bots', (req, res) => {
  const { name, description, languages, category } = req.body;
  const id = Date.now().toString();
  const langs = Array.isArray(languages) && languages.length ? languages : ['en'];
  const manager = new NlpManager({ languages: langs, forceNER: true });
  
  const bot = {
    id,
    name: name || `Healthcare Bot ${id}`,
    description: description || 'A healthcare chatbot',
    category: category || 'healthcare',
    languages: langs,
    manager,
    intents: [],
    analytics: { totalMessages: 0, successfulResponses: 0, accuracy: 0 },
    createdAt: new Date().toISOString()
  };
  
  bots[id] = bot;
  saveBotMeta(bot);
  res.json({
    id: bot.id,
    name: bot.name,
    description: bot.description,
    category: bot.category,
    languages: bot.languages
  });
});

// Delete bot
app.delete('/api/bots/:id', (req, res) => {
  const bot = bots[req.params.id];
  if (!bot) return res.status(404).json({ error: 'Bot not found' });
  
  // Delete bot file
  const metaFile = path.join(DATA_DIR, `${bot.id}.meta.json`);
  if (fs.existsSync(metaFile)) {
    fs.unlinkSync(metaFile);
  }
  
  delete bots[req.params.id];
  res.json({ ok: true });
});

// Get health templates
app.get('/api/health-templates', (req, res) => {
  res.json(healthTemplates);
});

// Add health template to bot
app.post('/api/bots/:id/add-template', (req, res) => {
  const bot = bots[req.params.id];
  if (!bot) return res.status(404).json({ error: 'Bot not found' });
  
  const { templateKey } = req.body;
  const template = healthTemplates[templateKey];
  if (!template) return res.status(404).json({ error: 'Template not found' });
  
  const language = bot.languages[0];
  
  // Add template to bot
  template.examples.forEach(example => {
    bot.manager.addDocument(language, example, templateKey);
  });
  template.answers.forEach(answer => {
    bot.manager.addAnswer(language, templateKey, answer);
  });
  
  bot.intents.push({
    intent: templateKey,
    examples: template.examples,
    answers: template.answers,
    language,
    isTemplate: true
  });
  
  saveBotMeta(bot);
  res.json({ ok: true, message: `Template "${template.name}" added successfully` });
});

// Add custom intent
app.post('/api/bots/:id/intents', (req, res) => {
  const bot = bots[req.params.id];
  if (!bot) return res.status(404).json({ error: 'Bot not found' });
  
  const { intent, examples = [], answers = [], lang } = req.body;
  const language = lang || bot.languages[0];

  if (!intent) return res.status(400).json({ error: 'Missing intent name' });
  if (examples.length === 0) return res.status(400).json({ error: 'At least one example is required' });
  if (answers.length === 0) return res.status(400).json({ error: 'At least one answer is required' });

  examples.forEach(example => bot.manager.addDocument(language, example, intent));
  answers.forEach(ans => bot.manager.addAnswer(language, intent, ans));
  
  bot.intents.push({ intent, examples, answers, language, isTemplate: false });
  saveBotMeta(bot);
  res.json({ ok: true });
});

// Train bot
app.post('/api/bots/:id/train', async (req, res) => {
  const bot = bots[req.params.id];
  if (!bot) return res.status(404).json({ error: 'Bot not found' });
  
  try {
    await bot.manager.train();
    bot.manager.save();
    res.json({ ok: true, message: 'Bot trained successfully' });
  } catch (e) {
    console.error('Train error', e);
    res.status(500).json({ error: e.message || 'Training failed' });
  }
});

// Process message (test)
app.post('/api/bots/:id/process', async (req, res) => {
  const bot = bots[req.params.id];
  if (!bot) return res.status(404).json({ error: 'Bot not found' });
  
  const { text, lang } = req.body;
  try {
    const language = lang || bot.languages[0];
    const response = await bot.manager.process(language, text);
    
    // Update analytics
    bot.analytics.totalMessages++;
    if (response.answer && response.score > 0.5) {
      bot.analytics.successfulResponses++;
    }
    bot.analytics.accuracy = (bot.analytics.successfulResponses / bot.analytics.totalMessages * 100).toFixed(2);
    
    saveBotMeta(bot);
    res.json(response);
  } catch (e) {
    console.error(e);
    res.status(500).json({ error: e.message || 'Processing failed' });
  }
});

// Get bot analytics
app.get('/api/bots/:id/analytics', (req, res) => {
  const bot = bots[req.params.id];
  if (!bot) return res.status(404).json({ error: 'Bot not found' });
  
  const conversationKey = Object.keys(conversations).filter(key => key.startsWith(bot.id));
  const totalConversations = conversationKey.length;
  const recentMessages = conversationKey.reduce((acc, key) => acc + conversations[key].length, 0);
  
  res.json({
    ...bot.analytics,
    totalConversations,
    recentMessages
  });
});

/* =========================
   Enhanced Messaging APIs
   ========================= */

// Twilio configuration
const twilio = require('twilio');
const twilioAccountSid = process.env.TWILIO_ACCOUNT_SID;
const twilioAuthToken = process.env.TWILIO_AUTH_TOKEN;
const twilioClient = twilio(twilioAccountSid || '', twilioAuthToken || '');

// Telegram Bot API
const TELEGRAM_TOKEN = process.env.TELEGRAM_TOKEN;

// Send SMS
app.post('/api/messaging/sms/send', async (req, res) => {
  const { to, message, botId } = req.body;
  
  if (!to || !message) {
    return res.status(400).json({ error: 'Phone number and message are required' });
  }
  
  try {
    const result = await twilioClient.messages.create({
      from: process.env.TWILIO_PHONE_NUMBER || '+19786222408',
      to: to,
      body: message
    });
    
    // Log the conversation if botId is provided
    if (botId && bots[botId]) {
      logConversation(botId, to, 'Outbound SMS', message);
    }
    
    res.json({
      success: true,
      messageId: result.sid,
      status: result.status,
      to: result.to,
      from: result.from
    });
  } catch (error) {
    console.error('SMS send error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Send WhatsApp message
app.post('/api/messaging/whatsapp/send', async (req, res) => {
  const { to, message, botId } = req.body;
  
  if (!to || !message) {
    return res.status(400).json({ error: 'Phone number and message are required' });
  }
  
  try {
    const result = await twilioClient.messages.create({
      from: 'whatsapp:+14155238886',
      to: `whatsapp:${to}`,
      body: message
    });
    
    // Log the conversation if botId is provided
    if (botId && bots[botId]) {
      logConversation(botId, `whatsapp:${to}`, 'Outbound WhatsApp', message);
    }
    
    res.json({
      success: true,
      messageId: result.sid,
      status: result.status,
      to: result.to,
      from: result.from
    });
  } catch (error) {
    console.error('WhatsApp send error:', error);
    res.status(500).json({ error: error.message });
  }
});

// Send Telegram message
app.post('/api/messaging/telegram/send', async (req, res) => {
  const { chatId, message, botId } = req.body;
  
  if (!chatId || !message) {
    return res.status(400).json({ error: 'Chat ID and message are required' });
  }
  
  if (!TELEGRAM_TOKEN) {
    return res.status(500).json({ error: 'Telegram bot token not configured' });
  }
  
  try {
    const response = await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
      chat_id: chatId,
      text: message,
      parse_mode: 'HTML'
    });
    
    // Log the conversation if botId is provided
    if (botId && bots[botId]) {
      logConversation(botId, `telegram:${chatId}`, 'Outbound Telegram', message);
    }
    
    res.json({
      success: true,
      messageId: response.data.result.message_id,
      chatId: response.data.result.chat.id
    });
  } catch (error) {
    console.error('Telegram send error:', error);
    res.status(500).json({ error: error.response?.data?.description || error.message });
  }
});

// Broadcast message to multiple channels
app.post('/api/messaging/broadcast', async (req, res) => {
  const { message, recipients, botId } = req.body;
  
  if (!message || !recipients || !Array.isArray(recipients)) {
    return res.status(400).json({ error: 'Message and recipients array are required' });
  }
  
  const results = [];
  
  for (const recipient of recipients) {
    try {
      let result;
      
      switch (recipient.type) {
        case 'sms':
          result = await twilioClient.messages.create({
            from: process.env.TWILIO_PHONE_NUMBER || '+19786222408',
            to: recipient.to,
            body: message
          });
          results.push({ type: 'sms', to: recipient.to, success: true, messageId: result.sid });
          break;
          
        case 'whatsapp':
          result = await twilioClient.messages.create({
            from: 'whatsapp:+14155238886',
            to: `whatsapp:${recipient.to}`,
            body: message
          });
          results.push({ type: 'whatsapp', to: recipient.to, success: true, messageId: result.sid });
          break;
          
        case 'telegram':
          if (TELEGRAM_TOKEN) {
            const response = await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
              chat_id: recipient.to,
              text: message
            });
            results.push({ type: 'telegram', to: recipient.to, success: true, messageId: response.data.result.message_id });
          } else {
            results.push({ type: 'telegram', to: recipient.to, success: false, error: 'Telegram token not configured' });
          }
          break;
          
        default:
          results.push({ type: recipient.type, to: recipient.to, success: false, error: 'Unsupported message type' });
      }
      
      // Log successful sends
      if (botId && bots[botId]) {
        logConversation(botId, `${recipient.type}:${recipient.to}`, 'Broadcast Message', message);
      }
      
    } catch (error) {
      results.push({ type: recipient.type, to: recipient.to, success: false, error: error.message });
    }
  }
  
  res.json({ results });
});

/* =========================
   Webhooks for incoming messages
   ========================= */

// Telegram webhook
app.post('/webhooks/telegram', async (req, res) => {
  try {
    const update = req.body;
const twilioClient = (twilioAccountSid && twilioAuthToken) ? twilio(twilioAccountSid, twilioAuthToken) : null;
    if (!msg) return res.sendStatus(200);

    const chatId = msg.chat.id;
    const text = msg.text || '';
    const from = `telegram:${chatId}`;

    // Find the most appropriate bot (for now, use the first available)
    const botIds = Object.keys(bots);
    if (!botIds.length) {
      if (TELEGRAM_TOKEN) {
    if (!twilioClient) {
      return res.status(503).json({ error: 'Twilio not configured' });
    }
        await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
          chat_id: chatId,
          text: 'No healthcare bot is currently configured. Please contact the administrator.'
        });
      }
      return res.sendStatus(200);
    }

    const bot = bots[botIds[0]]; // Use first bot for now
    const result = await bot.manager.process(bot.languages[0], text);
    const reply = result.answer || "Sorry, I couldn't understand that. Could you please rephrase your question?";

    // Update analytics
    bot.analytics.totalMessages++;
    if (result.answer && result.score > 0.5) {
      bot.analytics.successfulResponses++;
    }
    bot.analytics.accuracy = (bot.analytics.successfulResponses / bot.analytics.totalMessages * 100).toFixed(2);
    saveBotMeta(bot);

    // Log conversation
    logConversation(bot.id, from, text, reply);

    if (TELEGRAM_TOKEN) {
      await axios.post(`https://api.telegram.org/bot${TELEGRAM_TOKEN}/sendMessage`, {
        chat_id: chatId,
        text: reply
      });
    }
    
    res.sendStatus(200);
  } catch (err) {
    console.error('Telegram webhook error', err?.message || err);
    if (!twilioClient) {
      return res.status(503).json({ error: 'Twilio not configured' });
    }
    res.sendStatus(500);
  }
});

// Twilio webhook (SMS & WhatsApp)
app.post('/webhooks/twilio', async (req, res) => {
  try {
    const from = req.body.From || req.body.from;
    const body = req.body.Body || req.body.body || '';
    
    if (!body) {
      res.set('Content-Type', 'text/xml');
      return res.send('<Response></Response>');
    }

    const botIds = Object.keys(bots);
    if (!botIds.length) {
      res.set('Content-Type', 'text/xml');
      return res.send('<Response><Message>No healthcare bot is currently configured.</Message></Response>');
    }

    const bot = bots[botIds[0]]; // Use first bot for now
    const result = await bot.manager.process(bot.languages[0], body);
    const reply = result.answer || "Sorry, I couldn't understand that. Could you please rephrase your question?";

    // Update analytics
    bot.analytics.totalMessages++;
    if (result.answer && result.score > 0.5) {
      bot.analytics.successfulResponses++;
    }
    bot.analytics.accuracy = (bot.analytics.successfulResponses / bot.analytics.totalMessages * 100).toFixed(2);
    saveBotMeta(bot);

    // Log conversation
    logConversation(bot.id, from, body, reply);

    res.set('Content-Type', 'text/xml');
    const xml = `<Response><Message>${escapeXml(reply)}</Message></Response>`;
    res.send(xml);
  } catch (err) {
          if (!twilioClient) {
            results.push({ type: 'sms', to: recipient.to, success: false, error: 'Twilio not configured' });
            break;
          }
    console.error('Twilio webhook error', err?.message || err);
    res.set('Content-Type', 'text/xml');
    res.send('<Response></Response>');
  }
});

/* =========================
   Legacy endpoints (for backward compatibility)
   ========================= */
          if (!twilioClient) {
            results.push({ type: 'whatsapp', to: recipient.to, success: false, error: 'Twilio not configured' });
            break;
          }

app.post('/api/publish/sms', async (req, res) => {
  const { to, body } = req.body;
  try {
    const message = await twilioClient.messages.create({
      from: process.env.TWILIO_PHONE_NUMBER || '+19786222408',
      to,
      body
    });
    res.json(message);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post('/api/publish/whatsapp', async (req, res) => {
  const { to, body } = req.body;
  try {
    const message = await twilioClient.messages.create({
      from: 'whatsapp:+14155238886',
      to: `whatsapp:${to}`,
      body
    });
    res.json(message);
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

/* =========================
   Conversation Management
   ========================= */

// Get conversation history
app.get('/api/conversations/:botId', (req, res) => {
  const { botId } = req.params;
  const { from } = req.query;
  
  if (from) {
    const key = `${botId}_${from}`;
    res.json(conversations[key] || []);
  } else {
    // Return all conversations for this bot
    const botConversations = {};
    Object.keys(conversations).forEach(key => {
      if (key.startsWith(`${botId}_`)) {
        const fromId = key.replace(`${botId}_`, '');
        botConversations[fromId] = conversations[key];
      }
    });
    res.json(botConversations);
  }
});

/* =========================
   Health Data Integration
   ========================= */

// Get health alerts/data
app.get('/api/health-data', (req, res) => {
  // This would integrate with government health databases
  // For now, return mock data
  res.json({
    alerts: [
      {
        id: 1,
        type: 'outbreak',
        title: 'Dengue Alert in Bhubaneswar',
        description: 'Increased cases of dengue reported. Take preventive measures.',
        severity: 'high',
        date: new Date().toISOString()
      }
    ],
    statistics: {
      totalQueries: Object.values(bots).reduce((sum, bot) => sum + bot.analytics.totalMessages, 0),
      averageAccuracy: Object.values(bots).reduce((sum, bot) => sum + parseFloat(bot.analytics.accuracy || 0), 0) / Object.keys(bots).length || 0
    }
  });
});

/* =========================
   File Upload for Training Data
   ========================= */

app.post('/api/bots/:id/upload-training-data', upload.single('file'), (req, res) => {
  const bot = bots[req.params.id];
  if (!bot) return res.status(404).json({ error: 'Bot not found' });
  
  if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
  
  try {
    const fileContent = fs.readFileSync(req.file.path, 'utf8');
    const trainingData = JSON.parse(fileContent);
    
    // Process training data
    trainingData.forEach(item => {
      if (item.intent && item.examples && item.answers) {
        const language = bot.languages[0];
        item.examples.forEach(example => {
          bot.manager.addDocument(language, example, item.intent);
        });
        item.answers.forEach(answer => {
          bot.manager.addAnswer(language, item.intent, answer);
        });
        bot.intents.push({
          intent: item.intent,
          examples: item.examples,
          answers: item.answers,
          language
        });
      }
    });
    
    saveBotMeta(bot);
    
    // Clean up uploaded file
    fs.unlinkSync(req.file.path);
    
    res.json({ ok: true, message: `Added ${trainingData.length} training items` });
  } catch (error) {
    console.error('File upload error:', error);
    res.status(500).json({ error: 'Failed to process training data file' });
  }
});

/* =========================
   Initialize and Start Server
   ========================= */

// Load existing bots on startup
loadExistingBots();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`🏥 AI Health Chatbot Platform Backend running on http://localhost:${PORT}`);
  console.log(`📊 Loaded ${Object.keys(bots).length} bots`);
  console.log(`🔧 Environment: ${process.env.NODE_ENV || 'development'}`);
});
