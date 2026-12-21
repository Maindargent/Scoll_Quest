/**
 * Modèle de données de l'enquête.
 * Tout le jeu (feed, profils, messages) se lit dans ces trois collections.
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
  followers: number;
  following: number;
  /** Compte privé : le profil demande "suivre" pour voir les posts */
  isPrivate: boolean;
  verified: boolean;
};

export type Post = {
  id: string;
  /** Id du compte auteur */
  accountId: string;
  /** 1 à 10 images : clés du manifeste ou URL http(s) */
  images: string[];
  caption: string;
  /** Lieu affiché sous le pseudo, facultatif */
  location: string;
  likes: number;
  /** Date de publication, ISO 8601 */
  date: string;
  /** Masque le post dans le feed tant que le joueur ne l'a pas trouvé */
  hidden: boolean;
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

export type Database = {
  version: number;
  accounts: Account[];
  posts: Post[];
  comments: Comment[];
};

export const EMPTY_DATABASE: Database = {
  version: 1,
  accounts: [],
  posts: [],
  comments: [],
};

/** Identifiant court, lisible, stable : "p_xxx" */
export function newId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;
}
