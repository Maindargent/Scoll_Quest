import React, { useMemo, useRef, useState } from "react";
import {
  PanResponder,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useStore } from "../data/store";
import { Media } from "./Media";
import { colors, radius, spacing } from "../theme";
import {
  BOARD_COLORS,
  EVIDENCE_KINDS,
  EMPTY_BOARD,
  newId,
  type Board,
  type BoardItem,
  type Evidence,
} from "../data/types";

/* Le tableau n'a pas de taille fixe : sa surface vaut exactement ce que
   l'écran peut montrer au dézoom maximal. Rien ne peut donc être posé hors
   de cette surface, et au dézoom le plus fort le tableau remplit l'écran. */
const CARD_W = 132;
const CARD_H = 116;
const NOTE_W = 140;
const NOTE_H = 60;

const ZOOM_MIN = 0.4;
const ZOOM_MAX = 2.4;

type Info = {
  kindLabel: string;
  title: string;
  sub: string;
  image: string;
  color: string;
};

type EditTarget = { kind: "item" | "note"; id: string } | null;

export function BoardView() {
  const { db, setBoard, postById, accountById } = useStore();
  const board: Board = db.board ?? EMPTY_BOARD;

  const [scale, setScale] = useState(1);
  /* Origine du cadrage : 0,0 = coin haut-gauche du tableau. Le tableau
     étant plus grand que l'écran au zoom 1, le fond est toujours borné
     (voir clampView). */
  const [tx, setTx] = useState(0);
  const [ty, setTy] = useState(0);
  const [mode, setMode] = useState<"move" | "link">("move");
  const [linkColor, setLinkColor] = useState(BOARD_COLORS[0].value);
  const [selected, setSelected] = useState<string | null>(null);
  const [linkFrom, setLinkFrom] = useState<string | null>(null);
  const [editing, setEditing] = useState<EditTarget>(null);
  const [draft, setDraft] = useState("");

  const view = useRef({ w: 0, h: 0 });
  const gesture = useRef({ tx: 0, ty: 0, scale: 1, pinch: 0 });

  const scaleRef = useRef(scale);
  scaleRef.current = scale;
  const txRef = useRef(tx);
  txRef.current = tx;
  const tyRef = useRef(ty);
  tyRef.current = ty;

  const save = (next: Partial<Board>) => setBoard({ ...board, ...next });

  /* ---------- Résumé lisible de chaque preuve ---------- */
  const infoOf = useMemo(() => {
    const map = new Map<string, Info>();
    const commentById = (id: string) => db.comments.find((c) => c.id === id);
    db.evidences.forEach((ev: Evidence) => {
      if (ev.kind === "post") {
        const p = postById(ev.refId);
        const a = p ? accountById(p.accountId) : undefined;
        map.set(ev.id, {
          kindLabel: "Publication",
          title: p?.caption?.slice(0, 60) || "Publication",
          sub: a ? `@${a.handle}` : "",
          image: p?.images[0] ?? "",
          color: ev.color,
        });
      } else if (ev.kind === "comment") {
        const c = commentById(ev.refId);
        const a = c ? accountById(c.accountId) : undefined;
        map.set(ev.id, {
          kindLabel: "Commentaire",
          title: c?.text?.slice(0, 60) || "Commentaire",
          sub: a ? `@${a.handle}` : "",
          image: a?.avatar ?? "",
          color: ev.color,
        });
      } else {
        const a = accountById(ev.refId);
        map.set(ev.id, {
          kindLabel: "Profil",
          title: a ? a.displayName : "Profil",
          sub: a ? `@${a.handle}` : "",
          image: a?.avatar ?? "",
          color: ev.color,
        });
      }
    });
    return map;
  }, [db.evidences, db.comments, postById, accountById]);

  /* ---------- Bornes du tableau ----------
     La surface du tableau vaut ce que l'écran montre au dézoom maximal
     (ZOOM_MIN) : ni plus large, ni plus haute. Rien ne peut être posé hors
     de ces bornes, et au dézoom le plus fort le tableau remplit l'écran. */
  const worldSize = () => {
    const v = view.current;
    return {
      w: Math.max(CARD_W, (v.w || 320) / ZOOM_MIN),
      h: Math.max(CARD_H, (v.h || 300) / ZOOM_MIN),
    };
  };

  const clampTo = (value: number, max: number) =>
    Math.min(Math.max(0, value), Math.max(0, max));

  /** Position bornée d'un élément de taille `w`×`h` : il reste entier dans
      la surface du tableau. */
  const boundPos = (x: number, y: number, w: number, h: number) => {
    const ws = worldSize();
    return {
      x: Math.round(clampTo(x, ws.w - w)),
      y: Math.round(clampTo(y, ws.h - h)),
    };
  };

  /** Le fond ne peut pas être tiré hors du cadre : le tableau remplit
      toujours l'écran, du dézoom maximal au zoom maximal. */
  const clampView = (nTx: number, nTy: number, s: number) => {
    const v = view.current;
    const ws = worldSize();
    const vw = v.w || 320;
    const vh = v.h || 300;
    return {
      tx: Math.round(Math.min(0, Math.max(vw - ws.w * s, nTx))),
      ty: Math.round(Math.min(0, Math.max(vh - ws.h * s, nTy))),
    };
  };

  /* ---------- Pièces : poser, déplacer, retirer ---------- */
  const addPiece = (evidenceId: string) => {
    const v = view.current;
    const count = board.items.length;
    const cx = ((v.w || 320) / 2 - txRef.current) / scaleRef.current - CARD_W / 2;
    const cy = ((v.h || 300) / 2 - tyRef.current) / scaleRef.current - CARD_H / 2;
    const pos = boundPos(cx + (count % 5) * 16, cy + (count % 5) * 14, CARD_W, CARD_H);
    const piece: BoardItem = {
      id: newId("bi"),
      evidenceId,
      x: pos.x,
      y: pos.y,
      note: "",
    };
    save({ items: [...board.items, piece] });
    setSelected(piece.id);
  };

  const removePiece = (id: string) => {
    save({
      items: board.items.filter((it) => it.id !== id),
      links: board.links.filter((l) => l.fromItemId !== id && l.toItemId !== id),
    });
    if (selected === id) setSelected(null);
    if (linkFrom === id) setLinkFrom(null);
  };

  const movePiece = (id: string, x: number, y: number) => {
    const pos = boundPos(x, y, CARD_W, CARD_H);
    save({
      items: board.items.map((it) => (it.id === id ? { ...it, x: pos.x, y: pos.y } : it)),
    });
  };

  /* ---------- Fils ---------- */
  const toggleLink = (fromId: string, toId: string) => {
    if (fromId === toId) return;
    const existing = board.links.find(
      (l) =>
        (l.fromItemId === fromId && l.toItemId === toId) ||
        (l.fromItemId === toId && l.toItemId === fromId),
    );
    if (existing) {
      save({ links: board.links.filter((l) => l.id !== existing.id) });
      return;
    }
    save({
      links: [
        ...board.links,
        { id: newId("bl"), fromItemId: fromId, toItemId: toId, color: linkColor, label: "" },
      ],
    });
  };

  /* ---------- Notes libres ---------- */
  const addNote = () => {
    const v = view.current;
    const cx = ((v.w || 320) / 2 - txRef.current) / scaleRef.current - 70;
    const cy = ((v.h || 300) / 2 - tyRef.current) / scaleRef.current - 30;
    const pos = boundPos(cx + (board.notes.length % 4) * 12, cy + (board.notes.length % 4) * 12, NOTE_W, NOTE_H);
    const note = {
      id: newId("bn"),
      x: pos.x,
      y: pos.y,
      text: "",
      color: linkColor,
    };
    save({ notes: [...board.notes, note] });
    setEditing({ kind: "note", id: note.id });
    setDraft("");
  };

  const moveNote = (id: string, x: number, y: number) => {
    const pos = boundPos(x, y, NOTE_W, NOTE_H);
    save({ notes: board.notes.map((n) => (n.id === id ? { ...n, x: pos.x, y: pos.y } : n)) });
  };

  const removeNote = (id: string) => {
    save({ notes: board.notes.filter((n) => n.id !== id) });
    if (editing?.kind === "note" && editing.id === id) setEditing(null);
  };

  const startEdit = (target: EditTarget) => {
    setEditing(target);
    if (!target) return;
    if (target.kind === "note") {
      setDraft(board.notes.find((n) => n.id === target.id)?.text ?? "");
    } else {
      setDraft(board.items.find((i) => i.id === target.id)?.note ?? "");
    }
  };

  const commitEdit = () => {
    if (!editing) return;
    const text = draft.trim();
    if (editing.kind === "note") {
      save({
        notes: board.notes.map((n) => (n.id === editing.id ? { ...n, text } : n)),
      });
    } else {
      save({
        items: board.items.map((i) => (i.id === editing.id ? { ...i, note: text } : i)),
      });
    }
    setEditing(null);
    setDraft("");
  };

  /* ---------- Zoom / déplacement du fond ---------- */
  const clampScale = (s: number) => Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, s));

  const zoomTo = (next: number) => {
    const v = view.current;
    const s0 = scaleRef.current;
    const s1 = clampScale(next);
    const cx = (v.w || 320) / 2;
    const cy = (v.h || 300) / 2;
    /* Le point au centre de l'écran reste sous le curseur en changeant d'échelle */
    const wx = (cx - txRef.current) / s0;
    const wy = (cy - tyRef.current) / s0;
    const view2 = clampView(cx - wx * s1, cy - wy * s1, s1);
    setScale(s1);
    setTx(view2.tx);
    setTy(view2.ty);
  };

  const backgroundPan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => {
          gesture.current = {
            tx: txRef.current,
            ty: tyRef.current,
            scale: scaleRef.current,
            pinch: 0,
          };
          const t = e.nativeEvent.touches;
          if (t && t.length >= 2) {
            gesture.current.pinch = Math.hypot(
              t[0].pageX - t[1].pageX,
              t[0].pageY - t[1].pageY,
            );
          }
        },
        onPanResponderMove: (e, g) => {
          const t = e.nativeEvent.touches;
          if (t && t.length >= 2) {
            const d = Math.hypot(t[0].pageX - t[1].pageX, t[0].pageY - t[1].pageY);
            if (gesture.current.pinch > 0) {
              zoomTo((gesture.current.scale * d) / gesture.current.pinch);
            }
            return;
          }
          const view2 = clampView(
            gesture.current.tx + g.dx,
            gesture.current.ty + g.dy,
            scaleRef.current,
          );
          setTx(view2.tx);
          setTy(view2.ty);
        },
        onPanResponderRelease: () => setSelected(null),
      }),
    [],
  );

  /* ---------- Rendu ---------- */
  const onBoardIds = new Set(board.items.map((it) => it.evidenceId));
  const inventory: Evidence[] = db.evidences;

  return (
    <View style={styles.wrap}>
      {/* Barre d'outils */}
      <View style={styles.toolbar}>
        <Pressable
          onPress={() => {
            setMode("move");
            setLinkFrom(null);
          }}
          style={[styles.modeChip, mode === "move" && styles.modeChipActive]}
        >
          <Text style={[styles.modeText, mode === "move" && styles.modeTextActive]}>
            Déplacer
          </Text>
        </Pressable>
        <Pressable
          onPress={() => {
            setMode("link");
            setSelected(null);
          }}
          style={[styles.modeChip, mode === "link" && styles.modeChipActive]}
        >
          <Text style={[styles.modeText, mode === "link" && styles.modeTextActive]}>
            Relier
          </Text>
        </Pressable>

        <View style={styles.colorRow}>
          {BOARD_COLORS.map((c) => (
            <Pressable
              key={c.id}
              onPress={() => setLinkColor(c.value)}
              accessibilityLabel={`Fil ${c.label}`}
              style={[
                styles.colorDot,
                { backgroundColor: c.value },
                linkColor === c.value && styles.colorDotActive,
              ]}
            />
          ))}
        </View>

        <Pressable onPress={addNote} style={styles.smallButton}>
          <Text style={styles.smallButtonText}>+ Note</Text>
        </Pressable>
      </View>

      {/* Le tableau */}
      <View
        style={styles.canvas}
        onLayout={(e) => {
          view.current = {
            w: e.nativeEvent.layout.width,
            h: e.nativeEvent.layout.height,
          };
        }}
        {...backgroundPan.panHandlers}
      >
        <View
          pointerEvents="box-none"
          style={[
            styles.world,
            {
              transform: [{ translateX: tx }, { translateY: ty }, { scale }],
              transformOrigin: "top left",
            },
          ]}
        >
          {/* Fils */}
          {board.links.map((l) => {
            const a = board.items.find((it) => it.id === l.fromItemId);
            const b = board.items.find((it) => it.id === l.toItemId);
            if (!a || !b) return null;
            const x1 = a.x + CARD_W / 2;
            const y1 = a.y + CARD_H / 2;
            const x2 = b.x + CARD_W / 2;
            const y2 = b.y + CARD_H / 2;
            const len = Math.hypot(x2 - x1, y2 - y1);
            const angle = Math.atan2(y2 - y1, x2 - x1);
            return (
              <View
                key={l.id}
                pointerEvents="none"
                style={[
                  styles.link,
                  {
                    left: (x1 + x2) / 2 - len / 2,
                    top: (y1 + y2) / 2 - 1.5,
                    width: len,
                    backgroundColor: l.color,
                    transform: [{ rotate: `${angle}rad` }],
                  },
                ]}
              />
            );
          })}

          {/* Notes libres */}
          {board.notes.map((n) => (
            <Movable
              key={n.id}
              x={n.x}
              y={n.y}
              width={NOTE_W}
              scaleRef={scaleRef}
              onMove={(x, y) => moveNote(n.id, x, y)}
              onTap={() => startEdit({ kind: "note", id: n.id })}
              onLongPress={() => removeNote(n.id)}
            >
              <View style={[styles.noteCard, { borderColor: n.color }]}>
                <Text style={styles.noteText} numberOfLines={6}>
                  {n.text || "Note vide, toucher pour écrire"}
                </Text>
              </View>
            </Movable>
          ))}

          {/* Pièces posées */}
          {board.items.map((it) => {
            const info = infoOf.get(it.evidenceId);
            if (!info) return null;
            const isSource = linkFrom === it.id;
            return (
              <Movable
                key={it.id}
                x={it.x}
                y={it.y}
                width={CARD_W}
                scaleRef={scaleRef}
                onMove={(x, y) => movePiece(it.id, x, y)}
                onTap={() => {
                  if (mode === "link") {
                    if (!linkFrom) setLinkFrom(it.id);
                    else {
                      toggleLink(linkFrom, it.id);
                      setLinkFrom(null);
                    }
                  } else {
                    setSelected(selected === it.id ? null : it.id);
                  }
                }}
              >
                <View
                  style={[
                    styles.card,
                    selected === it.id && styles.cardSelected,
                    isSource && styles.cardSource,
                  ]}
                >
                  <View style={[styles.cardBar, { backgroundColor: info.color }]} />
                  <Media
                    source={info.image}
                    fallbackLabel={info.title.slice(0, 14)}
                    style={styles.thumb}
                  />
                  <View style={styles.cardBody}>
                    <Text style={styles.cardKind} numberOfLines={1}>
                      {info.kindLabel}
                    </Text>
                    <Text style={styles.cardTitle} numberOfLines={2}>
                      {info.title}
                    </Text>
                    {info.sub ? (
                      <Text style={styles.cardSub} numberOfLines={1}>
                        {info.sub}
                      </Text>
                    ) : null}
                  </View>
                </View>
                {it.note ? (
                  <View style={styles.itemNote}>
                    <Text style={styles.itemNoteText} numberOfLines={3}>
                      {it.note}
                    </Text>
                  </View>
                ) : null}
              </Movable>
            );
          })}
        </View>

        {/* Contrôles de zoom */}
        <View style={styles.zoomBox}>
          <Pressable onPress={() => zoomTo(scale + 0.2)} style={styles.zoomBtn}>
            <Text style={styles.zoomBtnText}>+</Text>
          </Pressable>
          <Pressable onPress={() => zoomTo(scale - 0.2)} style={styles.zoomBtn}>
            <Text style={styles.zoomBtnText}>−</Text>
          </Pressable>
          <Pressable
            onPress={() => {
              const v2 = clampView(
                (-(worldSize().w - (view.current.w || 320))) / 2,
                (-(worldSize().h - (view.current.h || 300))) / 2,
                1,
              );
              setScale(1);
              setTx(v2.tx);
              setTy(v2.ty);
            }}
            style={styles.zoomBtn}
          >
            <Text style={styles.zoomReset}>100</Text>
          </Pressable>
        </View>

        {/* Consigne de mode */}
        <View style={styles.hint} pointerEvents="none">
          <Text style={styles.hintText}>
            {mode === "link"
              ? linkFrom
                ? "Touchez la deuxième pièce pour tendre le fil"
                : "Touchez la première pièce à relier"
              : board.items.length === 0
                ? "Ajoutez une preuve depuis l'inventaire ci-dessous"
                : `${board.items.length} pièce${board.items.length > 1 ? "s" : ""} · ${board.links.length} fil${board.links.length > 1 ? "s" : ""}`}
          </Text>
        </View>
      </View>

      {/* Actions sur la pièce sélectionnée */}
      {selected && mode === "move" ? (
        <View style={styles.selectionBar}>
          <Text style={styles.selectionLabel}>Pièce sélectionnée</Text>
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <Pressable onPress={() => startEdit({ kind: "item", id: selected })}>
              <Text style={styles.action}>Note</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setMode("link");
                setLinkFrom(selected);
                setSelected(null);
              }}
            >
              <Text style={styles.action}>Relier</Text>
            </Pressable>
            <Pressable onPress={() => removePiece(selected)}>
              <Text style={[styles.action, { color: colors.danger }]}>Retirer</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Éditeur de note */}
      {editing ? (
        <View style={styles.editor}>
          <TextInput
            value={draft}
            onChangeText={setDraft}
            placeholder={editing.kind === "note" ? "Écrire une note…" : "Note sur cette pièce…"}
            placeholderTextColor={colors.faint}
            style={styles.input}
            multiline
            autoFocus
          />
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <Pressable onPress={commitEdit} style={styles.editorBtn}>
              <Text style={styles.editorBtnText}>Valider</Text>
            </Pressable>
            <Pressable
              onPress={() => {
                setEditing(null);
                setDraft("");
              }}
              style={styles.editorBtn}
            >
              <Text style={styles.editorBtnText}>Annuler</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {/* Inventaire */}
      <View style={styles.inventory}>
        <Text style={styles.inventoryTitle}>Inventaire des preuves</Text>
        {inventory.length === 0 ? (
          <Text style={styles.inventoryEmpty}>
            Aucune preuve enregistrée : ajoutez-en depuis les posts, commentaires ou profils.
          </Text>
        ) : (
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            {inventory.map((ev) => {
              const info = infoOf.get(ev.id);
              const placed = onBoardIds.has(ev.id);
              const kindLabel =
                EVIDENCE_KINDS.find((k) => k.id === ev.kind)?.label ?? "Élément";
              return (
                <Pressable
                  key={ev.id}
                  onPress={() => {
                    if (placed) {
                      const item = board.items.find((i) => i.evidenceId === ev.id);
                      if (item) setSelected(item.id);
                    } else {
                      addPiece(ev.id);
                    }
                  }}
                  style={[styles.invChip, placed && styles.invChipPlaced]}
                >
                  <Media
                    source={info?.image ?? ""}
                    fallbackLabel={(info?.title ?? kindLabel).slice(0, 12)}
                    style={styles.invThumb}
                  />
                  <Text style={styles.invKind} numberOfLines={1}>
                    {kindLabel}
                  </Text>
                  <Text style={styles.invTitle} numberOfLines={2}>
                    {info?.title ?? "Élément"}
                  </Text>
                  <Text style={styles.invState} numberOfLines={1}>
                    {placed ? "posée" : "ajouter"}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        )}
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/*  Élément déplaçable (pièce ou note)                                 */
/* ------------------------------------------------------------------ */

function Movable({
  x,
  y,
  width,
  scaleRef,
  onMove,
  onTap,
  onLongPress,
  children,
}: {
  x: number;
  y: number;
  width: number;
  scaleRef: React.MutableRefObject<number>;
  onMove: (x: number, y: number) => void;
  onTap: () => void;
  onLongPress?: () => void;
  children: React.ReactNode;
}) {
  const start = useRef({ x, y });
  const moved = useRef(false);
  const latest = useRef({ onTap, onLongPress });
  latest.current = { onTap, onLongPress };
  /* Les callbacks et la position courante sont relus à chaque rendu ; `start`
     n'est figé qu'à la prise de main, sinon chaque frame remet la base à la
     position d'arrivée et le delta cumulé s'ajoute encore et encore. */
  const pos = useRef({ x, y });
  pos.current = { x, y };
  const cb = useRef({ onMove, scaleRef });
  cb.current = { onMove, scaleRef };

  const pan = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onPanResponderGrant: () => {
          start.current = { x: pos.current.x, y: pos.current.y };
          moved.current = false;
        },
        onPanResponderMove: (_e, g) => {
          if (Math.abs(g.dx) > 3 || Math.abs(g.dy) > 3) moved.current = true;
          cb.current.onMove(
            start.current.x + g.dx / cb.current.scaleRef.current,
            start.current.y + g.dy / cb.current.scaleRef.current,
          );
        },
        onPanResponderRelease: () => {
          if (!moved.current) latest.current.onTap();
        },
      }),
    [],
  );

  return (
    <View
      style={{ position: "absolute", left: x, top: y, width, maxWidth: width }}
      {...pan.panHandlers}
    >
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1 },
  toolbar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    flexWrap: "wrap",
  },
  modeChip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  modeChipActive: { backgroundColor: colors.accent },
  modeText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  modeTextActive: { color: colors.bg },
  colorRow: { flexDirection: "row", alignItems: "center", gap: 6 },
  colorDot: { width: 18, height: 18, borderRadius: 9 },
  colorDotActive: { borderWidth: 2, borderColor: colors.text },
  smallButton: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.border,
  },
  smallButtonText: { color: colors.text, fontSize: 12, fontWeight: "600" },

  canvas: {
    flex: 1,
    backgroundColor: colors.surface,
    marginHorizontal: spacing.lg,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    /* `clip` et non `hidden` : sur le web, overflow:hidden fait du cadre un
       conteneur défilable, et le navigateur le fait défiler tout seul pour
       ramener la pièce cliquée dans le champ. `clip` coupe net, sans
       défilement possible. */
    ...Platform.select({
      web: { overflow: "clip" as unknown as "hidden" },
      default: { overflow: "hidden" as const },
    }),
  },
  /* Taille nulle : le navigateur ne voit rien à faire défiler, les pièces
     débordent simplement du cadre (overflow visible). Sans ça, le canvas se
     met à défiler tout seul et les pièces partent hors champ. */
  world: { position: "absolute", left: 0, top: 0, width: 0, height: 0, overflow: "visible" },
  link: { position: "absolute", height: 3 },

  card: {
    width: CARD_W,
    height: CARD_H,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    overflow: "hidden",
  },
  cardSelected: { borderColor: colors.accent },
  cardSource: { borderColor: colors.text },
  cardBar: { height: 4, width: "100%" },
  thumb: { width: "100%", height: 46 },
  cardBody: { paddingHorizontal: 6, paddingTop: 2 },
  cardKind: { color: colors.faint, fontSize: 9, fontWeight: "700" },
  cardTitle: { color: colors.text, fontSize: 11, fontWeight: "600" },
  cardSub: { color: colors.muted, fontSize: 9 },
  itemNote: {
    marginTop: 4,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: 6,
  },
  itemNoteText: { color: colors.muted, fontSize: 10 },

  noteCard: {
    width: 140,
    minHeight: 60,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    borderWidth: 1,
    padding: spacing.sm,
  },
  noteText: { color: colors.text, fontSize: 11 },

  zoomBox: {
    position: "absolute",
    right: spacing.sm,
    bottom: spacing.sm,
    gap: 4,
  },
  zoomBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    backgroundColor: colors.surfaceAlt,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    borderColor: colors.border,
  },
  zoomBtnText: { color: colors.text, fontSize: 16, fontWeight: "700" },
  zoomReset: { color: colors.muted, fontSize: 9, fontWeight: "700" },

  hint: {
    position: "absolute",
    left: spacing.sm,
    top: spacing.sm,
    backgroundColor: colors.bg,
    borderRadius: radius.pill,
    paddingHorizontal: spacing.sm,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: colors.border,
  },
  hintText: { color: colors.muted, fontSize: 10 },

  selectionBar: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
  },
  selectionLabel: { color: colors.muted, fontSize: 11, fontWeight: "600" },
  action: { color: colors.accent, fontSize: 12, fontWeight: "700" },

  editor: {
    marginHorizontal: spacing.lg,
    marginTop: spacing.sm,
    padding: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    gap: spacing.sm,
  },
  input: {
    color: colors.text,
    fontSize: 13,
    minHeight: 40,
    padding: spacing.xs,
    backgroundColor: colors.bg,
    borderRadius: radius.sm,
  },
  editorBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surface,
  },
  editorBtnText: { color: colors.text, fontSize: 12, fontWeight: "600" },

  inventory: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.sm,
  },
  inventoryTitle: { color: colors.muted, fontSize: 11, fontWeight: "700", marginBottom: 6 },
  inventoryEmpty: { color: colors.faint, fontSize: 12 },
  invChip: {
    width: 104,
    marginRight: spacing.sm,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.sm,
    padding: 6,
    borderWidth: 1,
    borderColor: colors.border,
  },
  invChipPlaced: { borderColor: colors.accent },
  invThumb: { width: "100%", height: 48, borderRadius: radius.sm },
  invKind: { color: colors.faint, fontSize: 9, fontWeight: "700", marginTop: 4 },
  invTitle: { color: colors.text, fontSize: 10 },
  invState: { color: colors.accent, fontSize: 9, fontWeight: "700", marginTop: 2 },
});
