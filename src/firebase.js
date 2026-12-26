import { initializeApp } from "firebase/app";
import { getAuth, GoogleAuthProvider, onAuthStateChanged, signInWithPopup, signOut } from "firebase/auth";
import {
  deleteDoc,
  doc,
  getDoc,
  getFirestore,
  runTransaction,
  serverTimestamp,
  setDoc
} from "firebase/firestore/lite";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

export const firebaseConfigured = Object.values(firebaseConfig).every(value =>
  typeof value === "string" && value.trim() && !value.startsWith("your-")
);

const firebaseApp = firebaseConfigured ? initializeApp(firebaseConfig) : null;
const auth = firebaseApp ? getAuth(firebaseApp) : null;
const database = firebaseApp ? getFirestore(firebaseApp) : null;

function progressDocument(user) {
  if (!database) throw new Error("Firebase is not configured.");
  return doc(database, "users", user.uid, "progress", "lotr");
}

export function observeAuthState(onUser, onError) {
  if (!auth) throw new Error("Firebase is not configured.");
  return onAuthStateChanged(auth, onUser, onError);
}

export async function signInWithGoogle() {
  if (!auth) throw new Error("Firebase is not configured.");
  return signInWithPopup(auth, new GoogleAuthProvider());
}

export async function signOutUser() {
  if (!auth) throw new Error("Firebase is not configured.");
  return signOut(auth);
}

export async function loadCloudProgress(user) {
  const snapshot = await getDoc(progressDocument(user));
  return snapshot.exists() ? snapshot.data().progress ?? null : null;
}

export async function saveCloudProgress(user, progress) {
  await setDoc(progressDocument(user), {
    progress,
    updatedAt: serverTimestamp()
  });
}

export async function saveCloudProgressIfMissing(user, progress) {
  const reference = progressDocument(user);
  return runTransaction(database, async transaction => {
    const snapshot = await transaction.get(reference);
    if (snapshot.exists()) return snapshot.data().progress ?? null;
    transaction.set(reference, {
      progress,
      updatedAt: serverTimestamp()
    });
    return progress;
  });
}

export async function deleteCloudProgress(user) {
  await deleteDoc(progressDocument(user));
}
