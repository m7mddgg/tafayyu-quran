import { initializeApp, getApps, getApp } from "firebase/app";
import { getMessaging, getToken, onMessage, isSupported } from "firebase/messaging";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCUx8b46JnQjAcipFdWkfMCYb3LRcULzMw",
  authDomain: "tafayyu.firebaseapp.com",
  projectId: "tafayyu",
  storageBucket: "tafayyu.firebasestorage.app",
  messagingSenderId: "196867993708",
  appId: "1:196867993708:web:abac754dd25886d2b3e849",
  measurementId: "G-L8G4L3NESX"
};

// Initialize Firebase
const app = !getApps().length ? initializeApp(firebaseConfig) : getApp();
export const db = getFirestore(app);

export const requestForToken = async () => {
  try {
    const supported = await isSupported();
    if (!supported) {
      console.log('Firebase Messaging is not supported in this browser.');
      return null;
    }

    const messaging = getMessaging(app);
    // VAPID key is usually required for production. Without it, FCM might try to use the default sender ID.
    // If it fails, the user needs to provide a vapidKey from Firebase Console -> Project Settings -> Cloud Messaging -> Web configuration.
    const currentToken = await getToken(messaging);
    
    if (currentToken) {
      console.log('FCM Token:', currentToken);
      return currentToken;
    } else {
      console.log('No registration token available. Request permission to generate one.');
      return null;
    }
  } catch (err) {
    console.error('An error occurred while retrieving token. ', err);
    return null;
  }
};

export const onMessageListener = () =>
  new Promise((resolve) => {
    isSupported().then((supported) => {
      if (supported) {
        const messaging = getMessaging(app);
        onMessage(messaging, (payload) => {
          console.log("Foreground message received:", payload);
          resolve(payload);
        });
      }
    });
  });

export default app;
