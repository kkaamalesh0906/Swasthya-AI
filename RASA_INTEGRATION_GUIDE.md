# 🔧 How to Integrate Rasa with Your Website

## Current Setup (Working):
```
Frontend → Backend → Gemini AI → Response
```

## With Rasa Integration:
```
Frontend → Backend → Rasa NLU → Custom Actions → Gemini AI → Response
```

## Steps to Integrate Rasa:

### 1. Start Rasa Server
```bash
cd rasa
pip install rasa==3.6.0
rasa train
rasa run --enable-api --cors "*" --port 5005
```

### 2. Modify Backend to Use Rasa
Update `backend/services/aiService.js`:

```javascript
async function getChatResponse(message, userId, language) {
  try {
    // Send to Rasa first for intent classification
    const rasaResponse = await axios.post('http://localhost:5005/webhooks/rest/webhook', {
      sender: userId,
      message: message
    });

    // If Rasa has a response, use it
    if (rasaResponse.data && rasaResponse.data.length > 0) {
      return { response: rasaResponse.data[0].text };
    }

    // Fallback to Gemini AI
    const geminiResponse = await getGeminiResponse(message, language);
    return { response: geminiResponse };

  } catch (error) {
    console.error('Chat error:', error);
    return { response: 'I can help with health questions. Emergency: 108' };
  }
}
```

### 3. Benefits of Rasa Integration:
- ✅ **Intent Classification**: Recognizes specific health topics
- ✅ **Entity Extraction**: Pulls out symptoms, medicines, etc.
- ✅ **Multilingual**: Better Hindi/English support
- ✅ **Custom Actions**: Can call external APIs (CoWIN, weather, etc.)
- ✅ **Training Data**: Improves over time
- ✅ **Offline Mode**: Works without internet

### 4. Current Status:
- ❌ **Rasa NOT integrated** with website
- ✅ **Rasa folder ready** for integration
- ✅ **Training data exists** in `rasa/data/nlu.yml`
- ✅ **Can be activated** anytime

## Recommendation:
**Keep current setup** for now since it's working well. Add Rasa later if you need:
- Better intent recognition
- Offline capabilities  
- Custom health workflows
- Government API integration