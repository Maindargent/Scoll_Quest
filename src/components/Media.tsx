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
 *
 * Le cartouche occupe EXACTEMENT la même boîte que l'image qu'il remplace :
 * mêmes dimensions, mêmes rayons, contenu rogné (`overflow: hidden`) et texte
 * réduit quand le cadre est petit. Il ne déborde donc jamais de sa cellule,
 * que ce soit dans la grille du profil ou dans une vignette du studio.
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

  /* Le plus petit côté demandé : il dicte la taille du texte du cartouche,
     pour qu'un cadre de 54 px ne reçoive pas une typo de 15 pt. */
  const flat = StyleSheet.flatten(style) as ViewStyle | undefined;
  const read = (v: unknown): number | null => (typeof v === "number" ? v : null);
  const w = read(flat?.width);
  const h = read(flat?.height);
  const sides = [w, h].filter((v): v is number => v !== null && v > 0);
  const box = sides.length ? Math.min(...sides) : null;

  const compact = box !== null && box < 96;
  const tiny = box !== null && box < 64;

  /* Pas d'image du tout (post sans photo) : on garde LA MÊME boîte que les
     photos des autres posts (mêmes dimensions imposées par le parent, mêmes
     rayons, contenu rogné), mais on ne repeint rien : le fond du feed traverse,
     comme les bandes laissées par une photo en « contain ». Un seul mot au
     centre, jamais la légende du post (c'est elle qui créait le doublon). */
  if (!source) {
    const titleSize = box ? Math.max(10, Math.min(compact ? 11 : 13, box * 0.14)) : 13;
    return (
      <View
        style={[
          styles.fallback,
          styles.fallbackEmpty,
          style,
          {
            overflow: "hidden",
            flexShrink: 1,
          },
        ]}
      >
        {/* Vignette de studio (54 px) : le libellé ne tenait pas et se coupait
            en « au… ». On ne dessine rien du tout, la case garde la forme
            d'une vignette et la ligne méta du post dit déjà « 0 image ». */}
        {tiny ? null : (
          <Text
            style={[styles.fallbackEmptyLabel, { fontSize: titleSize }]}
            numberOfLines={1}
          >
            aucune image
          </Text>
        )}
      </View>
    );
  }

  const titleSize = box ? Math.max(9, Math.min(compact ? 12 : 15, box * 0.16)) : 15;

  /* Clé non résolue : cartouche coloré pour repérer l'erreur au studio. */
  const bg = colorFromString(source);
  const label = fallbackLabel || source;
  const hint = `clé « ${source} » introuvable`;

  return (
    <View
      style={[
        styles.fallback,
        { backgroundColor: bg },
        style,
        /* Le cartouche ne déborde pas : il se coupe au cadre, comme l'image. */
        {
          overflow: "hidden",
          padding: compact ? 6 : 16,
          flexShrink: 1,
        },
      ]}
    >
      <Text
        style={[styles.fallbackTitle, { fontSize: titleSize }]}
        numberOfLines={tiny ? 1 : compact ? 2 : 3}
      >
        {label}
      </Text>
      {!tiny ? (
        <Text style={[styles.fallbackHint, compact && { fontSize: 9, marginTop: 3 }]} numberOfLines={1}>
          {hint}
        </Text>
      ) : null}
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
  /* Post sans image : AUCUN fond. Le cartouche prend le fond de l'écran,
     exactement comme les bandes laissées par une photo affichée en « contain ».
     S'y peindrait un aplat qu'on verrait un « bloc sombre ». Un simple filet
     en pointillés dessine la case : sur le noir du feed, sans lui on ne voit
     que le mot et la case elle-même disparaît. */
  fallbackEmpty: {
    borderWidth: 1,
    borderColor: colors.border,
    borderStyle: "dashed",
  },
  fallbackEmptyLabel: {
    color: colors.faint,
    fontWeight: "600",
    textAlign: "center",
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
