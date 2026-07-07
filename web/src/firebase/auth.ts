import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  type User,
} from "firebase/auth";
import { doc, getDoc, setDoc } from "firebase/firestore";
import { auth, db } from "./client";
import type { Mode, UserProfile } from "../types";

export function onAuthChange(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, callback);
}

export function signInEmail(email: string, password: string) {
  return signInWithEmailAndPassword(auth, email, password);
}

export function createAccount(email: string, password: string) {
  return createUserWithEmailAndPassword(auth, email, password);
}

export function resetPassword(email: string) {
  return sendPasswordResetEmail(auth, email);
}

export function logout() {
  return signOut(auth);
}

/** Tenta popup; se bloqueado, cai para redirect. Retorna o UserCredential ou null (redirect). */
export async function googleSignIn() {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  try {
    return await signInWithPopup(auth, provider);
  } catch (error) {
    const code = (error as { code?: string })?.code;
    if (code === "auth/popup-blocked" || code === "auth/popup-closed-by-user" || code === "auth/cancelled-popup-request") {
      await signInWithRedirect(auth, provider);
      return null;
    }
    throw error;
  }
}

export function currentUserName(user: User | null): string {
  return user?.displayName || user?.email?.split("@")[0] || "Usuário";
}

export function roleForPath(pathname: string): Mode {
  return pathname.replace(/\/+$/, "") === "/piloto" ? "pilot" : "family";
}

export async function ensureUserProfile(user: User, fallbackRole: UserProfile["role"]): Promise<UserProfile & { __created: boolean }> {
  const userRef = doc(db, "users", user.uid);
  const snapshot = await getDoc(userRef);
  if (snapshot.exists()) return { ...(snapshot.data() as UserProfile), __created: false };

  const profile: UserProfile = {
    role: fallbackRole,
    name: currentUserName(user),
    email: user.email || "",
    pilotIds: [],
    createdAt: new Date().toISOString(),
  };
  await setDoc(userRef, profile, { merge: true });

  if (profile.role === "pilot") {
    await setDoc(doc(db, "pilots", user.uid), { displayName: profile.name, createdAt: new Date().toISOString() }, { merge: true });
  }
  return { ...profile, __created: true };
}

export function firebaseErrorMessage(error: unknown): string {
  const err = error as { code?: string; message?: string };
  const code = err?.code || "";
  if (code.includes("auth/invalid-credential") || code.includes("auth/wrong-password")) return "Email ou senha inválidos.";
  if (code.includes("auth/user-not-found")) return "Usuário não encontrado.";
  if (code.includes("auth/email-already-in-use")) return "Este email já tem uma conta.";
  if (code.includes("auth/weak-password")) return "Use uma senha com pelo menos 6 caracteres.";
  if (code.includes("auth/invalid-email")) return "Email inválido.";
  if (code.includes("auth/operation-not-allowed")) return "Ative o provedor Google no Firebase Authentication.";
  if (code.includes("auth/account-exists-with-different-credential")) return "Este email já usa outro método de login.";
  if (code.includes("permission-denied")) return "Você não tem permissão para acessar estes dados.";
  return err?.message || "Não foi possível concluir a ação.";
}
