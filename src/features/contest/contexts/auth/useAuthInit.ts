/**
 * Auth initialization hook - handles Firebase auth state + profile hydration.
 *
 * Firebase Auth state comes from the SDK; the user's profile document is
 * fetched from the server via the API (never from Firestore directly).
 *
 * Also owns the session-cookie bridge: every ID token change (sign-in,
 * hourly refresh, sign-out) is mirrored to `POST /api/contest/auth/session`
 * so server-rendered pages (e.g. `/admin`) can authenticate the user via
 * the `__session` cookie.
 */

import { useEffect } from 'react';
import type { AuthAction } from './types';
import type { AuthProvider } from './provider';
import { createSession } from './storage';
import { contestApi } from '../../lib/api/contestApi';
import { syncSessionCookie } from './sessionSync';

interface UseAuthInitOptions {
  provider: AuthProvider;
  restoreContestProfile?: boolean;
  dispatch: React.Dispatch<AuthAction>;
}

async function restoreProfile(provider: AuthProvider) {
  const existing = await contestApi.getProfile();
  if (existing.success && existing.data) return existing.data;
  const created = await contestApi.registerProfile({
    displayName: provider.getCurrentDisplayName() ?? undefined,
    email: provider.getCurrentEmail() ?? undefined,
  });
  return created.success ? created.data : undefined;
}

export function useAuthInit({ provider, dispatch, restoreContestProfile = true }: UseAuthInitOptions) {
  useEffect(() => {
    const init = async () => {
      try {
        await provider.initialize();
        const uid = provider.getCurrentUid();

        if (!uid) {
          dispatch({ type: 'LOGOUT' });
          return;
        }

        // Contest pages also need the session cookie for server navigation.
        // Identity-only pages can rely on the token-change listener below.
        if (restoreContestProfile) {
          const initialToken = await provider.getIdToken();
          if (initialToken) void syncSessionCookie(initialToken);
        }

        let profile = restoreContestProfile ? await restoreProfile(provider) : undefined;

        const firebaseEmail = provider.getCurrentEmail() ?? undefined;
        if (profile && firebaseEmail) {
          profile = { ...profile, email: firebaseEmail };
        }

        // Anonymous Firebase users rehydrate as GUESTS — dispatching
        // AUTHENTICATED here made a reload silently flip guests to "Synced"
        // and hid the account-upgrade path.
        const isGuest = provider.isAnonymous();
        const session = createSession({
          firebaseUid: uid,
          profile: profile ?? {
            displayName: 'Contest User',
            email: firebaseEmail,
            role: 'voter',
          },
          status: isGuest ? 'guest' : 'authenticated',
        });
        dispatch(isGuest ? { type: 'GUEST', session } : { type: 'AUTHENTICATED', session });
      } catch (err) {
        console.error('[Auth] Init failed:', err);
        dispatch({ type: 'ERROR', message: 'Failed to initialize authentication' });
      }
    };

    init();
  }, [provider, dispatch, restoreContestProfile]);

  // Refresh the session cookie whenever the Firebase SDK rotates the ID token
  // (hourly, or after a fresh sign-in). This keeps `__session` aligned with
  // current custom claims — e.g., after a role promotion the next refresh
  // picks up the new role without requiring a logout/login cycle.
  useEffect(() => {
    const unsubscribe = provider.onIdTokenChanged(({ idToken }) => {
      if (idToken) {
        void syncSessionCookie(idToken);
      }
    });
    return unsubscribe;
  }, [provider]);
}
