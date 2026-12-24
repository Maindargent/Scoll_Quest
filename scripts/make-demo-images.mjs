/**
 * Génère des visuels de remplacement pour le jeu de démonstration :
 * dégradés sombres, sans dépendance (encodage PNG à la main avec zlib).
 *
 * Usage : node scripts/make-demo-images.mjs
 * Ces fichiers sont écrasables : remplace-les par tes vraies photos,
 * puis relance `npm run images`.
 */
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync, existsSync } from "node:fs";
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

/* --- Primitives de dessin ------------------------------------------ */

const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));

/** Bruit déterministe 0..1 : sert au grain et aux textures. */
function noise2(x, y) {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = ((h ^ (h >>> 13)) * 1274126177) | 0;
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/** Applique du grain à un visuel (une photo au téléphone n'est jamais propre). */
function grain(fn, amount = 9) {
  return (x, y, w, h) => {
    const [r, g, b] = fn(x, y, w, h);
    const n = (noise2(x, y) - 0.5) * amount;
    return [clamp(r + n), clamp(g + n), clamp(b + n)];
  };
}

const inRect = (x, y, x0, y0, x1, y1) => x >= x0 && x <= x1 && y >= y0 && y <= y1;

const inDisc = (x, y, cx, cy, r) => Math.hypot(x - cx, y - cy) <= r;

function inRoundRect(x, y, x0, y0, x1, y1, r) {
  if (!inRect(x, y, x0, y0, x1, y1)) return false;
  const cx = Math.max(x0 + r, Math.min(x, x1 - r));
  const cy = Math.max(y0 + r, Math.min(y, y1 - r));
  return Math.hypot(x - cx, y - cy) <= r;
}

/** Lumière diffuse : ajoute un halo additif autour d'un point. */
function glow(x, y, cx, cy, r, rgb, strength = 1) {
  const d = Math.hypot(x - cx, y - cy);
  if (d >= r) return null;
  const t = (1 - d / r) ** 2 * strength;
  return [rgb[0] * t, rgb[1] * t, rgb[2] * t];
}

function add(c, light) {
  return light ? [clamp(c[0] + light[0]), clamp(c[1] + light[1]), clamp(c[2] + light[2])] : c;
}

/* ------------------------------------------------------------------ */
/*  Visuels d'ambiance : nuit sur le port, photo au téléphone          */
/* ------------------------------------------------------------------ */

/** Lanterne de papier sur le bassin, 3 h du matin. */
function lantern() {
  const night = gradient([28, 38, 58], [8, 11, 18], 0.22);
  return (x, y, w, h) => {
    const horizon = h * 0.44;
    const cx = w * 0.46;
    const cy = h * 0.57;
    let c = night(x, y, w, h);

    if (y < horizon) {
      // brume lointaine + deux grues en silhouette
      const fog = (1 - y / horizon) * (0.6 + 0.4 * Math.sin(x / (w * 0.11)));
      c = [clamp(c[0] + 20 * fog), clamp(c[1] + 23 * fog), clamp(c[2] + 28 * fog)];
      for (const gx of [0.14, 0.74]) {
        if (Math.abs(x - w * gx) < w * 0.008 && y > horizon - h * 0.27 && y < horizon) c = [11, 15, 24];
        if (inRect(x, y, w * gx, horizon - h * 0.27, w * (gx + 0.15), horizon - h * 0.25)) c = [11, 15, 24];
      }
    } else {
      // eau : rides horizontales
      const ripple = Math.sin((y - horizon) * 0.1 + Math.sin(x / (w * 0.05)) * 1.7);
      const s = 5 + 5 * ripple;
      c = [clamp(c[0] + s * 0.4), clamp(c[1] + s * 0.6), clamp(c[2] + s)];
      // reflet : colonne chaude qui ondule sous la lanterne
      const wob = Math.sin((y - cy) * 0.07) * w * 0.022;
      const half = w * 0.03 + (y - cy) * 0.055;
      if (y > cy + h * 0.02 && Math.abs(x - cx - wob) < half) {
        const t = (1 - (y - cy) / (h - cy)) ** 1.5 * (0.5 + 0.5 * Math.sin((y - cy) * 0.28));
        c = add(c, [215 * t, 145 * t, 55 * t]);
      }
    }

    // la lanterne elle-même : papier chaud, légèrement écrasée
    const dy = (y - cy) * 1.35;
    if (Math.hypot(x - cx, dy) < w * 0.048) {
      const t = 1 - Math.hypot(x - cx, dy) / (w * 0.048);
      c = [clamp(210 + 45 * t), clamp(150 + 62 * t), clamp(70 + 55 * t)];
    }
    c = add(c, glow(x, y, cx, cy, w * 0.27, [248, 168, 66], 0.85));
    return add(c, glow(x, y, cx, cy, w * 0.6, [120, 90, 50], 0.25));
  };
}

/** Intérieur du Nautilus, barre fermé à 2 h : néon turquoise, tabourets vides. */
function bar() {
  const base = gradient([34, 28, 36], [9, 9, 13], 0.28);
  return (x, y, w, h) => {
    let c = base(x, y, w, h);
    if (y > h * 0.72) c = [clamp(c[0] + 7), clamp(c[1] + 9), clamp(c[2] + 14)];

    // comptoir et son pied
    if (inRect(x, y, w * 0.05, h * 0.56, w * 0.95, h * 0.65)) c = [48, 38, 31];
    if (inRect(x, y, w * 0.05, h * 0.65, w * 0.95, h * 0.7)) c = [25, 21, 19];
    // tabourets
    for (const sx of [0.2, 0.42, 0.64, 0.85]) {
      if (inDisc(x, y, w * sx, h * 0.75, w * 0.037)) c = [62, 52, 44];
      if (Math.abs(x - w * sx) < w * 0.006 && y > h * 0.78 && y < h * 0.93) c = [33, 31, 33];
    }

    // enseigne : spirale de nautile en néon
    const nx = w * 0.5;
    const ny = h * 0.29;
    const ang = Math.atan2(y - ny, x - nx);
    const rad = Math.hypot(x - nx, y - ny) / (w * 0.17);
    const phase = ((ang / (2 * Math.PI) + 0.5 + rad * 2.3) % 1);
    const dist = Math.abs(phase - 0.5);
    if (rad < 1 && rad > 0.1 && dist < 0.085) c = add(c, [45, 215, 195]);
    c = add(c, glow(x, y, nx, ny, w * 0.34, [28, 170, 158], 0.6));

    // tube au-dessus du comptoir + trois ampoules chaudes
    if (inRect(x, y, w * 0.12, h * 0.46, w * 0.88, h * 0.475)) c = add(c, [30, 140, 150]);
    c = add(c, glow(x, y, w * 0.5, h * 0.47, w * 0.5, [22, 95, 105], 0.5));
    for (const bx of [0.24, 0.5, 0.76]) c = add(c, glow(x, y, w * bx, h * 0.5, w * 0.085, [252, 192, 112], 0.75));
    return c;
  };
}

/** Camionnette blanche sans plaque sur le quai, dans la brume. */
function vanScene() {
  const foggy = gradient([96, 108, 126], [38, 44, 56], 0.2);
  return (x, y, w, h) => {
    const horizon = h * 0.55;
    let c = foggy(x, y, w, h);

    if (y < horizon) {
      // conteneurs empilés dans la brume
      const col = Math.floor(x / (w / 7));
      const stack = 1 + ((col * 5) % 3);
      if (y > horizon - stack * h * 0.08 && y < horizon) {
        const shade = 46 + ((col * 17) % 22);
        const fade = 1 - (horizon - y) / (h * 0.24);
        c = [clamp(shade + 40 * fade), clamp(shade + 44 * fade), clamp(shade + 52 * fade)];
      }
    } else {
      // sol mouillé
      c = [clamp(c[0] - 8), clamp(c[1] - 6), clamp(c[2] - 2)];
    }

    // bandes de brume
    const band = Math.sin(y * 0.018 + Math.sin(x / (w * 0.08)) * 2) * 0.5 + 0.5;
    c = add(c, [46 * band * 0.5, 48 * band * 0.5, 52 * band * 0.5]);

    // fourgon : caisse + cabine + roues
    const bx0 = w * 0.27, bx1 = w * 0.73, by0 = h * 0.47, by1 = h * 0.72;
    if (inRoundRect(x, y, bx0, by0, bx1, by1, w * 0.03)) {
      const tone = y > h * 0.62 ? 150 : 178;
      c = [tone, tone + 2, tone + 6];
      if (inRect(x, y, bx0, h * 0.6, bx1, h * 0.615)) c = [120, 122, 128];
    }
    if (inRoundRect(x, y, w * 0.6, h * 0.5, w * 0.72, h * 0.6, w * 0.02)) c = [36, 44, 54];
    for (const wx of [0.36, 0.64]) {
      if (inDisc(x, y, w * wx, h * 0.72, w * 0.045)) c = [18, 18, 20];
    }
    // phares allumés + faisceaux
    for (const hx of [0.71, 0.69]) {
      c = add(c, glow(x, y, w * hx, h * 0.63, w * 0.16, [255, 240, 200], 0.9));
    }
    if (inRect(x, y, w * 0.72, h * 0.6, w, h * 0.68)) {
      const t = 1 - (x - w * 0.72) / (w * 0.28);
      const beam = Math.abs(y - h * 0.64) < h * 0.05 * (1 - t * 0.4);
      if (beam) c = add(c, [90 * t, 84 * t, 60 * t]);
    }
    // reflet des phares sur le bitume
    c = add(c, glow(x, y, w * 0.7, h * 0.8, w * 0.2, [150, 140, 100], 0.35));
    return c;
  };
}

/** Sac à dos trouvé sous la digue, papiers qui dépassent. */
function backpack() {
  const sky = gradient([126, 136, 148], [70, 76, 84], 0.2);
  return (x, y, w, h) => {
    const ground = h * 0.58;
    let c = sky(x, y, w, h);
    if (y > ground) {
      // enrochement de la digue : blocs de béton bruités
      const cell = Math.floor(x / (w / 12)) + Math.floor((y - ground) / (h / 8)) * 3;
      const shade = 62 + ((cell * 23) % 26) + (noise2(Math.floor(x / 4), Math.floor(y / 4)) - 0.5) * 22;
      c = [clamp(shade), clamp(shade + 2), clamp(shade + 6)];
      if ((x % Math.round(w / 12)) < 2 || ((y - ground) % Math.round(h / 8)) < 2) c = [46, 48, 52];
    }
    // sac : corps arrondi olive, rabat, sangles
    const bx0 = w * 0.3, bx1 = w * 0.7, by0 = h * 0.42, by1 = h * 0.82;
    if (inRoundRect(x, y, bx0, by0, bx1, by1, w * 0.09)) {
      const d = (y - by0) / (by1 - by0);
      c = [clamp(66 - 14 * d), clamp(74 - 16 * d), clamp(56 - 12 * d)];
      if (inRect(x, y, bx0 + w * 0.02, by0, bx1 - w * 0.02, h * 0.53)) c = [86, 94, 70];
      if (Math.abs(x - w * 0.5) < w * 0.012 && y > h * 0.53 && y < by1) c = [40, 44, 34];
      if (inRect(x, y, bx0 + w * 0.03, h * 0.66, bx1 - w * 0.03, h * 0.68)) c = [42, 46, 36];
      // poche avant
      if (inRoundRect(x, y, w * 0.37, h * 0.7, w * 0.63, h * 0.8, w * 0.03)) c = [58, 66, 50];
    }
    // sangles lâchées au sol
    for (const sx of [0.24, 0.74]) {
      if (inRect(x, y, w * sx, h * 0.74, w * (sx + 0.05), h * 0.765)) c = [48, 52, 40];
    }
    // papiers qui dépassent du rabat
    if (inRect(x, y, w * 0.54, h * 0.44, w * 0.66, h * 0.5)) c = [226, 224, 216];
    if (inRect(x, y, w * 0.55, h * 0.46, w * 0.63, h * 0.465)) c = [150, 150, 148];
    return c;
  };
}

/** Rideau métallique du hangar B, boîte de compteur scellée. */
function hangar() {
  const wall = gradient([74, 78, 88], [26, 28, 34], 0.24);
  return (x, y, w, h) => {
    let c = wall(x, y, w, h);
    const ground = h * 0.8;
    // mur : tôles nervurées
    if (y < ground && (x % 26) < 3) c = [clamp(c[0] - 14), clamp(c[1] - 14), clamp(c[2] - 12)];
    // rideau métallique : panneau central + lames horizontales
    const dx0 = w * 0.18, dx1 = w * 0.82;
    if (x > dx0 && x < dx1 && y > h * 0.16 && y < ground) {
      c = [58, 62, 70];
      if ((y % 22) < 3) c = [40, 43, 50];
      if ((y % 22) > 18) c = [72, 76, 84];
    }
    // portillon
    if (inRect(x, y, w * 0.42, h * 0.44, w * 0.58, ground)) {
      c = [50, 54, 62];
      if (inDisc(x, y, w * 0.555, h * 0.63, w * 0.008)) c = [190, 186, 170];
    }
    // scellé sur le cadenas
    if (inRect(x, y, w * 0.53, h * 0.6, w * 0.58, h * 0.66)) c = [206, 82, 62];
    // sol mouillé
    if (y > ground) {
      const shade = 34 + (noise2(Math.floor(x / 3), Math.floor(y / 3)) - 0.5) * 18;
      c = [clamp(shade), clamp(shade + 1), clamp(shade + 6)];
      if (Math.abs(y - ground) < 4) c = [58, 60, 66];
    }
    // boîte de compteur scellée, voyage éteint
    if (inRoundRect(x, y, w * 0.08, h * 0.4, w * 0.17, h * 0.55, w * 0.008)) c = [112, 114, 118];
    if (inRect(x, y, w * 0.095, h * 0.44, w * 0.155, h * 0.5)) c = [30, 32, 36];
    return add(c, glow(x, y, w * 0.5, h * 0.1, w * 0.4, [120, 130, 150], 0.2));
  };
}

/** Écran de téléphone : le dernier message reçu. */
function phoneScreen() {
  const desk = gradient([30, 30, 36], [12, 12, 16], 0.3);
  return (x, y, w, h) => {
    let c = desk(x, y, w, h);
    // téléphone posé, légèrement éclairé
    const px0 = w * 0.31, px1 = w * 0.69, py0 = h * 0.1, py1 = h * 0.9;
    c = add(c, glow(x, y, w * 0.5, h * 0.5, w * 0.42, [70, 90, 120], 0.22));
    if (!inRoundRect(x, y, px0, py0, px1, py1, w * 0.035)) {
      // reflet de l'écran sur la table
      return add(c, glow(x, y, w * 0.5, py1, w * 0.3, [60, 80, 110], 0.18));
    }
    c = [16, 17, 20];
    if (!inRoundRect(x, y, px0 + w * 0.014, py0 + h * 0.012, px1 - w * 0.014, py1 - h * 0.012, w * 0.026)) return c;
    // écran
    c = [22, 26, 33];
    const sx0 = px0 + w * 0.03, sx1 = px1 - w * 0.03;
    // barre d'état
    if (y < py0 + h * 0.045) c = [30, 36, 46];
    // bulle reçue (gauche, claire) avec ses lignes de texte
    if (inRoundRect(x, y, sx0, py0 + h * 0.1, w * 0.6, py0 + h * 0.26, w * 0.018)) c = [232, 232, 236];
    for (const [ly, lw] of [[0.13, 0.062], [0.155, 0.05], [0.18, 0.058], [0.205, 0.03]]) {
      if (inRect(x, y, sx0 + w * 0.015, py0 + h * ly, sx0 + w * 0.015 + w * lw, py0 + h * (ly + 0.012))) c = [110, 112, 122];
    }
    // bulle envoyée (droite, accent)
    if (inRoundRect(x, y, w * 0.5, py0 + h * 0.3, sx1, py0 + h * 0.4, w * 0.018)) c = [78, 128, 176];
    for (const [ly, lw] of [[0.325, 0.06], [0.35, 0.045]]) {
      if (inRect(x, y, sx1 - w * lw, py0 + h * ly, sx1 - w * 0.015, py0 + h * (ly + 0.012))) c = [226, 236, 246];
    }
    // horodatage discret + champ de saisie
    if (inRect(x, y, sx0, py0 + h * 0.44, sx0 + w * 0.04, py0 + h * 0.452)) c = [64, 70, 80];
    if (inRoundRect(x, y, sx0, py1 - h * 0.09, sx1, py1 - h * 0.035, w * 0.014)) c = [32, 38, 47];
    // reflet sur la vitre
    if (Math.abs(y - (py0 + h * 0.6 + (x - w * 0.5) * 0.25)) < h * 0.008) c = add(c, [26, 30, 36]);
    return c;
  };
}

/** Affiche de recherche collée sur un mur de briques, sous la pluie. */
function poster() {
  const wall = gradient([92, 74, 66], [40, 32, 30], 0.3);
  return (x, y, w, h) => {
    let c = wall(x, y, w, h);
    // briques : joints
    const bh = h / 22;
    const bw = w / 9;
    const row = Math.floor(y / bh);
    const offset = row % 2 ? bw / 2 : 0;
    if (y % bh < 3 || (x + offset) % bw < 3) c = [clamp(c[0] + 26), clamp(c[1] + 24), clamp(c[2] + 20)];

    // affiche
    const ax0 = w * 0.22, ax1 = w * 0.78, ay0 = h * 0.12, ay1 = h * 0.88;
    if (inRect(x, y, ax0, ay0, ax1, ay1)) {
      c = [228, 226, 218];
      // bord froissé
      if (noise2(Math.floor(x / 6), Math.floor(y / 6)) > 0.93) c = [206, 204, 196];
      // portrait : buste sombre
      if (inDisc(x, y, w * 0.5, h * 0.3, w * 0.09)) c = [64, 60, 62];
      if (inRoundRect(x, y, w * 0.36, h * 0.4, w * 0.64, h * 0.52, w * 0.04)) c = [72, 68, 70];
      // bandeau titre + lignes de texte
      if (inRect(x, y, ax0 + w * 0.06, h * 0.17, ax1 - w * 0.06, h * 0.2)) c = [40, 44, 54];
      for (const ly of [0.58, 0.63, 0.68]) {
        if (inRect(x, y, w * 0.3, h * ly, w * 0.7, h * (ly + 0.016))) c = [120, 118, 114];
      }
      if (inRect(x, y, w * 0.34, h * 0.76, w * 0.66, h * 0.81)) c = [214, 196, 90];
    }
    // ruban adhésif aux angles
    if (inRect(x, y, ax0 - w * 0.03, ay0 - h * 0.01, ax0 + w * 0.05, ay0 + h * 0.02)) c = [198, 194, 180];
    if (inRect(x, y, ax1 - w * 0.05, ay1 - h * 0.02, ax1 + w * 0.03, ay1 + h * 0.01)) c = [198, 194, 180];
    // coulures de pluie
    for (const tx of [0.3, 0.47, 0.62, 0.74]) {
      if (Math.abs(x - w * tx) < w * 0.006 && y > ay1 && y < ay1 + h * (0.04 + 0.05 * ((tx * 10) % 1))) {
        c = [clamp(c[0] - 18), clamp(c[1] - 16), clamp(c[2] - 12)];
      }
    }
    return add(c, glow(x, y, w * 0.2, h * 0.05, w * 0.5, [90, 84, 76], 0.3));
  };
}

/** Carnet de notes ouvert sur une table, récap de l'enquête. */
function notepad() {
  const desk = gradient([58, 52, 48], [22, 20, 19], 0.32);
  return (x, y, w, h) => {
    let c = desk(x, y, w, h);
    // carnet : deux pages ouvertes, reliure au centre
    const bx0 = w * 0.1, bx1 = w * 0.9, by0 = h * 0.14, by1 = h * 0.86;
    const onBook = inRoundRect(x, y, bx0, by0, bx1, by1, w * 0.02);
    if (!onBook) {
      // bois de la table : veines horizontales
      const grainW = Math.sin(y * 0.09 + Math.sin(x / (w * 0.06)) * 1.2);
      c = [clamp(c[0] + 10 * grainW), clamp(c[1] + 9 * grainW), clamp(c[2] + 8 * grainW)];
      return add(c, glow(x, y, w * 0.35, h * 0.1, w * 0.55, [110, 96, 78], 0.25));
    }
    const spine = Math.abs(x - w * 0.5) < w * 0.012;
    if (spine) return [clamp(c[0] - 30), clamp(c[1] - 30), clamp(c[2] - 28)];
    // papier crème, ombre vers la reliure
    const dSpine = Math.abs(x - w * 0.5) / (w * 0.4);
    const paper = 232 - 26 * (1 - Math.min(1, dSpine)) ** 2;
    c = [clamp(paper + 4), clamp(paper + 1), clamp(paper - 8)];
    if (noise2(Math.floor(x / 5), Math.floor(y / 5)) > 0.96) c = [clamp(paper - 14), clamp(paper - 16), clamp(paper - 24)];

    // lignes du cahier (sauf zone titre) + en-tête daté
    const belowTitle = y > h * 0.26;
    if (belowTitle && (y % Math.round(h * 0.075)) < 2) c = [176, 180, 190];
    // titre manuscrit, deux traits épais
    for (const [ty, tw] of [[0.2, 0.2], [0.228, 0.13]]) {
      if (inRect(x, y, w * 0.16, h * ty, w * (0.16 + tw), h * (ty + 0.016))) c = [58, 62, 76];
    }
    // "écriture" : suites de traits courts, encre bleu-noir, sur chaque ligne
    const lineIdx = Math.floor((y - h * 0.28) / (h * 0.075));
    if (belowTitle && lineIdx >= 0 && lineIdx < 7) {
      const rowSeed = lineIdx * 31;
      const left = lineIdx % 2 ? w * 0.16 : w * 0.54;
      const right = lineIdx % 2 ? w * 0.46 : w * 0.84;
      if (x > left && x < right) {
        const cell = Math.floor((x - left) / (w * 0.018)) + rowSeed;
        const ink = noise2(cell, lineIdx * 7);
        const wordEnd = noise2(Math.floor(cell / 4), rowSeed) > 0.78;
        if (!wordEnd && ink > 0.28 && (y % Math.round(h * 0.075)) > h * 0.014) {
          const hgt = h * (0.012 + 0.014 * noise2(cell, 3));
          if (y > h * (0.28 + lineIdx * 0.075) + h * 0.02 - hgt) c = [44, 48, 66];
        }
      }
      // mots barrés sur deux lignes
      if ((lineIdx === 2 || lineIdx === 5) && x > left && x < left + w * 0.14) {
        if (Math.abs(y - (h * (0.28 + lineIdx * 0.075) + h * 0.038)) < h * 0.005) c = [170, 60, 52];
      }
    }
    // surlignage jaune sur une ligne
    if (lineIdx === 1 && x > w * 0.54 && x < w * 0.78) {
      if ((y % Math.round(h * 0.075)) > h * 0.012) c = add(c, [34, 26, -22]);
    }
    // agrafe au centre de la reliure
    if (Math.abs(x - w * 0.5) < w * 0.02 && (Math.abs(y - h * 0.36) < 3 || Math.abs(y - h * 0.64) < 3)) {
      c = [150, 152, 156];
    }
    return add(c, glow(x, y, w * 0.7, h * 0.9, w * 0.5, [0, 0, 0], 0.25));
  };
}

/** Avatar du club nautique : spirale de nautile sur fond bleu profond. */
function nautilusAvatar() {
  return (x, y, w, h) => {
    const cx = w / 2, cy = h / 2;
    const d = Math.hypot(x - cx, y - cy) / (w * 0.5);
    const t = Math.min(1, d);
    let c = [clamp(38 - 22 * t), clamp(96 - 62 * t), clamp(116 - 74 * t)];
    const ang = Math.atan2(y - cy, x - cx);
    const rad = Math.hypot(x - cx, y - cy) / (w * 0.42);
    const phase = (ang / (2 * Math.PI) + 0.5 + rad * 1.9) % 1;
    if (Math.abs(phase - 0.5) < 0.11 && rad < 0.95 && rad > 0.12) c = [236, 228, 206];
    // chambres de la coquille
    for (const k of [0.3, 0.55, 0.8]) {
      if (Math.abs(Math.hypot(x - cx, y - cy) - w * 0.42 * k) < w * 0.006 && rad < 0.95) {
        c = [clamp(c[0] + 40), clamp(c[1] + 46), clamp(c[2] + 44)];
      }
    }
    return c;
  };
}

/** Toits vus de la tour des dockers, une lumière bouge côté hangar B. */
function rooftops() {
  const sky = gradient([26, 34, 52], [10, 13, 20], 0.2);
  return (x, y, w, h) => {
    const ridge = h * 0.42;
    let c = sky(x, y, w, h);

    // lune basse + brume horizontale
    c = add(c, glow(x, y, w * 0.78, h * 0.16, w * 0.09, [226, 226, 214], 0.7));
    const band = Math.sin(y * 0.02 + Math.sin(x / (w * 0.1)) * 1.4) * 0.5 + 0.5;
    c = add(c, [22 * band * 0.5, 26 * band * 0.5, 34 * band * 0.5]);

    // deux plans de toits en dents de scie (pignon + fenêtres sous la crête)
    const rows = [
      { y0: ridge, tone: 26, teeth: 7, h0: 0.14 },
      { y0: h * 0.68, tone: 16, teeth: 5, h0: 0.2 },
    ];
    for (const row of rows) {
      const tw = w / row.teeth;
      const idx = Math.floor(x / tw);
      const lx = x - idx * tw;
      /* Pignon : la crête est au milieu de la travée, les pentes redescendent
         de chaque côté. Sans cette pente, les toits se lisaient un mur. */
      const pitch = h * (row.h0 + 0.06 * ((idx * 3) % 3));
      const slope = Math.abs(lx - tw / 2) / (tw / 2);
      const top = row.y0 - pitch * (1 - slope * 0.75);
      if (y <= top) continue;

      const shade = row.tone + ((idx * 11) % 7);
      // rampant plus clair que le mur, vers la crête
      c = slope < 0.28 ? [shade + 9, clamp(shade + 11), clamp(shade + 16)] : [shade, clamp(shade + 2), clamp(shade + 7)];
      // rangs d'ardoises
      if ((y % 13) < 2) c = [clamp(c[0] - 6), clamp(c[1] - 5), clamp(c[2] - 2)];
      // faîtage
      if (slope < 0.05 && y < top + h * 0.008) c = [shade + 20, clamp(shade + 22), clamp(shade + 26)];
      // cheminée sur le rampant de droite
      if (lx > tw * 0.62 && lx < tw * 0.72 && y > top - h * 0.055 && y < row.y0 - pitch * 0.15) {
        c = [shade - 8, shade - 7, shade - 4];
        if (lx > tw * 0.6 && lx < tw * 0.74 && y < top - h * 0.05) c = [shade - 12, shade - 11, shade - 8];
      }
      // lucarnes sous la crête : la fenêtre du haut est près du faîtage
      const wallTop = row.y0 - pitch * 0.2;
      const wins = [
        { wx: 0.2, wy: wallTop + h * 0.04, on: 1 },
        { wx: 0.46, wy: wallTop + h * 0.11, on: 0 },
        { wx: 0.72, wy: wallTop + h * 0.05, on: 1 },
      ];
      for (const win of wins) {
        if (inRect(x, y, idx * tw + tw * win.wx, win.wy, idx * tw + tw * (win.wx + 0.11), win.wy + h * 0.055)) {
          c = win.on ? [238, 190, 108] : [24, 26, 32];
          if (win.on) c = add(c, glow(x, y, idx * tw + tw * (win.wx + 0.055), win.wy + h * 0.028, w * 0.05, [240, 180, 96], 0.5));
        }
      }
      // gouttière au bas du plan
      if (Math.abs(y - row.y0) < h * 0.006) c = [shade + 16, clamp(shade + 17), clamp(shade + 20)];
    }

    // la lumière qui bouge sur le toit du hangar B
    const lx = w * (0.3 + 0.4 * (0.5 + 0.5 * Math.sin(0.9)));
    const ly = h * 0.5;
    if (inDisc(x, y, lx, ly, w * 0.016)) c = [255, 252, 235];
    c = add(c, glow(x, y, lx, ly, w * 0.13, [250, 238, 190], 0.75));
    return c;
  };
}

/** Fenêtre éclairée la nuit, rideau à moitié tiré sur le port d'en face. */
function windowScene() {
  const wall = gradient([30, 29, 38], [11, 11, 16], 0.26);
  return (x, y, w, h) => {
    let c = wall(x, y, w, h);
    const wx0 = w * 0.16, wx1 = w * 0.84, wy0 = h * 0.14, wy1 = h * 0.82;

    // lueur de la fenêtre sur le mur
    c = add(c, glow(x, y, (wx0 + wx1) / 2, (wy0 + wy1) / 2, w * 0.52, [150, 120, 70], 0.22));

    // dormant
    if (!inRect(x, y, wx0, wy0, wx1, wy1)) return c;
    c = [44, 42, 46];
    const pad = w * 0.028;
    if (!inRect(x, y, wx0 + pad, wy0 + pad, wx1 - pad, wy1 - pad)) return c;

    // nuit dehors : port lointain, deux grues, phare
    const out = gradient([34, 44, 62], [12, 16, 24], 0.24)(x, y, w, h);
    c = out;
    const horizon = wy0 + (wy1 - wy0) * 0.62;
    if (y > horizon) {
      const ripple = Math.sin(y * 0.12 + Math.sin(x / (w * 0.04)) * 1.6);
      c = [clamp(c[0] - 2 + ripple), clamp(c[1] + ripple), clamp(c[2] + 2 + ripple * 1.6)];
    }
    for (const gx of [0.34, 0.58]) {
      if (Math.abs(x - w * gx) < w * 0.007 && y > horizon - h * 0.2 && y < horizon) c = [13, 17, 25];
      if (inRect(x, y, w * gx, horizon - h * 0.2, w * (gx + 0.11), horizon - h * 0.185)) c = [13, 17, 25];
    }
    // un lampadaire du port et son reflet
    const px = w * 0.68;
    const py = horizon - h * 0.06;
    if (inDisc(x, y, px, py, w * 0.012)) c = [252, 224, 160];
    c = add(c, glow(x, y, px, py, w * 0.09, [246, 208, 138], 0.8));
    if (y > horizon && Math.abs(x - px) < w * 0.016) {
      const t = (1 - (y - horizon) / (wy1 - horizon)) * 0.6;
      c = add(c, [200 * t, 160 * t, 90 * t]);
    }
    // barre d'espagnolette + reflets sur la vitre
    if (Math.abs(x - (wx0 + wx1) / 2) < w * 0.006) c = [58, 56, 60];
    if (Math.abs(y - (wy0 + wy1) * 0.5) < 2) c = [clamp(c[0] + 12), clamp(c[1] + 12), clamp(c[2] + 14)];
    if (Math.abs(y - (wy1 * 0.62 + (x - wx0) * 0.22)) < 3) c = add(c, [24, 26, 30]);

    // rideau à moitié tiré, chaud, avec ses plis
    const curtainX = wx0 + pad + (wx1 - wx0 - 2 * pad) * 0.52;
    if (x > wx0 + pad && x < curtainX) {
      const fold = Math.sin((x - wx0) / (w * 0.022)) * 0.5 + 0.5;
      c = [clamp(150 + 52 * fold), clamp(108 + 44 * fold), clamp(64 + 30 * fold)];
      if (noise2(Math.floor(x / 6), Math.floor(y / 6)) > 0.9) c = [clamp(c[0] - 18), clamp(c[1] - 16), clamp(c[2] - 12)];
      // ourlet inférieur en biais
      if (y > wy1 - pad - (x - wx0) * 0.05) c = [54, 40, 28];
    }
    return c;
  };
}

/* ------------------------------------------------------------------ */
/*  Avatars : mêmes scènes que les posts, cadrées pour un rond        */
/* ------------------------------------------------------------------ */

/** Camille (photographe) : un objectif vu de face, violet. */
function camilleAvatar() {
  return (x, y, w, h) => {
    const cx = w / 2, cy = h / 2;
    const d = Math.hypot(x - cx, y - cy) / (w * 0.5);
    let c = [clamp(150 - 88 * d), clamp(124 - 70 * d), clamp(192 - 86 * d)];
    const rad = Math.hypot(x - cx, y - cy) / (w * 0.46);

    // fût : bague extérieure sombre, deux filets clairs, puis le verre
    if (rad > 0.84) c = [30, 25, 42];
    else if (Math.abs(rad - 0.8) < 0.03) c = [176, 158, 210];
    else if (Math.abs(rad - 0.68) < 0.022) c = [120, 106, 158];

    if (rad < 0.64) {
      const glass = 1 - rad / 0.64;
      c = [clamp(28 + 24 * glass), clamp(26 + 26 * glass), clamp(48 + 52 * glass)];
      /* Deux reflets courbes en haut à gauche et en bas à droite : ils
         suffisent à lire un verre d'objectif. Des lames de diaphragme
         dessinées en rayons se lisaient comme des pattes. */
      const top = Math.hypot((x - cx) / w + 0.1, (y - cy) / h + 0.1);
      if (rad > 0.34 && rad < 0.56 && top < 0.2) c = [clamp(c[0] + 130), clamp(c[1] + 126), clamp(c[2] + 140)];
      const bot = Math.hypot((x - cx) / w - 0.13, (y - cy) / h - 0.13);
      if (rad > 0.3 && rad < 0.52 && bot < 0.13) c = [clamp(c[0] + 56), clamp(c[1] + 58), clamp(c[2] + 74)];
    }
    return c;
  };
}

/** Léo (garde de nuit) : une aussière enroulée sur un bollard, turquoise. */
function leoAvatar() {
  return (x, y, w, h) => {
    const cx = w / 2, cy = h / 2;
    const d = Math.hypot(x - cx, y - cy) / (w * 0.5);
    let c = [clamp(104 - 62 * d), clamp(170 - 96 * d), clamp(152 - 78 * d)];

    // bollard : un cylindre, chapeau vu de dessus puis fût sombre
    const bR = w * 0.15;
    const topY = h * 0.3, botY = h * 0.78;
    if (Math.hypot(x - cx, (y - topY) / 0.42) < bR) c = [64, 96, 88];
    if (inRect(x, y, cx - bR, topY, cx + bR, botY)) {
      const side = (x - (cx - bR)) / (2 * bR);
      const shade = 26 + 34 * Math.sin(side * Math.PI);
      c = [clamp(shade * 0.7), clamp(shade * 1.15), clamp(shade * 1.0)];
    }
    if (Math.hypot(x - cx, (y - botY) / 0.42) < bR) c = [30, 52, 48];

    /* Trois tours d'aussière : des ANNEAUX en ellipse, vus de trois quarts.
       Un simple trait horizontal se lisait comme une bande collée. */
    for (let i = 0; i < 3; i++) {
      const ringY = botY - h * (0.06 + i * 0.085);
      const rx = bR * 1.55;
      const ry = rx * 0.3;
      const e = Math.hypot((x - cx) / rx, (y - ringY) / ry);
      const thick = 0.19;
      if (Math.abs(e - 1) < thick) {
        // la moitié avant du tour est plus claire que l'arrière
        const front = y >= ringY ? 1 : 0.62;
        const tex = 0.86 + 0.14 * noise2(Math.floor(x / 3), Math.floor(y / 3));
        c = [clamp(206 * front * tex), clamp(188 * front * tex), clamp(150 * front * tex)];
        if (y < ringY + ry * 0.2 && y > ringY - ry * 0.2 && Math.abs(e - 1) < thick * 0.35) c = [clamp(c[0] + 26), clamp(c[1] + 24), clamp(c[2] + 18)];
      }
    }
    // anneau d'amarrage qui pend à droite
    if (Math.abs(Math.hypot(x - w * 0.79, y - h * 0.62) - w * 0.075) < w * 0.018) c = [212, 200, 170];
    return c;
  };
}

/** Nina (journaliste) : une colonne de journal froissée, rose. */
function ninaAvatar() {
  return (x, y, w, h) => {
    const cx = w / 2, cy = h / 2;
    const d = Math.hypot(x - cx, y - cy) / (w * 0.5);
    let c = [clamp(190 - 104 * d), clamp(112 - 66 * d), clamp(124 - 70 * d)];
    // feuille
    if (inRect(x, y, w * 0.26, h * 0.16, w * 0.74, h * 0.84)) {
      c = [clamp(228 - 22 * d), clamp(224 - 22 * d), clamp(216 - 22 * d)];
      const fold = noise2(Math.floor(x / 9), Math.floor(y / 9));
      if (fold > 0.9) c = [clamp(c[0] - 16), clamp(c[1] - 16), clamp(c[2] - 18)];
      // manchette
      if (inRect(x, y, w * 0.32, h * 0.24, w * 0.68, h * 0.3)) c = [46, 46, 58];
      // colonnes de texte
      for (const col of [0.32, 0.52]) {
        for (let i = 0; i < 6; i++) {
          const ly = h * (0.38 + i * 0.075);
          if (inRect(x, y, w * col, ly, w * (col + 0.16), ly + h * 0.03)) c = [128, 126, 132];
        }
      }
      // photo barrée en bas de colonne gauche
      if (inRect(x, y, w * 0.32, h * 0.44, w * 0.48, h * 0.56)) c = [86, 84, 96];
    }
    return c;
  };
}

/** Sofia : une goutte de pluie sur une vitre, gris bleuté. */
function sofaAvatar() {
  return (x, y, w, h) => {
    const cx = w / 2, cy = h / 2;
    const d = Math.hypot(x - cx, y - cy) / (w * 0.5);
    let c = [clamp(146 - 84 * d), clamp(146 - 84 * d), clamp(162 - 92 * d)];
    // buée : traits de pluie verticaux
    for (const tx of [0.24, 0.42, 0.62, 0.8]) {
      const wob = Math.sin(y / (h * 0.12) + tx * 9) * w * 0.012;
      const half = w * (0.008 + 0.004 * ((tx * 7) % 1));
      if (Math.abs(x - w * tx - wob) < half && y > h * 0.1 && y < h * 0.9) {
        c = [clamp(c[0] + 26), clamp(c[1] + 28), clamp(c[2] + 34)];
      }
    }
    /* La goutte : pointe en haut, ventre rond en bas. Un simple cône
       s'arrêtant net se lisait comme un aileron ; il faut que la moitié
       basse s'arrondisse et se referme. */
    const gx = w * 0.5, gy0 = h * 0.24, gy1 = h * 0.82;
    const t = (y - gy0) / (gy1 - gy0);
    if (t > 0 && t < 1) {
      const cloche = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, (t - 0.55) / 0.45), 2)));
      const halfW = w * 0.2 * Math.pow(t, 0.5) * cloche;
      if (Math.abs(x - gx) < halfW) {
        const edge = Math.abs(x - gx) / Math.max(halfW, 1);
        const rim = 1 - edge;
        // corps sombre, liseré clair sur le bord, cœur un peu plus dense
        c = [clamp(46 + 74 * rim), clamp(58 + 80 * rim), clamp(80 + 88 * rim)];
        /* Reflet : un croissant doux en haut à gauche, pas un rond blanc
           posé au milieu (qui se lisait comme un œil). */
        const hr = Math.hypot((x - gx) / w + 0.055, (y - (gy0 + (gy1 - gy0) * 0.62)) / (h * 0.9));
        if (hr < 0.075) {
          const k = (1 - hr / 0.075) ** 1.5;
          c = [clamp(c[0] + 120 * k), clamp(c[1] + 124 * k), clamp(c[2] + 132 * k)];
        }
      }
    }
    return c;
  };
}

const FORCE = process.argv.includes("--force");
/* --only=demo_toit,demo_fenetre : ne régénère que ces fichiers-là. */
const onlyArg = process.argv.find((a) => a.startsWith("--only="));
const ONLY = onlyArg ? onlyArg.slice("--only=".length).split(",").map((s) => s.trim()).filter(Boolean) : null;

const targets = [
  { file: "assets/posts/demo_quai.png", size: 1080, fn: harbor() },
  { file: "assets/posts/demo_fenetre.png", size: 1080, fn: grain(windowScene(), 8) },
  { file: "assets/posts/demo_toit.png", size: 1080, fn: grain(rooftops(), 8) },
  { file: "assets/posts/demo_lantern.png", size: 1080, fn: grain(lantern(), 8) },
  { file: "assets/posts/demo_nautile.png", size: 1080, fn: grain(bar(), 10) },
  { file: "assets/posts/demo_jetty.png", size: 1080, fn: grain(vanScene(), 9) },
  { file: "assets/posts/demo_backpack.png", size: 1080, fn: grain(backpack(), 9) },
  { file: "assets/posts/demo_hangar.png", size: 1080, fn: grain(hangar(), 8) },
  { file: "assets/posts/demo_phone.png", size: 1080, fn: grain(phoneScreen(), 7) },
  { file: "assets/posts/demo_poster.png", size: 1080, fn: grain(poster(), 10) },
  { file: "assets/posts/demo_notepad.png", size: 1080, fn: grain(notepad(), 7) },
  { file: "assets/avatars/avatar_camille.png", size: 256, fn: camilleAvatar() },
  { file: "assets/avatars/avatar_leo.png", size: 256, fn: leoAvatar() },
  { file: "assets/avatars/avatar_nina.png", size: 256, fn: ninaAvatar() },
  { file: "assets/avatars/avatar_sofa.png", size: 256, fn: sofaAvatar() },
  { file: "assets/avatars/avatar_nautile.png", size: 256, fn: nautilusAvatar() },
];

for (const { file, size, fn } of targets) {
  const abs = join(root, file);
  if (ONLY && !ONLY.some((k) => file.includes(k))) continue;
  // Un fichier déjà présent n'est JAMAIS écrasé sans --force : ce sont
  // souvent de vraies photos déposées à la main.
  if (existsSync(abs) && !FORCE) {
    console.log(`⏭  ${file} existe déjà (relance avec --force pour régénérer)`);
    continue;
  }
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, encodePng(size, size, fn));
  console.log(`✅ ${file} (${size}×${size})`);
}
console.log(
  "\nVisuels de démonstration écrits. Remplace-les par tes photos puis relance : npm run images",
);
