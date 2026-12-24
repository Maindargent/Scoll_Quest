/** Formatage des dates et des nombres, à la façon d'un réseau social. */

const MONTHS = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
];

export function parseDate(value: string): Date {
  const d = new Date(value);
  return isNaN(d.getTime()) ? new Date() : d;
}

/** "à l'instant", "il y a 3 h", "il y a 2 j", puis "12 mars" */
export function timeAgo(value: string): string {
  const date = parseDate(value);
  const diff = Date.now() - date.getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return "à l'instant";
  if (min < 60) return `il y a ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `il y a ${d} j`;
  return shortDate(value);
}

/** "12 mars" */
export function shortDate(value: string): string {
  const d = parseDate(value);
  return `${d.getDate()} ${MONTHS[d.getMonth()]}`;
}

/** "12 mars 2026" */
export function longDate(value: string): string {
  const d = parseDate(value);
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

/** "12 mars 2026 à 04:20", pour le studio et les commentaires */
export function dateTime(value: string): string {
  const d = parseDate(value);
  const hh = String(d.getHours()).padStart(2, "0");
  const mm = String(d.getMinutes()).padStart(2, "0");
  return `${longDate(value)} à ${hh}:${mm}`;
}

/** Valeur pour un champ <input type="datetime-local"> */
export function toDateInput(value: string): string {
  const d = parseDate(value);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(
    d.getHours(),
  )}:${pad(d.getMinutes())}`;
}

/** 1 204 -> "1 204", 1 204 000 -> "1,2 M" */
export function formatCount(n: number): string {
  const value = Number.isFinite(n) ? Math.max(0, Math.round(n)) : 0;
  if (value < 10000) return value.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
  if (value < 1_000_000) {
    const k = value / 1000;
    return `${k.toFixed(1).replace(".0", "").replace(".", ",")} k`;
  }
  const m = value / 1_000_000;
  return `${m.toFixed(1).replace(".0", "").replace(".", ",")} M`;
}

/* ------------------------------------------------------------------ */
/*  Légendes : segments cliquables (@mentions, #hashtags, http)        */
/* ------------------------------------------------------------------ */

export type Segment =
  | { type: "text"; value: string }
  | { type: "mention"; value: string }
  | { type: "hashtag"; value: string }
  | { type: "link"; value: string };

const SEGMENT_RE = /(@[A-Za-z0-9._]+)|(#[\p{L}\p{N}_]+)|(https?:\/\/[^\s]+)/gu;

export function tokenizeCaption(caption: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  let match: RegExpExecArray | null;
  const re = new RegExp(SEGMENT_RE.source, SEGMENT_RE.flags);
  while ((match = re.exec(caption)) !== null) {
    if (match.index > last) {
      segments.push({ type: "text", value: caption.slice(last, match.index) });
    }
    if (match[1]) segments.push({ type: "mention", value: match[1] });
    else if (match[2]) segments.push({ type: "hashtag", value: match[2] });
    else if (match[3]) segments.push({ type: "link", value: match[3] });
    last = match.index + match[0].length;
  }
  if (last < caption.length) {
    segments.push({ type: "text", value: caption.slice(last) });
  }
  return segments;
}

/** Version brute pour la recherche plein texte */
export function stripPunctuation(s: string): string {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Identifiants des comptes qui ont aimé un post, en tableau sûr : une base
 *  abîmée peut porter autre chose qu'une liste (chaîne, null), on ne garde
 *  que les identifiants valides. */
export function likedByIds(post: { likedBy?: unknown }): string[] {
  return Array.isArray(post.likedBy)
    ? post.likedBy.filter((id): id is string => typeof id === "string" && id.length > 0)
    : [];
}

/** Nombre effectif de likes d'un post : valeur de départ (seed ou studio)
 *  plus les j'aime posés en jeu (likedBy). */
export function effectiveLikes(post: { likes: number; likedBy?: unknown }): number {
  return post.likes + likedByIds(post).length;
}
