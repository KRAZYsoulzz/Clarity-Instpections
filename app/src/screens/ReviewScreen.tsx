/**
 * ReviewScreen — Inspection Summary + AI Narrative
 */

import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useMemo, useState } from "react";
import {
    ActivityIndicator,
    ScrollView,
    StyleSheet,
    Text,
    View,
} from "react-native";
import Animated, { FadeIn, FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "../components/ui/GlassCard";
import { PremiumButton } from "../components/ui/PremiumButton";
import type { RootStackParamList } from "../navigation";
import { useJobStore } from "../stores/useJobStore";
import { colors, spacing, typography } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Review">;

export default function ReviewScreen({ navigation, route }: Props) {
  const { jobId } = route.params;
  const job = useJobStore((s) => s.getJob(jobId));
  const updateJob = useJobStore((s) => s.updateJob);
  const [generatingNarrative, setGeneratingNarrative] = useState(false);

  const stats = useMemo(() => {
    if (!job) return { photos: 0, zones: 0, items: 0, damaged: 0 };
    const items = job.items || [];
    const photos = items.reduce((sum, it) => sum + (it.photos?.length || 0), 0);
    const zones = new Set(items.map((it) => it.zoneId)).size;
    const damaged = items.filter((it) =>
      it.photos?.some((p) => p.tags?.damaged),
    ).length;
    return { photos, zones, items: items.length, damaged };
  }, [job]);

  const generateNarrative = async () => {
    setGeneratingNarrative(true);
    // TODO: integrate GeminiService
    setTimeout(() => {
      updateJob(jobId, {
        narrative:
          "AI narrative will be generated here using GeminiService.generateNarrative()",
      });
      setGeneratingNarrative(false);
    }, 2000);
  };

  if (!job) {
    return (
      <SafeAreaView style={styles.container}>
        <Text style={styles.errorText}>Job not found</Text>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <ScrollView
        contentContainerStyle={styles.scroll}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Animated.View entering={FadeIn.duration(300)} style={styles.header}>
          <PremiumButton
            label=""
            variant="ghost"
            size="sm"
            icon={
              <Ionicons name="chevron-back" size={20} color={colors.accent} />
            }
            onPress={() => navigation.goBack()}
          />
          <Text style={styles.title}>Review</Text>
          <View style={{ width: 44 }} />
        </Animated.View>

        {/* Address */}
        <Animated.View entering={FadeInDown.delay(50).duration(400)}>
          <Text style={styles.address}>{job.address}</Text>
          {job.claimNumber && (
            <Text style={styles.claim}>Claim #{job.claimNumber}</Text>
          )}
        </Animated.View>

        {/* Stats Grid */}
        <Animated.View
          entering={FadeInDown.delay(100).duration(400)}
          style={styles.statsGrid}
        >
          <StatCard
            label="Photos"
            value={stats.photos}
            icon="camera"
            color={colors.accent}
          />
          <StatCard
            label="Zones"
            value={stats.zones}
            icon="layers"
            color="#AF52DE"
          />
          <StatCard
            label="Items"
            value={stats.items}
            icon="list"
            color={colors.warning}
          />
          <StatCard
            label="Damaged"
            value={stats.damaged}
            icon="alert-circle"
            color={colors.danger}
          />
        </Animated.View>

        {/* Narrative */}
        <Animated.View entering={FadeInDown.delay(200).duration(400)}>
          <GlassCard>
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionTitle}>Narrative Summary</Text>
              <Text style={styles.sparkle}>✦</Text>
            </View>
            {job.narrative ? (
              <Text style={styles.narrative}>{job.narrative}</Text>
            ) : (
              <View style={styles.narrativeEmpty}>
                {generatingNarrative ? (
                  <>
                    <ActivityIndicator size="small" color={colors.accent} />
                    <Text style={styles.narrativeEmptyText}>Generating...</Text>
                  </>
                ) : (
                  <>
                    <Text style={styles.narrativeEmptyText}>
                      Generate an AI summary of this inspection
                    </Text>
                    <PremiumButton
                      label="Generate"
                      onPress={generateNarrative}
                      variant="outline"
                      size="sm"
                      icon={<Text style={{ fontSize: 12 }}>✦</Text>}
                    />
                  </>
                )}
              </View>
            )}
          </GlassCard>
        </Animated.View>

        {/* Actions */}
        <Animated.View
          entering={FadeInDown.delay(300).duration(400)}
          style={styles.actions}
        >
          <PremiumButton
            label="Generate Report"
            onPress={() => {
              // TODO: trigger report generation
            }}
            fullWidth
            size="lg"
            icon={<Ionicons name="document-text" size={18} color="#fff" />}
          />
          <PremiumButton
            label="Sync to Cloud"
            onPress={() => {
              updateJob(jobId, {
                status: "synced",
                syncedAt: new Date().toISOString(),
              });
            }}
            variant="outline"
            fullWidth
            size="lg"
            icon={
              <Ionicons
                name="cloud-upload-outline"
                size={18}
                color={colors.accent}
              />
            }
          />
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  );
}

function StatCard({
  label,
  value,
  icon,
  color,
}: {
  label: string;
  value: number;
  icon: string;
  color: string;
}) {
  return (
    <GlassCard style={styles.statCard}>
      <Ionicons name={icon as any} size={18} color={color} />
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </GlassCard>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.black },
  scroll: { paddingHorizontal: spacing["2xl"], paddingBottom: spacing["5xl"] },
  errorText: {
    ...typography.bodyLarge,
    color: colors.danger,
    textAlign: "center",
    marginTop: 100,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
  },
  title: { ...typography.titleMedium, color: colors.textPrimary },
  address: {
    ...typography.titleLarge,
    color: colors.textPrimary,
    marginTop: spacing.sm,
  },
  claim: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },

  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: spacing.md,
    marginVertical: spacing["2xl"],
  },
  statCard: {
    flex: 1,
    minWidth: "45%",
    alignItems: "center",
    paddingVertical: spacing.xl,
    gap: spacing.sm,
  },
  statValue: { ...typography.displayMedium },
  statLabel: { ...typography.labelSmall, color: colors.textTertiary },

  sectionHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  sectionTitle: { ...typography.titleSmall, color: colors.textPrimary },
  sparkle: { fontSize: 14, color: colors.accent },
  narrative: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    lineHeight: 22,
  },
  narrativeEmpty: {
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.lg,
  },
  narrativeEmptyText: {
    ...typography.bodySmall,
    color: colors.textTertiary,
    textAlign: "center",
  },

  actions: { gap: spacing.md, marginTop: spacing["2xl"] },
});
