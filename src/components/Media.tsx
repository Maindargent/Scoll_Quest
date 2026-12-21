import React from "react";
import {
  Image,
  StyleSheet,
  Text,
  View,
  type ImageStyle,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { colors } from "../theme";
import { resolveImage } from "../data/images";
import { colorFromString } from "./Avatar";

type MediaProps = {
  /** Clé du manifeste ou URL */
  source: string;
  /** Texte affiché sur le visuel de remplacement */
  fallbackLabel?: string;
  /** Styles de mise en boîte (largeur, hauteur, rayon, marge) : valables pour
   *  une image comme pour le cartouche de remplacement. La hauteur doit être
   *  donnée explicitement : aspectRatio n'est pas fiable dans une liste
   *  horizontale sur le web. */
  style?: StyleProp<ViewStyle>;
  /** "cover" (défaut) remplit le cadre quitte à rogner, "contain" montre
   *  l'image entière dans le cadre. */
  resizeMode?: "cover" | "contain" | "stretch";
};

/**
 * Affiche une image de post. Si la clé est introuvable dans assets/,
 * un cartouche de remplacement est dessiné : le feed reste lisible
 * même sans images, ce qui est pratique pendant l'écriture.
 */
export function Media({ source, fallbackLabel, style, resizeMode = "cover" }: MediaProps) {
  const resolved = resolveImage(source);

  if (resolved) {
    return (
      <Image
        source={resolved}
        style={[{ width: "100%" }, style as StyleProp<ImageStyle>]}
        resizeMode={resizeMode}
      />
    );
  }

  const bg = colorFromString(source || "vide");
  return (
    <View style={[styles.fallback, { backgroundColor: bg }, style]}>
      <Text style={styles.fallbackTitle} numberOfLines={2}>
        {fallbackLabel || source || "image manquante"}
      </Text>
      <Text style={styles.fallbackHint}>
        {source ? `clé « ${source} » introuvable` : "aucune image"}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    width: "100%",
    alignItems: "center",
    justifyContent: "center",
    padding: 16,
  },
  fallbackTitle: {
    color: "#ffffff",
    fontSize: 15,
    fontWeight: "700",
    textAlign: "center",
  },
  fallbackHint: {
    color: "rgba(255,255,255,0.7)",
    fontSize: 11,
    marginTop: 6,
    textAlign: "center",
  },
});
