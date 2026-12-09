import { connectFirestoreEmulator, getFirestore } from 'firebase/firestore';
import { initializeClientAuth } from './clientAuth';

export { firebaseConfig, isFirebaseConfigured } from './clientAuth';
export type { FirebaseApp } from 'firebase/app';
export type { Auth } from 'firebase/auth';
export type { Firestore } from 'firebase/firestore';

const runtime = globalThis as typeof globalThis & { __fbFirestoreEmulatorConnected?: boolean };

export function initializeFirebase() {
  const { app, auth } = initializeClientAuth();
  const db = app ? getFirestore(app) : null;
  if (db && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === 'true' && !runtime.__fbFirestoreEmulatorConnected) {
    connectFirestoreEmulator(db, '127.0.0.1', 8080);
    runtime.__fbFirestoreEmulatorConnected = true;
  }
  return { app, auth, db };
}
