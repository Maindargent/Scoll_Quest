import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";
import type { Account, Comment, Database, Post } from "./types";
import { EMPTY_DATABASE, newId } from "./types";
import { SEED_DATABASE } from "./seed";

const STORAGE_KEY = "enquete-sociale:db:v1";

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

    case "comment/delete":
      return {
        ...state,
        comments: state.comments.filter(
          (c) => c.id !== action.id && c.parentId !== action.id,
        ),
      };

    case "post/toggleHidden":
      return {
        ...state,
        posts: state.posts.map((p) =>
          p.id === action.id ? { ...p, hidden: !p.hidden } : p,
        ),
      };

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
  /* Écriture */
  saveAccount: (a: Account) => void;
  deleteAccount: (id: string) => void;
  savePost: (p: Post) => void;
  deletePost: (id: string) => void;
  saveComment: (c: Comment) => void;
  deleteComment: (id: string) => void;
  toggleHidden: (id: string) => void;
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
            dispatch({ type: "load", db: { ...EMPTY_DATABASE, ...parsed } });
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

      saveAccount: (account) => dispatch({ type: "account/upsert", account }),
      deleteAccount: (id) => dispatch({ type: "account/delete", id }),
      savePost: (post) => dispatch({ type: "post/upsert", post }),
      deletePost: (id) => dispatch({ type: "post/delete", id }),
      saveComment: (comment) => dispatch({ type: "comment/upsert", comment }),
      deleteComment: (id) => dispatch({ type: "comment/delete", id }),
      toggleHidden: (id) => dispatch({ type: "post/toggleHidden", id }),

      replaceDatabase: (next) => dispatch({ type: "load", db: next }),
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

export function blankPost(accountId: string): Post {
  return {
    id: newId("p"),
    accountId,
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

/** Export lisible et stable, pour archiver ou remettre dans le projet. */
export function serializeDatabase(db: Database): string {
  const sorted: Database = {
    version: db.version ?? 1,
    accounts: [...db.accounts].sort((a, b) => a.handle.localeCompare(b.handle)),
    posts: [...db.posts].sort((a, b) => a.date.localeCompare(b.date)),
    comments: [...db.comments].sort((a, b) => a.date.localeCompare(b.date)),
  };
  return JSON.stringify(sorted, null, 2);
}

/** Valide un JSON collé/importé, en complétant les champs manquants. */
export function parseDatabase(raw: string): Database {
  const parsed: unknown = JSON.parse(raw);
  if (!isDatabase(parsed)) {
    throw new Error("Le JSON ne contient pas accounts / posts / comments.");
  }
  return {
    version: parsed.version ?? 1,
    accounts: parsed.accounts,
    posts: parsed.posts,
    comments: parsed.comments,
  };
}

export function useStoreActions() {
  const { saveAccount, savePost, saveComment } = useStore();
  return useCallback(
    () => ({ saveAccount, savePost, saveComment }),
    [saveAccount, savePost, saveComment],
  );
}
