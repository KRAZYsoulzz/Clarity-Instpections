/**
 * Job Store — Job state management with MMKV persistence
 */

import { createMMKV } from "react-native-mmkv";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { InspectionJob } from "../types/inspection";

const storage = createMMKV({ id: "clarity.jobs" });

const mmkvStorage = {
  getItem: (key: string) => storage.getString(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.remove(key),
};

interface JobState {
  jobs: InspectionJob[];
  activeJobId: string | null;

  // Getters
  getJob: (id: string) => InspectionJob | undefined;
  getActiveJob: () => InspectionJob | undefined;

  // Mutations
  setJobs: (jobs: InspectionJob[]) => void;
  addJob: (job: InspectionJob) => void;
  updateJob: (id: string, updates: Partial<InspectionJob>) => void;
  removeJob: (id: string) => void;
  setActiveJobId: (id: string | null) => void;

  // Merge
  mergeRemoteJobs: (remote: InspectionJob[], deletedIds: Set<string>) => void;
}

export const useJobStore = create<JobState>()(
  persist(
    (set, get) => ({
      jobs: [],
      activeJobId: null,

      getJob: (id) => get().jobs.find((j) => j.id === id),
      getActiveJob: () => {
        const { jobs, activeJobId } = get();
        return activeJobId ? jobs.find((j) => j.id === activeJobId) : undefined;
      },

      setJobs: (jobs) => set({ jobs }),
      addJob: (job) => set((s) => ({ jobs: [job, ...s.jobs] })),
      updateJob: (id, updates) =>
        set((s) => ({
          jobs: s.jobs.map((j) => (j.id === id ? { ...j, ...updates } : j)),
        })),
      removeJob: (id) =>
        set((s) => ({
          jobs: s.jobs.filter((j) => j.id !== id),
          activeJobId: s.activeJobId === id ? null : s.activeJobId,
        })),
      setActiveJobId: (id) => set({ activeJobId: id }),

      mergeRemoteJobs: (remote, deletedIds) => {
        const local = get().jobs;
        const remoteMap = new Map(remote.map((j) => [j.id, j]));
        const localMap = new Map(local.map((j) => [j.id, j]));

        // Start with remote jobs
        const merged: InspectionJob[] = [];

        // Add remote jobs (skip deleted)
        for (const rj of remote) {
          if (deletedIds.has(rj.id)) continue;
          const lj = localMap.get(rj.id);
          if (lj) {
            // Local exists — keep the one with more recent data
            const localTime = new Date(lj.updatedAt || lj.createdAt).getTime();
            const remoteTime = new Date(rj.updatedAt || rj.createdAt).getTime();
            merged.push(localTime > remoteTime ? lj : rj);
          } else {
            merged.push(rj);
          }
        }

        // Add local-only jobs (not deleted, not already merged)
        for (const lj of local) {
          if (deletedIds.has(lj.id)) continue;
          if (!remoteMap.has(lj.id)) {
            merged.push(lj);
          }
        }

        set({ jobs: merged });
      },
    }),
    {
      name: "clarity-jobs",
      storage: createJSONStorage(() => mmkvStorage),
    },
  ),
);
