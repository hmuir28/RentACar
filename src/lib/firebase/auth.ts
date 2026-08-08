import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  createUserWithEmailAndPassword,
  getAuth,
  getReactNativePersistence,
  initializeAuth,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signOut,
  type Auth,
  type Unsubscribe,
  type User,
} from 'firebase/auth';
import { Platform } from 'react-native';

import {
  isFirebaseConfigured,
  requireFirebaseApp,
} from '@/lib/firebase/app';

let authInstance: Auth | null = null;

function getFirebaseAuth(): Auth | null {
  if (!isFirebaseConfigured) {
    return null;
  }

  if (authInstance) {
    return authInstance;
  }

  const firebaseApp = requireFirebaseApp();

  if (Platform.OS === 'web') {
    authInstance = getAuth(firebaseApp);
    return authInstance;
  }

  try {
    authInstance = initializeAuth(firebaseApp, {
      persistence: getReactNativePersistence(AsyncStorage),
    });
  } catch {
    authInstance = getAuth(firebaseApp);
  }

  return authInstance;
}

export const auth = getFirebaseAuth();

function requireAuth(): Auth {
  if (!auth) {
    throw new Error(
      'Firebase Auth is not configured. Add EXPO_PUBLIC_FIREBASE_* variables.'
    );
  }

  return auth;
}

export function signInWithEmail(email: string, password: string) {
  return signInWithEmailAndPassword(requireAuth(), email, password);
}

export function signUpWithEmail(email: string, password: string) {
  return createUserWithEmailAndPassword(requireAuth(), email, password);
}

export function signOutCurrentUser() {
  if (!auth) {
    return Promise.resolve();
  }

  return signOut(auth);
}

export function subscribeToAuthChanges(
  callback: (user: User | null) => void
): Unsubscribe {
  if (!auth) {
    callback(null);
    return () => undefined;
  }

  return onAuthStateChanged(auth, callback);
}
