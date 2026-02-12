/**
 * ChipSelector — Horizontal scrolling chip selection
 *
 * Used for filters, tag categories, quick actions.
 * Selected state smoothly transitions with spring animation.
 */

import * as Haptics from "expo-haptics";
import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
    runOnJS,
    useAnimatedStyle,
    useSharedValue,
} from "react-native-reanimated";

import { colors, glass, radii, springTo } from "../../theme";

interface ChipOption {
  id: string;
  label: string;
  icon?: string; // emoji or icon name
}

interface ChipSelectorProps {
  options: ChipOption[];
  selected: string | string[];
  onSelect: (id: string) => void;
  multiSelect?: boolean;
  scrollable?: boolean;
}

export function ChipSelector({
  options,
  selected,
  onSelect,
  multiSelect = false,
  scrollable = true,
}: ChipSelectorProps) {
  const selectedSet = new Set(Array.isArray(selected) ? selected : [selected]);

  const content = options.map((opt) => (
    <Chip
      key={opt.id}
      option={opt}
      isSelected={selectedSet.has(opt.id)}
      onPress={() => onSelect(opt.id)}
    />
  ));

  if (scrollable) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {content}
      </ScrollView>
    );
  }

  return <View style={styles.wrapContent}>{content}</View>;
}

function Chip({
  option,
  isSelected,
  onPress,
}: {
  option: ChipOption;
  isSelected: boolean;
  onPress: () => void;
}) {
  const scale = useSharedValue(1);

  const tapGesture = Gesture.Tap()
    .onBegin(() => {
      scale.value = springTo(0.93, "micro");
    })
    .onFinalize(() => {
      scale.value = springTo(1, "bouncy");
    })
    .onEnd(() => {
      runOnJS(Haptics.impactAsync)(Haptics.ImpactFeedbackStyle.Light);
      runOnJS(onPress)();
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  return (
    <GestureDetector gesture={tapGesture}>
      <Animated.View
        style={[styles.chip, isSelected && styles.chipSelected, animatedStyle]}
      >
        {option.icon && <Text style={styles.chipIcon}>{option.icon}</Text>}
        <Text
          style={[styles.chipLabel, isSelected && styles.chipLabelSelected]}
        >
          {option.label}
        </Text>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 4,
  },
  wrapContent: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingVertical: 4,
  },
  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: radii.full,
    backgroundColor: glass.thin.background,
    borderWidth: 1,
    borderColor: glass.thin.border,
  },
  chipSelected: {
    backgroundColor: colors.accentLight,
    borderColor: colors.borderAccent,
  },
  chipIcon: {
    fontSize: 14,
  },
  chipLabel: {
    fontSize: 13,
    fontWeight: "600",
    color: colors.textSecondary,
    letterSpacing: -0.08,
  },
  chipLabelSelected: {
    color: colors.accent,
  },
});
