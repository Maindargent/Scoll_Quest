/**
 * Génère des visuels de remplacement pour le jeu de démonstration :
 * dégradés sombres, sans dépendance (encodage PNG à la main avec zlib).
 *
 * Usage : node scripts/make-demo-images.mjs
 * Ces fichiers sont écrasables : remplace-les par tes vraies photos,
 * puis relance `npm run images`.
 */
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/* --- Encodage PNG minimal (RGB 8 bits, sans alpha) ----------------- */

const CRC_TABLE = (() => {
  const table = new Int32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) {
      c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    }
    table[n] = c;
  }
  return table;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body), 0);
  return Buffer.concat([len, body, crc]);
}

function encodePng(width, height, pixelFn) {
  const raw = Buffer.alloc(height * (width * 3 + 1));
  let o = 0;
  for (let y = 0; y < height; y++) {
    raw[o++] = 0; // filtre : aucun
    for (let x = 0; x < width; x++) {
      const [r, g, b] = pixelFn(x, y, width, height);
      raw[o++] = r;
      raw[o++] = g;
      raw[o++] = b;
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // profondeur
  ihdr[9] = 2; // couleur : RVB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk("IHDR", ihdr),
    chunk("IDAT", deflateSync(raw, { level: 9 })),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

/* --- Visuels ------------------------------------------------------- */

/** Dégradé vertical entre deux couleurs, avec un léger vignettage. */
function gradient(top, bottom, vignette = 0.35) {
  return (x, y, w, h) => {
    const t = y / (h - 1);
    const dx = (x / (w - 1) - 0.5) * 2;
    const dy = (y / (h - 1) - 0.5) * 2;
    const d = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 1.414);
    const v = 1 - vignette * d * d;
    return [
      Math.round((top[0] + (bottom[0] - top[0]) * t) * v),
      Math.round((top[1] + (bottom[1] - top[1]) * t) * v),
      Math.round((top[2] + (bottom[2] - top[2]) * t) * v),
    ];
  };
}

/** Silhouettes de conteneurs, une grue et une fenêtre allumée sur un ciel nocturne. */
function harbor() {
  const base = gradient([92, 118, 158], [34, 44, 66], 0.35);
  return (x, y, w, h) => {
    const baseY = h * 0.72;
    // conteneurs : blocs empilés en bas de l'image
    const col = Math.floor(x / (w / 9));
    const stack = 1 + ((col * 7) % 3);
    const inContainer = y > baseY - stack * h * 0.07 && y < baseY + h * 0.3;
    if (inContainer) {
      const shade = 30 + ((col * 13) % 28);
      return [shade, shade + 8, shade + 22];
    }
    // grue : mât vertical et flèche horizontale
    const mastX = w * 0.3;
    if (Math.abs(x - mastX) < w * 0.012 && y > h * 0.2 && y < baseY) {
      return [58, 66, 82];
    }
    if (y > h * 0.2 && y < h * 0.23 && x > mastX - w * 0.02 && x < w * 0.78) {
      return [58, 66, 82];
    }
    // fenêtre allumée, éclat chaud
    if (x > w * 0.74 && x < w * 0.78 && y > h * 0.55 && y < h * 0.6) {
      return [248, 224, 150];
    }
    const glow = Math.hypot(x - w * 0.76, y - h * 0.575);
    if (glow < w * 0.09) {
      const t = 1 - glow / (w * 0.09);
      const c = base(x, y, w, h);
      return [
        Math.min(255, c[0] + 110 * t),
        Math.min(255, c[1] + 95 * t),
        Math.min(255, c[2] + 55 * t),
      ];
    }
    return base(x, y, w, h);
  };
}

const targets = [
  { file: "assets/posts/demo_quai.png", size: 1080, fn: harbor() },
  { file: "assets/posts/demo_fenetre.png", size: 1080, fn: gradient([130, 120, 140], [48, 44, 58]) },
  { file: "assets/posts/demo_toit.png", size: 1080, fn: gradient([110, 140, 150], [36, 52, 60]) },
  { file: "assets/avatars/avatar_camille.png", size: 256, fn: gradient([148, 122, 190], [70, 56, 110], 0.3) },
  { file: "assets/avatars/avatar_leo.png", size: 256, fn: gradient([104, 170, 150], [40, 90, 78], 0.3) },
  { file: "assets/avatars/avatar_nina.png", size: 256, fn: gradient([186, 108, 120], [84, 44, 52], 0.3) },
  { file: "assets/avatars/avatar_sofa.png", size: 256, fn: gradient([140, 140, 156], [56, 56, 66], 0.3) },
];

for (const { file, size, fn } of targets) {
  const abs = join(root, file);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, encodePng(size, size, fn));
  console.log(`✅ ${file} (${size}×${size})`);
}
console.log(
  "\nVisuels de démonstration écrits. Remplace-les par tes photos puis relance : npm run images",
);
