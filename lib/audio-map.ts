import bundled from '../data/yaldosry_map.json';
import { mediaUrl } from './recording';

export async function audioMap(): Promise<Record<string,string>> {
  if (!process.env.FIREBASE_PRIVATE_KEY) return bundled;
  try {
    const {adminDb} = await import('./firebaseAdmin');
    const snapshot = await adminDb.doc('recitations/yaldosry').get();
    const values = snapshot.data();
    if (values && Object.keys(bundled).every(key => mediaUrl(values[key]))) {
      return Object.fromEntries(Object.keys(bundled).map(key => [key, mediaUrl(values[key])!]));
    }
  } catch { /* Use the verified bundled index if Firestore is unavailable. */ }
  return bundled;
}
