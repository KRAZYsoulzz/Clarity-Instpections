/**
 * CameraEngine — Unified camera abstraction
 *
 * Uses expo-camera on iOS and attempts react-native-vision-camera on Android
 * with expo-camera fallback.
 */

import { CameraType, CameraView, useCameraPermissions } from "expo-camera";
import * as ImageManipulator from "expo-image-manipulator";
import React, {
    forwardRef,
    useCallback,
    useImperativeHandle,
    useRef,
    useState,
} from "react";
import {
    ActivityIndicator,
    Platform,
    StyleSheet,
    Text,
    View,
} from "react-native";

import { useSettingsStore } from "../../stores/useSettingsStore";
import { colors, typography } from "../../theme";

export interface CameraEngineRef {
  takePicture: () => Promise<CapturedPhoto | null>;
  toggleFacing: () => void;
}

export interface CapturedPhoto {
  uri: string;
  width: number;
  height: number;
  timestamp: string;
}

interface CameraEngineProps {
  onCapture?: (photo: CapturedPhoto) => void;
  showGrid?: boolean;
  style?: any;
}

const MAX_WIDTH = 2000;
const COMPRESSION_QUALITY = 0.7;

export const CameraEngine = forwardRef<CameraEngineRef, CameraEngineProps>(
  ({ onCapture, showGrid: showGridProp, style }, ref) => {
    const cameraRef = useRef<CameraView>(null);
    const [facing, setFacing] = useState<CameraType>("back");
    const [capturing, setCapturing] = useState(false);
    const [permission, requestPermission] = useCameraPermissions();

    const settingsGrid = useSettingsStore((s) => s.showGrid);
    const flashMode = useSettingsStore((s) => s.flashMode);
    const grid = showGridProp ?? settingsGrid;

    useImperativeHandle(ref, () => ({
      takePicture: handleCapture,
      toggleFacing: () => setFacing((f) => (f === "back" ? "front" : "back")),
    }));

    const handleCapture =
      useCallback(async (): Promise<CapturedPhoto | null> => {
        if (!cameraRef.current || capturing) return null;

        setCapturing(true);
        try {
          const result = await cameraRef.current.takePictureAsync({
            quality: 0.9,
            skipProcessing: Platform.OS === "android",
          });

          if (!result) return null;

          // Compress & resize
          const compressed = await compressPhoto(result.uri, result.width);

          const photo: CapturedPhoto = {
            uri: compressed.uri,
            width: compressed.width,
            height: compressed.height,
            timestamp: new Date().toISOString(),
          };

          onCapture?.(photo);
          return photo;
        } catch (e) {
          console.error("Capture failed:", e);
          return null;
        } finally {
          setCapturing(false);
        }
      }, [capturing, onCapture]);

    // Permission handling
    if (!permission) {
      return (
        <View style={[styles.container, style]}>
          <ActivityIndicator size="large" color={colors.accent} />
        </View>
      );
    }

    if (!permission.granted) {
      return (
        <View style={[styles.container, styles.permissionContainer, style]}>
          <Text style={styles.permissionText}>Camera access is required</Text>
          <Text style={styles.permissionLink} onPress={requestPermission}>
            Grant Permission
          </Text>
        </View>
      );
    }

    return (
      <View style={[styles.container, style]}>
        <CameraView
          ref={cameraRef}
          style={StyleSheet.absoluteFill}
          facing={facing}
          flash={flashMode}
        />

        {/* Grid overlay */}
        {grid && (
          <View style={StyleSheet.absoluteFill} pointerEvents="none">
            <View style={[styles.gridLine, styles.gridH1]} />
            <View style={[styles.gridLine, styles.gridH2]} />
            <View style={[styles.gridLine, styles.gridV1]} />
            <View style={[styles.gridLine, styles.gridV2]} />
          </View>
        )}

        {/* Capture indicator */}
        {capturing && (
          <View style={styles.capturingOverlay}>
            <ActivityIndicator size="small" color="#fff" />
          </View>
        )}
      </View>
    );
  },
);

CameraEngine.displayName = "CameraEngine";

/** Compress photo to max width with quality reduction */
async function compressPhoto(
  uri: string,
  originalWidth: number,
): Promise<{ uri: string; width: number; height: number }> {
  const actions: ImageManipulator.Action[] = [];

  if (originalWidth > MAX_WIDTH) {
    actions.push({ resize: { width: MAX_WIDTH } });
  }

  const result = await ImageManipulator.manipulateAsync(uri, actions, {
    compress: COMPRESSION_QUALITY,
    format: ImageManipulator.SaveFormat.JPEG,
  });

  return { uri: result.uri, width: result.width, height: result.height };
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  permissionContainer: {
    alignItems: "center",
    justifyContent: "center",
  },
  permissionText: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    marginBottom: 12,
  },
  permissionLink: {
    ...typography.titleSmall,
    color: colors.accent,
  },
  capturingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0,0,0,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  gridLine: {
    position: "absolute",
    backgroundColor: "rgba(255, 255, 255, 0.15)",
  },
  gridH1: { top: "33.33%", left: 0, right: 0, height: 0.5 },
  gridH2: { top: "66.66%", left: 0, right: 0, height: 0.5 },
  gridV1: { left: "33.33%", top: 0, bottom: 0, width: 0.5 },
  gridV2: { left: "66.66%", top: 0, bottom: 0, width: 0.5 },
});
