import { initializeApp } from "firebase/app";
import { initializeFirestore } from "firebase/firestore";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getStorage } from "firebase/storage";

// For Firebase JS SDK v7.20.0 and later, measurementId is optional
const firebaseConfig = {
    apiKey: "AIzaSyBthH_hNLr1qrvHxdz9dQV2P1_p5DI3aDw",
    authDomain: "examfobiya-ae233.firebaseapp.com",
    projectId: "examfobiya-ae233",
    storageBucket: "examfobiya-ae233.firebasestorage.app",
    messagingSenderId: "475827037278",
    appId: "1:475827037278:web:2e570b931a4a0789ef40cf",
    measurementId: "G-872Q0Y2Z6E"
};


const app = initializeApp(firebaseConfig);
// Initialize Firestore with auto-detect long polling fallback for crawler environments & WebSocket restrictions
export const db = initializeFirestore(app, {
    experimentalAutoDetectLongPolling: true,
});
// Initialize Auth
export const auth = getAuth(app);
// Initialize Storage
export const storage = getStorage(app);
// Google Auth Provider — always show account chooser
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });
