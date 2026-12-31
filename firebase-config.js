
// Vo.Teex Firebase Configuration
// Official Firebase project: votex-t

import { initializeApp, getApp, getApps } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Original Vo.Teex Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyA6TvvR4-hUJk2cidO0c7LfHDF_QVS_BKM",
  authDomain: "votex-t.firebaseapp.com",
  projectId: "votex-t",
  storageBucket: "votex-t.firebasestorage.app",
  messagingSenderId: "1039468345419",
  appId: "1:1039468345419:web:e59ee7a8743f26f32235ce",
  measurementId: "G-QK43BE7B5D"
};

// Initialize Firebase only once
export const firebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

// Firebase services
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);

// Global access for existing Vo.Teex preview code
window.VoTeexFirebase = {
  firebaseApp,
  auth,
  db
};

console.info("Vo.Teex Firebase initialized:", firebaseApp.options.projectId);

