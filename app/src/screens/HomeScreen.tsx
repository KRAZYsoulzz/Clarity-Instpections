/**
 * HomeScreen — Job list with glass cards
 *
 * Thin screen — delegates to JobCard, JobCreator, and stores.
 */

import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, { useCallback, useState } from "react";
import {
    FlatList,
    RefreshControl,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import Animated from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "../components/ui/GlassCard";
import { GlassModal } from "../components/ui/GlassModal";
import { PremiumButton } from "../components/ui/PremiumButton";
import type { RootStackParamList } from "../navigation";
import { useAuthStore } from "../stores/useAuthStore";
import { useJobStore } from "../stores/useJobStore";
import { useSyncStore } from "../stores/useSyncStore";
import {
    colors,
    hitSlop,
    listItemEnter,
    radii,
    spacing,
    typography,
} from "../theme";
import type { InspectionJob, JobStatus } from "../types/inspection";

type Props = NativeStackScreenProps<RootStackParamList, "Home">;

export default function HomeScreen({ navigation }: Props) {
  const { jobs, addJob } = useJobStore();
  const { user, logout } = useAuthStore();
  const syncStatus = useSyncStore((s) => s.status);
  const [search, setSearch] = useState("");
  const [showNewJob, setShowNewJob] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  const filteredJobs = jobs.filter(
    (j) =>
      j.address.toLowerCase().includes(search.toLowerCase()) ||
      j.claimNumber?.toLowerCase().includes(search.toLowerCase()) ||
      j.homeownerName?.toLowerCase().includes(search.toLowerCase()),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    // TODO: trigger sync
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const statusColor = (s: JobStatus) => {
    switch (s) {
      case "new":
        return colors.accent;
      case "in_progress":
        return colors.warning;
      case "review":
        return "#AF52DE";
      case "completed":
        return colors.success;
      case "synced":
        return colors.textTertiary;
    }
  };

  const renderJob = ({
    item,
    index,
  }: {
    item: InspectionJob;
    index: number;
  }) => (
    <Animated.View entering={listItemEnter(index)} style={styles.cardWrapper}>
      <GlassCard
        onPress={() => {
          if (
            item.status === "review" ||
            item.status === "completed" ||
            item.status === "synced"
          ) {
            navigation.navigate("Review", { jobId: item.id });
          } else {
            navigation.navigate("Inspection", { jobId: item.id });
          }
        }}
      >
        <View style={styles.jobHeader}>
          <View style={styles.jobInfo}>
            <Text style={styles.jobAddress} numberOfLines={1}>
              {item.address}
            </Text>
            <Text style={styles.jobMeta}>
              {item.claimNumber ? `#${item.claimNumber}` : item.jobType}
              {item.homeownerName ? ` · ${item.homeownerName}` : ""}
            </Text>
          </View>
          <View
            style={[
              styles.statusBadge,
              { backgroundColor: statusColor(item.status) + "20" },
            ]}
          >
            <View
              style={[
                styles.statusDot,
                { backgroundColor: statusColor(item.status) },
              ]}
            />
            <Text
              style={[styles.statusText, { color: statusColor(item.status) }]}
            >
              {item.status.replace("_", " ")}
            </Text>
          </View>
        </View>

        <View style={styles.jobStats}>
          <View style={styles.stat}>
            <Ionicons
              name="camera-outline"
              size={14}
              color={colors.textTertiary}
            />
            <Text style={styles.statText}>
              {item.items.reduce(
                (sum, it) => sum + (it.photos?.length || 0),
                0,
              )}
            </Text>
          </View>
          <View style={styles.stat}>
            <Ionicons
              name="layers-outline"
              size={14}
              color={colors.textTertiary}
            />
            <Text style={styles.statText}>
              {new Set(item.items.map((it) => it.zoneId)).size} zones
            </Text>
          </View>
          <Text style={styles.jobDate}>
            {new Date(item.createdAt).toLocaleDateString()}
          </Text>
        </View>
      </GlassCard>
    </Animated.View>
  );

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.greeting}>
            Hello, {user?.username || "Inspector"}
          </Text>
          <Text style={styles.title}>Jobs</Text>
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            onPress={() => navigation.navigate("Settings")}
            hitSlop={hitSlop}
          >
            <Ionicons
              name="cog-outline"
              size={24}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </View>

      {/* Search */}
      <View style={styles.searchContainer}>
        <Ionicons
          name="search"
          size={16}
          color={colors.textTertiary}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search jobs..."
          placeholderTextColor={colors.textTertiary}
          value={search}
          onChangeText={setSearch}
        />
        {search.length > 0 && (
          <TouchableOpacity onPress={() => setSearch("")}>
            <Ionicons
              name="close-circle"
              size={18}
              color={colors.textTertiary}
            />
          </TouchableOpacity>
        )}
      </View>

      {/* Sync indicator */}
      {syncStatus !== "idle" && (
        <View style={styles.syncBar}>
          <View
            style={[
              styles.syncDot,
              {
                backgroundColor:
                  syncStatus === "syncing"
                    ? colors.accent
                    : syncStatus === "error"
                      ? colors.danger
                      : colors.warning,
              },
            ]}
          />
          <Text style={styles.syncText}>
            {syncStatus === "syncing"
              ? "Syncing..."
              : syncStatus === "error"
                ? "Sync failed"
                : "Offline — changes queued"}
          </Text>
        </View>
      )}

      {/* Job list */}
      <FlatList
        data={filteredJobs}
        keyExtractor={(item) => item.id}
        renderItem={renderJob}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={colors.accent}
          />
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons
              name="briefcase-outline"
              size={48}
              color={colors.textTertiary}
            />
            <Text style={styles.emptyText}>No jobs yet</Text>
            <Text style={styles.emptySubtext}>
              Tap + to create your first inspection
            </Text>
          </View>
        }
      />

      {/* FAB */}
      <TouchableOpacity
        style={styles.fab}
        onPress={() => setShowNewJob(true)}
        activeOpacity={0.8}
      >
        <Ionicons name="add" size={28} color="#fff" />
      </TouchableOpacity>

      {/* New Job Modal */}
      <GlassModal
        visible={showNewJob}
        onClose={() => setShowNewJob(false)}
        title="New Inspection"
      >
        <NewJobForm
          onSubmit={(job) => {
            addJob(job);
            setShowNewJob(false);
          }}
        />
      </GlassModal>
    </SafeAreaView>
  );
}

/** Inline new job form */
function NewJobForm({ onSubmit }: { onSubmit: (job: InspectionJob) => void }) {
  const [address, setAddress] = useState("");
  const [claimNumber, setClaimNumber] = useState("");
  const [homeownerName, setHomeownerName] = useState("");
  const user = useAuthStore((s) => s.user);

  const handleSubmit = () => {
    if (!address.trim()) return;
    const job: InspectionJob = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      address: address.trim(),
      claimNumber: claimNumber.trim() || undefined,
      homeownerName: homeownerName.trim() || undefined,
      jobType: "Wind / Hail",
      status: "new",
      assignedTo: user?.username,
      items: [],
      createdAt: new Date().toISOString(),
      localOnly: true,
    };
    onSubmit(job);
  };

  return (
    <ScrollView
      contentContainerStyle={formStyles.container}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={formStyles.label}>Property Address *</Text>
      <TextInput
        style={formStyles.input}
        value={address}
        onChangeText={setAddress}
        placeholder="123 Main St, City, ST 12345"
        placeholderTextColor={colors.textTertiary}
      />

      {/* ... other inputs ... */}
      <Text style={formStyles.label}>Claim Number</Text>
      <TextInput
        style={formStyles.input}
        value={claimNumber}
        onChangeText={setClaimNumber}
        placeholder="Optional"
        placeholderTextColor={colors.textTertiary}
      />

      <Text style={formStyles.label}>Homeowner Name</Text>
      <TextInput
        style={formStyles.input}
        value={homeownerName}
        onChangeText={setHomeownerName}
        placeholder="Optional"
        placeholderTextColor={colors.textTertiary}
      />

      <TouchableOpacity
        style={[
          formStyles.submitButton,
          !address.trim() && formStyles.submitButtonDisabled,
        ]}
        onPress={handleSubmit}
        activeOpacity={0.8}
        disabled={!address.trim()}
      >
        <Text style={formStyles.submitButtonText}>Create Inspection</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const formStyles = StyleSheet.create({
  container: { paddingVertical: spacing.md },
  label: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    height: 48,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    color: colors.textPrimary,
    fontSize: 16,
  },
  submitButton: {
    height: 52,
    backgroundColor: colors.accent,
    borderRadius: radii.sm,
    alignItems: "center",
    justifyContent: "center",
    marginTop: spacing["2xl"],
  },
  submitButtonDisabled: {
    opacity: 0.5,
  },
  submitButtonText: {
    ...typography.label,
    fontSize: 17,
    color: "#fff",
  },
});

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.black },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingHorizontal: spacing["2xl"],
    paddingTop: spacing.md,
    paddingBottom: spacing.lg,
  },
  greeting: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  title: {
    ...typography.displayLarge,
    color: colors.textPrimary,
  },
  headerActions: {
    flexDirection: "row",
    gap: spacing.lg,
    paddingBottom: spacing.sm,
  },
  searchContainer: {
    flexDirection: "row",
    alignItems: "center",
    marginHorizontal: spacing["2xl"],
    marginBottom: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    height: 40,
  },
  searchIcon: { marginRight: spacing.sm },
  searchInput: {
    flex: 1,
    color: colors.textPrimary,
    fontSize: 15,
  },
  syncBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing["2xl"],
    paddingBottom: spacing.md,
    gap: spacing.sm,
  },
  syncDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  syncText: {
    ...typography.labelSmall,
    color: colors.textSecondary,
  },
  list: {
    paddingHorizontal: spacing["2xl"],
    paddingBottom: 100,
  },
  cardWrapper: {
    marginBottom: spacing.md,
  },
  jobHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
  },
  jobInfo: { flex: 1, marginRight: spacing.md },
  jobAddress: {
    ...typography.titleMedium,
    color: colors.textPrimary,
  },
  jobMeta: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: spacing.xxs,
  },
  statusBadge: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radii.full,
    gap: spacing.xs,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    ...typography.labelSmall,
    textTransform: "capitalize",
  },
  jobStats: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: spacing.md,
    gap: spacing.lg,
  },
  stat: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
  },
  statText: {
    ...typography.labelSmall,
    color: colors.textTertiary,
  },
  jobDate: {
    ...typography.labelSmall,
    color: colors.textTertiary,
    marginLeft: "auto",
  },
  empty: {
    alignItems: "center",
    paddingTop: spacing["6xl"],
    gap: spacing.md,
  },
  emptyText: {
    ...typography.titleMedium,
    color: colors.textSecondary,
  },
  emptySubtext: {
    ...typography.bodySmall,
    color: colors.textTertiary,
  },
  fab: {
    position: "absolute",
    bottom: 32,
    right: 24,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.accent,
    alignItems: "center",
    justifyContent: "center",
    shadowColor: colors.accent,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 12,
    elevation: 8,
  },
});
