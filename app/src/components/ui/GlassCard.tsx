/**
 * GlassCard — Primary surface component
 *
 * Frosted glass card with configurable preset, optional press handling,
 * and subtle highlight border at top edge for depth.
 */

import { BlurView } from "expo-blur";
import React from "react";
import { StyleSheet, ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
    useAnimatedStyle,
    useSharedValue,
} from "react-native-reanimated";

import { glass, GlassPreset, radii, springTo } from "../../theme";

interface GlassCardProps {
  children: React.ReactNode;
  preset?: GlassPreset;
  onPress?: () => void;
  borderRadius?: number;
  style?: ViewStyle;
  noPadding?: boolean;
}

export function GlassCard({
  children,
  preset = "card",
  onPress,
  borderRadius = radii.md,
  style,
  noPadding,
}: GlassCardProps) {
  const scale = useSharedValue(1);
  const g = glass[preset];

  const tapGesture = Gesture.Tap()
    .enabled(!!onPress)
    .onBegin(() => {
      scale.value = springTo(0.97, "micro");
    })
    .onFinalize(() => {
      scale.value = springTo(1, "snappy");
    })
    .onEnd(() => {
      if (onPress) onPress();
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const cardContent = (
    <Animated.View
      style={[
        styles.container,
        {
          borderRadius,
          backgroundColor: g.background,
          borderColor: g.border,
          borderTopColor: g.highlightBorder,
        },
        onPress ? animatedStyle : undefined,
        style,
      ]}
    >
      <BlurView
        intensity={g.blurIntensity}
        tint={g.blurTint}
        style={[StyleSheet.absoluteFill, { borderRadius }]}
      />
      <Animated.View style={[styles.content, noPadding && { padding: 0 }]}>
        {children}
      </Animated.View>
    </Animated.View>
  );

  if (!onPress) return cardContent;

  return (
    <GestureDetector gesture={tapGesture}>
      {cardContent}
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    overflow: "hidden",
  },
  content: {
    padding: 16,
    zIndex: 1,
  },
});
