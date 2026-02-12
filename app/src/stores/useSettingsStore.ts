/**
 * Settings Store — Zustand + MMKV persistence
 */

import { createMMKV } from "react-native-mmkv";
import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

const storage = createMMKV({ id: "clarity.settings" });

const mmkvStorage = {
  getItem: (key: string) => storage.getString(key) ?? null,
  setItem: (key: string, value: string) => storage.set(key, value),
  removeItem: (key: string) => storage.remove(key),
};

interface SettingsState {
  // Capture
  hapticsEnabled: boolean;
  showGrid: boolean;
  flashMode: "off" | "on" | "auto";
  shutterSound: boolean;
  autoReview: boolean;

  // API Keys
  geminiApiKey: string;
  mapsApiKey: string;

  // Workflow
  captureMode: "single" | "burst";
  defaultTagMode: "wizard" | "quick" | "auto";
  zoneOrder: string[];

  // Actions
  setHapticsEnabled: (v: boolean) => void;
  setShowGrid: (v: boolean) => void;
  setFlashMode: (v: "off" | "on" | "auto") => void;
  setShutterSound: (v: boolean) => void;
  setAutoReview: (v: boolean) => void;
  setGeminiApiKey: (v: string) => void;
  setMapsApiKey: (v: string) => void;
  setCaptureMode: (v: "single" | "burst") => void;
  setDefaultTagMode: (v: "wizard" | "quick" | "auto") => void;
  setZoneOrder: (v: string[]) => void;
}

export const useSettingsStore = create<SettingsState>()(
  persist(
    (set) => ({
      hapticsEnabled: true,
      showGrid: true,
      flashMode: "off",
      shutterSound: true,
      autoReview: true,
      geminiApiKey: "",
      mapsApiKey: "",
      captureMode: "single",
      defaultTagMode: "wizard",
      zoneOrder: [],

      setHapticsEnabled: (v) => set({ hapticsEnabled: v }),
      setShowGrid: (v) => set({ showGrid: v }),
      setFlashMode: (v) => set({ flashMode: v }),
      setShutterSound: (v) => set({ shutterSound: v }),
      setAutoReview: (v) => set({ autoReview: v }),
      setGeminiApiKey: (v) => set({ geminiApiKey: v }),
      setMapsApiKey: (v) => set({ mapsApiKey: v }),
      setCaptureMode: (v) => set({ captureMode: v }),
      setDefaultTagMode: (v) => set({ defaultTagMode: v }),
      setZoneOrder: (v) => set({ zoneOrder: v }),
    }),
    {
      name: "clarity-settings",
      storage: createJSONStorage(() => mmkvStorage),
    },
  ),
);
