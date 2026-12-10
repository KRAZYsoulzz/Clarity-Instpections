/**
 * GlassModal — Swipe-to-dismiss bottom sheet
 *
 * Glass-backed modal with spring animation and pan gesture dismiss.
 * Uses Reanimated 3 layout animations for enter/exit.
 */

import { BlurView } from "expo-blur";
import React from "react";
import {
  Dimensions,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  View,
} from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
    FadeIn,
    FadeOut,
    runOnJS,
    SlideInDown,
    SlideOutDown,
    useAnimatedStyle,
    useSharedValue,
    withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { colors, glass, radii, springs } from "../../theme";

const { height: SCREEN_HEIGHT } = Dimensions.get("window");
const DISMISS_THRESHOLD = 100;

interface GlassModalProps {
  visible: boolean;
  onClose: () => void;
  children: React.ReactNode;
  title?: string;
  fullScreen?: boolean;
}

export function GlassModal({
  visible,
  onClose,
  children,
  title,
  fullScreen = false,
}: GlassModalProps) {
  const insets = useSafeAreaInsets();
  const translateY = useSharedValue(0);

  const panGesture = Gesture.Pan()
    .onUpdate((e) => {
      // Only allow dragging down
      if (e.translationY > 0) {
        translateY.value = e.translationY;
      }
    })
    .onEnd((e) => {
      if (e.translationY > DISMISS_THRESHOLD) {
        runOnJS(onClose)();
      }
      translateY.value = withSpring(0, springs.snappy);
    });

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      {/* Backdrop */}
      <Animated.View
        entering={FadeIn.duration(200)}
        exiting={FadeOut.duration(150)}
        style={styles.backdrop}
      >
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} />
      </Animated.View>

      {/* Sheet Wrapper for Keyboard Avoidance */}
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.keyboardWrapper}
        pointerEvents="box-none"
      >
        <Animated.View
          entering={SlideInDown.springify().damping(20).stiffness(120)}
          exiting={SlideOutDown.duration(250)}
          style={[
            styles.sheet,
            fullScreen && styles.fullScreen,
            animatedStyle,
            { paddingBottom: insets.bottom + 16 },
          ]}
        >
          <BlurView
            intensity={glass.elevated.blurIntensity}
            tint="dark"
            style={StyleSheet.absoluteFill}
          />

          {/* Drag handle — only this area triggers swipe-to-dismiss */}
          <GestureDetector gesture={panGesture}>
            <View style={styles.handleContainer}>
              <View style={styles.handle} />
            </View>
          </GestureDetector>

          {/* Title */}
          {title && <Animated.Text style={styles.title}>{title}</Animated.Text>}

          {/* Content */}
          <View style={styles.content}>{children}</View>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(0, 0, 0, 0.60)",
  },
  sheet: {
    width: "100%",
    maxHeight: SCREEN_HEIGHT * 0.9,
    backgroundColor: glass.elevated.background,
    borderTopLeftRadius: radii.xl,
    borderTopRightRadius: radii.xl,
    borderWidth: 1,
    borderBottomWidth: 0,
    borderColor: glass.elevated.border,
    borderTopColor: glass.elevated.highlightBorder,
    overflow: "hidden",
  },
  keyboardWrapper: {
    flex: 1,
    justifyContent: "flex-end",
  },
  fullScreen: {
    maxHeight: SCREEN_HEIGHT * 0.95,
    minHeight: SCREEN_HEIGHT * 0.85,
  },
  handleContainer: {
    alignItems: "center",
    paddingTop: 10,
    paddingBottom: 6,
  },
  handle: {
    width: 36,
    height: 5,
    borderRadius: 3,
    backgroundColor: "rgba(255, 255, 255, 0.20)",
  },
  title: {
    fontSize: 17,
    fontWeight: "600",
    color: colors.textPrimary,
    textAlign: "center",
    paddingHorizontal: 16,
    paddingBottom: 12,
    letterSpacing: -0.41,
  },
  content: {
    paddingHorizontal: 16,
  },
});
