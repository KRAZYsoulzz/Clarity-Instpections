/**
 * Clarity Inspections — Core Type Definitions
 *
 * Cleaned-up version of the original inspection types.
 */

import type { PhotoTags } from "./tags";
export type { PhotoTags } from "./tags";

export type ZoneId =
  | "identification"
  | "north"
  | "east"
  | "south"
  | "west"
  | "garage"
  | "roof"
  | "interior"
  | "grounds"
  | "mechanical"
  | "test-squares"
  | "summary";

export type SubZoneId = string;

export interface Photo {
  uri: string;
  timestamp: string;
  tags?: PhotoTags;
  aiTags?: PhotoTags;
  note?: string;
  width?: number;
  height?: number;
  /** Aliases for width/height used in capture pipeline */
  w?: number;
  h?: number;
  zoneId?: string;
  subZoneId?: string;
}

export interface InspectionItem {
  id: string;
  zoneId: string;
  subZoneId: string;
  photos: Photo[];
  data: Record<string, any>;
  notes?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type JobStatus =
  | "new"
  | "in_progress"
  | "review"
  | "completed"
  | "synced";

export type JobType =
  | "Wind / Hail"
  | "Fire"
  | "Water"
  | "Other"
  | "Maintenance"
  | "Re-Inspection";

export interface InspectionJob {
  id: string;
  claimNumber?: string;
  policyNumber?: string;
  address: string;
  city?: string;
  state?: string;
  zip?: string;
  homeownerName?: string;
  homeownerPhone?: string;
  homeownerEmail?: string;
  insuranceCompany?: string;
  dateOfLoss?: string;
  jobType: JobType;
  status: JobStatus;
  assignedTo?: string;
  items: InspectionItem[];
  narrative?: string;
  roofSketchUri?: string;
  satelliteSketchUri?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
  completedAt?: string;
  syncedAt?: string;
  localOnly?: boolean;
}
