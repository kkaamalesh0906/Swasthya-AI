import { initializeApp } from 'firebase/app';
import { GoogleAuthProvider, getAuth } from 'firebase/auth';

const firebaseAuthConfig = {
  apiKey: process.env.REACT_APP_FIREBASE_API_KEY,
  authDomain: process.env.REACT_APP_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.REACT_APP_FIREBASE_PROJECT_ID,
  appId: process.env.REACT_APP_FIREBASE_APP_ID,
};

const firebaseOptionalConfig = {};

if (process.env.REACT_APP_FIREBASE_STORAGE_BUCKET) {
  firebaseOptionalConfig.storageBucket = process.env.REACT_APP_FIREBASE_STORAGE_BUCKET;
}

if (process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID) {
  firebaseOptionalConfig.messagingSenderId = process.env.REACT_APP_FIREBASE_MESSAGING_SENDER_ID;
}

const firebaseConfig = {
  ...firebaseAuthConfig,
  ...firebaseOptionalConfig,
};

const hasFirebaseConfig = Object.values(firebaseAuthConfig).every(Boolean);

let app = null;
let auth = null;
let googleProvider = null;

if (hasFirebaseConfig) {
  app = initializeApp(firebaseConfig);
  auth = getAuth(app);
  googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });
}

export { auth, googleProvider, hasFirebaseConfig };