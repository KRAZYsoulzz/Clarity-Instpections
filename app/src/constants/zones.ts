/**
 * Zone and Sub-zone Definitions — Carried over from original
 */

import type { JobType, ZoneId } from "../types/inspection";

export interface SubZone {
  id: string;
  title: string;
  dataFields?: string[];
}

export interface Zone {
  id: ZoneId;
  title: string;
  icon: string;
  subZones: SubZone[];
}

export const INSPECTION_FLOW: Zone[] = [
  {
    id: "identification",
    title: "Identification",
    icon: "🆔",
    subZones: [
      {
        id: "risk-id",
        title: "Risk Identification",
        dataFields: ["address", "city", "state", "zip"],
      },
    ],
  },
  {
    id: "north",
    title: "North Elevation",
    icon: "⬆️",
    subZones: [
      { id: "north-overview", title: "Overview" },
      { id: "north-siding", title: "Siding" },
      { id: "north-windows", title: "Windows" },
      { id: "north-doors", title: "Doors" },
      { id: "north-gutters", title: "Gutters & Trim" },
    ],
  },
  {
    id: "east",
    title: "East Elevation",
    icon: "➡️",
    subZones: [
      { id: "east-overview", title: "Overview" },
      { id: "east-siding", title: "Siding" },
      { id: "east-windows", title: "Windows" },
      { id: "east-doors", title: "Doors" },
      { id: "east-gutters", title: "Gutters & Trim" },
    ],
  },
  {
    id: "south",
    title: "South Elevation",
    icon: "⬇️",
    subZones: [
      { id: "south-overview", title: "Overview" },
      { id: "south-siding", title: "Siding" },
      { id: "south-windows", title: "Windows" },
      { id: "south-doors", title: "Doors" },
      { id: "south-gutters", title: "Gutters & Trim" },
    ],
  },
  {
    id: "west",
    title: "West Elevation",
    icon: "⬅️",
    subZones: [
      { id: "west-overview", title: "Overview" },
      { id: "west-siding", title: "Siding" },
      { id: "west-windows", title: "Windows" },
      { id: "west-doors", title: "Doors" },
      { id: "west-gutters", title: "Gutters & Trim" },
    ],
  },
  {
    id: "garage",
    title: "Garage",
    icon: "🏗️",
    subZones: [
      { id: "garage-overview", title: "Overview" },
      { id: "garage-door", title: "Garage Door" },
      { id: "garage-interior", title: "Interior" },
    ],
  },
  {
    id: "roof",
    title: "Roof",
    icon: "🏠",
    subZones: [
      { id: "roof-overview", title: "Overview" },
      { id: "roof-shingles", title: "Shingles / Material" },
      { id: "roof-vents", title: "Vents & Penetrations" },
      { id: "roof-flashing", title: "Flashing" },
      { id: "roof-damage", title: "Damage Documentation" },
    ],
  },
  {
    id: "interior",
    title: "Interior",
    icon: "🏡",
    subZones: [
      { id: "interior-overview", title: "Overview" },
      { id: "interior-ceilings", title: "Ceilings" },
      { id: "interior-walls", title: "Walls" },
      { id: "interior-floors", title: "Flooring" },
    ],
  },
  {
    id: "grounds",
    title: "Grounds",
    icon: "🌳",
    subZones: [
      { id: "grounds-overview", title: "Overview" },
      { id: "grounds-fence", title: "Fencing" },
      { id: "grounds-landscape", title: "Landscaping" },
      { id: "grounds-other", title: "Other Structures" },
    ],
  },
  {
    id: "mechanical",
    title: "Mechanical",
    icon: "⚙️",
    subZones: [
      { id: "mech-hvac", title: "HVAC" },
      { id: "mech-plumbing", title: "Plumbing" },
      { id: "mech-electrical", title: "Electrical" },
    ],
  },
  {
    id: "test-squares",
    title: "Test Squares",
    icon: "📐",
    subZones: [
      { id: "test-square-1", title: "Test Square 1" },
      { id: "test-square-2", title: "Test Square 2" },
      { id: "test-square-3", title: "Test Square 3" },
    ],
  },
  {
    id: "summary",
    title: "Summary",
    icon: "📋",
    subZones: [{ id: "summary-notes", title: "Final Notes" }],
  },
];

/** Filter flow based on job type */
export function getFlowForJobType(jobType: JobType): Zone[] {
  // Fire/Water inspections skip test squares and roof details
  if (jobType === "Fire" || jobType === "Water") {
    return INSPECTION_FLOW.filter(
      (z) => z.id !== "test-squares" && z.id !== "roof",
    );
  }
  // Maintenance inspections are lighter
  if (jobType === "Maintenance") {
    return INSPECTION_FLOW.filter(
      (z) => !["test-squares", "mechanical"].includes(z.id),
    );
  }
  return INSPECTION_FLOW;
}

/** Story flow order (default) */
export const STORY_FLOW = INSPECTION_FLOW.map((z) => z.id);
