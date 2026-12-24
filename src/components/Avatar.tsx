import React from "react";
import { Image, StyleSheet, Text, View } from "react-native";
import { colors } from "../theme";
import { resolveImage } from "../data/images";

/** Couleur stable dérivée d'une chaîne, pour les visuels de remplacement. */
export function colorFromString(input: string): string {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) % 360;
  }
  return `hsl(${hash}, 42%, 26%)`;
}

type AvatarProps = {
  /** Clé du manifeste, URL, ou vide */
  source: string;
  /** Sert à générer les initiales et la couleur de repli */
  label: string;
  size?: number;
  ring?: boolean;
};

export function Avatar({ source, label, size = 34, ring }: AvatarProps) {
  const resolved = resolveImage(source);
  const initials = (label || "?")
    .replace(/^@/, "")
    .split(/[\s._-]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <View
      style={[
        styles.wrap,
        {
          width: size + (ring ? 6 : 0),
          height: size + (ring ? 6 : 0),
          borderRadius: (size + (ring ? 6 : 0)) / 2,
        },
        ring && { borderWidth: 2, borderColor: colors.like },
      ]}
    >
      {resolved ? (
        <Image source={resolved} style={{ width: size, height: size, borderRadius: size / 2 }} />
      ) : (
        <View
          style={{
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: colorFromString(label || "?"),
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <Text style={{ color: colors.text, fontSize: size * 0.38, fontWeight: "700" }}>
            {initials || "?"}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: "center", justifyContent: "center" },
});
