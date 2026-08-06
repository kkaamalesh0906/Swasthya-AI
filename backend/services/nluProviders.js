const axios = require('axios');

// Optional: Dialogflow CX/ES integration (stub)
// To enable, set DIALOGFLOW_PROJECT_ID and GOOGLE_APPLICATION_CREDENTIALS and implement auth.
async function queryDialogflow(message, sessionId) {
  try {
    if (!process.env.DIALOGFLOW_PROJECT_ID) return null;
    // Placeholder: Implement Google auth and Dialogflow detectIntent here.
    return null;
  } catch (_) {
    return null;
  }
}

// Optional: Hugging Face Inference API for intent/entity (text-classification or token-classification)
async function queryHuggingFace(message) {
  try {
    const token = process.env.HUGGINGFACE_API_TOKEN;
    const model = process.env.HUGGINGFACE_MODEL; // e.g., 'facebook/bart-large-mnli' or a custom intent model
    if (!token || !model) return null;
    const r = await axios.post(
      `https://api-inference.huggingface.co/models/${model}`,
      { inputs: message },
      { headers: { Authorization: `Bearer ${token}` }, timeout: 7000 }
    );
    return r.data || null;
  } catch (_) {
    return null;
  }
}

module.exports = { queryDialogflow, queryHuggingFace };
// TensorFlow intent microservice (external)
async function queryIntentService(message) {
  try {
    const url = process.env.INTENT_SERVICE_URL;
    if (!url) return null;
    const r = await axios.post(`${url.replace(/\/$/, '')}/predict`, { text: message }, { timeout: 5000 });
    return r.data || null;
  } catch (_) {
    return null;
  }
}

// spaCy entities microservice (external)
async function querySpacyEntities(message) {
  try {
    const url = process.env.SPACY_SERVICE_URL;
    if (!url) return null;
    const r = await axios.post(`${url.replace(/\/$/, '')}/entities`, { text: message }, { timeout: 5000 });
    return r.data || null;
  } catch (_) {
    return null;
  }
}

module.exports = { queryDialogflow, queryHuggingFace, queryIntentService, querySpacyEntities };
