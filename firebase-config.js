// Vo.Teex Firebase web configuration.
// Firebase web API keys identify this web app; secure data with Firebase Security Rules.
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { getFirestore } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";

export const firebaseConfig = {
  apiKey: "AIzaSyC-2K5MK2mLejUtLvSAH3QOoj6_Op3ML5U",
  authDomain: "voteex-official-2026.firebaseapp.com",
  projectId: "voteex-official-2026",
  storageBucket: "voteex-official-2026.firebasestorage.app",
  messagingSenderId: "1015136117898",
  appId: "1:1015136117898:web:575cc92b5381ddf82a7973",
  measurementId: "G-DDXGHEWDSC"
};

export const firebaseApp = initializeApp(firebaseConfig);
export const auth = getAuth(firebaseApp);
export const db = getFirestore(firebaseApp);

// Exposed for the current preview while remaining easy to import in future modules.
window.VoTeexFirebase = { firebaseApp, auth, db };
console.info("Vo.Teex Firebase SDK initialized.");
