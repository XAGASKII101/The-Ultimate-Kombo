import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

export const firebaseConfig = {
  apiKey: "AIzaSyBEqsZKxlZ63tueidnJxdO4us_2e8TpoXI",
  authDomain: "theultimatekombo.firebaseapp.com",
  projectId: "theultimatekombo",
  storageBucket: "theultimatekombo.firebasestorage.app",
  messagingSenderId: "306751300812",
  appId: "1:306751300812:web:37ce10eac68397a3de0e69",
};

export const firebaseApp = getApps().length
  ? getApp()
  : initializeApp(firebaseConfig);

export const firebaseAuth = getAuth(firebaseApp);
export const googleProvider = new GoogleAuthProvider();
export const firestoreDb = getFirestore(firebaseApp);
