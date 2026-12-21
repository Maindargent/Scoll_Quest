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
import { Badge, EmptyState } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme";
import { dateTime } from "../../src/format";
import {
  EVIDENCE_COLORS,
  EVIDENCE_KINDS,
  type Evidence,
  type EvidenceKind,
} from "../../src/data/types";

type KindFilter = "all" | EvidenceKind;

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

  const [kindFilter, setKindFilter] = useState<KindFilter>("all");
  const [colorFilter, setColorFilter] = useState<string | null>(null);
  const [editing, setEditing] = useState<Evidence | null>(null);

  const evidences = useMemo(() => {
    return [...db.evidences]
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .filter((e) => (kindFilter === "all" ? true : e.kind === kindFilter))
      .filter((e) => (colorFilter ? e.color === colorFilter : true));
  }, [db.evidences, kindFilter, colorFilter]);

  const commentById = (id: string) => db.comments.find((c) => c.id === id);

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
            <Text style={styles.subjectMeta}>@{author?.handle ?? "inconnu"}</Text>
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
          <Avatar source={author?.avatar ?? ""} label={author?.displayName ?? "?"} size={34} />
          <View style={{ flex: 1, marginLeft: spacing.sm }}>
            <Text style={styles.subjectMeta}>@{author?.handle ?? "inconnu"}</Text>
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

      {/* Filtres par type */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={{ flexGrow: 0 }}
        contentContainerStyle={styles.filterRow}
      >
        <FilterChip
          label="Tout"
          active={kindFilter === "all"}
          onPress={() => setKindFilter("all")}
        />
        {EVIDENCE_KINDS.map((k) => (
          <FilterChip
            key={k.id}
            label={k.plural}
            active={kindFilter === k.id}
            onPress={() => setKindFilter(k.id)}
          />
        ))}
      </ScrollView>

      {/* Filtres par couleur */}
      <View style={styles.colorFilterRow}>
        <Pressable
          onPress={() => setColorFilter(null)}
          style={[styles.allColors, colorFilter === null && styles.allColorsActive]}
        >
          <Text style={styles.allColorsText}>Toutes</Text>
        </Pressable>
        {EVIDENCE_COLORS.map((c) => (
          <Pressable
            key={c.id}
            onPress={() => setColorFilter(colorFilter === c.value ? null : c.value)}
            accessibilityLabel={c.label}
            style={[
              styles.colorDot,
              { backgroundColor: c.value },
              colorFilter === c.value && styles.colorDotActive,
            ]}
          />
        ))}
      </View>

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
  },
  allColors: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  allColorsActive: { borderColor: colors.accent },
  allColorsText: { color: colors.muted, fontSize: 11 },
  colorDot: { width: 24, height: 24, borderRadius: 12 },
  colorDotActive: { borderWidth: 2, borderColor: "#ffffff" },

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
