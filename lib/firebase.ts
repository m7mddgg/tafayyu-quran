import { initializeApp, getApps, getApp } from "firebase/app";
import { getMessaging, getToken, onMessage, isSupported, type MessagePayload } from "firebase/messaging";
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

    if (Notification.permission === 'denied') return null;
    const messaging = getMessaging(app);
    const currentToken = await getToken(messaging, {
      vapidKey: process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || undefined,
    });
    if (currentToken) {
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

export function onMessageListener(receive: (message: MessagePayload) => void) {
  let active = true;
  let unsubscribe: (() => void) | undefined;
  isSupported().then(supported => {
    if (active && supported) unsubscribe = onMessage(getMessaging(app), receive);
  }).catch(error => console.warn('Messaging unavailable', error));
  return () => {
    active = false;
    unsubscribe?.();
  };
}

export default app;
