import React from "react";
import { Pressable, StyleSheet } from "react-native";
import { usePathname, useRouter } from "expo-router";
import { useStore } from "../data/store";
import { ScrollLogo } from "./ScrollLogo";
import { colors } from "../theme";

/**
 * Taille UNIQUE du logo d'accueil sur tous les écrans : il ne doit jamais
 * changer de taille d'un écran à l'autre.
 */
export const HOME_LOGO_SIZE = 26;

/** Cases réservées autour du logo (aucun écran ne doit décaler son bord gauche). */
export const HOME_LOGO_MARGIN_LEFT = 16;

/**
 * Le logo « scroll » fait office de bouton d'accueil : il ramène à l'enquête
 * en cours si le joueur en a sélectionné une, sinon à la liste des enquêtes.
 * Déjà sur le feed de l'enquête en cours, il ouvre la liste.
 *
 * Toujours placé en haut à gauche, à la taille HOME_LOGO_SIZE : le `size`
 * n'est conservé que pour la compatibilité, il est ignoré.
 */
export function HomeLogoButton({ size = HOME_LOGO_SIZE }: { size?: number }) {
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
      <ScrollLogo size={HOME_LOGO_SIZE} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    /* Largeur et hauteur fixes : le logo occupe toujours la même place,
       quel que soit le titre posé à côté. */
    width: HOME_LOGO_SIZE,
    height: HOME_LOGO_SIZE,
    alignItems: "center",
    justifyContent: "center",
  },
});
