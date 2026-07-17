// Ponto de entrada do SDK modular do Firebase (v9+), empacotado com tree-shaking
// pelo esbuild em `frontend/firebase-bundle.js`. Substitui os 4 scripts compat do
// gstatic (app/auth/firestore/functions) por um unico bundle bem menor.
//
// Para nao reescrever o app.js (e manter os 57 testes intactos), este modulo expoe
// uma FACHADA em `window.firebase` que replica exatamente a fatia da API compat que
// o app.js usa: nada alem disso. Superficie coberta (verificada em 06/07/2026):
//   app:       initializeApp, apps.length, app().functions(region)
//   auth:      auth(), auth.GoogleAuthProvider, onAuthStateChanged, signOut,
//              signIn/createUserWithEmailAndPassword, sendPasswordResetEmail,
//              signInWithPopup, signInWithRedirect
// Firestore e Functions ficam em firebase-data-bundle.js e so sao baixados depois
// que uma sessao autenticada existe.
import { initializeApp, getApps, getApp } from "firebase/app";
import {
  getAuth,
  onAuthStateChanged,
  signOut,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithPopup,
  signInWithRedirect,
  GoogleAuthProvider,
} from "firebase/auth";

let fbApp = null;
let fbAuth = null;
let dataFacade = null;
let dataPromise = null;

function ensureAuth() {
  if (!fbAuth) fbAuth = getAuth(fbApp);
  return fbAuth;
}

function authFacade() {
  const auth = ensureAuth();
  return {
    onAuthStateChanged: (callback) => onAuthStateChanged(auth, callback),
    signOut: () => signOut(auth),
    signInWithEmailAndPassword: (email, password) => signInWithEmailAndPassword(auth, email, password),
    createUserWithEmailAndPassword: (email, password) => createUserWithEmailAndPassword(auth, email, password),
    sendPasswordResetEmail: (email) => sendPasswordResetEmail(auth, email),
    signInWithPopup: (provider) => signInWithPopup(auth, provider),
    signInWithRedirect: (provider) => signInWithRedirect(auth, provider),
  };
}
authFacade.GoogleAuthProvider = GoogleAuthProvider;

const appFacade = {
  functions: (region) => dataFacade.functions(region),
};

async function loadData() {
  if (dataFacade) return dataFacade;
  if (!dataPromise) {
    dataPromise = import("./firebase-data-entry.js").then((module) => module.createDataFacade(fbApp));
  }
  dataFacade = await dataPromise;
  return dataFacade;
}

window.firebase = {
  get apps() {
    return getApps();
  },
  initializeApp(config) {
    fbApp = getApps().length ? getApp() : initializeApp(config);
    return fbApp;
  },
  app: () => appFacade,
  auth: authFacade,
  loadData,
  firestore: () => dataFacade.firestore(),
};
