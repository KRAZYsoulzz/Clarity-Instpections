/**
 * PhotoGallery — Grid view of photos with batch operations
 */

import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
    Dimensions,
    FlatList,
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, { FadeIn } from "react-native-reanimated";

import { useHaptic } from "../../hooks/useHaptic";
import { colors, radii, spacing, typography } from "../../theme";
import type { Photo } from "../../types/inspection";
import { GlassModal } from "../ui/GlassModal";
import { PremiumButton } from "../ui/PremiumButton";

const { width: SCREEN_W } = Dimensions.get("window");
const THUMB_SIZE = (SCREEN_W - 48 - 16) / 3; // 3 cols, padding, gaps

interface PhotoGalleryProps {
  photos: Photo[];
  visible: boolean;
  onClose: () => void;
  onDelete?: (index: number) => void;
  onPhotoPress?: (index: number) => void;
  title?: string;
}

export function PhotoGallery({
  photos,
  visible,
  onClose,
  onDelete,
  onPhotoPress,
  title = "Photos",
}: PhotoGalleryProps) {
  const haptic = useHaptic();
  const [selectedIndices, setSelectedIndices] = useState<Set<number>>(
    new Set(),
  );
  const [selectMode, setSelectMode] = useState(false);

  const toggleSelect = (index: number) => {
    haptic.selection();
    const next = new Set(selectedIndices);
    if (next.has(index)) next.delete(index);
    else next.add(index);
    setSelectedIndices(next);
  };

  const deleteSelected = () => {
    haptic.warning();
    const sorted = [...selectedIndices].sort((a, b) => b - a);
    for (const idx of sorted) {
      onDelete?.(idx);
    }
    setSelectedIndices(new Set());
    setSelectMode(false);
  };

  return (
    <GlassModal
      visible={visible}
      onClose={() => {
        setSelectMode(false);
        setSelectedIndices(new Set());
        onClose();
      }}
      title={`${title} (${photos.length})`}
      fullScreen
    >
      {/* Toolbar */}
      <View style={styles.toolbar}>
        {selectMode ? (
          <>
            <PremiumButton
              label="Cancel"
              variant="ghost"
              size="sm"
              onPress={() => {
                setSelectMode(false);
                setSelectedIndices(new Set());
              }}
            />
            <Text style={styles.selectedCount}>
              {selectedIndices.size} selected
            </Text>
            <PremiumButton
              label="Delete"
              variant="danger"
              size="sm"
              onPress={deleteSelected}
              disabled={selectedIndices.size === 0}
            />
          </>
        ) : (
          <>
            <View />
            {photos.length > 0 && onDelete && (
              <PremiumButton
                label="Select"
                variant="ghost"
                size="sm"
                onPress={() => setSelectMode(true)}
              />
            )}
          </>
        )}
      </View>

      {/* Grid */}
      <FlatList
        data={photos}
        keyExtractor={(_, i) => i.toString()}
        numColumns={3}
        contentContainerStyle={styles.grid}
        showsVerticalScrollIndicator={false}
        renderItem={({ item: photo, index }) => (
          <Animated.View entering={FadeIn.delay(index * 20).duration(200)}>
            <TouchableOpacity
              style={styles.thumb}
              onPress={() => {
                if (selectMode) toggleSelect(index);
                else onPhotoPress?.(index);
              }}
              onLongPress={() => {
                haptic.medium();
                setSelectMode(true);
                toggleSelect(index);
              }}
              activeOpacity={0.7}
            >
              <Image source={{ uri: photo.uri }} style={styles.thumbImage} />

              {/* Tag indicator */}
              {photo.tags?.category && <View style={styles.tagDot} />}

              {/* Damage indicator */}
              {photo.tags?.damaged && (
                <View style={styles.damageIndicator}>
                  <Ionicons
                    name="alert-circle"
                    size={14}
                    color={colors.danger}
                  />
                </View>
              )}

              {/* Selection state */}
              {selectMode && (
                <View
                  style={[
                    styles.selectOverlay,
                    selectedIndices.has(index) && styles.selectOverlayActive,
                  ]}
                >
                  {selectedIndices.has(index) && (
                    <Ionicons
                      name="checkmark-circle"
                      size={24}
                      color={colors.accent}
                    />
                  )}
                </View>
              )}
            </TouchableOpacity>
          </Animated.View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name="images-outline"
              size={40}
              color={colors.textTertiary}
            />
            <Text style={styles.emptyText}>No photos yet</Text>
          </View>
        }
      />
    </GlassModal>
  );
}

const styles = StyleSheet.create({
  toolbar: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: spacing.md,
  },
  selectedCount: { ...typography.label, color: colors.accent },
  grid: { gap: 4, paddingBottom: spacing["4xl"] },
  thumb: {
    width: THUMB_SIZE,
    height: THUMB_SIZE,
    margin: 2,
    borderRadius: radii.xs,
    overflow: "hidden",
  },
  thumbImage: {
    width: "100%",
    height: "100%",
  },
  tagDot: {
    position: "absolute",
    top: 6,
    right: 6,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.accent,
  },
  damageIndicator: {
    position: "absolute",
    bottom: 6,
    left: 6,
  },
  selectOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  selectOverlayActive: {
    backgroundColor: "rgba(0, 122, 255, 0.20)",
    borderWidth: 2,
    borderColor: colors.accent,
    borderRadius: radii.xs,
  },
  empty: {
    alignItems: "center",
    paddingTop: spacing["6xl"],
    gap: spacing.md,
  },
  emptyText: {
    ...typography.bodyMedium,
    color: colors.textTertiary,
  },
});
