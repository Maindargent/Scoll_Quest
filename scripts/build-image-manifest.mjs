/**
 * Scanne assets/posts/ et assets/avatars/ et régénère src/data/imageManifest.ts.
 * Usage : npm run images
 *
 * Les noms de fichiers (sans extension) deviennent des clés utilisables
 * dans le studio d'édition et dans les fichiers JSON.
 */
import { readdirSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { join, parse, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const folders = [
  { dir: "assets/posts", varName: "posts" },
  { dir: "assets/avatars", varName: "avatars" },
];

const EXTS = new Set([".png", ".jpg", ".jpeg", ".webp", ".gif"]);
const entries = [];
const seen = new Set();

for (const { dir } of folders) {
  const abs = join(root, dir);
  if (!existsSync(abs)) {
    mkdirSync(abs, { recursive: true });
    continue;
  }
  for (const file of readdirSync(abs).sort()) {
    const { name, ext } = parse(file);
    if (!EXTS.has(ext.toLowerCase())) continue;
    if (seen.has(name)) {
      console.warn(`⚠️  Clé en double ignorée : ${name} (${dir}/${file})`);
      continue;
    }
    seen.add(name);
    entries.push({ key: name, rel: `${dir}/${file}` });
  }
}

const lines = entries
  .map(({ key, rel }) => `  ${JSON.stringify(key)}: require("../../${rel}"),`)
  .join("\n");

const listOf = (dir) =>
  entries
    .filter((e) => e.rel.startsWith(dir + "/"))
    .map((e) => JSON.stringify(e.key))
    .sort()
    .join(", ");

const out = `/**
 * GÉNÉRÉ AUTOMATIQUEMENT par \`npm run images\`.
 * Ne pas éditer à la main : ajoute tes images dans assets/posts/ ou
 * assets/avatars/, puis relance la commande.
 *
 * ${entries.length} image(s) référencée(s).
 */
import type { ImageSourcePropType } from "react-native";

export const IMAGE_MANIFEST: Record<string, ImageSourcePropType> = {
${lines}
};

/** Toutes les clés, triées. */
export const IMAGE_KEYS: string[] = Object.keys(IMAGE_MANIFEST).sort();

/** Clés issues de assets/posts/ : les seules proposées pour un post. */
export const POST_IMAGE_KEYS: string[] = [${listOf("assets/posts")}];

/** Clés issues de assets/avatars/ : les seules proposées pour un avatar. */
export const AVATAR_IMAGE_KEYS: string[] = [${listOf("assets/avatars")}];
`;

const target = join(root, "src/data/imageManifest.ts");
mkdirSync(dirname(target), { recursive: true });
writeFileSync(target, out, "utf8");
console.log(`✅ Manifeste régénéré : ${entries.length} image(s).`);
if (entries.length === 0) {
  console.log(
    "   Dépose tes images dans assets/posts/ puis relance : npm run images",
  );
}
