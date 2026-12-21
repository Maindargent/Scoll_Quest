import type { ImageSourcePropType } from "react-native";
import { IMAGE_MANIFEST, IMAGE_KEYS, POST_IMAGE_KEYS, AVATAR_IMAGE_KEYS } from "./imageManifest";

/**
 * Résout une référence d'image stockée dans la base :
 *  - "demo_quai"      -> image locale du manifeste (assets/posts/)
 *  - "https://..."    -> image distante
 *  - ""               -> placeholder gris
 */
export function resolveImage(ref: string | undefined | null): ImageSourcePropType | null {
  if (!ref) return null;
  const key = ref.trim();
  if (!key) return null;
  if (/^https?:\/\//i.test(key)) return { uri: key };
  const local = IMAGE_MANIFEST[key];
  if (local) return local;
  return null;
}

export function imageExists(ref: string): boolean {
  const key = ref.trim();
  if (/^https?:\/\//i.test(key)) return true;
  return Object.prototype.hasOwnProperty.call(IMAGE_MANIFEST, key);
}

export { IMAGE_KEYS, POST_IMAGE_KEYS, AVATAR_IMAGE_KEYS };
