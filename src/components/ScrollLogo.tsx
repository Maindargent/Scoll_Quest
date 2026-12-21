import React from "react";
import { StyleSheet, View } from "react-native";
import { colors } from "../theme";

type Props = {
  size?: number;
  color?: string;
};

/**
 * Logo « scroll » : une molette de souris stylisée (corps arrondi) contenant
 * deux chevrons, l'un vers le haut et l'autre vers le bas, pour évoquer le
 * défilement du pouce. Dessiné en Views pures : aucune dépendance, rendu
 * identique sur iOS, Android et web.
 */
export function ScrollLogo({ size = 26, color = colors.text }: Props) {
  const stroke = Math.max(1.8, size * 0.095);
  const bodyW = size * 0.74;
  const chev = size * 0.3;
  const gap = size * 0.02;

  return (
    <View
      style={[
        styles.body,
        {
          width: bodyW,
          height: size,
          borderRadius: bodyW * 0.5,
          borderWidth: stroke,
          borderColor: color,
        },
      ]}
    >
      {/* chevron du haut : pointe vers le haut */}
      <View
        style={{
          width: chev,
          height: chev,
          borderLeftWidth: stroke,
          borderTopWidth: stroke,
          borderColor: color,
          transform: [{ rotate: "45deg" }],
          marginBottom: gap,
        }}
      />
      {/* chevron du bas : pointe vers le bas */}
      <View
        style={{
          width: chev,
          height: chev,
          borderLeftWidth: stroke,
          borderTopWidth: stroke,
          borderColor: color,
          transform: [{ rotate: "225deg" }],
          marginTop: gap,
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    alignItems: "center",
    justifyContent: "center",
  },
});
