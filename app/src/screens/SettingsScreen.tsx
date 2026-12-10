/**
 * SettingsScreen — Glass-styled settings
 */

import { Ionicons } from "@expo/vector-icons";
import { NativeStackScreenProps } from "@react-navigation/native-stack";
import React from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Switch,
    Text,
    TextInput,
    View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { ChipSelector } from "../components/ui/ChipSelector";
import { GlassCard } from "../components/ui/GlassCard";
import { PremiumButton } from "../components/ui/PremiumButton";
import type { RootStackParamList } from "../navigation";
import { useAuthStore } from "../stores/useAuthStore";
import { useSettingsStore } from "../stores/useSettingsStore";
import { colors, radii, spacing, typography } from "../theme";

type Props = NativeStackScreenProps<RootStackParamList, "Settings">;

export default function SettingsScreen({ navigation }: Props) {
  const settings = useSettingsStore();
  const logout = useAuthStore((s) => s.logout);
  const user = useAuthStore((s) => s.user);

  return (
    <SafeAreaView style={styles.container} edges={["top"]}>
      <View style={styles.header}>
        <PremiumButton
          label="Done"
          variant="ghost"
          size="sm"
          onPress={() => navigation.goBack()}
        />
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={{ flex: 1 }}
      >
        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
        >
          {/* ... content ... */}
          <Text style={styles.title}>Settings</Text>

          {/* Capture */}
          <Animated.View entering={FadeInDown.delay(50).duration(400)}>
            <SectionLabel>Capture</SectionLabel>
            <GlassCard>
              <SettingRow label="Haptic Feedback" icon="hand-left-outline">
                <Switch
                  value={settings.hapticsEnabled}
                  onValueChange={settings.setHapticsEnabled}
                  trackColor={{ false: "#333", true: colors.accent }}
                />
              </SettingRow>
              <Separator />
              <SettingRow label="Camera Grid" icon="grid-outline">
                <Switch
                  value={settings.showGrid}
                  onValueChange={settings.setShowGrid}
                  trackColor={{ false: "#333", true: colors.accent }}
                />
              </SettingRow>
              <Separator />
              <SettingRow label="Shutter Sound" icon="volume-high-outline">
                <Switch
                  value={settings.shutterSound}
                  onValueChange={settings.setShutterSound}
                  trackColor={{ false: "#333", true: colors.accent }}
                />
              </SettingRow>
              <Separator />
              <SettingRow label="Auto Photo Review" icon="eye-outline">
                <Switch
                  value={settings.autoReview}
                  onValueChange={settings.setAutoReview}
                  trackColor={{ false: "#333", true: colors.accent }}
                />
              </SettingRow>
            </GlassCard>
          </Animated.View>

          {/* Flash Mode */}
          <Animated.View entering={FadeInDown.delay(100).duration(400)}>
            <SectionLabel>Flash Mode</SectionLabel>
            <ChipSelector
              options={[
                { id: "off", label: "Off", icon: "🌑" },
                { id: "on", label: "On", icon: "⚡" },
                { id: "auto", label: "Auto", icon: "✨" },
              ]}
              selected={settings.flashMode}
              onSelect={(id) => settings.setFlashMode(id as any)}
              scrollable={false}
            />
          </Animated.View>

          {/* API Keys */}
          <Animated.View entering={FadeInDown.delay(150).duration(400)}>
            <SectionLabel>API Keys</SectionLabel>
            <GlassCard>
              <SettingRow label="Gemini API Key" icon="sparkles-outline">
                <TextInput
                  style={styles.keyInput}
                  value={settings.geminiApiKey}
                  onChangeText={settings.setGeminiApiKey}
                  placeholder="Enter key..."
                  placeholderTextColor={colors.textTertiary}
                  secureTextEntry
                />
              </SettingRow>
              <Separator />
              <SettingRow label="Google Maps Key" icon="map-outline">
                <TextInput
                  style={styles.keyInput}
                  value={settings.mapsApiKey}
                  onChangeText={settings.setMapsApiKey}
                  placeholder="Enter key..."
                  placeholderTextColor={colors.textTertiary}
                  secureTextEntry
                />
              </SettingRow>
            </GlassCard>
          </Animated.View>

          {/* Account */}
          <Animated.View entering={FadeInDown.delay(200).duration(400)}>
            <SectionLabel>Account</SectionLabel>
            <GlassCard>
              <SettingRow label={user?.username || "User"} icon="person-outline">
                <Text style={styles.roleText}>{user?.role || "inspector"}</Text>
              </SettingRow>
            </GlassCard>
            <View style={{ marginTop: spacing.lg }}>
              <PremiumButton
                label="Sign Out"
                variant="danger"
                onPress={logout}
                fullWidth
                icon={
                  <Ionicons
                    name="log-out-outline"
                    size={18}
                    color={colors.danger}
                  />
                }
              />
            </View>
          </Animated.View>

          <Text style={styles.version}>Clarity Inspections v2.0 · Build 1</Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

function SectionLabel({ children }: { children: string }) {
  return <Text style={styles.sectionLabel}>{children}</Text>;
}

function SettingRow({
  label,
  icon,
  children,
}: {
  label: string;
  icon: string;
  children: React.ReactNode;
}) {
  return (
    <View style={styles.settingRow}>
      <View style={styles.settingLeft}>
        <Ionicons name={icon as any} size={18} color={colors.textSecondary} />
        <Text style={styles.settingLabel}>{label}</Text>
      </View>
      {children}
    </View>
  );
}

function Separator() {
  return <View style={styles.separator} />;
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.black },
  header: {
    flexDirection: "row",
    justifyContent: "flex-end",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  scroll: { paddingHorizontal: spacing["2xl"], paddingBottom: spacing["6xl"] },
  title: {
    ...typography.displayMedium,
    color: colors.textPrimary,
    marginBottom: spacing["2xl"],
  },

  sectionLabel: {
    ...typography.label,
    color: colors.textSecondary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: spacing["2xl"],
    marginBottom: spacing.md,
    paddingHorizontal: spacing.xs,
  },
  settingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
  },
  settingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    flex: 1,
  },
  settingLabel: { ...typography.bodyMedium, color: colors.textPrimary },
  separator: { height: 1, backgroundColor: colors.separator },

  keyInput: {
    width: 140,
    height: 34,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.sm,
    color: colors.textPrimary,
    fontSize: 13,
    textAlign: "right",
  },
  roleText: {
    ...typography.label,
    color: colors.textTertiary,
    textTransform: "capitalize",
  },
  version: {
    ...typography.labelSmall,
    color: colors.textTertiary,
    textAlign: "center",
    marginTop: spacing["4xl"],
  },
});
