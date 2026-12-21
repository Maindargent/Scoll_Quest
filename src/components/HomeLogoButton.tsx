import React from "react";
import { Pressable, StyleSheet } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useStore } from "../data/store";
import { ScrollLogo } from "./ScrollLogo";
import { colors } from "../theme";

/**
 * Le logo « scroll » fait office de bouton d'accueil : il ramène à l'enquête
 * en cours si le joueur en a sélectionné une, sinon à la liste des enquêtes.
 * Déjà sur le feed de l'enquête en cours, il ouvre la liste.
 */
export function HomeLogoButton({ size = 26 }: { size?: number }) {
  const router = useRouter();
  const pathname = usePathname();
  const { currentInvestigation } = useStore();

  const goHome = () => {
    const onCaseFeed =
      !!currentInvestigation && pathname === `/investigation/${currentInvestigation.id}`;

    if (currentInvestigation && !onCaseFeed) {
      router.push(`/investigation/${currentInvestigation.id}`);
    } else {
      router.push("/");
    }
  };

  return (
    <Pressable
      onPress={goHome}
      hitSlop={12}
      accessibilityLabel="Retour à l'accueil"
      style={styles.button}
    >
      <ScrollLogo size={size} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: 4,
    paddingVertical: 2,
    alignItems: "center",
    justifyContent: "center",
  },
});
