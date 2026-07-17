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

export function createDataFacade(app) {
  const db = initializeFirestore(app, {
    localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
  });

  function wrapSnapshotDoc(snapshot) {
    return { id: snapshot.id, exists: snapshot.exists(), data: () => snapshot.data() };
  }

  function wrapQueryDoc(snapshot) {
    return { id: snapshot.id, data: () => snapshot.data() };
  }

  function wrapDocRef(reference) {
    return {
      collection: (sub) => wrapCollectionRef(collection(reference, sub)),
      get: async () => wrapSnapshotDoc(await getDoc(reference)),
      set: (data, options) => setDoc(reference, data, options || {}),
    };
  }

  function wrapCollectionRef(reference) {
    return {
      doc: (id) => wrapDocRef(doc(reference, id)),
      get: async () => {
        const querySnapshot = await getDocs(reference);
        return {
          forEach: (callback) => querySnapshot.forEach((snapshot) => callback(wrapQueryDoc(snapshot))),
          docs: querySnapshot.docs.map(wrapQueryDoc),
        };
      },
    };
  }

  const dbFacade = {
    collection: (path) => wrapCollectionRef(collection(db, path)),
    enablePersistence: () => Promise.resolve(),
  };

  return {
    firestore: () => dbFacade,
    functions: (region) => ({
      httpsCallable: (name) => {
        const callable = httpsCallable(getFunctions(app, region), name);
        return (data) => callable(data);
      },
    }),
  };
}
