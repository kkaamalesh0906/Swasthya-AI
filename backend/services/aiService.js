const axios = require('axios');
const { queryDialogflow, queryHuggingFace } = require('./nluProviders');

const API_BASE = process.env.API_BASE || `http://localhost:${process.env.PORT || 5000}`;

// Rasa NLU integration
const RASA_URL = process.env.RASA_URL || 'http://localhost:5005';

// Return only the Rasa text (or null) without any fallback
async function getRasaResponse(message, userId) {
  try {
    const rasaRes = await axios.post(`${RASA_URL}/webhooks/rest/webhook`, {
      sender: userId,
      message
    }, { timeout: 4000 });
    const text = Array.isArray(rasaRes.data) && rasaRes.data[0]?.text ? rasaRes.data[0].text : null;
    return text;
  } catch (e) {
    return null;
  }
}

// Convenience: Try NLU providers in order, default: Rasa -> Dialogflow -> HuggingFace -> Gemini (chat)
async function getChatResponse(message, userId, language) {
  try {
    const order = (process.env.NLU_ORDER || 'rasa,dialogflow,hf,gemini').split(',').map(s => s.trim());
    for (const prov of order) {
      if (prov === 'rasa') {
        const rasaText = await getRasaResponse(message, userId);
        if (rasaText) return { response: rasaText, confidence: 0.95, source: 'Rasa NLU' };
      } else if (prov === 'dialogflow') {
        const df = await queryDialogflow(message, userId);
        if (df && typeof df === 'string') return { response: df, confidence: 0.8, source: 'Dialogflow' };
      } else if (prov === 'hf' || prov === 'huggingface') {
        const hf = await queryHuggingFace(message);
        if (hf) {
          // Best-effort extraction of a label/text from HF response
          if (Array.isArray(hf) && hf[0]?.label) {
            return { response: `Detected intent: ${hf[0].label}`, confidence: hf[0].score || 0.6, source: 'HuggingFace' };
          }
          if (hf?.generated_text) {
            return { response: hf.generated_text, confidence: 0.6, source: 'HuggingFace' };
          }
        }
      } else if (prov === 'gemini') {
        break; // handled below as final fallback chat endpoint
      }
    }
    // Fallback to the chat endpoint which will handle Gemini, history, etc.
    const response = await axios.post(`${API_BASE}/api/chat`, { message, userId, language }, { timeout: 15000 });
    return response.data;
  } catch (error) {
    return { response: 'स्वास्थ्य सहायता: 104 | आपातकाल: 108', confidence: 0.5 };
  }
}

module.exports = { getChatResponse, getRasaResponse };
