const watchers = new Map<string, (snapshot: any) => void>();
export const writes: Array<{ art: string; path: string; data?: unknown }> = [];
export let rejectNext = false;
export function rejectOne() { rejectNext = true; }

type Ref = { path: string };
export const initializeApp = () => ({});
export const initializeAuth = () => ({});
export const initializeFirestore = () => ({});
export const persistentSingleTabManager = () => ({});
export const persistentLocalCache = () => ({});
export const browserLocalPersistence = {};
export const indexedDBLocalPersistence = {};
export const connectAuthEmulator = () => {};
export const connectFirestoreEmulator = () => {};
export const onAuthStateChanged = (_: unknown, cb: (v: unknown) => void) => {
  queueMicrotask(() => cb({ uid: 'synthetic-user', email: 'test@example.invalid', displayName: 'Test' }));
  return () => {};
};
export const createUserWithEmailAndPassword = async () => ({});
export const sendPasswordResetEmail = async () => {};
export const signInWithEmailAndPassword = async () => ({});
export const signOut = async () => {};
export const updateProfile = async () => {};
export const arrayUnion = (...v: unknown[]) => v;
export const doc = (_: unknown, ...parts: string[]): Ref => ({ path: parts.join('/') });
export const collection = doc;
export const getDoc = async () => ({ exists: () => false, data: () => ({}) });
export class FieldPath { constructor(...publicParts: string[]) { this.parts=publicParts; } parts: string[]; }
export const deleteField = () => Symbol('delete');
const meta = (fromCache=false,hasPendingWrites=false) => ({fromCache,hasPendingWrites});
const docSnap = (data: unknown, fromCache=false, pending=false) => ({
  exists: () => data !== null, data: () => structuredClone(data),
  metadata: meta(fromCache,pending),
});
export function onSnapshot(ref: Ref, ...args: any[]) {
  const cb = typeof args[0] === 'function' ? args[0] : args[1];
  watchers.set(ref.path, cb);
  if (ref.path === 'users/synthetic-user') queueMicrotask(() => cb(docSnap({householdId:'synthetic-household'})));
  if (ref.path === 'households/synthetic-household') queueMicrotask(() => cb(docSnap({members:['synthetic-user']})));
  return () => watchers.delete(ref.path);
}
export function ready(name: string) { return watchers.has('households/synthetic-household/'+name); }
export function emitCollection(name: string, data: unknown[], changed: number, fromCache=false, pending=false) {
  const cb = watchers.get('households/synthetic-household/'+name);
  if (!cb) throw new Error('No synthetic listener: '+name);
  cb({docs: data.map(d => ({data:()=>structuredClone(d)})), docChanges:()=>Array.from({length:changed}),metadata:meta(fromCache,pending)});
}
export function emitSettings(data: unknown, fromCache=false,pending=false) {
  const cb = watchers.get('households/synthetic-household/meta/settings');
  if (!cb) throw new Error('No synthetic settings listener');
  cb(docSnap(data,fromCache,pending));
}
const write = async (art: string, ref: Ref, data?: unknown) => {
  writes.push({art,path:ref.path,data});
  if(rejectNext){rejectNext=false;throw Object.assign(new Error('Synthetic quota exceeded'),{code:'resource-exhausted'});}
};
export const setDoc = (ref:Ref,data:unknown) => write('set',ref,data);
export const updateDoc = (ref:Ref,...data:unknown[]) => write('update',ref,data);
export const deleteDoc = (ref:Ref) => write('delete',ref);
export const writeBatch = () => {
  const ops: Array<[Ref,unknown]> = [];
  return {set(ref:Ref,data:unknown){ops.push([ref,data]);},commit:()=>Promise.all(ops.map(([ref,data])=>write('batch',ref,data)))};
};
