importScripts('https://www.gstatic.com/firebasejs/10.9.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.9.0/firebase-messaging-compat.js');

const firebaseConfig = {
  apiKey: "AIzaSyCUx8b46JnQjAcipFdWkfMCYb3LRcULzMw",
  authDomain: "tafayyu.firebaseapp.com",
  projectId: "tafayyu",
  storageBucket: "tafayyu.firebasestorage.app",
  messagingSenderId: "196867993708",
  appId: "1:196867993708:web:abac754dd25886d2b3e849",
  measurementId: "G-L8G4L3NESX"
};

firebase.initializeApp(firebaseConfig);

const messaging = firebase.messaging();

messaging.onBackgroundMessage((payload) => {
  // FCM displays notification payloads automatically while the app is hidden.
  if (payload.notification) return;
  const notificationTitle = payload.data?.title || 'تفيُّؤ';
  const notificationOptions = {
    body: payload.data?.body || 'لديك إشعار جديد.',
    icon: '/icon.png',
    badge: '/icon.png',
    dir: 'rtl'
  };
  return self.registration.showNotification(notificationTitle, notificationOptions);
});
