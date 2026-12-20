import { useSyncExternalStore } from "react";
import { mutate, seed, type Action, type DB } from "./model";
/** A subscription and mutation boundary for a future Convex query + mutation adapter. */
export interface AdmissionsClient {
  getSnapshot(): DB;
  subscribe(onChange: () => void): () => void;
  dispatch(action: Action): Promise<void>;
}
const key = "continua.demo.v1";
const listeners = new Set<() => void>();
function read() {
  try {
    const s = localStorage.getItem(key);
    if (s) {
      const v = JSON.parse(s);
      if (v.records?.[0]?.history?.length && v.program && v.tasks)
        return v as DB;
    }
  } catch {}
  return seed();
}
let db = read();
function emit() {
  listeners.forEach((fn) => fn());
}
window.addEventListener("storage", (ev) => {
  if (ev.key === key) {
    db = read();
    emit();
  }
});
const local: AdmissionsClient = {
  getSnapshot: () => db,
  subscribe(fn) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  async dispatch(action) {
    const updated = mutate(db, action);
    try {
      localStorage.setItem(key, JSON.stringify(updated));
    } catch {
      throw new Error("Enable browser storage to save changes in this demo.");
    }
    db = updated;
    emit();
  },
};
export const client: AdmissionsClient = local;
export const useAdmissions = () =>
  useSyncExternalStore(client.subscribe, client.getSnapshot);
