// Firebase Admin SDK setup for backend
const admin = require('firebase-admin');
const fs = require('fs');
const path = require('path');

function loadServiceAccount() {
  const credentialPath = process.env.GOOGLE_APPLICATION_CREDENTIALS;
  if (credentialPath && fs.existsSync(credentialPath)) {
    return require(credentialPath);
  }

  const localPath = path.join(__dirname, '..', 'ai-chatbot-78732-firebase-adminsdk-fbsvc-48569b997a.json');
  if (fs.existsSync(localPath)) {
    return require(localPath);
  }

  return null;
}

const serviceAccount = loadServiceAccount();

if (serviceAccount) {
  if (!admin.apps.length) {
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      databaseURL: process.env.FIREBASE_DATABASE_URL || 'https://your-project-id.firebaseio.com'
    });
  }
} else {
  console.warn('Firebase service account not configured. Chat history and reminders will be disabled until GOOGLE_APPLICATION_CREDENTIALS or the local service account file is available.');
}

const db = serviceAccount ? admin.database() : null;

module.exports = db;
