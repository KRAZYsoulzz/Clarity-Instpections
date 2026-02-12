/**
 * SyncService — Offline-first sync with Supabase
 */

import { useAuthStore } from "../stores/useAuthStore";
import { useJobStore } from "../stores/useJobStore";
import { SyncOperation, useSyncStore } from "../stores/useSyncStore";
import { endpoints } from "./apiConfig";

const MAX_RETRIES = 3;

export const SyncService = {
  /**
   * Full sync: pull remote jobs, merge with local, push pending operations
   */
  async fullSync(): Promise<{ success: boolean; error?: string }> {
    const syncStore = useSyncStore.getState();
    const jobStore = useJobStore.getState();
    const auth = useAuthStore.getState();

    if (!auth.isAuthenticated)
      return { success: false, error: "Not authenticated" };

    syncStore.setStatus("syncing");

    try {
      // 1. Pull remote jobs
      const res = await fetch(
        `${endpoints.jobs}?assignedTo=${auth.user?.username}`,
        {
          headers: {
            "Content-Type": "application/json",
            ...(auth.token ? { Authorization: `Bearer ${auth.token}` } : {}),
          },
        },
      );

      if (!res.ok) throw new Error(`Fetch failed: ${res.status}`);

      const { jobs: remoteJobs } = await res.json();

      // 2. Merge local ↔ remote
      jobStore.mergeRemoteJobs(remoteJobs || [], new Set());

      // 3. Process pending operations
      await this.processQueue();

      // 4. Push local-only jobs
      for (const job of jobStore.jobs) {
        if (job.localOnly) {
          try {
            const pushRes = await fetch(endpoints.jobs, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify(job),
            });
            if (pushRes.ok) {
              jobStore.updateJob(job.id, {
                localOnly: false,
                syncedAt: new Date().toISOString(),
              });
            }
          } catch {
            // Will retry next sync
          }
        }
      }

      syncStore.setLastSyncAt(new Date().toISOString());
      syncStore.setStatus("idle");
      syncStore.setError(null);

      return { success: true };
    } catch (e: any) {
      syncStore.setError(e.message);
      return { success: false, error: e.message };
    }
  },

  /**
   * Process queued sync operations
   */
  async processQueue(): Promise<void> {
    const store = useSyncStore.getState();
    const queue = [...store.queue];

    for (const op of queue) {
      if (op.retries >= MAX_RETRIES) {
        store.dequeue(op.id);
        continue;
      }

      try {
        await this.executeOperation(op);
        store.dequeue(op.id);
      } catch {
        store.incrementRetry(op.id);
      }
    }
  },

  /**
   * Execute a single sync operation
   */
  async executeOperation(op: SyncOperation): Promise<void> {
    switch (op.type) {
      case "upload_photo": {
        const form = new FormData();
        form.append("photo", {
          uri: op.payload.uri,
          type: "image/jpeg",
          name: "photo.jpg",
        } as any);
        form.append("jobId", op.payload.jobId);
        form.append("zoneId", op.payload.zoneId);

        const res = await fetch(`${endpoints.photos}/upload`, {
          method: "POST",
          body: form,
        });

        if (!res.ok) throw new Error("Upload failed");
        break;
      }

      case "sync_job": {
        const res = await fetch(`${endpoints.jobs}/${op.payload.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(op.payload),
        });
        if (!res.ok) throw new Error("Sync failed");
        break;
      }

      case "delete_job": {
        const res = await fetch(`${endpoints.jobs}/${op.payload.id}`, {
          method: "DELETE",
        });
        if (!res.ok) throw new Error("Delete failed");
        break;
      }
    }
  },

  /**
   * Enqueue a photo for upload
   */
  enqueuePhotoUpload(uri: string, jobId: string, zoneId: string) {
    useSyncStore.getState().enqueue({
      type: "upload_photo",
      payload: { uri, jobId, zoneId },
    });
  },

  /**
   * Enqueue a job sync
   */
  enqueueJobSync(job: any) {
    useSyncStore.getState().enqueue({
      type: "sync_job",
      payload: job,
    });
  },
};
