import React, { useEffect, useRef, useState } from "react";
import { Animated, PanResponder, Platform, Pressable, StyleSheet, View } from "react-native";
import { colors } from "../theme";
import { Media } from "./Media";

/** Le pilote natif n'existe pas sur le web : Animated y tourne en JS. */
const USE_NATIVE_DRIVER = Platform.OS !== "web";

type Props = {
  /** 1 à 10 images (clés du manifeste ou URL). Une liste vide affiche un cartouche. */
  images: string[];
  /** Largeur du carrousel (celle de l'écran) */
  size: number;
  /** Hauteur maximale de la zone d'image : le carrousel se cale dessus pour
   *  que la photo entière reste visible à l'écran sans avoir à défiler.
   *  Par défaut, un carré de la largeur de l'écran. */
  maxHeight?: number;
  /** Texte du cartouche de remplacement quand une clé est introuvable */
  fallbackLabel?: string;
};

/**
 * Carrousel d'images piloté par un geste maison (PanResponder) :
 * il répond au doigt sur mobile ET au glisser de souris sur le web,
 * contrairement à une FlatList horizontale.
 * Les points sous l'image sont cliquables : autre contrôle possible à la souris.
 */
export function Carousel({ images, size, maxHeight, fallbackLabel }: Props) {
  const list = images.length > 0 ? images : [""];
  /* Hauteur de la zone d'image : plafonnée à la place disponible à l'écran.
     L'image y est montrée en « contain », donc entière, jamais rognée. */
  const height = maxHeight ? Math.min(size, maxHeight) : size;
  const [index, setIndex] = useState(0);
  const translateX = useRef(new Animated.Value(0)).current;
  const dragFrom = useRef(0);

  /* Références miroir : les handlers du PanResponder sont créés une seule fois,
     ils lisent donc les valeurs via des refs pour rester à jour. */
  const indexRef = useRef(index);
  indexRef.current = index;
  const sizeRef = useRef(size);
  sizeRef.current = size;
  const countRef = useRef(list.length);
  countRef.current = list.length;

  /* Recale la position quand la taille de la fenêtre ou la liste change */
  useEffect(() => {
    translateX.setValue(0);
    setIndex(0);
  }, [list.length, size]);

  const goTo = (next: number) => {
    const clamped = Math.min(countRef.current - 1, Math.max(0, next));
    Animated.spring(translateX, {
      toValue: -clamped * sizeRef.current,
      useNativeDriver: USE_NATIVE_DRIVER,
      bounciness: 0,
      speed: 16,
    }).start();
    setIndex(clamped);
  };

  const panResponder = useRef(
    PanResponder.create({
      /* Le carrousel ne prend la main QUE sur un mouvement franchement
         horizontal : le défilement vertical du feed reste fluide. */
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_e, g) =>
        countRef.current > 1 &&
        Math.abs(g.dx) > 6 &&
        Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderGrant: () => {
        dragFrom.current = indexRef.current;
        translateX.stopAnimation();
      },
      onPanResponderMove: (_e, g) => {
        const s = sizeRef.current;
        let next = -(dragFrom.current * s) + g.dx;
        const min = -(countRef.current - 1) * s;
        if (next > 0) next = 0;
        if (next < min) next = min;
        translateX.setValue(next);
      },
      onPanResponderRelease: (_e, g) => {
        const s = sizeRef.current;
        const fast = g.vx < -0.35 ? 1 : g.vx > 0.35 ? -1 : 0;
        const far = g.dx < -s / 4 ? 1 : g.dx > s / 4 ? -1 : 0;
        goTo(dragFrom.current + (fast || far));
      },
    }),
  ).current;

  return (
    <View>
      <View
        style={{ width: size, height, overflow: "hidden" }}
        {...panResponder.panHandlers}
      >
        <Animated.View
          style={{
            flexDirection: "row",
            height,
            transform: [{ translateX }],
          }}
        >
          {list.map((src, i) => (
            /* pointerEvents="none" : l'image ne capte plus le geste. Sans ça, le
               navigateur lance son propre glisser-déposer d'image au passage de
               la souris et coupe le suivi du mouvement. Les événements visent
               alors le conteneur, qui porte le PanResponder. */
            <View
              key={`${src}-${i}`}
              pointerEvents="none"
              style={{ width: size, height }}
            >
              <Media
                source={src}
                fallbackLabel={fallbackLabel}
                resizeMode="contain"
                style={{ width: size, height }}
              />
            </View>
          ))}
        </Animated.View>
      </View>

      {list.length > 1 ? (
        <View style={styles.dotsRow}>
          {list.map((_, i) => (
            <Pressable key={i} onPress={() => goTo(i)} hitSlop={6}>
              <View style={[styles.dot, i === index && styles.dotActive]} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    paddingVertical: 6,
    gap: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.faint,
  },
  dotActive: { backgroundColor: colors.accent },
});
