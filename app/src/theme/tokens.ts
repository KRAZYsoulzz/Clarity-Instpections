/**
 * Clarity Inspections — Design Tokens
 *
 * Apple-caliber design system built on a 4px grid.
 * True black base, liquid glass surfaces, one accent color.
 */

export const colors = {
  // Base
  black: "#000000",
  surface: "#0A0A0A",
  surfaceElevated: "#111111",
  surfaceHigh: "#1A1A1A",

  // Accent
  accent: "#007AFF",
  accentLight: "rgba(0, 122, 255, 0.15)",
  accentMuted: "rgba(0, 122, 255, 0.08)",

  // Semantic
  success: "#34C759",
  successLight: "rgba(52, 199, 89, 0.15)",
  warning: "#FF9500",
  warningLight: "rgba(255, 149, 0, 0.15)",
  danger: "#FF3B30",
  dangerLight: "rgba(255, 59, 48, 0.15)",

  // Text
  textPrimary: "#FFFFFF",
  textSecondary: "rgba(255, 255, 255, 0.55)",
  textTertiary: "rgba(255, 255, 255, 0.30)",
  textInverse: "#000000",

  // Borders & Separators
  border: "rgba(255, 255, 255, 0.08)",
  borderLight: "rgba(255, 255, 255, 0.12)",
  borderAccent: "rgba(0, 122, 255, 0.30)",
  separator: "rgba(255, 255, 255, 0.06)",
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  "2xl": 24,
  "3xl": 32,
  "4xl": 40,
  "5xl": 48,
  "6xl": 64,
} as const;

export const radii = {
  xs: 6,
  sm: 10,
  md: 14,
  lg: 20,
  xl: 24,
  full: 9999,
} as const;

export const typography = {
  // Display
  displayLarge: {
    fontSize: 34,
    fontWeight: "800" as const,
    letterSpacing: 0.37,
    lineHeight: 41,
  },
  displayMedium: {
    fontSize: 28,
    fontWeight: "700" as const,
    letterSpacing: 0.36,
    lineHeight: 34,
  },

  // Titles
  titleLarge: {
    fontSize: 22,
    fontWeight: "700" as const,
    letterSpacing: 0.35,
    lineHeight: 28,
  },
  titleMedium: {
    fontSize: 17,
    fontWeight: "600" as const,
    letterSpacing: -0.41,
    lineHeight: 22,
  },
  titleSmall: {
    fontSize: 15,
    fontWeight: "600" as const,
    letterSpacing: -0.24,
    lineHeight: 20,
  },

  // Body
  bodyLarge: {
    fontSize: 17,
    fontWeight: "400" as const,
    letterSpacing: -0.41,
    lineHeight: 22,
  },
  bodyMedium: {
    fontSize: 15,
    fontWeight: "400" as const,
    letterSpacing: -0.24,
    lineHeight: 20,
  },
  bodySmall: {
    fontSize: 13,
    fontWeight: "400" as const,
    letterSpacing: -0.08,
    lineHeight: 18,
  },

  // Labels
  label: {
    fontSize: 13,
    fontWeight: "600" as const,
    letterSpacing: -0.08,
    lineHeight: 18,
  },
  labelSmall: {
    fontSize: 11,
    fontWeight: "600" as const,
    letterSpacing: 0.06,
    lineHeight: 13,
  },

  // Mono
  mono: {
    fontSize: 13,
    fontWeight: "500" as const,
    fontFamily: "monospace",
    letterSpacing: 0,
    lineHeight: 18,
  },
} as const;

export const shadows = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.2,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.25,
    shadowRadius: 24,
    elevation: 8,
  },
  glow: (color: string) => ({
    shadowColor: color,
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 6,
  }),
} as const;

export const hitSlop = { top: 12, bottom: 12, left: 12, right: 12 };
