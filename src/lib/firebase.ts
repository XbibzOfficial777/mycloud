import { initializeApp, getApps, getApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { getDatabase } from 'firebase/database';
import { getStorage } from 'firebase/storage';

const firebaseConfig = {
  apiKey: "AIzaSyAk-0bfLE8m00HMHGR4HFctW58KRWi_Psw",
  authDomain: "xbibz-tools.firebaseapp.com",
  databaseURL: "https://xbibz-tools-default-rtdb.asia-southeast1.firebasedatabase.app",
  projectId: "xbibz-tools",
  storageBucket: "xbibz-tools.appspot.com",
  messagingSenderId: "728866559765",
  appId: "1:728866559765:web:c44d19112638a86a377b1c"
};

// Initialize Firebase - works on both client and server
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Initialize services
export const auth = getAuth(app);
export const database = getDatabase(app);
export const storage = getStorage(app);

// Google Auth Provider
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

// Export the app instance
export default app;

// Constants
export const CHUNK_SIZE = 1024 * 1024; // 1MB chunk size
export const MAX_FILE_SIZE = 50 * 1024 * 1024; // 50MB max file size
