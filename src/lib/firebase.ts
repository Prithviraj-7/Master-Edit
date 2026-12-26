import { initializeApp, getApps, getApp } from 'firebase/app';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  setPersistence,
  signInWithPopup,
  signInWithRedirect,
  signOut,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

const app = getApps().length ? getApp() : initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const googleAuthProvider = new GoogleAuthProvider();
googleAuthProvider.setCustomParameters({ prompt: 'select_account' });

// Ensure resilient persistence across normal tabs, Safari, and strict browsers
const persistenceReady = setPersistence(auth, browserLocalPersistence).catch(() =>
  setPersistence(auth, browserSessionPersistence).catch(() => undefined),
);

export const signInWithGoogle = async () => {
  await persistenceReady;
  return signInWithPopup(auth, googleAuthProvider);
};

export const signInWithGoogleRedirect = async () => {
  await persistenceReady;
  return signInWithRedirect(auth, googleAuthProvider);
};

export const consumeRedirectSignIn = async () => {
  await persistenceReady;
  return getRedirectResult(auth);
};

export const logOut = () => signOut(auth);

export function formatFirebaseAuthError(error: unknown): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code || '')
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';

  switch (code) {
    case 'auth/popup-blocked':
      return 'Your browser blocked the Google sign-in popup. Allow popups or use Redirect Sign-In below.';
    case 'auth/popup-closed-by-user':
      return 'Sign-in window was closed before completing login. Please try again.';
    case 'auth/cancelled-popup-request':
      return 'A previous sign-in window was cancelled. Click Sign in with Google once to try again.';
    case 'auth/unauthorized-domain':
      return `This domain (${host}) is not yet authorized in Firebase Authentication. Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains, then retry.`;
    case 'auth/network-request-failed':
      return 'Network error contacting Google Sign-In. Please check your internet connection and retry.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Popup sign-in is not supported in this browser view. Try Redirect Sign-In below.';
    case 'auth/web-storage-unsupported':
      return 'Browser storage/cookies are disabled. Please enable cookies for this site and try again.';
    default:
      if (error instanceof Error && error.message) {
        return error.message;
      }
      return 'Sign-in failed. Please try again.';
  }
}

export async function authFetch(input: string, init: RequestInit = {}): Promise<Response> {
  await auth.authStateReady();
  const user = auth.currentUser;
  if (!user) {
    throw new Error('Please sign in first.');
  }

  const doRequest = async (forceRefresh: boolean) => {
    const token = await user.getIdToken(forceRefresh);
    const headers = new Headers(init.headers);
    headers.set('Authorization', `Bearer ${token}`);
    if (typeof init.body === 'string' && !headers.has('Content-Type')) {
      headers.set('Content-Type', 'application/json');
    }
    return fetch(input, { ...init, headers });
  };

  const response = await doRequest(false);
  if (response.status === 401) {
    return doRequest(true);
  }
  return response;
}
