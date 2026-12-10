/**
 * InspectionScreen — Core camera + inspection flow
 *
 * Composes CameraEngine, PhotoReviewOverlay, TagSelector,
 * DataForm, ZoneNavigator, and PhotoGallery.
 */

import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React, {
    useCallback,
    useEffect,
    useMemo,
    useRef,
    useState,
} from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, { FadeIn, FadeInUp } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
    CameraEngine,
    CameraEngineRef,
    CapturedPhoto,
    PhotoReviewOverlay,
} from "../components/camera";
import {
    DATA_FORM_CONFIGS,
    DataForm,
    PhotoGallery,
    TagSelector,
    ZoneNavigator,
} from "../components/domain";
import { INSPECTION_FLOW, getFlowForJobType } from "../constants/zones";
import { useHaptic } from "../hooks/useHaptic";
import type { RootStackParamList } from "../navigation";
import { useInspectionStore } from "../stores/useInspectionStore";
import { useJobStore } from "../stores/useJobStore";
import { colors, hitSlop, radii, spacing, typography } from "../theme";
import type { InspectionItem, Photo } from "../types/inspection";
import type { PhotoTags } from "../types/tags";

type Props = NativeStackScreenProps<RootStackParamList, "Inspection">;

export default function InspectionScreen({ navigation, route }: Props) {
  const { jobId } = route.params;
  const job = useJobStore((s) => s.getJob(jobId));
  const updateJob = useJobStore((s) => s.updateJob);
  const insets = useSafeAreaInsets();
  const haptic = useHaptic();
  const cameraRef = useRef<CameraEngineRef>(null);

  const {
    currentZoneIndex,
    currentSubZoneIndex,
    items,
    setItems,
    setZoneIndex,
    setSubZoneIndex,
    reset,
  } = useInspectionStore();

  // Modal states
  const [capturedPhoto, setCapturedPhoto] = useState<CapturedPhoto | null>(
    null,
  );
  const [showTagSelector, setShowTagSelector] = useState(false);
  const [showGallery, setShowGallery] = useState(false);
  const [showZoneNav, setShowZoneNav] = useState(false);
  const [pendingTags, setPendingTags] = useState<PhotoTags | undefined>();
  const [formValues, setFormValues] = useState<Record<string, any>>({});

  // Flow
  const flow = useMemo(
    () => (job ? getFlowForJobType(job.jobType) : INSPECTION_FLOW),
    [job?.jobType],
  );
  const currentZone = flow[currentZoneIndex];
  const currentSubZone = currentZone?.subZones?.[currentSubZoneIndex];

  // Init + cleanup
  useEffect(() => {
    if (job) {
      setItems(job.items || []);
      updateJob(jobId, { status: "in_progress" });
    }
    return () => reset();
  }, [jobId]);

  // Persist items back to job
  const saveItems = useCallback(
    (updated: InspectionItem[]) => {
      setItems(updated);
      updateJob(jobId, { items: updated, updatedAt: new Date().toISOString() });
    },
    [jobId],
  );

  // Stats
  const totalPhotos = useMemo(
    () => items.reduce((sum, it) => sum + (it.photos?.length || 0), 0),
    [items],
  );

  const currentZonePhotos = useMemo(
    () =>
      items
        .filter((it) => it.zoneId === currentZone?.id)
        .flatMap((it) => it.photos || []),
    [items, currentZone],
  );

  // ─── Handlers ──────────────────────────────────────────────

  const handleCapture = async () => {
    haptic.medium();
    const photo = await cameraRef.current?.takePicture();
    if (photo) {
      haptic.success();
      setCapturedPhoto(photo);
    }
  };

  const handlePhotoConfirm = (tags?: PhotoTags) => {
    if (!capturedPhoto || !currentZone) return;

    const photo: Photo = {
      uri: capturedPhoto.uri,
      timestamp: capturedPhoto.timestamp,
      w: capturedPhoto.width,
      h: capturedPhoto.height,
      tags: tags || pendingTags,
      zoneId: currentZone.id,
      subZoneId: currentSubZone?.id,
    };

    // Find or create the inspection item for this sub-zone
    const existingIdx = items.findIndex(
      (it) =>
        it.zoneId === currentZone.id &&
        it.subZoneId === (currentSubZone?.id || "default"),
    );

    const updated = [...items];
    if (existingIdx >= 0) {
      updated[existingIdx] = {
        ...updated[existingIdx],
        photos: [...(updated[existingIdx].photos || []), photo],
      };
    } else {
      updated.push({
        id: `${currentZone.id}-${currentSubZone?.id || "default"}-${Date.now()}`,
        zoneId: currentZone.id,
        subZoneId: currentSubZone?.id || "default",
        photos: [photo],
        data: {},
      });
    }

    saveItems(updated);
    setCapturedPhoto(null);
    setPendingTags(undefined);
  };

  const handlePhotoDiscard = () => {
    setCapturedPhoto(null);
    setPendingTags(undefined);
  };

  const handleTagSubmit = (tags: PhotoTags) => {
    setPendingTags(tags);
    setShowTagSelector(false);
  };

  const handleDeletePhoto = (index: number) => {
    const updated = [...items];
    const zoneItems = updated.filter((it) => it.zoneId === currentZone?.id);
    // Flatten, delete, unflatten
    let globalIdx = 0;
    for (const item of zoneItems) {
      if (!item.photos) continue;
      if (index < item.photos.length) {
        item.photos.splice(index, 1);
        break;
      }
      index -= item.photos.length;
    }
    saveItems(updated);
  };

  // ─── Sub-zone navigation ──────────────────────────────────

  const goNext = () => {
    haptic.light();
    const maxSub = (currentZone?.subZones?.length || 1) - 1;
    if (currentSubZoneIndex < maxSub) {
      setSubZoneIndex(currentSubZoneIndex + 1);
    } else if (currentZoneIndex < flow.length - 1) {
      setZoneIndex(currentZoneIndex + 1);
      setSubZoneIndex(0);
    }
  };

  const goPrev = () => {
    haptic.light();
    if (currentSubZoneIndex > 0) {
      setSubZoneIndex(currentSubZoneIndex - 1);
    } else if (currentZoneIndex > 0) {
      const prevZone = flow[currentZoneIndex - 1];
      setZoneIndex(currentZoneIndex - 1);
      setSubZoneIndex((prevZone.subZones?.length || 1) - 1);
    }
  };

  // ─── Data form config ─────────────────────────────────────

  const formConfig = currentSubZone
    ? DATA_FORM_CONFIGS[currentSubZone.id] || []
    : [];

  if (!job) {
    return (
      <View style={[styles.container, { paddingTop: insets.top }]}>
        <Text style={styles.errorText}>Job not found</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* ─── Camera (Background) ─── */}
      <View style={StyleSheet.absoluteFill}>
        <CameraEngine ref={cameraRef} />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={[styles.uiOverlay, { paddingTop: insets.top }]}
        pointerEvents="box-none"
      >
      {/* ─── Top Dashboard ─── */}
      <Animated.View entering={FadeIn.duration(300)} style={styles.dashboard}>
        <TouchableOpacity onPress={() => navigation.goBack()} hitSlop={hitSlop}>
          <Ionicons name="chevron-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.dashCenter}
          onPress={() => setShowZoneNav(true)}
        >
          <Text style={styles.zoneName} numberOfLines={1}>
            {currentZone?.title || "Zone"}
          </Text>
          {currentSubZone && (
            <Text style={styles.subZoneName}>{currentSubZone.title}</Text>
          )}
        </TouchableOpacity>

        <View style={styles.dashRight}>
          <TouchableOpacity
            style={styles.miniStat}
            onPress={() => setShowGallery(true)}
          >
            <Ionicons name="images" size={12} color={colors.accent} />
            <Text style={styles.miniStatText}>{totalPhotos}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => {
              updateJob(jobId, { status: "review", items });
              navigation.replace("Review", { jobId });
            }}
            hitSlop={hitSlop}
          >
            <Ionicons
              name="checkmark-circle-outline"
              size={24}
              color={colors.success}
            />
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* ─── Spacer ─── */}
      <View style={styles.spacer} />

      {/* ─── Data Form (if configured for this sub-zone) ─── */}
      {formConfig.length > 0 && (
        <ScrollView
          style={styles.formArea}
          contentContainerStyle={{ paddingBottom: spacing.lg }}
          keyboardShouldPersistTaps="handled"
        >
          <DataForm
            fields={formConfig}
            values={formValues}
            onChange={setFormValues}
          />
        </ScrollView>
      )}

      {/* ─── Bottom Controls ─── */}
      <Animated.View
        entering={FadeInUp.duration(300)}
        style={[
          styles.bottomBar,
          { paddingBottom: insets.bottom + spacing.md },
        ]}
      >
        {/* Zone progress dots */}
        <View style={styles.progressRow}>
          {flow.map((zone, i) => (
            <TouchableOpacity
              key={zone.id}
              onPress={() => {
                haptic.selection();
                setZoneIndex(i);
                setSubZoneIndex(0);
              }}
              style={[
                styles.progressDot,
                i === currentZoneIndex && styles.progressDotActive,
                items.some((it) => it.zoneId === zone.id) &&
                  styles.progressDotDone,
              ]}
            />
          ))}
        </View>

        {/* Nav + capture */}
        <View style={styles.navRow}>
          <TouchableOpacity style={styles.navButton} onPress={goPrev}>
            <Ionicons
              name="chevron-back"
              size={20}
              color={colors.textSecondary}
            />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.captureButton}
            onPress={handleCapture}
            activeOpacity={0.7}
          >
            <View style={styles.captureInner} />
          </TouchableOpacity>

          <TouchableOpacity style={styles.navButton} onPress={goNext}>
            <Ionicons
              name="chevron-forward"
              size={20}
              color={colors.textSecondary}
            />
          </TouchableOpacity>
        </View>
      </Animated.View>

      {/* ─── Overlays & Modals ─── */}
      {capturedPhoto && (
        <PhotoReviewOverlay
          photo={capturedPhoto}
          visible={!!capturedPhoto}
          tags={pendingTags}
          onConfirm={handlePhotoConfirm}
          onDiscard={handlePhotoDiscard}
          onTag={() => setShowTagSelector(true)}
        />
      )}

      <TagSelector
        visible={showTagSelector}
        onClose={() => setShowTagSelector(false)}
        onSubmit={handleTagSubmit}
      />

      <PhotoGallery
        photos={currentZonePhotos}
        visible={showGallery}
        onClose={() => setShowGallery(false)}
        onDelete={handleDeletePhoto}
        title={currentZone?.title}
      />

      <ZoneNavigator
        visible={showZoneNav}
        onClose={() => setShowZoneNav(false)}
        flow={flow}
        items={items}
        onSelectZone={(i) => {
          setZoneIndex(i);
          setSubZoneIndex(0);
        }}
      />
        </KeyboardAvoidingView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.black },
  errorText: {
    ...typography.bodyLarge,
    color: colors.danger,
    textAlign: "center",
    marginTop: 100,
  },

  // Dashboard
  dashboard: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    zIndex: 10,
    backgroundColor: "rgba(0,0,0,0.2)",
  },
  dashCenter: { flex: 1, alignItems: "center" },
  zoneName: { ...typography.titleSmall, color: colors.textPrimary },
  subZoneName: {
    ...typography.labelSmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  dashRight: { flexDirection: "row", alignItems: "center", gap: spacing.md },
  miniStat: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    backgroundColor: colors.accentMuted,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.full,
  },
  miniStatText: { ...typography.labelSmall, color: colors.accent },

  uiOverlay: { flex: 1 },
  spacer: { flex: 1 },
  formArea: {
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    maxHeight: 220, // Don't let form crush camera
  },
  // Bottom
  bottomBar: {
    paddingHorizontal: spacing["2xl"],
    paddingTop: spacing.lg,
    // Remove background since parent is black,
    // prevents visual glitch with KeyboardAvoidingView
    backgroundColor: "transparent",
  },
  progressRow: {
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
    marginBottom: spacing.lg,
  },
  progressDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "rgba(255,255,255,0.12)",
  },
  progressDotActive: {
    backgroundColor: colors.accent,
    width: 20,
    borderRadius: 4,
  },
  progressDotDone: { backgroundColor: "rgba(52, 199, 89, 0.40)" },
  navRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing["3xl"],
  },
  navButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: "rgba(255,255,255,0.06)",
    alignItems: "center",
    justifyContent: "center",
  },
  captureButton: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    borderColor: "rgba(255,255,255,0.85)",
    alignItems: "center",
    justifyContent: "center",
  },
  captureInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#fff",
  },
});
