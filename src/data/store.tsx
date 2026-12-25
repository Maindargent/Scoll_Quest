import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type {
  Account,
  Board,
  Comment,
  Database,
  Evidence,
  Investigation,
  PlayerProfile,
  Post,
} from "./types";
import { DEFAULT_PLAYER, EMPTY_BOARD, EMPTY_DATABASE, newId } from "./types";
import { DEMO_PACK, SEED_DATABASE, type DemoPack } from "./seed";
import { likedByIds } from "../format";

const STORAGE_KEY = "enquete-sociale:db:v2";
/** Ancienne clé (avant les enquêtes et les preuves) : relue une seule fois. */
const LEGACY_STORAGE_KEY = "enquete-sociale:db:v1";

/* ------------------------------------------------------------------ */
/*  Opérations pures sur la base                                       */
/* ------------------------------------------------------------------ */

type Action =
  | { type: "load"; db: Database }
  | { type: "account/upsert"; account: Account }
  | { type: "account/delete"; id: string }
  | { type: "post/upsert"; post: Post }
  | { type: "post/delete"; id: string }
  | { type: "comment/upsert"; comment: Comment }
  | { type: "comment/delete"; id: string }
  | { type: "post/toggleLike"; postId: string; accountId: string }
  | { type: "follow/toggle"; accountId: string; targetId: string }
  | { type: "demo/apply"; pack: DemoPack }
  | { type: "investigation/upsert"; investigation: Investigation }
  | { type: "investigation/delete"; id: string }
  | { type: "investigation/select"; id: string | null }
  | { type: "evidence/add"; evidence: Evidence }
  | { type: "evidence/update"; evidence: Evidence }
  | { type: "evidence/delete"; id: string }
  | { type: "board/set"; board: Board }
  | { type: "player/save"; player: PlayerProfile }
  | { type: "reset"; keepSeed: boolean };

/* ------------------------------------------------------------------ */
/*  Point de départ des compteurs                                      */
/* ------------------------------------------------------------------ */

/**
 * Gèle, pour un compte qui entre dans l'app, le nombre affiché au départ et
 * le graphe d'abonnements de référence. Les liens déjà présents ne sont donc
 * jamais comptés comme des abonnés « gagnés pendant la partie » : seul le
 * delta entre `followingIds` et `baseFollowingIds` vient bouger le compteur.
 */
function freezeFollowBaselines(a: Account): Account {
  const followers = a.followers ?? 0;
  const following = a.following ?? 0;
  const followingIds = [...(a.followingIds ?? [])];
  return {
    ...a,
    followers,
    following,
    followingIds,
    /* Un point de départ déjà figé (base relue depuis le stockage local) est
       CONSERVÉ : sinon chaque rechargement effacerait les abonnés gagnés. */
    baseFollowers: a.baseFollowers ?? followers,
    baseFollowing: a.baseFollowing ?? following,
    baseFollowingIds: a.baseFollowingIds ?? followingIds,
  };
}

/**
 * Remplace un compte par une version venue du studio ou du pack démo, en
 * conservant son point de départ. Exception : si l'auteur vient de retaper un
 * nombre d'abonnés, c'est le nouveau départ, donc on re-gèle la référence.
 */
function withFollowBaselines(existing: Account | undefined, incoming: Account): Account {
  const followers = incoming.followers ?? 0;
  const following = incoming.following ?? 0;
  const editedCounts =
    !!existing &&
    (followers !== (existing.followers ?? 0) || following !== (existing.following ?? 0));

  if (!existing || editedCounts) return freezeFollowBaselines(incoming);

  return {
    ...incoming,
    followers,
    following,
    followingIds: [...(incoming.followingIds ?? [])],
    baseFollowers: existing.baseFollowers ?? existing.followers ?? 0,
    baseFollowing: existing.baseFollowing ?? existing.following ?? 0,
    baseFollowingIds: existing.baseFollowingIds ?? [...(existing.followingIds ?? [])],
  };
}

function reducer(state: Database, action: Action): Database {
  switch (action.type) {
    case "load":
      /* Normalisé à l'entrée : c'est ici que chaque compte hérite de son
         point de départ, y compris un jeu de démonstration tout neuf. */
      return normalizeDatabase(action.db);

    case "account/upsert": {
      const existing = state.accounts.find((a) => a.id === action.account.id);
      const next = withFollowBaselines(existing, action.account);
      return {
        ...state,
        accounts: existing
          ? state.accounts.map((a) => (a.id === action.account.id ? next : a))
          : [...state.accounts, next],
      };
    }

    case "account/delete":
      return {
        ...state,
        accounts: state.accounts
          .filter((a) => a.id !== action.id)
          .map((a) =>
            (a.followingIds ?? []).includes(action.id)
              ? { ...a, followingIds: a.followingIds.filter((x) => x !== action.id) }
              : a,
          ),
        posts: state.posts.filter((p) => p.accountId !== action.id),
        comments: state.comments.filter((c) => c.accountId !== action.id),
        evidences: state.evidences.filter(
          (e) => !(e.kind === "account" && e.refId === action.id),
        ),
      };

    case "post/upsert": {
      const exists = state.posts.some((p) => p.id === action.post.id);
      return {
        ...state,
        posts: exists
          ? state.posts.map((p) => (p.id === action.post.id ? action.post : p))
          : [...state.posts, action.post],
      };
    }

    case "post/delete":
      return {
        ...state,
        posts: state.posts.filter((p) => p.id !== action.id),
        comments: state.comments.filter((c) => c.postId !== action.id),
        evidences: state.evidences.filter(
          (e) => !(e.kind === "post" && e.refId === action.id),
        ),
      };

    case "comment/upsert": {
      const exists = state.comments.some((c) => c.id === action.comment.id);
      return {
        ...state,
        comments: exists
          ? state.comments.map((c) => (c.id === action.comment.id ? action.comment : c))
          : [...state.comments, action.comment],
      };
    }

    case "comment/delete": {
      const removed = new Set([
        action.id,
        ...state.comments.filter((c) => c.parentId === action.id).map((c) => c.id),
      ]);
      return {
        ...state,
        comments: state.comments.filter((c) => !removed.has(c.id)),
        evidences: state.evidences.filter(
          (e) => !(e.kind === "comment" && removed.has(e.refId)),
        ),
      };
    }

    case "follow/toggle": {
      if (action.accountId === action.targetId) return state;
      return {
        ...state,
        accounts: state.accounts.map((a) => {
          if (a.id !== action.accountId) return a;
          const list = a.followingIds ?? [];
          const next = list.includes(action.targetId)
            ? list.filter((x) => x !== action.targetId)
            : [...list, action.targetId];
          return { ...a, followingIds: next };
        }),
      };
    }

    case "demo/apply": {
      /* Ajoute le pack à la base sans rien remplacer, sauf les entrées du
         même id, qui se substituent à l'ancienne. */
      const accounts = [...state.accounts];
      for (const incoming of action.pack.accounts) {
        const at = accounts.findIndex((a) => a.id === incoming.id);
        /* Le pack ne doit pas effacer le point de départ d'un compte déjà
           présent : sinon ses liens existants passeraient pour des abonnés
           gagnés en jeu et le compteur sauterait de plusieurs centaines. */
        const merged = withFollowBaselines(at >= 0 ? accounts[at] : undefined, incoming);
        if (at >= 0) accounts[at] = merged;
        else accounts.push(merged);
      }
      const posts = [...state.posts];
      for (const incoming of action.pack.posts) {
        const at = posts.findIndex((p) => p.id === incoming.id);
        if (at >= 0) posts[at] = incoming;
        else posts.push(incoming);
      }
      const comments = [...state.comments];
      for (const incoming of action.pack.comments) {
        const at = comments.findIndex((c) => c.id === incoming.id);
        if (at >= 0) comments[at] = incoming;
        else comments.push(incoming);
      }
      /* Les compte-sa-tête deviennent obsolètes : le graphe fait foi. */
      return { ...state, accounts, posts, comments };
    }

    /* J'aime en jeu : le compte de départ (seed/studio) reste intact, la
       liste likedBy porte l'état réel. Le même compte relançant l'action
       retire son like. */
    case "post/toggleLike": {
      const post = state.posts.find((p) => p.id === action.postId);
      if (!post || action.accountId === post.accountId) return state;
      /* Liste relue en tableau : une valeur abîmée ne doit pas être
         découpée caractère par caractère. */
      const set = new Set(Array.isArray(post.likedBy) ? post.likedBy : []);
      if (set.has(action.accountId)) set.delete(action.accountId);
      else set.add(action.accountId);
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.postId ? { ...p, likedBy: [...set] } : p,
        ),
      };
    }

    case "investigation/upsert": {
      const exists = state.investigations.some((i) => i.id === action.investigation.id);
      return {
        ...state,
        investigations: exists
          ? state.investigations.map((i) =>
              i.id === action.investigation.id ? action.investigation : i,
            )
          : [...state.investigations, action.investigation],
      };
    }

    case "investigation/delete":
      return {
        ...state,
        investigations: state.investigations.filter((i) => i.id !== action.id),
        posts: state.posts.filter((p) => p.investigationId !== action.id),
        evidences: state.evidences.filter((e) => e.investigationId !== action.id),
        currentInvestigationId:
          state.currentInvestigationId === action.id ? null : state.currentInvestigationId,
      };

    case "investigation/select":
      return { ...state, currentInvestigationId: action.id };

    case "evidence/add":
      return { ...state, evidences: [...state.evidences, action.evidence] };

    case "evidence/update":
      return {
        ...state,
        evidences: state.evidences.map((e) =>
          e.id === action.evidence.id ? action.evidence : e,
        ),
      };

    case "evidence/delete": {
      /* Retirer une preuve retire aussi sa pièce du tableau, ses fils et
         ses notes : sinon le tableau garderait des fantômes injoignables. */
      const board = state.board ?? EMPTY_BOARD;
      const gone = board.items.filter((it) => it.evidenceId === action.id).map((it) => it.id);
      return {
        ...state,
        evidences: state.evidences.filter((e) => e.id !== action.id),
        board: gone.length
          ? {
              ...board,
              items: board.items.filter((it) => it.evidenceId !== action.id),
              links: board.links.filter(
                (l) => !gone.includes(l.fromItemId) && !gone.includes(l.toItemId),
              ),
            }
          : board,
      };
    }

    case "board/set":
      return { ...state, board: action.board };

    case "player/save":
      return { ...state, player: action.player };

    case "reset":
      return action.keepSeed ? SEED_DATABASE : { ...EMPTY_DATABASE };

    default:
      return state;
  }
}

/* ------------------------------------------------------------------ */
/*  Contexte                                                           */
/* ------------------------------------------------------------------ */

type StoreValue = {
  db: Database;
  ready: boolean;
  /* Lecture */
  accountById: (id: string) => Account | undefined;
  accountByHandle: (handle: string) => Account | undefined;
  postById: (id: string) => Post | undefined;
  /** Un commentaire du même écran, utile aux éditeurs du studio */
  commentById: (id: string) => Comment | undefined;
  commentsOf: (postId: string) => Comment[];
  postsOf: (accountId: string) => Post[];
  /** Feed du joueur : posts non masqués, du plus récent au plus ancien */
  feed: Post[];
  investigationById: (id: string) => Investigation | undefined;
  /** Enquête en cours, null si le joueur n'en a pas choisi */
  currentInvestigation: Investigation | undefined;
  /** Feed de l'enquête en cours (ou le feed complet s'il n'y en a pas) */
  currentFeed: Post[];
  evidenceById: (id: string) => Evidence | undefined;
  /** Une preuve déjà enregistrée pour cette cible, s'il y en a une */
  evidenceFor: (kind: Evidence["kind"], refId: string) => Evidence | undefined;
  /* Abonnements (graphe followingIds) */
  /** Comptes suivis par ce compte */
  followingOf: (accountId: string) => Account[];
  /** Comptes qui suivent ce compte */
  followersOf: (accountId: string) => Account[];
  /** Nombre affiché : issu du graphe, sinon du champ saisi dans le studio */
  followerCountOf: (accountId: string) => number;
  followingCountOf: (accountId: string) => number;
  isFollowing: (accountId: string, targetId: string) => boolean;
  toggleFollow: (accountId: string, targetId: string) => void;
  /* J'aime (persistants en base) */
  /** Le compte qui agit dans l'app (likes, abonnements, commentaires) */
  actingAccountId: string;
  setActingAccountId: (id: string) => void;
  /** true si le compte courant a aimé ce post */
  hasLiked: (postId: string) => boolean;
  /** Pose ou retire le j'aime du compte courant */
  toggleLike: (postId: string) => void;
  /** Ajoute le pack de démonstration à la base, sans remplacer ce qui existe */
  applyDemoPack: () => void;
  /* Écriture */
  saveAccount: (a: Account) => void;
  deleteAccount: (id: string) => void;
  savePost: (p: Post) => void;
  deletePost: (id: string) => void;
  saveComment: (c: Comment) => void;
  deleteComment: (id: string) => void;
  saveInvestigation: (i: Investigation) => void;
  deleteInvestigation: (id: string) => void;
  selectInvestigation: (id: string | null) => void;
  addEvidence: (e: Evidence) => void;
  updateEvidence: (e: Evidence) => void;
  deleteEvidence: (id: string) => void;
  /** Remplace tout le tableau des preuves (pièces, fils, notes) */
  setBoard: (b: Board) => void;
  savePlayer: (p: PlayerProfile) => void;
  /* Données */
  replaceDatabase: (db: Database) => void;
  resetToSeed: () => void;
  clearAll: () => void;
};

const StoreContext = createContext<StoreValue | null>(null);

function isDatabase(value: unknown): value is Database {
  if (!value || typeof value !== "object") return false;
  const v = value as Partial<Database>;
  return (
    Array.isArray(v.accounts) && Array.isArray(v.posts) && Array.isArray(v.comments)
  );
}

/** Id de l'enquête de secours créée pour les posts orphelins d'une ancienne base. */
export const DEFAULT_INVESTIGATION_ID = "i_default";

/**
 * Complète une base plus ancienne avec les champs apparus depuis.
 * Les posts antérieurs au découpage en enquêtes (investigationId vide) sont
 * rattachés à une enquête « Enquête principale », pour qu'ils restent visibles
 * au lieu de disparaître du feed.
 */
export function normalizeDatabase(input: Database): Database {
  const investigations = input.investigations ?? [];
  const accounts = (input.accounts ?? []).map((a) => ({
    ...a,
    followers: a.followers ?? 0,
    following: a.following ?? 0,
    followingIds: a.followingIds ?? [],
  }));
  /* Un lien d'abonnement ne pointe que vers un compte qui existe encore. */
  const known = new Set(accounts.map((a) => a.id));
  const cleanIds = (ownerId: string, ids: string[] | undefined) =>
    [...new Set((ids ?? []).filter((id) => known.has(id) && id !== ownerId))];
  const cleanAccounts = accounts.map((a) => ({
    ...freezeFollowBaselines(a),
    followingIds: cleanIds(a.id, a.followingIds),
    /* La référence est nettoyée avec les mêmes règles : un lien supprimé à
       l'import ne doit pas être lu comme un abonné perdu pendant la partie. */
    baseFollowingIds: cleanIds(a.id, a.baseFollowingIds ?? a.followingIds),
  }));
  const posts = (input.posts ?? []).map((p) => {
    /* Le masquage d'un post n'existe plus : une ancienne base qui en porte
       encore le champ est simplement lue sans lui. */
    const { hidden: _hidden, ...rest } = p as Post & { hidden?: boolean };
    /* likedBy ne garde que des identifiants de comptes qui existent : une
       valeur abîmée (chaîne "undefined", compte supprimé) est écartée au lieu
       de fausser la liste des j'aime et le compteur. */
    const likedBy = (Array.isArray(rest.likedBy) ? rest.likedBy : []).filter(
      (id): id is string => typeof id === "string" && known.has(id),
    );
    return {
      ...rest,
      investigationId: rest.investigationId ?? "",
      ...(likedBy.length > 0 ? { likedBy } : { likedBy: undefined }),
    };
  });

  const hasOrphans = posts.some((p) => !p.investigationId);
  const hasFallback = investigations.some((i) => i.id === DEFAULT_INVESTIGATION_ID);

  const nextInvestigations = hasOrphans && !hasFallback
    ? [
        ...investigations,
        {
          id: DEFAULT_INVESTIGATION_ID,
          title: "Enquête principale",
          description: "Publications reprises de la version précédente.",
          cover: "",
          createdAt: new Date().toISOString(),
          completed: false,
        },
      ]
    : investigations;

  const evidences = input.evidences ?? [];
  /* Le tableau ne garde que des pièces dont la preuve existe encore, et des
     fils dont les deux bouts sont présents : une base abîmée ne laisse pas
     de fils pendants. */
  const rawBoard = input.board;
  const knownEvidence = new Set(evidences.map((e) => e.id));
  const boardItems = (rawBoard?.items ?? []).filter((it) => knownEvidence.has(it.evidenceId));
  const itemIds = new Set(boardItems.map((it) => it.id));
  const board = {
    items: boardItems,
    links: (rawBoard?.links ?? []).filter(
      (l) => itemIds.has(l.fromItemId) && itemIds.has(l.toItemId),
    ),
    notes: rawBoard?.notes ?? [],
  };

  return {
    ...EMPTY_DATABASE,
    ...input,
    accounts: cleanAccounts,
    investigations: nextInvestigations,
    evidences,
    board,
    player: input.player ?? DEFAULT_PLAYER,
    currentInvestigationId: input.currentInvestigationId ?? null,
    posts: posts.map((p) => ({
      ...p,
      investigationId: p.investigationId || DEFAULT_INVESTIGATION_ID,
    })),
  };
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [db, dispatch] = useReducer(reducer, EMPTY_DATABASE);
  const [ready, setReady] = useState(false);
  /* Compte qui agit dans l'app (likes, abonnements, commentaires).
     Vide au départ : il vaut alors le premier compte de la base. */
  const [actingId, setActingId] = useState<string>("");
  const firstLoad = useRef(true);

  /* Chargement initial : stockage local, sinon jeu de démonstration */
  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(STORAGE_KEY);
        if (cancelled) return;
        if (raw) {
          const parsed: unknown = JSON.parse(raw);
          if (isDatabase(parsed)) {
            dispatch({ type: "load", db: normalizeDatabase(parsed) });
            setReady(true);
            return;
          }
        }
        /* Base de la version précédente : on la reprend au lieu de repartir de zéro */
        const legacy = await AsyncStorage.getItem(LEGACY_STORAGE_KEY);
        if (cancelled) return;
        if (legacy) {
          const old: unknown = JSON.parse(legacy);
          if (isDatabase(old)) {
            dispatch({ type: "load", db: normalizeDatabase(old) });
            setReady(true);
            return;
          }
        }
        dispatch({ type: "load", db: SEED_DATABASE });
      } catch {
        dispatch({ type: "load", db: SEED_DATABASE });
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  /* Persistance à chaque modification */
  useEffect(() => {
    if (!ready) return;
    if (firstLoad.current) {
      firstLoad.current = false;
    }
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(db)).catch(() => {
      /* silencieux : le studio affichera l'erreur au prochain export */
    });
  }, [db, ready]);

  const value = useMemo<StoreValue>(() => {
    const accountById = (id: string) => db.accounts.find((a) => a.id === id);
    const investigationById = (id: string) =>
      db.investigations.find((i) => i.id === id);
    const currentInvestigation = db.currentInvestigationId
      ? investigationById(db.currentInvestigationId)
      : undefined;

    const currentFeed = db.posts
      .filter((p) =>
        currentInvestigation ? p.investigationId === currentInvestigation.id : true,
      )
      .sort((a, b) => b.date.localeCompare(a.date));

    return {
      db,
      ready,
      accountById,
      accountByHandle: (handle: string) =>
        db.accounts.find(
          (a) => a.handle.toLowerCase() === handle.replace(/^@/, "").toLowerCase(),
        ),
      postById: (id: string) => db.posts.find((p) => p.id === id),
      commentById: (id: string) => db.comments.find((c) => c.id === id),
      commentsOf: (postId: string) =>
        db.comments
          .filter((c) => c.postId === postId)
          .sort((a, b) => a.date.localeCompare(b.date)),
      postsOf: (accountId: string) =>
        db.posts
          .filter((p) => p.accountId === accountId)
          .sort((a, b) => b.date.localeCompare(a.date)),
      feed: db.posts
        .sort((a, b) => b.date.localeCompare(a.date)),

      investigationById,
      currentInvestigation,
      currentFeed,
      evidenceById: (id: string) => db.evidences.find((e) => e.id === id),
      evidenceFor: (kind, refId) =>
        db.evidences.find((e) => e.kind === kind && e.refId === refId),

      /* ---- Abonnements ----
         Deux rôles séparés, volontairement :
           • le GRAPHE `followingIds` fait foi pour les listes (abonnés,
             abonnements) et pour l'état du bouton « Suivre » ;
           • le COMPTEUR affiché part du nombre du seed (`baseFollowers`) et y
             ajoute seulement les liens nés ou morts pendant la partie.
         Sans cette séparation, un seed à 4 liens réels affichait « 4 abonnés »
         à la place de « 1 284 ». */
      followingOf: (accountId: string) => {
        const acc = accountById(accountId);
        const ids = acc?.followingIds ?? [];
        return ids
          .map((id) => accountById(id))
          .filter((a): a is Account => !!a);
      },
      followersOf: (accountId: string) =>
        db.accounts.filter((a) => (a.followingIds ?? []).includes(accountId)),
      followerCountOf: (accountId: string) => {
        const acc = accountById(accountId);
        if (!acc) return 0;
        const base = acc.baseFollowers ?? acc.followers ?? 0;
        let gained = 0;
        let lost = 0;
        for (const a of db.accounts) {
          const now = (a.followingIds ?? []).includes(accountId);
          const before = (a.baseFollowingIds ?? []).includes(accountId);
          if (now && !before) gained += 1;
          else if (!now && before) lost += 1;
        }
        return Math.max(0, base + gained - lost);
      },
      followingCountOf: (accountId: string) => {
        const acc = accountById(accountId);
        if (!acc) return 0;
        const base = acc.baseFollowing ?? acc.following ?? 0;
        const now = new Set(acc.followingIds ?? []);
        const before = acc.baseFollowingIds ?? [];
        const gained = [...now].filter((id) => !before.includes(id)).length;
        const lost = before.filter((id) => !now.has(id)).length;
        return Math.max(0, base + gained - lost);
      },
      isFollowing: (accountId: string, targetId: string) =>
        accountId !== targetId &&
        (accountById(accountId)?.followingIds ?? []).includes(targetId),
      toggleFollow: (accountId: string, targetId: string) =>
        dispatch({ type: "follow/toggle", accountId, targetId }),

      /* ---- J'aime ----
         Persistants en base (post.likedBy) : un like survit au rechargement,
         et le compteur affiché est celui du post, pas un état local. */
      actingAccountId: actingId || db.accounts[0]?.id || "",
      setActingAccountId: (id: string) => setActingId(id),
      hasLiked: (postId: string) => {
        const post = db.posts.find((p) => p.id === postId);
        const me = actingId || db.accounts[0]?.id;
        return !!post && !!me && likedByIds(post).includes(me);
      },
      toggleLike: (postId: string) => {
        const me = actingId || db.accounts[0]?.id;
        if (me) dispatch({ type: "post/toggleLike", postId, accountId: me });
      },
      applyDemoPack: () => dispatch({ type: "demo/apply", pack: DEMO_PACK }),

      saveAccount: (account) => dispatch({ type: "account/upsert", account }),
      deleteAccount: (id) => dispatch({ type: "account/delete", id }),
      savePost: (post) => dispatch({ type: "post/upsert", post }),
      deletePost: (id) => dispatch({ type: "post/delete", id }),
      saveComment: (comment) => dispatch({ type: "comment/upsert", comment }),
      deleteComment: (id) => dispatch({ type: "comment/delete", id }),
      saveInvestigation: (investigation) =>
        dispatch({ type: "investigation/upsert", investigation }),
      deleteInvestigation: (id) => dispatch({ type: "investigation/delete", id }),
      selectInvestigation: (id) => dispatch({ type: "investigation/select", id }),
      addEvidence: (evidence) => dispatch({ type: "evidence/add", evidence }),
      updateEvidence: (evidence) => dispatch({ type: "evidence/update", evidence }),
      deleteEvidence: (id) => dispatch({ type: "evidence/delete", id }),
      setBoard: (board) => dispatch({ type: "board/set", board }),
      savePlayer: (player) => dispatch({ type: "player/save", player }),

      replaceDatabase: (next) => dispatch({ type: "load", db: normalizeDatabase(next) }),
      resetToSeed: () => dispatch({ type: "reset", keepSeed: true }),
      clearAll: () => dispatch({ type: "reset", keepSeed: false }),
    };
  }, [db, ready, actingId]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore doit être utilisé dans un StoreProvider");
  return ctx;
}

/* ------------------------------------------------------------------ */
/*  Fabriques                                                          */
/* ------------------------------------------------------------------ */

export function blankAccount(): Account {
  return {
    id: newId("a"),
    handle: "",
    displayName: "",
    avatar: "",
    bio: "",
    link: "",
    followers: 0,
    following: 0,
    followingIds: [],
    isPrivate: false,
    verified: false,
  };
}

export function blankPost(accountId: string, investigationId = ""): Post {
  return {
    id: newId("p"),
    accountId,
    investigationId,
    images: [],
    caption: "",
    location: "",
    likes: 0,
    date: new Date().toISOString(),
  };
}

export function blankComment(postId: string, accountId: string): Comment {
  return {
    id: newId("c"),
    postId,
    accountId,
    text: "",
    date: new Date().toISOString(),
    likes: 0,
    parentId: null,
  };
}

export function blankInvestigation(): Investigation {
  return {
    id: newId("i"),
    title: "",
    description: "",
    cover: "",
    createdAt: new Date().toISOString(),
    completed: false,
  };
}

export function blankEvidence(
  kind: Evidence["kind"],
  refId: string,
  investigationId: string | null,
  color: string,
): Evidence {
  return {
    id: newId("e"),
    kind,
    refId,
    investigationId,
    color,
    note: "",
    createdAt: new Date().toISOString(),
  };
}

/** Export lisible et stable, pour archiver ou remettre dans le projet. */
export function serializeDatabase(db: Database): string {
  const sorted: Database = {
    ...db,
    version: db.version ?? 2,
    accounts: [...db.accounts].sort((a, b) => a.handle.localeCompare(b.handle)),
    posts: [...db.posts].sort((a, b) => a.date.localeCompare(b.date)),
    comments: [...db.comments].sort((a, b) => a.date.localeCompare(b.date)),
    investigations: [...db.investigations].sort((a, b) => a.title.localeCompare(b.title)),
    evidences: [...db.evidences].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
  };
  return JSON.stringify(sorted, null, 2);
}

/** Valide un JSON collé/importé, en complétant les champs manquants. */
export function parseDatabase(raw: string): Database {
  const parsed: unknown = JSON.parse(raw);
  if (!isDatabase(parsed)) {
    throw new Error("Le JSON ne contient pas accounts / posts / comments.");
  }
  return normalizeDatabase(parsed);
}
