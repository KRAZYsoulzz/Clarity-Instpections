/**
 * SatelliteSketchModal — View/interact with satellite imagery and sketches
 */

import { Ionicons } from "@expo/vector-icons";
import React, { useState } from "react";
import {
    Dimensions,
    Image,
    StyleSheet,
    Text,
    View
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from "react-native-reanimated";

import { GeminiService } from "../../services/GeminiService";
import { colors, spacing, springs, typography } from "../../theme";
import { GlassModal } from "../ui/GlassModal";
import { PremiumButton } from "../ui/PremiumButton";

const { width: SCREEN_W } = Dimensions.get("window");

interface SatelliteSketchModalProps {
  visible: boolean;
  onClose: () => void;
  satelliteImageUri?: string;
  sketchUri?: string;
  onSaveSketch?: (description: string) => void;
}

export function SatelliteSketchModal({
  visible,
  onClose,
  satelliteImageUri,
  sketchUri,
  onSaveSketch,
}: SatelliteSketchModalProps) {
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [overlayOpacity, setOverlayOpacity] = useState(0.5);

  // Gesture transforms
  const scale = useSharedValue(1);
  const translateX = useSharedValue(0);
  const translateY = useSharedValue(0);
  const rotation = useSharedValue(0);
  const savedScale = useSharedValue(1);
  const savedTranslateX = useSharedValue(0);
  const savedTranslateY = useSharedValue(0);

  const pinchGesture = Gesture.Pinch()
    .onUpdate((e) => {
      scale.value = savedScale.value * e.scale;
    })
    .onEnd(() => {
      savedScale.value = scale.value;
      if (scale.value < 1) {
        scale.value = withSpring(1, springs.snappy);
        savedScale.value = 1;
      }
    });

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      translateX.value = savedTranslateX.value + e.translationX;
      translateY.value = savedTranslateY.value + e.translationY;
    })
    .onEnd(() => {
      savedTranslateX.value = translateX.value;
      savedTranslateY.value = translateY.value;
    });

  const composed = Gesture.Simultaneous(pinchGesture, panGesture);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [
      { translateX: translateX.value },
      { translateY: translateY.value },
      { scale: scale.value },
      { rotate: `${rotation.value}deg` },
    ],
  }));

  const handleAnalyze = async () => {
    if (!satelliteImageUri) return;
    setAnalyzing(true);
    try {
      // Normally would convert to base64 here
      const result =
        await GeminiService.generateRoofSketch("placeholder_base64");
      setAnalysis(result);
      onSaveSketch?.(result);
    } catch (e) {
      setAnalysis("Analysis failed. Please try again.");
    } finally {
      setAnalyzing(false);
    }
  };

  const resetView = () => {
    scale.value = withSpring(1, springs.snappy);
    translateX.value = withSpring(0, springs.snappy);
    translateY.value = withSpring(0, springs.snappy);
    rotation.value = withSpring(0, springs.snappy);
    savedScale.value = 1;
    savedTranslateX.value = 0;
    savedTranslateY.value = 0;
  };

  return (
    <GlassModal
      visible={visible}
      onClose={onClose}
      title="Satellite Sketch"
      fullScreen
    >
      {/* Image viewer */}
      <View style={styles.imageContainer}>
        {satelliteImageUri ? (
          <GestureDetector gesture={composed}>
            <Animated.View style={[styles.imageWrapper, animatedStyle]}>
              <Image
                source={{ uri: satelliteImageUri }}
                style={styles.image}
                resizeMode="contain"
              />
              {sketchUri && (
                <Image
                  source={{ uri: sketchUri }}
                  style={[styles.overlay, { opacity: overlayOpacity }]}
                  resizeMode="contain"
                />
              )}
            </Animated.View>
          </GestureDetector>
        ) : (
          <View style={styles.placeholder}>
            <Ionicons
              name="map-outline"
              size={48}
              color={colors.textTertiary}
            />
            <Text style={styles.placeholderText}>No satellite image</Text>
          </View>
        )}
      </View>

      {/* Controls */}
      <View style={styles.controls}>
        {/* Opacity slider - simplified with chips */}
        <View style={styles.opacityRow}>
          <Text style={styles.controlLabel}>Overlay</Text>
          {[0, 0.25, 0.5, 0.75, 1].map((val) => (
            <Animated.View
              key={val}
              style={[
                styles.opacityDot,
                {
                  backgroundColor:
                    overlayOpacity === val
                      ? colors.accent
                      : colors.textTertiary,
                  transform: [{ scale: overlayOpacity === val ? 1.3 : 1 }],
                },
              ]}
            >
              <Text
                style={styles.opacityDotTouchTarget}
                onPress={() => setOverlayOpacity(val)}
              >
                {" "}
              </Text>
            </Animated.View>
          ))}
        </View>

        <View style={styles.buttonRow}>
          <PremiumButton
            label="Reset View"
            variant="outline"
            size="sm"
            onPress={resetView}
            icon={
              <Ionicons name="refresh" size={14} color={colors.textPrimary} />
            }
          />
          <PremiumButton
            label={analyzing ? "Analyzing..." : "AI Analyze"}
            size="sm"
            onPress={handleAnalyze}
            loading={analyzing}
            disabled={!satelliteImageUri}
            icon={<Text style={{ fontSize: 12 }}>✦</Text>}
          />
        </View>
      </View>

      {/* Analysis result */}
      {analysis && (
        <View style={styles.analysisCard}>
          <Text style={styles.analysisTitle}>✦ Roof Analysis</Text>
          <Text style={styles.analysisText}>{analysis}</Text>
        </View>
      )}
    </GlassModal>
  );
}

const styles = StyleSheet.create({
  imageContainer: {
    height: SCREEN_W * 0.85,
    backgroundColor: "rgba(0,0,0,0.3)",
    borderRadius: 12,
    overflow: "hidden",
    marginBottom: spacing.lg,
  },
  imageWrapper: {
    flex: 1,
  },
  image: {
    width: "100%",
    height: "100%",
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
  },
  placeholder: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  placeholderText: {
    ...typography.bodyMedium,
    color: colors.textTertiary,
  },
  controls: {
    gap: spacing.lg,
    paddingBottom: spacing.lg,
  },
  opacityRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  controlLabel: {
    ...typography.label,
    color: colors.textSecondary,
    marginRight: spacing.sm,
  },
  opacityDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  opacityDotTouchTarget: {
    width: 32,
    height: 32,
    marginLeft: -8,
    marginTop: -8,
  },
  buttonRow: {
    flexDirection: "row",
    gap: spacing.md,
  },
  analysisCard: {
    backgroundColor: colors.accentMuted,
    borderRadius: 12,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.borderAccent,
  },
  analysisTitle: {
    ...typography.titleSmall,
    color: colors.accent,
    marginBottom: spacing.sm,
  },
  analysisText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 20,
  },
});
