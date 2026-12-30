import { initializeApp, getApps, type FirebaseApp, type FirebaseOptions } from "firebase/app";
import { connectAuthEmulator, getAuth, type Auth } from "firebase/auth";
import {
  connectFirestoreEmulator,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  type Firestore,
} from "firebase/firestore";

export interface FirebaseRuntimeConfig {
  options: FirebaseOptions;
  useEmulator?: boolean;
  emulatorHost?: string;
  isBrowser?: boolean;
}

export interface FirebaseClientHandles {
  app: FirebaseApp;
  auth: Auth;
  db: Firestore;
  isConfigured: boolean;
}

let cachedHandles: FirebaseClientHandles | null = null;
let emulatorsConnected = false;

export function hasValidFirebaseConfig(options: Partial<FirebaseOptions>): boolean {
  return Boolean(options.apiKey && options.projectId && options.authDomain);
}

export function getFirebaseClient(config: FirebaseRuntimeConfig): FirebaseClientHandles | null {
  if (!hasValidFirebaseConfig(config.options)) {
    return null;
  }
  if (cachedHandles) return cachedHandles;

  const existing = getApps();
  const app = existing.length > 0 ? existing[0]! : initializeApp(config.options);
  const auth = getAuth(app);

  let db: Firestore;
  try {
    db = config.isBrowser
      ? initializeFirestore(app, {
          localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
        })
      : getFirestore(app);
  } catch {
    db = getFirestore(app);
  }

  if (config.useEmulator && !emulatorsConnected) {
    const host = config.emulatorHost ?? "127.0.0.1";
    try {
      connectAuthEmulator(auth, `http://${host}:9099`, { disableWarnings: true });
      connectFirestoreEmulator(db, host, 8080);
      emulatorsConnected = true;
    } catch {
      // Ignore if already connected during hot reload
    }
  }

  cachedHandles = { app, auth, db, isConfigured: true };
  return cachedHandles;
}
