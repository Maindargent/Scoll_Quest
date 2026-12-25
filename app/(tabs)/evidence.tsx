import React, { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStore } from "../../src/data/store";
import { Avatar } from "../../src/components/Avatar";
import { Media } from "../../src/components/Media";
import { EvidencePicker, EvidenceButton } from "../../src/components/EvidencePicker";
import { HomeLogoButton } from "../../src/components/HomeLogoButton";
import { BoardView } from "../../src/components/BoardView";
import { Badge, EmptyState } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme";
import { dateTime } from "../../src/format";
import {
  EVIDENCE_COLORS,
  EVIDENCE_KINDS,
  type Evidence,
  type EvidenceKind,
} from "../../src/data/types";

export default function EvidenceScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const {
    db,
    ready,
    postById,
    accountById,
    investigationById,
    deleteEvidence,
  } = useStore();

  /* Filtres CUMULABLES : chaque groupe se combine avec les autres.
     - plusieurs types (aucun coché = tous)
     - plusieurs couleurs (aucune coché = toutes)
     - un utilisateur : l'auteur du post, du commentaire, ou le profil visé */
  const [kindFilters, setKindFilters] = useState<EvidenceKind[]>([]);
  const [colorFilters, setColorFilters] = useState<string[]>([]);
  const [userFilter, setUserFilter] = useState<string | null>(null);
  const [editing, setEditing] = useState<Evidence | null>(null);
  /* Deux vues du même écran : la liste des preuves, ou le tableau où on les
     dispose et les relie. */
  const [tab, setTab] = useState<"list" | "board">("list");

  const toggleKind = (k: EvidenceKind) =>
    setKindFilters((cur) => (cur.includes(k) ? cur.filter((x) => x !== k) : [...cur, k]));

  const toggleColor = (value: string) =>
    setColorFilters((cur) =>
      cur.includes(value) ? cur.filter((x) => x !== value) : [...cur, value],
    );

  const hasFilters = kindFilters.length > 0 || colorFilters.length > 0 || userFilter !== null;

  const resetFilters = () => {
    setKindFilters([]);
    setColorFilters([]);
    setUserFilter(null);
  };

  const commentById = (id: string) => db.comments.find((c) => c.id === id);

  /* Utilisateurs présents dans les preuves, pour la rangée de filtres */
  const usersInEvidences = useMemo(() => {
    const ids = new Set<string>();
    db.evidences.forEach((e) => {
      if (e.kind === "account") ids.add(e.refId);
      else if (e.kind === "post") {
        const p = db.posts.find((x) => x.id === e.refId);
        if (p) ids.add(p.accountId);
      } else {
        const c = db.comments.find((x) => x.id === e.refId);
        if (c) ids.add(c.accountId);
      }
    });
    return [...ids]
      .map((id) => db.accounts.find((a) => a.id === id))
      .filter((a): a is NonNullable<typeof a> => !!a);
  }, [db.evidences, db.accounts, db.posts, db.comments]);

  const evidences = useMemo(() => {
    return [...db.evidences]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((e) => (kindFilters.length === 0 ? true : kindFilters.includes(e.kind)))
      .filter((e) => (colorFilters.length === 0 ? true : colorFilters.includes(e.color)))
      .filter((e) => {
        if (!userFilter) return true;
        if (e.kind === "account") return e.refId === userFilter;
        if (e.kind === "post") {
          return db.posts.find((p) => p.id === e.refId)?.accountId === userFilter;
        }
        return db.comments.find((c) => c.id === e.refId)?.accountId === userFilter;
      });
  }, [db.evidences, db.posts, db.comments, kindFilters, colorFilters, userFilter]);

  if (!ready) {
    return (
      <View style={styles.center}>
        <Text style={styles.loading}>Chargement…</Text>
      </View>
    );
  }

  const renderBody = (ev: Evidence) => {
    /* ---- Publication ---- */
    if (ev.kind === "post") {
      const post = postById(ev.refId);
      if (!post) return <Text style={styles.missing}>Publication supprimée</Text>;
      const author = accountById(post.accountId);
      return (
        <Pressable onPress={() => router.push(`/post/${post.id}`)} style={styles.subject}>
          <Media
            source={post.images[0] ?? ""}
            fallbackLabel={post.caption.slice(0, 20) || "post"}
            style={styles.thumb}
          />
          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <Text
              style={styles.subjectMetaLink}
              onPress={() => author && router.push(`/profile/${author.handle}`)}
              suppressHighlighting
            >
              @{author?.handle ?? "inconnu"}
            </Text>
            <Text style={styles.subjectText} numberOfLines={2}>
              {post.caption || "(sans légende)"}
            </Text>
          </View>
        </Pressable>
      );
    }

    /* ---- Commentaire ---- */
    if (ev.kind === "comment") {
      const c = commentById(ev.refId);
      if (!c) return <Text style={styles.missing}>Commentaire supprimé</Text>;
      const author = accountById(c.accountId);
      return (
        <Pressable onPress={() => router.push(`/post/${c.postId}`)} style={styles.subject}>
          <Pressable
            onPress={() => author && router.push(`/profile/${author.handle}`)}
            disabled={!author}
            hitSlop={6}
          >
            <Avatar source={author?.avatar ?? ""} label={author?.displayName ?? "?"} size={34} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <Text
              style={styles.subjectMetaLink}
              onPress={() => author && router.push(`/profile/${author.handle}`)}
              suppressHighlighting
            >
              @{author?.handle ?? "inconnu"}
            </Text>
            <Text style={styles.subjectText} numberOfLines={3}>
              {c.text}
            </Text>
          </View>
        </Pressable>
      );
    }

    /* ---- Profil ---- */
    const acc = accountById(ev.refId);
    if (!acc) return <Text style={styles.missing}>Compte supprimé</Text>;
    return (
      <Pressable onPress={() => router.push(`/profile/${acc.handle}`)} style={styles.subject}>
        <Avatar source={acc.avatar} label={acc.displayName} size={34} />
        <View style={{ flex: 1, marginLeft: spacing.sm }}>
          <Text style={styles.subjectMeta}>@{acc.handle}</Text>
          <Text style={styles.subjectText} numberOfLines={2}>
            {acc.displayName} · {acc.bio}
          </Text>
        </View>
      </Pressable>
    );
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.header}>
        <HomeLogoButton size={24} />
        <View style={{ flex: 1, marginLeft: spacing.sm }}>
          <Text style={styles.title}>Preuves</Text>
          <Text style={styles.subtitle}>
            {db.evidences.length} pièce{db.evidences.length > 1 ? "s" : ""} à conviction
          </Text>
        </View>
      </View>

      {/* Deux vues : la liste des preuves, ou le tableau où on les dispose */}
      <View style={styles.tabsRow}>
        <Pressable
          onPress={() => setTab("list")}
          style={[styles.tabBtn, tab === "list" && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, tab === "list" && styles.tabTextActive]}>
            Liste
          </Text>
        </Pressable>
        <Pressable
          onPress={() => setTab("board")}
          style={[styles.tabBtn, tab === "board" && styles.tabBtnActive]}
        >
          <Text style={[styles.tabText, tab === "board" && styles.tabTextActive]}>
            Tableau
          </Text>
        </Pressable>
      </View>

      {tab === "board" ? (
        <BoardView />
      ) : (
        <>
      {/* Filtres CUMULABLES : type + couleur + utilisateur se combinent */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={styles.filterRow}
      >
        <FilterChip
          label="Tout"
          active={!hasFilters}
          onPress={resetFilters}
        />
        {EVIDENCE_KINDS.map((k) => (
          <FilterChip
            key={k.id}
            label={k.plural}
            active={kindFilters.includes(k.id)}
            onPress={() => toggleKind(k.id)}
          />
        ))}
      </ScrollView>

      <View style={styles.colorFilterRow}>
        {EVIDENCE_COLORS.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => toggleColor(c.value)}
            accessibilityLabel={c.label}
            accessibilityState={{ selected: colorFilters.includes(c.value) }}
            style={[
              styles.colorDot,
              { backgroundColor: c.value },
              colorFilters.includes(c.value) && styles.colorDotActive,
            ]}
          />
        ))}
        {colorFilters.length > 0 ? (
          <Pressable onPress={() => setColorFilters([])} hitSlop={8}>
            <Text style={styles.clearColors}>aucune couleur</Text>
          </Pressable>
        ) : null}
      </View>

      {/* Filtre par utilisateur : le compte du post, du commentaire ou le profil visé */}
      {usersInEvidences.length > 0 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ flexGrow: 0 }}
          contentContainerStyle={styles.filterRow}
        >
          {usersInEvidences.map((a) => (
            <Pressable
              key={a.id}
              onPress={() => setUserFilter(userFilter === a.id ? null : a.id)}
              accessibilityLabel={`Filtrer sur @${a.handle}`}
              style={[styles.userChip, userFilter === a.id && styles.userChipActive]}
            >
              <Avatar source={a.avatar} label={a.displayName} size={20} />
              <Text
                style={[
                  styles.userChipText,
                  userFilter === a.id && styles.userChipTextActive,
                ]}
              >
                @{a.handle}
              </Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      {hasFilters ? (
        <View style={styles.resultRow}>
          <Text style={styles.resultText}>
            {evidences.length} résultat{evidences.length > 1 ? "s" : ""}
          </Text>
          <Pressable onPress={resetFilters} hitSlop={8}>
            <Text style={styles.clearAll}>Effacer les filtres</Text>
          </Pressable>
        </View>
      ) : null}

      <FlatList
        data={evidences}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        ListEmptyComponent={
          <EmptyState
            title="Aucune pièce à conviction"
            subtitle="Sur un post, un commentaire ou un profil, touche le drapeau ⚑ pour l'enregistrer ici."
          />
        }
        renderItem={({ item }) => {
          const investigation = item.investigationId
            ? investigationById(item.investigationId)
            : undefined;
          return (
            <View style={styles.card}>
              <View style={[styles.colorBar, { backgroundColor: item.color }]} />
              <View style={{ flex: 1, padding: spacing.md }}>
                <View style={styles.cardTop}>
                  <Badge
                    text={
                      EVIDENCE_KINDS.find((k) => k.id === item.kind)?.label ?? "Élément"
                    }
                    tone="muted"
                  />
                  {investigation ? (
                    <Text style={styles.investigationName} numberOfLines={1}>
                      {investigation.title}
                    </Text>
                  ) : null}
                </View>

                {renderBody(item)}

                {item.note ? (
                  <Text style={styles.note}>« {item.note} »</Text>
                ) : (
                  <Text style={styles.noteEmpty}>
                    Aucune note : explique pourquoi cette pièce compte.
                  </Text>
                )}

                <View style={styles.cardBottom}>
                  <Text style={styles.date}>ajoutée {dateTime(item.createdAt)}</Text>
                  <View style={{ flexDirection: "row", gap: spacing.sm }}>
                    <Pressable onPress={() => setEditing(item)} hitSlop={8}>
                      <Text style={styles.action}>Modifier</Text>
                    </Pressable>
                    <Pressable onPress={() => deleteEvidence(item.id)} hitSlop={8}>
                      <Text style={[styles.action, { color: colors.danger }]}>Retirer</Text>
                    </Pressable>
                  </View>
                </View>
              </View>
            </View>
          );
        }}
      />

      {editing ? (
        <EvidencePicker
          visible
          kind={editing.kind}
          refId={editing.refId}
          targetLabel={
            editing.kind === "account"
              ? `@${accountById(editing.refId)?.handle ?? "compte"}`
              : (postById(editing.refId)?.caption.slice(0, 40) ??
                commentById(editing.refId)?.text.slice(0, 40) ??
                "Élément")
          }
          investigationId={editing.investigationId}
          onClose={() => setEditing(null)}
        />
      ) : null}
        </>
      )}
    </View>
  );
}

function FilterChip({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable onPress={onPress} style={[styles.chip, active && styles.chipActive]}>
      <Text style={[styles.chipText, active && styles.chipTextActive]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.bg,
  },
  loading: { color: colors.muted, fontSize: 14 },

  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  tabsRow: {
    flexDirection: "row",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  tabBtn: {
    paddingHorizontal: spacing.lg,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  tabBtnActive: { backgroundColor: colors.accent },
  tabText: { color: colors.muted, fontSize: 12, fontWeight: "700" },
  tabTextActive: { color: colors.bg },
  title: { color: colors.text, fontSize: 24, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 12, marginTop: 2 },

  filterRow: {
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    paddingVertical: spacing.sm,
    alignItems: "center",
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    marginRight: spacing.sm,
    alignSelf: "center",
  },
  chipActive: { backgroundColor: colors.accent },
  chipText: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  chipTextActive: { color: "#ffffff" },

  colorFilterRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    flexWrap: "wrap",
  },
  colorDot: { width: 24, height: 24, borderRadius: 12 },
  colorDotActive: { borderWidth: 2, borderColor: "#ffffff" },
  clearColors: { color: colors.faint, fontSize: 11 },

  userChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingLeft: 4,
    paddingRight: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  userChipActive: { borderColor: colors.accent, backgroundColor: "rgba(56,151,240,0.18)" },
  userChipText: { color: colors.muted, fontSize: 11, fontWeight: "600" },
  userChipTextActive: { color: colors.accent },

  resultRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
  },
  resultText: { color: colors.muted, fontSize: 11 },
  clearAll: { color: colors.accent, fontSize: 11, fontWeight: "600" },

  card: {
    flexDirection: "row",
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    overflow: "hidden",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  colorBar: { width: 5 },
  cardTop: { flexDirection: "row", alignItems: "center", gap: spacing.sm, marginBottom: spacing.sm },
  investigationName: { color: colors.faint, fontSize: 11, flex: 1 },

  subject: { flexDirection: "row", alignItems: "center" },
  thumb: { width: 54, height: 54, borderRadius: radius.sm },
  subjectMeta: { color: colors.muted, fontSize: 11, fontWeight: "700" },
  /* Pseudo cliquable : il ouvre le profil du compte concerné */
  subjectMetaLink: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "700",
    textDecorationLine: "underline",
  },
  subjectText: { color: colors.text, fontSize: 13, lineHeight: 18, marginTop: 2 },
  missing: { color: colors.danger, fontSize: 12 },

  note: {
    color: colors.text,
    fontSize: 13,
    fontStyle: "italic",
    lineHeight: 19,
    marginTop: spacing.sm,
  },
  noteEmpty: { color: colors.faint, fontSize: 12, marginTop: spacing.sm, fontStyle: "italic" },

  cardBottom: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: spacing.sm,
  },
  date: { color: colors.faint, fontSize: 10 },
  action: { color: colors.accent, fontSize: 12, fontWeight: "600" },
});
