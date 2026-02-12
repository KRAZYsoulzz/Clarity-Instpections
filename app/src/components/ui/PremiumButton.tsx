/**
 * PremiumButton — The only button you need
 *
 * Scale-down press animation, optional haptic, optional loading state.
 * Minimal by default — no garish gradients or overdesigned states.
 */

import * as Haptics from "expo-haptics";
import React from "react";
import { ActivityIndicator, StyleSheet, Text, ViewStyle } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
} from "react-native-reanimated";

import { colors, radii, springTo } from "../../theme";

type ButtonVariant = "filled" | "outline" | "ghost" | "danger";
type ButtonSize = "sm" | "md" | "lg";

interface PremiumButtonProps {
  label: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  icon?: React.ReactNode;
  loading?: boolean;
  disabled?: boolean;
  haptic?: boolean;
  style?: ViewStyle;
  fullWidth?: boolean;
}

const sizeMap: Record<
  ButtonSize,
  { height: number; px: number; fontSize: number }
> = {
  sm: { height: 34, px: 14, fontSize: 13 },
  md: { height: 44, px: 20, fontSize: 15 },
  lg: { height: 52, px: 24, fontSize: 17 },
};

export function PremiumButton({
  label,
  onPress,
  variant = "filled",
  size = "md",
  icon,
  loading = false,
  disabled = false,
  haptic = true,
  style,
  fullWidth = false,
}: PremiumButtonProps) {
  const scale = useSharedValue(1);
  const s = sizeMap[size];

  const doHaptic = () => {
    if (haptic) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
  };

  const tapGesture = Gesture.Tap()
    .enabled(!disabled && !loading)
    .onBegin(() => {
      scale.value = springTo(0.96, "micro");
    })
    .onFinalize(() => {
      scale.value = springTo(1, "snappy");
    })
    .onEnd(() => {
      if (haptic) runOnJS(doHaptic)();
      runOnJS(onPress)();
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const variantStyles = getVariantStyles(variant, disabled);

  return (
    <GestureDetector gesture={tapGesture}>
      <Animated.View
        style={[
          styles.base,
          {
            height: s.height,
            paddingHorizontal: s.px,
            ...variantStyles.container,
          },
          fullWidth && { alignSelf: "stretch" },
          animatedStyle,
          style,
        ]}
      >
        {loading ? (
          <ActivityIndicator size="small" color={variantStyles.textColor} />
        ) : (
          <>
            {icon && <Animated.View style={styles.icon}>{icon}</Animated.View>}
            <Text
              style={[
                styles.label,
                { fontSize: s.fontSize, color: variantStyles.textColor },
              ]}
            >
              {label}
            </Text>
          </>
        )}
      </Animated.View>
    </GestureDetector>
  );
}

function getVariantStyles(variant: ButtonVariant, disabled: boolean) {
  const opacity = disabled ? 0.4 : 1;

  switch (variant) {
    case "filled":
      return {
        container: {
          backgroundColor: colors.accent,
          opacity,
        } as ViewStyle,
        textColor: "#FFFFFF",
      };
    case "outline":
      return {
        container: {
          backgroundColor: "transparent",
          borderWidth: 1,
          borderColor: colors.borderLight,
          opacity,
        } as ViewStyle,
        textColor: colors.textPrimary,
      };
    case "ghost":
      return {
        container: {
          backgroundColor: "transparent",
          opacity,
        } as ViewStyle,
        textColor: colors.accent,
      };
    case "danger":
      return {
        container: {
          backgroundColor: colors.dangerLight,
          opacity,
        } as ViewStyle,
        textColor: colors.danger,
      };
  }
}

const styles = StyleSheet.create({
  base: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radii.sm,
    gap: 8,
  },
  label: {
    fontWeight: "600",
    letterSpacing: -0.24,
  },
  icon: {
    marginRight: 2,
  },
});
