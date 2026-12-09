/**
 * Firebase configuration
 *
 * Reads from environment variables. Set these in:
 * - .env.local (local dev, gitignored by Next.js)
 * - Vercel environment variables (production)
 *
 * Note: Next.js inlines NEXT_PUBLIC_* variables at build time,
 * so we access them directly rather than via dynamic lookup.
 */

import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getAuth, connectAuthEmulator, type Auth } from 'firebase/auth';

// Access env vars directly so Next.js can inline them at build time
const firebaseConfig = {
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

/**
 * Check if Firebase is configured with required env vars.
 * Uses the already-resolved config object (inlined at build time).
 */
function isFirebaseConfigured(): boolean {
  const { apiKey, authDomain, projectId, appId } = firebaseConfig;
  return Boolean(
    apiKey?.trim() &&
    authDomain?.trim() &&
    projectId?.trim() &&
    appId?.trim()
  );
}

const runtime = globalThis as typeof globalThis & { __fbAuthEmulatorConnected?: boolean };

export function initializeClientAuth(): { app: FirebaseApp | null; auth: Auth | null } {
  if (!isFirebaseConfigured()) return { app: null, auth: null };
  const app = getApps()[0] ?? initializeApp(firebaseConfig);
  const auth = typeof window === 'undefined' ? null : getAuth(app);
  if (auth && process.env.NEXT_PUBLIC_USE_FIREBASE_EMULATORS === 'true' && !runtime.__fbAuthEmulatorConnected) {
    connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    runtime.__fbAuthEmulatorConnected = true;
  }
  return { app, auth };
}

export { firebaseConfig, isFirebaseConfigured };
