/**
 * Clarity Inspections — Animation Presets
 *
 * Spring-based motion inspired by Apple Human Interface Guidelines.
 * All animations use springs — no linear easing.
 */

import {
    Easing,
    FadeIn,
    FadeInDown,
    FadeInUp,
    FadeOut,
    FadeOutDown,
    FadeOutUp,
    SlideInDown,
    SlideOutDown,
    withSpring,
    WithSpringConfig,
    withTiming,
    WithTimingConfig,
} from "react-native-reanimated";

// ─── Spring Configs ─────────────────────────────────────────

export const springs = {
  /** Page transitions, modal presentations */
  gentle: {
    damping: 20,
    stiffness: 120,
    mass: 1,
  } satisfies WithSpringConfig,

  /** Button presses, chip selections */
  snappy: {
    damping: 15,
    stiffness: 200,
    mass: 0.8,
  } satisfies WithSpringConfig,

  /** Playful bounces, pill animations */
  bouncy: {
    damping: 12,
    stiffness: 150,
    mass: 0.7,
  } satisfies WithSpringConfig,

  /** Micro-interactions, very quick */
  micro: {
    damping: 20,
    stiffness: 300,
    mass: 0.5,
  } satisfies WithSpringConfig,
} as const;

// ─── Timing Configs ─────────────────────────────────────────

export const timing = {
  fast: {
    duration: 150,
    easing: Easing.bezier(0.25, 0.1, 0.25, 1),
  } satisfies WithTimingConfig,

  normal: {
    duration: 250,
    easing: Easing.bezier(0.25, 0.1, 0.25, 1),
  } satisfies WithTimingConfig,

  slow: {
    duration: 400,
    easing: Easing.bezier(0.25, 0.1, 0.25, 1),
  } satisfies WithTimingConfig,
} as const;

// ─── Layout Animations ─────────────────────────────────────

/** Staggered fade-in for list items */
export const listItemEnter = (index: number) =>
  FadeInDown.delay(index * 30)
    .duration(300)
    .springify()
    .damping(18)
    .stiffness(120);

export const listItemExit = FadeOutDown.duration(200);

/** Modal presentation */
export const modalEnter = SlideInDown.springify().damping(20).stiffness(120);

export const modalExit = SlideOutDown.duration(250);

/** Subtle fade */
export const fadeIn = FadeIn.duration(200);
export const fadeOut = FadeOut.duration(150);
export const fadeInUp = FadeInUp.duration(250).springify().damping(18);
export const fadeOutUp = FadeOutUp.duration(200);

// ─── Helpers ────────────────────────────────────────────────

export function springTo(
  value: number,
  config: keyof typeof springs = "snappy",
) {
  "worklet";
  return withSpring(value, springs[config]);
}

export function timeTo(value: number, config: keyof typeof timing = "normal") {
  "worklet";
  return withTiming(value, timing[config]);
}
