/**
 * Inspection Store — Active inspection session state
 *
 * Not persisted — lives only during an active inspection.
 * Photos and items are persisted via the JobStore.
 */

import { create } from "zustand";
import type {
    InspectionItem,
    Photo
} from "../types/inspection";

interface InspectionState {
  // Navigation
  currentZoneIndex: number;
  currentSubZoneIndex: number;

  // Items in current sub-zone
  items: InspectionItem[];
  activeItemIndex: number;

  // Camera
  showCamera: boolean;
  lastCapturedPhoto: Photo | null;
  showPhotoReview: boolean;

  // UI
  showZoneNavigator: boolean;
  showGallery: boolean;
  showBatchTag: boolean;

  // Navigation actions
  setZoneIndex: (i: number) => void;
  setSubZoneIndex: (i: number) => void;
  nextSubZone: () => void;
  prevSubZone: () => void;

  // Item actions
  setItems: (items: InspectionItem[]) => void;
  addItem: (item: InspectionItem) => void;
  updateItem: (index: number, updates: Partial<InspectionItem>) => void;
  removeItem: (index: number) => void;
  setActiveItemIndex: (i: number) => void;

  // Photo actions
  setLastCapturedPhoto: (p: Photo | null) => void;
  addPhotoToItem: (itemIndex: number, photo: Photo) => void;
  removePhotoFromItem: (itemIndex: number, photoIndex: number) => void;

  // UI toggles
  toggleCamera: () => void;
  togglePhotoReview: (v?: boolean) => void;
  toggleZoneNavigator: () => void;
  toggleGallery: () => void;
  toggleBatchTag: () => void;

  // Reset
  reset: () => void;
}

const initialState = {
  currentZoneIndex: 0,
  currentSubZoneIndex: 0,
  items: [],
  activeItemIndex: 0,
  showCamera: true,
  lastCapturedPhoto: null,
  showPhotoReview: false,
  showZoneNavigator: false,
  showGallery: false,
  showBatchTag: false,
};

export const useInspectionStore = create<InspectionState>()((set, get) => ({
  ...initialState,

  setZoneIndex: (i) => set({ currentZoneIndex: i, currentSubZoneIndex: 0 }),
  setSubZoneIndex: (i) => set({ currentSubZoneIndex: i }),
  nextSubZone: () =>
    set((s) => ({ currentSubZoneIndex: s.currentSubZoneIndex + 1 })),
  prevSubZone: () =>
    set((s) => ({
      currentSubZoneIndex: Math.max(0, s.currentSubZoneIndex - 1),
    })),

  setItems: (items) => set({ items }),
  addItem: (item) => set((s) => ({ items: [...s.items, item] })),
  updateItem: (index, updates) =>
    set((s) => ({
      items: s.items.map((it, i) => (i === index ? { ...it, ...updates } : it)),
    })),
  removeItem: (index) =>
    set((s) => ({
      items: s.items.filter((_, i) => i !== index),
      activeItemIndex: Math.min(s.activeItemIndex, s.items.length - 2),
    })),
  setActiveItemIndex: (i) => set({ activeItemIndex: i }),

  setLastCapturedPhoto: (p) => set({ lastCapturedPhoto: p }),
  addPhotoToItem: (itemIndex, photo) =>
    set((s) => ({
      items: s.items.map((it, i) =>
        i === itemIndex ? { ...it, photos: [...(it.photos || []), photo] } : it,
      ),
    })),
  removePhotoFromItem: (itemIndex, photoIndex) =>
    set((s) => ({
      items: s.items.map((it, i) =>
        i === itemIndex
          ? {
              ...it,
              photos: (it.photos || []).filter((_, pi) => pi !== photoIndex),
            }
          : it,
      ),
    })),

  toggleCamera: () => set((s) => ({ showCamera: !s.showCamera })),
  togglePhotoReview: (v) =>
    set((s) => ({ showPhotoReview: v ?? !s.showPhotoReview })),
  toggleZoneNavigator: () =>
    set((s) => ({ showZoneNavigator: !s.showZoneNavigator })),
  toggleGallery: () => set((s) => ({ showGallery: !s.showGallery })),
  toggleBatchTag: () => set((s) => ({ showBatchTag: !s.showBatchTag })),

  reset: () => set(initialState),
}));
