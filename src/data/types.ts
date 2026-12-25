/**
 * Modèle de données de l'enquête.
 * Tout le jeu (feed, profils, preuves) se lit dans ces collections.
 */

export type Account = {
  id: string;
  /** Pseudo sans @, ex: "camille_brt" */
  handle: string;
  displayName: string;
  /** Clé d'image (voir src/data/images.ts) ou URL http(s) */
  avatar: string;
  bio: string;
  link: string;
  /** Nombre de départ affiché sur le profil (1 284, 4 86…). Le compteur réel
   *  = ce nombre + les abonnements gagnés ou perdus pendant la partie. */
  followers: number;
  following: number;
  /** Nombre de départ de `followers` et `following`, figé quand le compte est
   *  entré dans l'app. Sert de point de comparaison pour compter les liens
   *  ajoutés ou retirés en jeu. Complété par normalizeDatabase. */
  baseFollowers?: number;
  baseFollowing?: number;
  /** Ids des comptes que ce compte suit. Ce graphe fait foi pour les listes
   *  « abonnés » / « abonnements » affichées sur le profil, et pour le bouton
   *  « Suivre », mais JAMAIS pour écraser le compteur de départ. */
  followingIds: string[];
  /** `followingIds` au moment où le compte est entré dans l'app : les liens
   *  déjà là ne comptent pas comme des abonnés « gagnés en jeu ». */
  baseFollowingIds?: string[];
  /** Compte privé : le profil demande "suivre" pour voir les posts */
  isPrivate: boolean;
  verified: boolean;
};

export type Post = {
  id: string;
  /** Id du compte auteur */
  accountId: string;
  /** Enquête à laquelle appartient ce post */
  investigationId: string;
  /** 1 à 10 images : clés du manifeste ou URL http(s) */
  images: string[];
  caption: string;
  /** Lieu affiché sous le pseudo, facultatif */
  location: string;
  likes: number;
  /** Comptes qui ont aimé ce post via l'app. Le compteur affiché est
   *  likes + likedBy.length : likes garde la valeur de départ (seed ou
   *  studio), likedBy porte chaque j'aime posé ou retiré en jeu. */
  likedBy?: string[];
  /** Date de publication, ISO 8601 */
  date: string;
};

export type Comment = {
  id: string;
  postId: string;
  accountId: string;
  text: string;
  date: string;
  likes: number;
  /** Réponse à un autre commentaire */
  parentId: string | null;
};

/** Une enquête : un fil thématique avec son propre feed. */
export type Investigation = {
  id: string;
  title: string;
  /** Une ligne d'accroche affichée sous le titre */
  description: string;
  /** Clé d'image ou URL pour la vignette (facultatif) */
  cover: string;
  createdAt: string;
  /** Enquête résolue : elle reste consultable mais n'est plus « en cours » */
  completed: boolean;
};

/** Nature de ce que le joueur met dans ses pièces à conviction. */
export type EvidenceKind = "post" | "comment" | "account";

/**
 * Une preuve enregistrée par le joueur : un post, un commentaire ou un profil,
 * assorti d'une couleur de classement et d'une note expliquant le pourquoi.
 */
export type Evidence = {
  id: string;
  kind: EvidenceKind;
  /** Id du post, du commentaire ou du compte visé */
  refId: string;
  investigationId: string | null;
  /** Couleur de classement, valeur hexadécimale */
  color: string;
  /** Pourquoi cette pièce compte */
  note: string;
  createdAt: string;
};

/* ------------------------------------------------------------------ */
/*  Le tableau des preuves                                             */
/* ------------------------------------------------------------------ */

/**
 * Une pièce posée sur le tableau : elle pointe vers une Evidence et retient
 * sa place sur le canvas (coordonnées en unités de tableau, avant zoom).
 * La note libre qu'on peut lui coller vit ici plutôt que sur l'Evidence :
 * c'est une annotation de tableau, pas un commentaire de la pièce.
 */
export type BoardItem = {
  id: string;
  /** Id de l'Evidence représentée */
  evidenceId: string;
  x: number;
  y: number;
  /** Note libre affichée sous la pièce, vide si aucune */
  note: string;
};

/**
 * Un fil entre deux pièces du tableau. `color` est une valeur hexadécimale
 * choisie par le joueur, `label` un mot d'explication facultatif.
 */
export type BoardLink = {
  id: string;
  fromItemId: string;
  toItemId: string;
  color: string;
  label: string;
};

/**
 * Une note libre posée sur le tableau, indépendante des pièces : un post-it
 * à une place donnée.
 */
export type BoardNote = {
  id: string;
  x: number;
  y: number;
  text: string;
  color: string;
};

/** L'état complet du tableau : pièces posées, fils, notes libres. */
export type Board = {
  items: BoardItem[];
  links: BoardLink[];
  notes: BoardNote[];
};

export const EMPTY_BOARD: Board = { items: [], links: [], notes: [] };

/** Palette proposée pour les fils et les notes du tableau. */
export const BOARD_COLORS: { id: string; value: string; label: string }[] = [
  { id: "rouge", value: "#ef4444", label: "Rouge" },
  { id: "orange", value: "#f59e0b", label: "Orange" },
  { id: "jaune", value: "#eab308", label: "Jaune" },
  { id: "vert", value: "#22c55e", label: "Vert" },
  { id: "bleu", value: "#3b82f6", label: "Bleu" },
  { id: "violet", value: "#a855f7", label: "Violet" },
  { id: "blanc", value: "#e5e7eb", label: "Blanc" },
];

/** Le profil du joueur, tel qu'il apparaît dans l'onglet Profil. */
export type PlayerProfile = {
  name: string;
  handle: string;
  avatar: string;
  bio: string;
  /** Rôle affiché sous le nom */
  role: string;
};

export type Database = {
  version: number;
  accounts: Account[];
  posts: Post[];
  comments: Comment[];
  investigations: Investigation[];
  evidences: Evidence[];
  /** Tableau des preuves : pièces posées, fils, notes */
  board?: Board;
  player: PlayerProfile;
  /** Enquête sélectionnée par le joueur, null s'il est sur l'accueil */
  currentInvestigationId: string | null;
};

export const DEFAULT_PLAYER: PlayerProfile = {
  name: "Inspecteur",
  handle: "inspecteur",
  avatar: "",
  bio: "Chargé de l'enquête. Je note tout ce que je trouve.",
  role: "Enquêteur",
};

export const EMPTY_DATABASE: Database = {
  version: 2,
  accounts: [],
  posts: [],
  comments: [],
  investigations: [],
  evidences: [],
  board: EMPTY_BOARD,
  player: DEFAULT_PLAYER,
  currentInvestigationId: null,
};

/** Palette de classement des preuves : un code couleur lisible de tous. */
export const EVIDENCE_COLORS: { id: string; value: string; label: string }[] = [
  { id: "rouge", value: "#ef4444", label: "Rouge" },
  { id: "orange", value: "#f59e0b", label: "Orange" },
  { id: "jaune", value: "#eab308", label: "Jaune" },
  { id: "vert", value: "#22c55e", label: "Vert" },
  { id: "bleu", value: "#3b82f6", label: "Bleu" },
  { id: "violet", value: "#a855f7", label: "Violet" },
];

/** Libellé court d'un type de preuve, pour les listes et les filtres. */
export const EVIDENCE_KINDS: { id: EvidenceKind; label: string; plural: string }[] = [
  { id: "post", label: "Publication", plural: "Publications" },
  { id: "comment", label: "Commentaire", plural: "Commentaires" },
  { id: "account", label: "Profil", plural: "Profils" },
];

/** Identifiant court, lisible, stable : "p_xxx" */
export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
