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
//   firestore: firestore(), collection().doc().get()/set(), sub-collections,
//              snapshot.exists/.data()/.forEach, enablePersistence (via cache local)
//   functions: httpsCallable(name)(data) -> { data }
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
import {
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  collection,
  doc,
  getDoc,
  getDocs,
  setDoc,
} from "firebase/firestore";
import { getFunctions, httpsCallable } from "firebase/functions";

let fbApp = null;
let fbAuth = null;
let fbDb = null;

function ensureAuth() {
  if (!fbAuth) fbAuth = getAuth(fbApp);
  return fbAuth;
}

function ensureDb() {
  if (!fbDb) {
    // Persistencia offline configurada ja na inicializacao (substitui o antigo
    // enablePersistence). Cache multi-aba equivale a { synchronizeTabs: true }.
    fbDb = initializeFirestore(fbApp, {
      localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
    });
  }
  return fbDb;
}

function wrapSnapshotDoc(snap) {
  return { id: snap.id, exists: snap.exists(), data: () => snap.data() };
}

function wrapQueryDoc(snap) {
  return { id: snap.id, data: () => snap.data() };
}

function wrapDocRef(ref) {
  return {
    collection: (sub) => wrapCollectionRef(collection(ref, sub)),
    get: async () => wrapSnapshotDoc(await getDoc(ref)),
    set: (data, options) => setDoc(ref, data, options || {}),
  };
}

function wrapCollectionRef(ref) {
  return {
    doc: (id) => wrapDocRef(doc(ref, id)),
    get: async () => {
      const querySnapshot = await getDocs(ref);
      return {
        forEach: (callback) => querySnapshot.forEach((snap) => callback(wrapQueryDoc(snap))),
        docs: querySnapshot.docs.map(wrapQueryDoc),
      };
    },
  };
}

const dbFacade = {
  collection: (path) => wrapCollectionRef(collection(ensureDb(), path)),
  // Persistencia ja habilitada em ensureDb(); mantido para compatibilidade de chamada.
  enablePersistence: () => {
    ensureDb();
    return Promise.resolve();
  },
};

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
  functions: (region) => ({
    httpsCallable: (name) => {
      const callable = httpsCallable(getFunctions(fbApp, region), name);
      return (data) => callable(data);
    },
  }),
};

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
  firestore: () => dbFacade,
};
