/**
 * TagSelector — Context-aware tag wizard
 *
 * Multi-step flow: Category → Item → Attributes
 * With recent tags and AI suggestions.
 */

import { Ionicons } from "@expo/vector-icons";
import React, { useCallback, useState } from "react";
import {
    FlatList,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View,
} from "react-native";
import Animated, {
    FadeIn,
    FadeInRight
} from "react-native-reanimated";

import { useHaptic } from "../../hooks/useHaptic";
import { colors, radii, spacing, typography } from "../../theme";
import type {
    PhotoTags,
    TagCategory,
    TagItem,
    ZoneTagSchema,
} from "../../types/tags";
import { ChipSelector } from "../ui/ChipSelector";
import { GlassCard } from "../ui/GlassCard";
import { GlassModal } from "../ui/GlassModal";
import { PremiumButton } from "../ui/PremiumButton";

type Step = "category" | "item" | "attributes" | "done";

interface TagSelectorProps {
  visible: boolean;
  onClose: () => void;
  onSubmit: (tags: PhotoTags) => void;
  schema?: ZoneTagSchema;
  aiSuggestion?: PhotoTags;
  recentTags?: PhotoTags[];
}

export function TagSelector({
  visible,
  onClose,
  onSubmit,
  schema,
  aiSuggestion,
  recentTags = [],
}: TagSelectorProps) {
  const [step, setStep] = useState<Step>("category");
  const [selectedCategory, setSelectedCategory] = useState<TagCategory | null>(
    null,
  );
  const [selectedItem, setSelectedItem] = useState<TagItem | null>(null);
  const [attributes, setAttributes] = useState<Record<string, any>>({});
  const haptic = useHaptic();

  const categories = schema?.categories || [];

  const reset = useCallback(() => {
    setStep("category");
    setSelectedCategory(null);
    setSelectedItem(null);
    setAttributes({});
  }, []);

  const handleClose = () => {
    reset();
    onClose();
  };

  const handleCategorySelect = (cat: TagCategory) => {
    haptic.selection();
    setSelectedCategory(cat);
    if (cat.items.length === 1) {
      setSelectedItem(cat.items[0]);
      setStep("attributes");
    } else {
      setStep("item");
    }
  };

  const handleItemSelect = (item: TagItem) => {
    haptic.selection();
    setSelectedItem(item);
    setStep("attributes");
  };

  const handleSubmit = () => {
    haptic.success();
    const tags: PhotoTags = {
      category: selectedCategory?.id,
      categoryLabel: selectedCategory?.label,
      item: selectedItem?.id,
      itemLabel: selectedItem?.label,
      attributes: {
        ...attributes,
        damaged: attributes.damaged === "yes",
      },
    };
    onSubmit(tags);
    reset();
  };

  const handleAcceptAI = () => {
    if (aiSuggestion) {
      haptic.success();
      onSubmit(aiSuggestion);
      reset();
    }
  };

  const stepTitle =
    step === "category"
      ? "Select Category"
      : step === "item"
        ? selectedCategory?.label || "Select Item"
        : step === "attributes"
          ? selectedItem?.label || "Details"
          : "Done";

  return (
    <GlassModal visible={visible} onClose={handleClose} title={stepTitle}>
      {/* AI Suggestion */}
      {step === "category" && aiSuggestion && (
        <Animated.View entering={FadeIn.duration(300)} style={styles.aiCard}>
          <View style={styles.aiHeader}>
            <Text style={styles.aiSparkle}>✦</Text>
            <Text style={styles.aiLabel}>AI Suggestion</Text>
          </View>
          <Text style={styles.aiText}>
            {aiSuggestion.categoryLabel || aiSuggestion.category}
            {aiSuggestion.itemLabel ? ` → ${aiSuggestion.itemLabel}` : ""}
          </Text>
          <PremiumButton label="Accept" onPress={handleAcceptAI} size="sm" />
        </Animated.View>
      )}

      {/* Recent Tags */}
      {step === "category" && recentTags.length > 0 && (
        <View style={styles.recentSection}>
          <Text style={styles.sectionLabel}>Recent</Text>
          {recentTags.slice(0, 3).map((rt, i) => (
            <TouchableOpacity
              key={i}
              style={styles.recentChip}
              onPress={() => {
                haptic.selection();
                onSubmit(rt);
                reset();
              }}
            >
              <Text style={styles.recentText}>
                {rt.categoryLabel || rt.category} → {rt.itemLabel || rt.item}
              </Text>
              <Ionicons
                name="arrow-forward"
                size={12}
                color={colors.textTertiary}
              />
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Step: Category */}
      {step === "category" && (
        <FlatList
          data={categories}
          keyExtractor={(c) => c.id}
          numColumns={2}
          columnWrapperStyle={styles.categoryRow}
          contentContainerStyle={styles.categoryList}
          renderItem={({ item: cat, index }) => (
            <Animated.View
              entering={FadeInRight.delay(index * 40)}
              style={styles.categoryCard}
            >
              <GlassCard
                onPress={() => handleCategorySelect(cat)}
                style={styles.categoryCardInner}
              >
                <Text style={styles.categoryIcon}>{cat.icon}</Text>
                <Text style={styles.categoryLabel}>{cat.label}</Text>
                <Text style={styles.categoryCount}>
                  {cat.items.length} items
                </Text>
              </GlassCard>
            </Animated.View>
          )}
        />
      )}

      {/* Step: Item */}
      {step === "item" && selectedCategory && (
        <FlatList
          data={selectedCategory.items}
          keyExtractor={(it) => it.id}
          contentContainerStyle={styles.itemList}
          renderItem={({ item, index }) => (
            <Animated.View entering={FadeInRight.delay(index * 30)}>
              <TouchableOpacity
                style={styles.itemRow}
                onPress={() => handleItemSelect(item)}
              >
                <Text style={styles.itemLabel}>{item.label}</Text>
                <Ionicons
                  name="chevron-forward"
                  size={16}
                  color={colors.textTertiary}
                />
              </TouchableOpacity>
            </Animated.View>
          )}
        />
      )}

      {/* Step: Attributes */}
      {step === "attributes" && (
        <View style={styles.attrContainer}>
          {/* Damage question */}
          <Text style={styles.attrLabel}>Damaged?</Text>
          <ChipSelector
            options={[
              { id: "yes", label: "Yes", icon: "❌" },
              { id: "no", label: "No", icon: "✅" },
            ]}
            selected={attributes.damaged || ""}
            onSelect={(id) => setAttributes((a) => ({ ...a, damaged: id }))}
            scrollable={false}
          />

          {/* Condition */}
          <Text style={[styles.attrLabel, { marginTop: spacing.lg }]}>
            Condition
          </Text>
          <ChipSelector
            options={[
              { id: "good", label: "Good" },
              { id: "fair", label: "Fair" },
              { id: "poor", label: "Poor" },
              { id: "failed", label: "Failed" },
            ]}
            selected={attributes.condition || ""}
            onSelect={(id) => setAttributes((a) => ({ ...a, condition: id }))}
            scrollable={false}
          />

          {/* Notes */}
          <Text style={[styles.attrLabel, { marginTop: spacing.lg }]}>
            Notes
          </Text>
          <TextInput
            style={styles.notesInput}
            value={attributes.notes || ""}
            onChangeText={(t) => setAttributes((a) => ({ ...a, notes: t }))}
            placeholder="Optional notes..."
            placeholderTextColor={colors.textTertiary}
            multiline
          />

          <PremiumButton
            label="Apply Tag"
            onPress={handleSubmit}
            fullWidth
            size="lg"
            style={{ marginTop: spacing["2xl"] }}
          />
        </View>
      )}

      {/* Back button (if not on first step) */}
      {step !== "category" && (
        <TouchableOpacity
          style={styles.backBtn}
          onPress={() => {
            haptic.light();
            if (step === "attributes")
              setStep(
                selectedCategory?.items.length === 1 ? "category" : "item",
              );
            else if (step === "item") setStep("category");
          }}
        >
          <Ionicons name="chevron-back" size={16} color={colors.accent} />
          <Text style={styles.backText}>Back</Text>
        </TouchableOpacity>
      )}
    </GlassModal>
  );
}

const styles = StyleSheet.create({
  // AI Suggestion
  aiCard: {
    backgroundColor: colors.accentMuted,
    borderRadius: radii.md,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    gap: spacing.sm,
    borderWidth: 1,
    borderColor: colors.borderAccent,
  },
  aiHeader: { flexDirection: "row", alignItems: "center", gap: spacing.sm },
  aiSparkle: { fontSize: 14, color: colors.accent },
  aiLabel: { ...typography.labelSmall, color: colors.accent },
  aiText: { ...typography.bodyMedium, color: colors.textPrimary },

  // Recent
  recentSection: { marginBottom: spacing.lg },
  sectionLabel: {
    ...typography.label,
    color: colors.textTertiary,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: spacing.sm,
  },
  recentChip: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: radii.sm,
    marginBottom: spacing.xs,
  },
  recentText: { ...typography.bodySmall, color: colors.textSecondary },

  // Categories
  categoryList: { paddingBottom: spacing["2xl"] },
  categoryRow: { gap: spacing.md, marginBottom: spacing.md },
  categoryCard: { flex: 1 },
  categoryCardInner: { alignItems: "center", paddingVertical: spacing.xl },
  categoryIcon: { fontSize: 24, marginBottom: spacing.sm },
  categoryLabel: { ...typography.titleSmall, color: colors.textPrimary },
  categoryCount: {
    ...typography.labelSmall,
    color: colors.textTertiary,
    marginTop: 2,
  },

  // Items
  itemList: { paddingBottom: spacing["2xl"] },
  itemRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.lg,
    paddingHorizontal: spacing.md,
    borderBottomWidth: 0.5,
    borderBottomColor: colors.separator,
  },
  itemLabel: { ...typography.bodyMedium, color: colors.textPrimary },

  // Attributes
  attrContainer: { paddingBottom: spacing["3xl"] },
  attrLabel: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  notesInput: {
    height: 80,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: radii.sm,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.md,
    color: colors.textPrimary,
    fontSize: 14,
    textAlignVertical: "top",
  },

  // Back
  backBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingVertical: spacing.md,
  },
  backText: { ...typography.label, color: colors.accent },
});
