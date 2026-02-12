/**
 * ZoneNavigator — Quick zone jumping modal
 */

import { Ionicons } from "@expo/vector-icons";
import React from "react";
import {
    FlatList,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, { FadeInRight } from "react-native-reanimated";

import type { Zone } from "../../constants/zones";
import { useHaptic } from "../../hooks/useHaptic";
import { useInspectionStore } from "../../stores/useInspectionStore";
import { colors, radii, spacing, typography } from "../../theme";
import type { InspectionItem } from "../../types/inspection";
import { GlassModal } from "../ui/GlassModal";

interface ZoneNavigatorProps {
  visible: boolean;
  onClose: () => void;
  flow: Zone[];
  items: InspectionItem[];
  onSelectZone: (zoneIndex: number) => void;
}

export function ZoneNavigator({
  visible,
  onClose,
  flow,
  items,
  onSelectZone,
}: ZoneNavigatorProps) {
  const haptic = useHaptic();
  const currentZoneIndex = useInspectionStore((s) => s.currentZoneIndex);

  const getZoneStats = (zoneId: string) => {
    const zoneItems = items.filter((it) => it.zoneId === zoneId);
    const photos = zoneItems.reduce(
      (sum, it) => sum + (it.photos?.length || 0),
      0,
    );
    return { items: zoneItems.length, photos };
  };

  return (
    <GlassModal visible={visible} onClose={onClose} title="Zones">
      <FlatList
        data={flow}
        keyExtractor={(z) => z.id}
        contentContainerStyle={styles.list}
        renderItem={({ item: zone, index }) => {
          const stats = getZoneStats(zone.id);
          const isCurrent = index === currentZoneIndex;
          const hasContent = stats.photos > 0;

          return (
            <Animated.View entering={FadeInRight.delay(index * 25)}>
              <TouchableOpacity
                style={[styles.zoneRow, isCurrent && styles.zoneRowActive]}
                onPress={() => {
                  haptic.selection();
                  onSelectZone(index);
                  onClose();
                }}
                activeOpacity={0.6}
              >
                <Text style={styles.zoneIcon}>{zone.icon}</Text>
                <View style={styles.zoneInfo}>
                  <Text
                    style={[
                      styles.zoneTitle,
                      isCurrent && styles.zoneTitleActive,
                    ]}
                  >
                    {zone.title}
                  </Text>
                  <Text style={styles.zoneSubs}>
                    {zone.subZones.length} sub-zones
                  </Text>
                </View>

                {hasContent ? (
                  <View style={styles.zoneStats}>
                    <Ionicons name="camera" size={12} color={colors.success} />
                    <Text style={styles.zoneStatsText}>{stats.photos}</Text>
                  </View>
                ) : (
                  <View style={[styles.zoneStats, styles.zoneStatsEmpty]}>
                    <Text style={styles.zoneStatsTextEmpty}>—</Text>
                  </View>
                )}

                {isCurrent && <View style={styles.currentDot} />}
              </TouchableOpacity>
            </Animated.View>
          );
        }}
      />
    </GlassModal>
  );
}

const styles = StyleSheet.create({
  list: { paddingBottom: spacing["4xl"] },
  zoneRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    borderRadius: radii.sm,
    gap: spacing.md,
  },
  zoneRowActive: {
    backgroundColor: colors.accentMuted,
  },
  zoneIcon: { fontSize: 20, width: 32, textAlign: "center" },
  zoneInfo: { flex: 1 },
  zoneTitle: { ...typography.titleSmall, color: colors.textPrimary },
  zoneTitleActive: { color: colors.accent },
  zoneSubs: {
    ...typography.labelSmall,
    color: colors.textTertiary,
    marginTop: 2,
  },
  zoneStats: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.successLight,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.full,
  },
  zoneStatsText: { ...typography.labelSmall, color: colors.success },
  zoneStatsEmpty: { backgroundColor: "rgba(255,255,255,0.04)" },
  zoneStatsTextEmpty: { ...typography.labelSmall, color: colors.textTertiary },
  currentDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.accent,
    marginLeft: spacing.xs,
  },
});
