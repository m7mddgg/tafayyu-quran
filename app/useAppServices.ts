import { useEffect, useEffectEvent, useState } from 'react';
import { requestForToken, onMessageListener, db } from '../lib/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

export function useClientInit(init: () => void) {
  const run = useEffectEvent(init);
  useEffect(() => {
    const task = window.setTimeout(() => run(), 0);
    return () => window.clearTimeout(task);
  }, []);
}

export function useAppServices() {
  // PWA Update State
  const [showUpdateBanner, setShowUpdateBanner] = useState(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);

  // Register explicitly so blocked registrations never interrupt reading.
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    const controller = new AbortController();
    const { signal } = controller;
    const sw = navigator.serviceWorker;
    const hadController = Boolean(sw.controller);
    const offer = (worker: ServiceWorker) => {
      setWaitingWorker(worker);
      setShowUpdateBanner(true);
    };
    sw.register('/sw.js').then(reg => {
      if (!reg || signal.aborted) return;
      if (reg.waiting) offer(reg.waiting);
      const watch = () => {
        const worker = reg.installing;
        if (!worker) return;
        worker.addEventListener('statechange', () => {
          if (worker.state === 'installed' && sw.controller) offer(worker);
        }, { signal });
      };
      watch();
      reg.addEventListener('updatefound', watch, { signal });
      if (hadController) {
        sw.addEventListener('controllerchange', () => window.location.reload(), {once: true, signal});
      }
    }).catch(error => console.warn('Offline mode unavailable', error));
    return () => controller.abort();
  }, []);

  const handleUpdateApp = () => {
    if (waitingWorker) {
      waitingWorker.postMessage({ type: 'SKIP_WAITING' });
    }
    setShowUpdateBanner(false);
  };

  // --------------------------------------------------------
  // Firebase Push Notifications (Client-side Receiver)
  // --------------------------------------------------------
  useEffect(() => {
    // Request permission and get token
    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      let active = true;
      requestForToken().then(async (token) => {
        if (active && token) {
          // Save token and last active timestamp to Firestore
          try {
            const userRef = doc(db, 'users', token);
            await setDoc(userRef, {
              token: token,
              lastActive: serverTimestamp(),
            }, { merge: true });
            console.log("FCM Token saved to Firestore");
          } catch (e) {
            console.error("Error saving token to Firestore", e);
          }
        }
      });

      const unsubscribe = onMessageListener(payload => {
        if (active && Notification.permission === 'granted') {
          const title = payload.notification?.title || 'تفيُّؤ';
          const options = {
            body: payload.notification?.body || 'لديك إشعار جديد.',
            icon: '/icon.png',
            dir: 'rtl' as const
          };
          try {
            new Notification(title, options);
          } catch {
            void navigator.serviceWorker.ready.then(reg => reg.showNotification(title, options));
          }
        }
      });
      return () => {
        active = false;
        unsubscribe();
      };
    }
  }, []);

  return {showUpdateBanner, setShowUpdateBanner, handleUpdateApp};
}
