import { getApp, getApps, initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { initializeFirestore, persistentLocalCache, persistentMultipleTabManager } from "firebase/firestore";
import { getFunctions } from "firebase/functions";
import { FIREBASE_CONFIG, FUNCTIONS_REGION } from "./config";

export const app = getApps().length ? getApp() : initializeApp(FIREBASE_CONFIG);

export const auth = getAuth(app);

// Persistencia offline-first: mantem a ultima escala sem rede e reenvia escritas
// pendentes ao reconectar. Cache multi-aba = { synchronizeTabs: true } do legado.
export const db = initializeFirestore(app, {
  localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
});

export const functions = getFunctions(app, FUNCTIONS_REGION);
