import { initializeApp, getApps, getApp } from 'firebase/app';
import { initializeFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyCZPFcSzhh_3qz5purddApI3KV6HTn6E9M",
  authDomain: "gen-lang-client-0620905669.firebaseapp.com",
  projectId: "gen-lang-client-0620905669",
  storageBucket: "gen-lang-client-0620905669.firebasestorage.app",
  messagingSenderId: "173969977009",
  appId: "1:173969977009:web:650cb1c595601ea302bc90"
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize Firestore with specific database ID if provided
const db = initializeFirestore(app, {}, "ai-studio-dc0a5ff3-2d4b-47fb-85be-c5878c6c0ff0");

export { app, db };
