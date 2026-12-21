import React from "react";
import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from "react-native";
import { colors, radius, spacing } from "../theme";

/* ------------------------------------------------------------------ */
/*  Bouton                                                             */
/* ------------------------------------------------------------------ */

type ButtonProps = {
  label: string;
  onPress: () => void;
  variant?: "primary" | "ghost" | "danger" | "subtle";
  disabled?: boolean;
  loading?: boolean;
  style?: StyleProp<ViewStyle>;
  fullWidth?: boolean;
};

export function Button({
  label,
  onPress,
  variant = "primary",
  disabled,
  loading,
  style,
  fullWidth,
}: ButtonProps) {
  const inactive = disabled || loading;
  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={({ pressed }) => [
        styles.btn,
        btnVariants[variant],
        fullWidth && { alignSelf: "stretch" },
        pressed && !inactive && { opacity: 0.7 },
        inactive && { opacity: 0.4 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={colors.text} />
      ) : (
        <Text style={[styles.btnLabel, btnLabelVariants[variant]]}>{label}</Text>
      )}
    </Pressable>
  );
}

const btnVariants: Record<string, ViewStyle> = {
  primary: { backgroundColor: colors.accent },
  ghost: {
    backgroundColor: "transparent",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  danger: { backgroundColor: "transparent" },
  subtle: { backgroundColor: colors.surfaceAlt },
};

const btnLabelVariants: Record<string, TextStyle> = {
  primary: { color: "#ffffff", fontWeight: "700" },
  ghost: { color: colors.text, fontWeight: "600" },
  danger: { color: colors.danger, fontWeight: "600" },
  subtle: { color: colors.text, fontWeight: "600" },
};

/* ------------------------------------------------------------------ */
/*  Champ de saisie                                                    */
/* ------------------------------------------------------------------ */

type FieldProps = TextInputProps & {
  label?: string;
  hint?: string;
  containerStyle?: StyleProp<ViewStyle>;
};

export function Field({ label, hint, containerStyle, style, ...rest }: FieldProps) {
  return (
    <View style={[{ marginBottom: spacing.md }, containerStyle]}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <TextInput
        placeholderTextColor={colors.faint}
        style={[styles.input, rest.multiline && styles.inputMultiline, style]}
        {...rest}
      />
      {hint ? <Text style={styles.fieldHint}>{hint}</Text> : null}
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Divers                                                             */
/* ------------------------------------------------------------------ */

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }, style]} />;
}

export function Badge({ text, tone = "muted" }: { text: string; tone?: "muted" | "accent" | "danger" }) {
  const map = {
    muted: { bg: colors.surfaceAlt, fg: colors.muted },
    accent: { bg: "rgba(56,151,240,0.18)", fg: colors.accent },
    danger: { bg: "rgba(237,73,86,0.18)", fg: colors.danger },
  } as const;
  const c = map[tone];
  return (
    <View style={[styles.badge, { backgroundColor: c.bg }]}>
      <Text style={[styles.badgeText, { color: c.fg }]}>{text}</Text>
    </View>
  );
}

export function EmptyState({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <View style={styles.empty}>
      <Text style={styles.emptyTitle}>{title}</Text>
      {subtitle ? <Text style={styles.emptySubtitle}>{subtitle}</Text> : null}
    </View>
  );
}

export function SectionTitle({ children }: { children: React.ReactNode }) {
  return <Text style={styles.sectionTitle}>{children}</Text>;
}

const styles = StyleSheet.create({
  btn: {
    paddingVertical: 10,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.md,
    alignItems: "center",
    justifyContent: "center",
    minHeight: 40,
  },
  btnLabel: { fontSize: 14 },

  fieldLabel: {
    fontSize: 12,
    color: colors.muted,
    marginBottom: 6,
    textTransform: "uppercase",
    letterSpacing: 0.4,
  },
  input: {
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 10,
    color: colors.text,
    fontSize: 14,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  inputMultiline: {
    minHeight: 90,
    textAlignVertical: "top",
    paddingTop: 10,
  },
  fieldHint: { fontSize: 11, color: colors.faint, marginTop: 4 },

  badge: {
    alignSelf: "flex-start",
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.pill,
  },
  badgeText: { fontSize: 11, fontWeight: "600" },

  empty: {
    padding: spacing.xl,
    alignItems: "center",
    justifyContent: "center",
  },
  emptyTitle: { color: colors.text, fontSize: 15, fontWeight: "600", textAlign: "center" },
  emptySubtitle: {
    color: colors.muted,
    fontSize: 13,
    textAlign: "center",
    marginTop: 6,
    lineHeight: 19,
  },

  sectionTitle: {
    fontSize: 12,
    fontWeight: "700",
    color: colors.muted,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: spacing.sm,
    marginTop: spacing.lg,
  },
});
