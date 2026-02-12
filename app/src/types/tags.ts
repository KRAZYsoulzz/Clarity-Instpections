/**
 * Tag System Types — Carried over with cleanup
 */

export type AttributeType = "single" | "multi" | "text" | "number";

export interface AttributeOption {
  id: string;
  label: string;
}

export interface TagAttribute {
  id: string;
  label: string;
  type: AttributeType;
  options?: AttributeOption[];
  placeholder?: string;
  unit?: string;
  showWhen?: {
    attributeId: string;
    value: string;
  };
}

export interface TagItem {
  id: string;
  label: string;
  attributes?: TagAttribute[];
}

export interface TagCategory {
  id: string;
  label: string;
  icon: string;
  items: TagItem[];
  sharedAttributes?: TagAttribute[];
}

export interface ZoneTagSchema {
  zoneId: string;
  categories: TagCategory[];
}

export const UNIVERSAL_ATTRIBUTES: TagAttribute[] = [
  {
    id: "damaged",
    label: "Damaged?",
    type: "single",
    options: [
      { id: "yes", label: "Yes" },
      { id: "no", label: "No" },
    ],
  },
  {
    id: "condition",
    label: "Condition",
    type: "single",
    options: [
      { id: "good", label: "Good" },
      { id: "fair", label: "Fair" },
      { id: "poor", label: "Poor" },
      { id: "failed", label: "Failed" },
    ],
  },
];

export interface PhotoTags {
  category?: string;
  categoryLabel?: string;
  item?: string;
  itemLabel?: string;
  damaged?: boolean;
  damageType?: string;
  condition?: string;
  material?: string;
  notes?: string;
  attributes?: Record<string, any>;
}
