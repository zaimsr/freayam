/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { initializeApp, getApp, getApps } from "firebase/app";
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  User
} from "firebase/auth";
import { 
  getDatabase, 
  ref, 
  onValue, 
  set, 
  update,
  get
} from "firebase/database";

// Configuration taken directly from the user's ESP32 / ESP8266 sketch
const firebaseConfig = {
  apiKey: "AIzaSyB9ednmt9V6cimiOsaG6WZKYlw-Z3t9wRA",
  authDomain: "ayam19zym.firebaseapp.com",
  databaseURL: "https://ayam19zym-default-rtdb.firebaseio.com",
  projectId: "ayam19zym",
  storageBucket: "ayam19zym.appspot.com",
};

let app;
try {
  app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
} catch (error) {
  console.error("Firebase initialization failed:", error);
}

export const auth = app ? getAuth(app) : null;
export const database = app ? getDatabase(app) : null;
export { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  signInWithPopup, 
  GoogleAuthProvider, 
  signOut, 
  onAuthStateChanged,
  ref, 
  onValue, 
  set, 
  update,
  get
};
export type { User };
