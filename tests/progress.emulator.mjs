// Run with the Firestore emulator on loopback, port 8197, and firestore.rules.
import assert from 'node:assert/strict';
import {initializeApp, deleteApp} from 'firebase/app';
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs,
  getFirestore, setDoc, setLogLevel
} from 'firebase/firestore/lite';
import {snapshot, restore} from '../lib/progress.ts';

const projectId = 'demo-tafayyu';
const clients = [];
setLogLevel('silent');
function client(name, uid) {
  const app = initializeApp({projectId}, name);
  const db = getFirestore(app);
  connectFirestoreEmulator(db, '127.0.0.1', 8197, uid ? { mockUserToken: {sub: uid} } : {});
  clients.push(app);
  return db;
}
function storage(values = {}) {
  return {
    getItem: key => values[key] ?? null,
    setItem: (key, value) => {values[key] = value;},
    removeItem: key => {delete values[key];}
  };
}
const denied = operation => assert.rejects(operation, e => e.code === 'permission-denied');
const phone = client('phone', 'test-owner');
const desktop = client('desktop', 'test-owner');
const other = client('other', 'test-other');
const guest = client('guest');
const ref = db => doc(db, 'readingProgress', 'test-owner');
try {
  const original = storage({readPages:'[1,2]',hifzPages:'[604]',quran_saved_page:'379'});
  const data = snapshot(original);
  await setDoc(ref(phone), data);
  const received = await getDoc(ref(desktop));
  const target = storage();
  restore(target, received.data());
  assert.deepEqual(snapshot(target).progress, data.progress);
  target.setItem('readPages', '[1,2,379]');
  await setDoc(ref(desktop), snapshot(target));
  assert.equal((await getDoc(ref(phone))).data().progress.readPages, '[1,2,379]');
  console.log('PASS: save, second device restore, update, first device read');
  for (const db of [guest, other]) {
    await denied(getDoc(ref(db)));
    await denied(setDoc(ref(db),data));
  }
  await denied(getDocs(collection(phone, 'readingProgress')));
  await denied(deleteDoc(ref(phone)));
  await denied(setDoc(ref(phone),{...data,progress:{token:'dummy'}}));
  await denied(setDoc(ref(phone),{...data,format:'invalid'}));
  await denied(getDoc(doc(phone,'users','dummy')));
  await denied(setDoc(doc(phone,'users','dummy'),{token:'dummy'}));
  console.log('PASS: anonymous and cross-user access, list, delete, malformed backup and device token access denied');
} finally {
  await Promise.all(clients.map(app => deleteApp(app)));
}
