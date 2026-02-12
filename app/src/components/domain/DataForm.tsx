/**
 * DataForm — Per sub-zone data input
 *
 * Renders form fields based on the current sub-zone configuration.
 * Supports text, chips, and toggle inputs.
 */

import React from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";

import { colors, radii, spacing, typography } from "../../theme";
import { ChipSelector } from "../ui/ChipSelector";
import { GlassCard } from "../ui/GlassCard";

interface DataFormField {
  id: string;
  label: string;
  type: "text" | "chips" | "number";
  options?: { id: string; label: string }[];
  placeholder?: string;
  unit?: string;
}

interface DataFormProps {
  fields: DataFormField[];
  values: Record<string, any>;
  onChange: (values: Record<string, any>) => void;
}

export function DataForm({ fields, values, onChange }: DataFormProps) {
  const updateField = (id: string, value: any) => {
    onChange({ ...values, [id]: value });
  };

  if (fields.length === 0) return null;

  return (
    <GlassCard noPadding style={styles.container}>
      {fields.map((field, i) => (
        <View
          key={field.id}
          style={[styles.fieldContainer, i > 0 && styles.fieldBorder]}
        >
          <Text style={styles.fieldLabel}>{field.label}</Text>

          {field.type === "text" && (
            <TextInput
              style={styles.textInput}
              value={values[field.id] || ""}
              onChangeText={(v) => updateField(field.id, v)}
              placeholder={
                field.placeholder || `Enter ${field.label.toLowerCase()}`
              }
              placeholderTextColor={colors.textTertiary}
            />
          )}

          {field.type === "number" && (
            <View style={styles.numberRow}>
              <TextInput
                style={[styles.textInput, styles.numberInput]}
                value={values[field.id]?.toString() || ""}
                onChangeText={(v) => updateField(field.id, v)}
                placeholder="0"
                placeholderTextColor={colors.textTertiary}
                keyboardType="numeric"
              />
              {field.unit && <Text style={styles.unitText}>{field.unit}</Text>}
            </View>
          )}

          {field.type === "chips" && field.options && (
            <ChipSelector
              options={field.options}
              selected={values[field.id] || ""}
              onSelect={(id) => updateField(field.id, id)}
              scrollable={false}
            />
          )}
        </View>
      ))}
    </GlassCard>
  );
}

/** Common data form configurations per sub-zone type */
export const DATA_FORM_CONFIGS: Record<string, DataFormField[]> = {
  "risk-id": [
    {
      id: "address",
      label: "Address",
      type: "text",
      placeholder: "123 Main St",
    },
    { id: "city", label: "City", type: "text" },
    { id: "state", label: "State", type: "text" },
    { id: "zip", label: "ZIP", type: "text" },
  ],
  "roof-shingles": [
    {
      id: "material",
      label: "Roofing Material",
      type: "chips",
      options: [
        { id: "3tab", label: "3-Tab" },
        { id: "arch", label: "Architectural" },
        { id: "tile", label: "Tile" },
        { id: "metal", label: "Metal" },
        { id: "cedar", label: "Cedar Shake" },
        { id: "flat", label: "Flat/TPO" },
      ],
    },
    { id: "layers", label: "Layers", type: "number", unit: "layer(s)" },
    { id: "age", label: "Estimated Age", type: "number", unit: "years" },
  ],
  "test-square-1": [
    { id: "location", label: "Test Square Location", type: "text" },
    {
      id: "size",
      label: "Size",
      type: "chips",
      options: [
        { id: "10x10", label: "10×10" },
        { id: "10x20", label: "10×20" },
      ],
    },
    { id: "hailHits", label: "Hail Hits", type: "number" },
    { id: "creasing", label: "Creasing", type: "number" },
  ],
  "test-square-2": [
    { id: "location", label: "Test Square Location", type: "text" },
    {
      id: "size",
      label: "Size",
      type: "chips",
      options: [
        { id: "10x10", label: "10×10" },
        { id: "10x20", label: "10×20" },
      ],
    },
    { id: "hailHits", label: "Hail Hits", type: "number" },
    { id: "creasing", label: "Creasing", type: "number" },
  ],
  "test-square-3": [
    { id: "location", label: "Test Square Location", type: "text" },
    {
      id: "size",
      label: "Size",
      type: "chips",
      options: [
        { id: "10x10", label: "10×10" },
        { id: "10x20", label: "10×20" },
      ],
    },
    { id: "hailHits", label: "Hail Hits", type: "number" },
    { id: "creasing", label: "Creasing", type: "number" },
  ],
};

const styles = StyleSheet.create({
  container: {
    overflow: "hidden",
  },
  fieldContainer: {
    padding: spacing.lg,
  },
  fieldBorder: {
    borderTopWidth: 0.5,
    borderTopColor: colors.separator,
  },
  fieldLabel: {
    ...typography.label,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  textInput: {
    height: 42,
    backgroundColor: "rgba(255,255,255,0.04)",
    borderRadius: radii.xs,
    borderWidth: 1,
    borderColor: colors.border,
    paddingHorizontal: spacing.md,
    color: colors.textPrimary,
    fontSize: 15,
  },
  numberRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  numberInput: {
    width: 80,
    textAlign: "center",
  },
  unitText: {
    ...typography.bodySmall,
    color: colors.textTertiary,
  },
});
