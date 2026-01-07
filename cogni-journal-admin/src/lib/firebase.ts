import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

// Using the same Firebase config as the main app
const firebaseConfig = {
    apiKey: "AIzaSyCEai3Eu4ZxHb09qhffctxp1sKrhHO14hc",
    authDomain: "cognijournal-e019a.firebaseapp.com",
    projectId: "cognijournal-e019a",
    storageBucket: "cognijournal-e019a.firebasestorage.app",
    messagingSenderId: "775074620662",
    appId: "1:775074620662:web:626bf30dc34a7ef86fb8d7",
    measurementId: "G-ZLK716HPSV"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
const auth = getAuth(app);
const db = getFirestore(app);

export { app, auth, db };
