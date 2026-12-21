/**
 * GÉNÉRÉ AUTOMATIQUEMENT par `npm run images`.
 * Ne pas éditer à la main : ajoute tes images dans assets/posts/ ou
 * assets/avatars/, puis relance la commande.
 *
 * 7 image(s) référencée(s).
 */
import type { ImageSourcePropType } from "react-native";

export const IMAGE_MANIFEST: Record<string, ImageSourcePropType> = {
  "demo_fenetre": require("../../assets/posts/demo_fenetre.png"),
  "demo_quai": require("../../assets/posts/demo_quai.png"),
  "demo_toit": require("../../assets/posts/demo_toit.png"),
  "avatar_camille": require("../../assets/avatars/avatar_camille.png"),
  "avatar_leo": require("../../assets/avatars/avatar_leo.png"),
  "avatar_nina": require("../../assets/avatars/avatar_nina.png"),
  "avatar_sofa": require("../../assets/avatars/avatar_sofa.png"),
};

/** Toutes les clés, triées. */
export const IMAGE_KEYS: string[] = Object.keys(IMAGE_MANIFEST).sort();

/** Clés issues de assets/posts/ : les seules proposées pour un post. */
export const POST_IMAGE_KEYS: string[] = ["demo_fenetre", "demo_quai", "demo_toit"];

/** Clés issues de assets/avatars/ : les seules proposées pour un avatar. */
export const AVATAR_IMAGE_KEYS: string[] = ["avatar_camille", "avatar_leo", "avatar_nina", "avatar_sofa"];
