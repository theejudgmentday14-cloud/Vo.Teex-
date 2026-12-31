
// ==========================================
// Vo.Teex — Official Firebase Configuration
// Firebase Project: votex-t
// ==========================================

import {
  initializeApp,
  getApp,
  getApps
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";

import {
  getAuth
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";

import {
  getFirestore
} from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

// Official Vo.Teex Firebase settings
export const firebaseConfig = {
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

// Initialize Firebase services
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);

// Make Firebase available to existing Vo.Teex browser code
if (typeof window !== "undefined") {
  window.VoTeexFirebase = {
    firebaseApp,
    auth,
    db
  };
}

console.info(
  "Vo.Teex Firebase connected to project:",
  firebaseApp.options.projectId
);
