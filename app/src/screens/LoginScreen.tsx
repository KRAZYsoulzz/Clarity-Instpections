/**
 * LoginScreen — Minimal glass login
 */

import { Ionicons } from "@expo/vector-icons";
import bcrypt from "bcryptjs";
import React, { useState } from "react";
import {
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    View,
} from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { SafeAreaView } from "react-native-safe-area-context";

import { GlassCard } from "../components/ui/GlassCard";
import { PremiumButton } from "../components/ui/PremiumButton";
import { supabase } from "../services/supabase";
import { useAuthStore } from "../stores/useAuthStore";
import { colors, radii, spacing, typography } from "../theme";

export default function LoginScreen() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const { login, setLoading, isLoading } = useAuthStore();

  const handleLogin = async () => {
    if (!username.trim() || !password.trim()) {
      setError("Please enter both fields");
      return;
    }

    setLoading(true);
    setError("");

    try {
      // Query users table directly from Supabase (case-insensitive)
      const { data: user, error: dbError } = await supabase
        .from("users")
        .select("*")
        .ilike("username", username.trim())
        .maybeSingle();

      if (dbError || !user) {
        if (dbError) console.log("Login error:", dbError);
        setError("User not found");
        return;
      }

      // Compare password (bcrypt hash or legacy plaintext)
      const valid = user.password.startsWith("$2")
        ? await bcrypt.compare(password, user.password)
        : user.password === password;

      if (!valid) {
        setError("Invalid password");
        return;
      }

      login(
        {
          id: user.id,
          username: user.username,
          role: user.role || "inspector",
        },
        "session",
      );
    } catch (e) {
      setError("Unable to connect to server");
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        style={styles.content}
        keyboardVerticalOffset={Platform.OS === "ios" ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
        {/* Logo */}
        <Animated.View
          entering={FadeInDown.delay(100).duration(600)}
          style={styles.logoContainer}
        >
          <View style={styles.logoIcon}>
            <Ionicons name="diamond-outline" size={32} color={colors.accent} />
          </View>
          <Text style={styles.appName}>Clarity</Text>
          <Text style={styles.tagline}>Inspections</Text>
        </Animated.View>

        {/* Form */}
        <Animated.View
          entering={FadeInDown.delay(250).duration(600)}
          style={styles.formContainer}
        >
          <GlassCard>
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Username</Text>
              <TextInput
                style={styles.input}
                value={username}
                onChangeText={setUsername}
                placeholder="Enter username"
                placeholderTextColor={colors.textTertiary}
                autoCapitalize="none"
                autoCorrect={false}
              />
            </View>

            <View style={[styles.inputGroup, { marginTop: spacing.lg }]}>
              <Text style={styles.inputLabel}>Password</Text>
              <TextInput
                style={styles.input}
                value={password}
                onChangeText={setPassword}
                placeholder="Enter password"
                placeholderTextColor={colors.textTertiary}
                secureTextEntry
              />
            </View>

            {error ? <Text style={styles.error}>{error}</Text> : null}

            <View style={{ marginTop: spacing["2xl"] }}>
              <PremiumButton
                label="Sign In"
                onPress={handleLogin}
                loading={isLoading}
                fullWidth
                size="lg"
              />
            </View>
          </GlassCard>
        </Animated.View>

        {/* Version */}
        <Animated.View entering={FadeInDown.delay(400).duration(600)}>
          <Text style={styles.version}>Clarity Inspections v2.0</Text>
        </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.black,
  },
  content: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: "center",
    paddingHorizontal: spacing["2xl"],
  },
  logoContainer: {
    alignItems: "center",
    marginBottom: spacing["4xl"],
  },
  logoIcon: {
    width: 64,
    height: 64,
    borderRadius: radii.md,
    backgroundColor: colors.accentMuted,
    alignItems: "center",
    justifyContent: "center",
    marginBottom: spacing.lg,
  },
  appName: {
    ...typography.displayLarge,
    color: colors.textPrimary,
    letterSpacing: -1,
  },
  tagline: {
    ...typography.bodyMedium,
    color: colors.textSecondary,
    marginTop: spacing.xs,
  },
  formContainer: {
    marginBottom: spacing["3xl"],
  },
  inputGroup: {},
  inputLabel: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  input: {
    height: 48,
    backgroundColor: "rgba(255, 255, 255, 0.04)",
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.lg,
    color: colors.textPrimary,
    fontSize: 16,
  },
  error: {
    ...typography.bodySmall,
    color: colors.danger,
    marginTop: spacing.md,
    textAlign: "center",
  },
  version: {
    ...typography.labelSmall,
    color: colors.textTertiary,
    textAlign: "center",
  },
});
