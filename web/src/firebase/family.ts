import { collection, doc, getDocs } from "firebase/firestore";
import { httpsCallable } from "firebase/functions";
import { db, functions } from "./client";
import type { FamilyAccessItem } from "../types";

export async function grantFamilyAccess(email: string): Promise<{ status?: string }> {
  const callable = httpsCallable<{ email: string }, { status?: string }>(functions, "grantFamilyAccess");
  return (await callable({ email })).data;
}

export async function revokeFamilyAccess(args: { email: string; familyUid: string }): Promise<void> {
  const callable = httpsCallable(functions, "revokeFamilyAccess");
  await callable(args);
}

export async function claimFamilyAccess(): Promise<{ claimed?: number }> {
  const callable = httpsCallable<Record<string, never>, { claimed?: number }>(functions, "claimFamilyAccess");
  return (await callable({})).data;
}

export async function loadFamilyAccess(pilotId: string): Promise<FamilyAccessItem[]> {
  const pilotRef = doc(db, "pilots", pilotId);
  const [accessSnapshot, inviteSnapshot] = await Promise.all([
    getDocs(collection(pilotRef, "familyAccess")),
    getDocs(collection(pilotRef, "familyInvites")),
  ]);

  const byEmail = new Map<string, FamilyAccessItem>();
  accessSnapshot.forEach((snap) => {
    const data = snap.data() as { email?: string; familyName?: string };
    const email = String(data.email || "").toLowerCase();
    if (!email) return;
    byEmail.set(email, { id: snap.id, email, familyUid: snap.id, familyName: data.familyName || email, status: "active" });
  });
  inviteSnapshot.forEach((snap) => {
    const data = snap.data() as { email?: string; familyName?: string; familyUid?: string; status?: string };
    const email = String(data.email || "").toLowerCase();
    if (!email || byEmail.has(email)) return;
    byEmail.set(email, {
      id: snap.id,
      email,
      familyUid: data.familyUid || "",
      familyName: data.familyName || email,
      status: data.status === "active" ? "active" : "pending",
    });
  });

  return [...byEmail.values()].sort((a, b) => a.email.localeCompare(b.email));
}
