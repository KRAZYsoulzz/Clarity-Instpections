/**
 * Sync Store — Offline-first sync queue
 */

import { createMMKV } from "react-native-mmkv";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const storage = createMMKV({ id: "clarity.sync" });

const mmkvStorage = {
  getItem: (key: string) => storage.getString(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.remove(key),
};

export interface SyncOperation {
  id: string;
  type: "upload_photo" | "sync_job" | "delete_job";
  payload: any;
  createdAt: string;
  retries: number;
}

type SyncStatus = "idle" | "syncing" | "error" | "offline";

interface SyncState {
  queue: SyncOperation[];
  status: SyncStatus;
  lastSyncAt: string | null;
  errorMessage: string | null;

  enqueue: (op: Omit<SyncOperation, "id" | "createdAt" | "retries">) => void;
  dequeue: (id: string) => void;
  incrementRetry: (id: string) => void;
  setStatus: (s: SyncStatus) => void;
  setLastSyncAt: (t: string) => void;
  setError: (msg: string | null) => void;
  clearQueue: () => void;
}

export const useSyncStore = create<SyncState>()(
  persist(
    (set, get) => ({
      queue: [],
      status: "idle",
      lastSyncAt: null,
      errorMessage: null,

      enqueue: (op) =>
        set((s) => ({
          queue: [
            ...s.queue,
            {
              ...op,
              id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
              createdAt: new Date().toISOString(),
              retries: 0,
            },
          ],
        })),

      dequeue: (id) =>
        set((s) => ({ queue: s.queue.filter((o) => o.id !== id) })),

      incrementRetry: (id) =>
        set((s) => ({
          queue: s.queue.map((o) =>
            o.id === id ? { ...o, retries: o.retries + 1 } : o,
          ),
        })),

      setStatus: (status) => set({ status }),
      setLastSyncAt: (t) => set({ lastSyncAt: t }),
      setError: (msg) =>
        set({ errorMessage: msg, status: msg ? "error" : "idle" }),
      clearQueue: () => set({ queue: [] }),
    }),
    {
      name: "clarity-sync",
      storage: createJSONStorage(() => mmkvStorage),
    },
  ),
);
