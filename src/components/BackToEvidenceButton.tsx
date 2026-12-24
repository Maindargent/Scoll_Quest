import React from "react";
import { Pressable, StyleSheet, Text } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { colors, radius, spacing } from "../theme";

/**
 * Bouton « Retour aux preuves » : ramène d'un seul geste sur l'onglet Preuves
 * depuis n'importe quel écran ouvert par la navigation (post, profil, studio,
 * recherche, feed d'enquête). Il ne s'affiche pas sur l'écran Preuves lui-même.
 */
export function BackToEvidenceButton({ compact }: { compact?: boolean }) {
  const router = useRouter();
  const pathname = usePathname();

  if (pathname === "/evidence" || pathname === "/(tabs)/evidence") return null;

  return (
    <Pressable
      onPress={() => router.navigate("/evidence")}
      hitSlop={10}
      accessibilityLabel="Retour aux preuves"
      style={[styles.button, compact ? styles.compact : null]}
    >
      <Text style={[styles.label, compact ? { fontSize: 11 } : null]}>⚑ Preuves</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  compact: { paddingHorizontal: 6, paddingVertical: 3 },
  label: { color: colors.accent, fontSize: 12, fontWeight: "700" },
});
