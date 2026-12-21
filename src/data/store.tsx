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
  Comment,
  Database,
  Evidence,
  Investigation,
  PlayerProfile,
  Post,
} from "./types";
import { DEFAULT_PLAYER, EMPTY_DATABASE, newId } from "./types";
import { SEED_DATABASE } from "./seed";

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
  | { type: "post/toggleHidden"; id: string }
  | { type: "investigation/upsert"; investigation: Investigation }
  | { type: "investigation/delete"; id: string }
  | { type: "investigation/select"; id: string | null }
  | { type: "evidence/add"; evidence: Evidence }
  | { type: "evidence/update"; evidence: Evidence }
  | { type: "evidence/delete"; id: string }
  | { type: "player/save"; player: PlayerProfile }
  | { type: "reset"; keepSeed: boolean };

function reducer(state: Database, action: Action): Database {
  switch (action.type) {
    case "load":
      return action.db;

    case "account/upsert": {
      const exists = state.accounts.some((a) => a.id === action.account.id);
      return {
        ...state,
        accounts: exists
          ? state.accounts.map((a) => (a.id === action.account.id ? action.account : a))
          : [...state.accounts, action.account],
      };
    }

    case "account/delete":
      return {
        ...state,
        accounts: state.accounts.filter((a) => a.id !== action.id),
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

    case "post/toggleHidden":
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.id ? { ...p, hidden: !p.hidden } : p,
        ),
      };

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

    case "evidence/delete":
      return { ...state, evidences: state.evidences.filter((e) => e.id !== action.id) };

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
  /* Écriture */
  saveAccount: (a: Account) => void;
  deleteAccount: (id: string) => void;
  savePost: (p: Post) => void;
  deletePost: (id: string) => void;
  saveComment: (c: Comment) => void;
  deleteComment: (id: string) => void;
  toggleHidden: (id: string) => void;
  saveInvestigation: (i: Investigation) => void;
  deleteInvestigation: (id: string) => void;
  selectInvestigation: (id: string | null) => void;
  addEvidence: (e: Evidence) => void;
  updateEvidence: (e: Evidence) => void;
  deleteEvidence: (id: string) => void;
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
  const posts = (input.posts ?? []).map((p) => ({
    ...p,
    investigationId: p.investigationId ?? "",
    hidden: p.hidden ?? false,
  }));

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

  return {
    ...EMPTY_DATABASE,
    ...input,
    investigations: nextInvestigations,
    evidences: input.evidences ?? [],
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
      .filter((p) => !p.hidden)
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
      commentsOf: (postId: string) =>
        db.comments
          .filter((c) => c.postId === postId)
          .sort((a, b) => a.date.localeCompare(b.date)),
      postsOf: (accountId: string) =>
        db.posts
          .filter((p) => p.accountId === accountId)
          .sort((a, b) => b.date.localeCompare(a.date)),
      feed: db.posts
        .filter((p) => !p.hidden)
        .sort((a, b) => b.date.localeCompare(a.date)),

      investigationById,
      currentInvestigation,
      currentFeed,
      evidenceById: (id: string) => db.evidences.find((e) => e.id === id),
      evidenceFor: (kind, refId) =>
        db.evidences.find((e) => e.kind === kind && e.refId === refId),

      saveAccount: (account) => dispatch({ type: "account/upsert", account }),
      deleteAccount: (id) => dispatch({ type: "account/delete", id }),
      savePost: (post) => dispatch({ type: "post/upsert", post }),
      deletePost: (id) => dispatch({ type: "post/delete", id }),
      saveComment: (comment) => dispatch({ type: "comment/upsert", comment }),
      deleteComment: (id) => dispatch({ type: "comment/delete", id }),
      toggleHidden: (id) => dispatch({ type: "post/toggleHidden", id }),
      saveInvestigation: (investigation) =>
        dispatch({ type: "investigation/upsert", investigation }),
      deleteInvestigation: (id) => dispatch({ type: "investigation/delete", id }),
      selectInvestigation: (id) => dispatch({ type: "investigation/select", id }),
      addEvidence: (evidence) => dispatch({ type: "evidence/add", evidence }),
      updateEvidence: (evidence) => dispatch({ type: "evidence/update", evidence }),
      deleteEvidence: (id) => dispatch({ type: "evidence/delete", id }),
      savePlayer: (player) => dispatch({ type: "player/save", player }),

      replaceDatabase: (next) => dispatch({ type: "load", db: normalizeDatabase(next) }),
      resetToSeed: () => dispatch({ type: "reset", keepSeed: true }),
      clearAll: () => dispatch({ type: "reset", keepSeed: false }),
    };
  }, [db, ready]);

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
    hidden: false,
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
