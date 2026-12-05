// @worldlinesllc/firebase2postgres - Auth API em cima de Better Auth

const BETTER_AUTH_URL = process.env.BETTER_AUTH_URL || "";

export type User = {
  uid: string;
  email: string | null;
  displayName: string | null;
};

let currentUser: User | null = null;
const listeners = new Set<(u: User | null) => void>();

function notify() {
  for (const fn of listeners) fn(currentUser);
}

export function getAuth() {
  return { currentUser };
}

export async function createUserWithEmailAndPassword(_auth: any, email: string, password: string) {
  const res = await fetch(`${BETTER_AUTH_URL}/sign-up/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password, name: email.split("@")[0] }),
  });
  if (!res.ok) throw new Error("Falha ao criar conta");
  const data: any = await res.json();
  currentUser = { uid: data.user.id, email: data.user.email, displayName: data.user.name };
  notify();
  return { user: currentUser };
}

export async function signInWithEmailAndPassword(_auth: any, email: string, password: string) {
  const res = await fetch(`${BETTER_AUTH_URL}/sign-in/email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error("Email ou senha errados");
  const data: any = await res.json();
  currentUser = { uid: data.user.id, email: data.user.email, displayName: data.user.name };
  notify();
  return { user: currentUser };
}

export async function signOut(_auth: any) {
  await fetch(`${BETTER_AUTH_URL}/sign-out`, { method: "POST" });
  currentUser = null;
  notify();
}

export function onAuthStateChanged(_auth: any, callback: (u: User | null) => void) {
  listeners.add(callback);
  callback(currentUser);
  return () => {
    listeners.delete(callback);
  };
}

export async function getIdToken(_user?: User | null) {
  const res = await fetch(`${BETTER_AUTH_URL}/session`, { credentials: "include" });
  const data: any = await res.json();
  return data?.session?.token || "";
}
