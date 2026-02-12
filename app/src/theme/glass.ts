/**
 * Clarity Inspections — Liquid Glass Presets
 *
 * Tokenized glass properties for consistent glassmorphism across the app.
 * Uses expo-blur as the rendering engine.
 */

import { StyleSheet, ViewStyle } from "react-native";

export const glass = {
  /** Standard card surface — subtle frost */
  card: {
    blurIntensity: 25,
    blurTint: "dark" as const,
    background: "rgba(255, 255, 255, 0.04)",
    border: "rgba(255, 255, 255, 0.10)",
    highlightBorder: "rgba(255, 255, 255, 0.06)", // top edge only
  },

  /** Elevated surface — stronger frost for modals/sheets */
  elevated: {
    blurIntensity: 40,
    blurTint: "dark" as const,
    background: "rgba(255, 255, 255, 0.06)",
    border: "rgba(255, 255, 255, 0.14)",
    highlightBorder: "rgba(255, 255, 255, 0.08)",
  },

  /** Ultra-thin surface — barely visible, for overlays */
  thin: {
    blurIntensity: 15,
    blurTint: "dark" as const,
    background: "rgba(255, 255, 255, 0.02)",
    border: "rgba(255, 255, 255, 0.06)",
    highlightBorder: "rgba(255, 255, 255, 0.03)",
  },

  /** Accent-tinted glass — for active/selected states */
  accent: {
    blurIntensity: 30,
    blurTint: "dark" as const,
    background: "rgba(0, 122, 255, 0.08)",
    border: "rgba(0, 122, 255, 0.25)",
    highlightBorder: "rgba(0, 122, 255, 0.10)",
  },
} as const;

export type GlassPreset = keyof typeof glass;

/** Generate ViewStyle for a glass surface (without blur — apply BlurView separately) */
export function glassStyle(preset: GlassPreset = "card"): ViewStyle {
  const g = glass[preset];
  return {
    backgroundColor: g.background,
    borderWidth: 1,
    borderColor: g.border,
    borderTopColor: g.highlightBorder,
    overflow: "hidden",
  };
}

/** Shared glass container styles */
export const glassStyles = StyleSheet.create({
  card: {
    backgroundColor: glass.card.background,
    borderWidth: 1,
    borderColor: glass.card.border,
    borderTopColor: glass.card.highlightBorder,
    borderRadius: 16,
    overflow: "hidden",
  },
  elevated: {
    backgroundColor: glass.elevated.background,
    borderWidth: 1,
    borderColor: glass.elevated.border,
    borderTopColor: glass.elevated.highlightBorder,
    borderRadius: 20,
    overflow: "hidden",
  },
  pill: {
    backgroundColor: glass.thin.background,
    borderWidth: 1,
    borderColor: glass.thin.border,
    borderRadius: 9999,
    overflow: "hidden",
  },
});
