/**
 * PhotoReviewOverlay — Full-screen photo preview after capture
 *
 * Options: Tag → TagWizard, Discard, or Confirm.
 * Uses spring animation for enter/exit.
 */

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
    Dimensions,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, { FadeIn, FadeOut, ZoomIn } from "react-native-reanimated";

import { useHaptic } from "../../hooks/useHaptic";
import { colors, radii, spacing, typography } from "../../theme";
import type { PhotoTags } from "../../types/tags";
import type { CapturedPhoto } from "../camera/CameraEngine";

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get("window");

interface PhotoReviewOverlayProps {
  photo: CapturedPhoto;
  onConfirm: (tags?: PhotoTags) => void;
  onDiscard: () => void;
  onTag: () => void;
  tags?: PhotoTags;
  visible: boolean;
}

export function PhotoReviewOverlay({
  photo,
  onConfirm,
  onDiscard,
  onTag,
  tags,
  visible,
}: PhotoReviewOverlayProps) {
  const haptic = useHaptic();

  if (!visible) return null;

  return (
    <Animated.View
      entering={FadeIn.duration(200)}
      exiting={FadeOut.duration(150)}
      style={styles.container}
    >
      {/* Photo */}
      <Animated.View
        entering={ZoomIn.duration(300)}
        style={styles.imageContainer}
      >
        <Image
          source={{ uri: photo.uri }}
          style={styles.image}
          resizeMode="contain"
        />
      </Animated.View>

      {/* Tag summary */}
      {tags && (
        <Animated.View entering={FadeIn.delay(200)} style={styles.tagSummary}>
          {tags.category && (
            <View style={styles.tagChip}>
              <Text style={styles.tagText}>{tags.category}</Text>
            </View>
          )}
          {tags.item && (
            <View style={styles.tagChip}>
              <Text style={styles.tagText}>{tags.item}</Text>
            </View>
          )}
          {tags.damaged !== undefined && (
            <View
              style={[styles.tagChip, tags.damaged && styles.tagChipDamaged]}
            >
              <Text
                style={[styles.tagText, tags.damaged && styles.tagTextDamaged]}
              >
                {tags.damaged ? "Damaged" : "No Damage"}
              </Text>
            </View>
          )}
        </Animated.View>
      )}

      {/* Actions */}
      <View style={styles.actions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            haptic.warning();
            onDiscard();
          }}
        >
          <Ionicons name="trash-outline" size={22} color={colors.danger} />
          <Text style={[styles.actionLabel, { color: colors.danger }]}>
            Discard
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={() => {
            haptic.selection();
            onTag();
          }}
        >
          <Ionicons name="pricetag-outline" size={22} color={colors.accent} />
          <Text style={[styles.actionLabel, { color: colors.accent }]}>
            Tag
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionBtn, styles.confirmBtn]}
          onPress={() => {
            haptic.success();
            onConfirm(tags);
          }}
        >
          <Ionicons name="checkmark-circle" size={28} color={colors.success} />
          <Text style={[styles.actionLabel, { color: colors.success }]}>
            Keep
          </Text>
        </TouchableOpacity>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.95)",
    zIndex: 100,
  },
  imageContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  image: {
    width: SCREEN_W,
    height: SCREEN_H * 0.65,
  },
  tagSummary: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 8,
    paddingHorizontal: spacing["2xl"],
    paddingBottom: spacing.lg,
  },
  tagChip: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.full,
    backgroundColor: "rgba(255,255,255,0.08)",
    borderWidth: 1,
    borderColor: "rgba(255,255,255,0.12)",
  },
  tagChipDamaged: {
    backgroundColor: colors.dangerLight,
    borderColor: "rgba(255, 59, 48, 0.3)",
  },
  tagText: {
    ...typography.labelSmall,
    color: colors.textSecondary,
  },
  tagTextDamaged: {
    color: colors.danger,
  },
  actions: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "flex-end",
    gap: spacing["3xl"],
    paddingBottom: spacing["5xl"],
    paddingHorizontal: spacing["2xl"],
  },
  actionBtn: {
    alignItems: "center",
    gap: 6,
    padding: spacing.md,
  },
  confirmBtn: {
    transform: [{ scale: 1.1 }],
  },
  actionLabel: {
    ...typography.labelSmall,
    letterSpacing: 0.3,
  },
});
