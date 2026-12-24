import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { colors, spacing } from "../theme";

/**
 * Hauteur de la barre de navigation, hors marge de sécurité de l'appareil.
 * La barre est la MÊME sur tous les écrans : onglets d'expo-router pour les
 * écrans du groupe (tabs), superposition pour les écrans empilés (post,
 * profil public, éditeurs du studio).
 */
export const NAV_BAR_HEIGHT = 56;

/** Marge basse de la barre : la zone sûre de l'appareil, au moins 8 px. */
export function useNavBarBottom(): number {
  const insets = useSafeAreaInsets();
  return Math.max(insets.bottom, spacing.sm);
}

/** Hauteur totale de la barre, marge de sécurité comprise. */
export function useNavBarHeight(): number {
  return NAV_BAR_HEIGHT + useNavBarBottom();
}

type NavTab = {
  href: string;
  icon: string;
  label: string;
  /** Préfixes de chemin qui allument cet onglet */
  match: string[];
};

const TABS: NavTab[] = [
  { href: "/", icon: "⌂", label: "Accueil", match: ["/", "/investigation", "/search"] },
  { href: "/evidence", icon: "⚑", label: "Preuves", match: ["/evidence"] },
  { href: "/profile", icon: "◉", label: "Profil", match: ["/profile"] },
  { href: "/studio", icon: "✎", label: "Studio", match: ["/studio"] },
];

function isActive(pathname: string, tab: NavTab): boolean {
  return tab.match.some((prefix) => {
    if (prefix === "/") return pathname === "/";
    return pathname === prefix || pathname.startsWith(prefix + "/");
  });
}

/**
 * Barre de navigation basse, affichée sur TOUS les écrans au même endroit.
 * Quatre onglets : Accueil, Preuves, Profil, Studio.
 */
export function BottomNav() {
  const router = useRouter();
  const pathname = usePathname();
  const bottom = useNavBarBottom();

  return (
    <View style={[styles.bar, { height: NAV_BAR_HEIGHT + bottom, paddingBottom: bottom }]}>
      {TABS.map((tab) => {
        const active = isActive(pathname, tab);
        return (
          <Pressable
            key={tab.href}
            onPress={() => router.navigate(tab.href)}
            accessibilityRole="button"
            accessibilityLabel={tab.label}
            accessibilityState={{ selected: active }}
            style={styles.item}
          >
            <Text style={[styles.icon, { color: active ? colors.text : colors.muted }]}>
              {tab.icon}
            </Text>
            <Text
              style={[
                styles.label,
                { color: active ? colors.text : colors.muted },
              ]}
              numberOfLines={1}
            >
              {tab.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: "row",
    alignItems: "stretch",
    height: NAV_BAR_HEIGHT,
    paddingTop: 6,
    backgroundColor: colors.bg,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  item: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  icon: { fontSize: 20, lineHeight: 24 },
  label: { fontSize: 10, fontWeight: "600", marginTop: 1 },
});
