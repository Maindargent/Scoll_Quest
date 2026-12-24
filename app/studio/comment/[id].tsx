import React, { useEffect, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useStore } from "../../../src/data/store";
import { Avatar } from "../../../src/components/Avatar";
import { Button, Field, SectionTitle, EmptyState } from "../../../src/components/ui";
import { colors, spacing } from "../../../src/theme";
import { dateTime, toDateInput } from "../../../src/format";
import type { Comment } from "../../../src/data/types";

/**
 * Édition d'un commentaire dans le studio : auteur, texte, date, nombre de
 * likes, et « réponse à » si le commentaire répond à un autre. La cible
 * (le post) ne se change pas ici : un commentaire vit sur son post.
 */
export default function StudioCommentScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { db, commentById, accountById, saveComment, deleteComment } = useStore();

  const original = commentById(id ?? "");
  const [draft, setDraft] = useState<Comment | null>(original ?? null);
  const [dateText, setDateText] = useState(original ? toDateInput(original.date) : "");
  const [likesText, setLikesText] = useState(original ? String(original.likes ?? 0) : "");
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!draft && original) setDraft(original);
  }, [original, draft]);

  if (!original || !draft) {
    return (
      <View style={styles.container}>
        <EmptyState title="Commentaire introuvable" />
      </View>
    );
  }

  const patch = (p: Partial<Comment>) => {
    setDraft({ ...draft, ...p });
    setSaved(false);
  };

  const commit = () => {
    const date = dateText ? new Date(dateText) : new Date(draft.date);
    const likes = Number.parseInt(likesText, 10);
    const next: Comment = {
      ...draft,
      date: isNaN(date.getTime()) ? draft.date : date.toISOString(),
      likes: isNaN(likes) ? 0 : Math.max(0, likes),
    };
    saveComment(next);
    setDraft(next);
    setSaved(true);
  };

  const confirmDelete = () => {
    const remove = () => {
      deleteComment(original.id);
      router.back();
    };
    if (Platform.OS === "web") {
      remove();
    } else {
      Alert.alert("Supprimer ce commentaire ?", "Ses réponses partiront aussi.", [
        { text: "Annuler", style: "cancel" },
        { text: "Supprimer", style: "destructive", onPress: remove },
      ]);
    }
  };

  const post = db.posts.find((p) => p.id === draft.postId);
  const parent = draft.parentId ? db.comments.find((c) => c.id === draft.parentId) : undefined;
  const replies = db.comments.filter((c) => c.parentId === draft.id);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: "Commentaire" }} />

      <View style={styles.header}>
        <Avatar
          source={accountById(draft.accountId)?.avatar ?? ""}
          label={accountById(draft.accountId)?.displayName ?? "?"}
          size={40}
        />
        <View style={{ flex: 1, marginLeft: spacing.sm }}>
          <Text style={styles.headerAuthor}>
            @{accountById(draft.accountId)?.handle ?? "inconnu"}
          </Text>
          <Text style={styles.headerTarget} numberOfLines={1}>
            sur « {post?.caption.slice(0, 40) || "(post supprimé)"} »
          </Text>
        </View>
        {saved ? <Text style={styles.savedFlag}>enregistré</Text> : null}
      </View>

      {parent ? (
        <Text style={styles.replyNote}>
          Réponse à @{accountById(parent.accountId)?.handle ?? "?"} : «{" "}
          {parent.text.slice(0, 60)} »
        </Text>
      ) : null}

      <SectionTitle>Texte</SectionTitle>
      <Field
        placeholder="Ce que dit ce compte…"
        value={draft.text}
        onChangeText={(t) => patch({ text: t })}
        multiline
        style={{ minHeight: 100 }}
      />

      <SectionTitle>Auteur</SectionTitle>
      <View style={styles.authorList}>
        {db.accounts.map((a) => (
          <Pressable
            key={a.id}
            style={[styles.authorRow, draft.accountId === a.id ? styles.authorRowActive : null]}
            onPress={() => patch({ accountId: a.id })}
          >
            <Avatar source={a.avatar} label={a.displayName} size={34} />
            <View style={{ flex: 1, marginLeft: spacing.sm }}>
              <Text style={styles.authorName} numberOfLines={1}>
                {a.displayName || "(sans nom)"}
              </Text>
              <Text style={styles.authorHandle} numberOfLines={1}>
                @{a.handle || "sans pseudo"}
              </Text>
            </View>
            {draft.accountId === a.id ? <Text style={styles.authorCheck}>✓</Text> : null}
          </Pressable>
        ))}
      </View>

      <SectionTitle>Détails</SectionTitle>
      <Field
        label="Date et heure"
        hint={dateTime(draft.date)}
        value={dateText}
        onChangeText={setDateText}
        autoCapitalize="none"
      />
      <Field
        label="Nombre de likes"
        value={likesText}
        onChangeText={setLikesText}
        keyboardType="number-pad"
      />

      <SectionTitle>Réponse à</SectionTitle>
      <View style={styles.parentBox}>
        <Pressable
          style={[styles.parentRow, !draft.parentId ? styles.authorRowActive : null]}
          onPress={() => patch({ parentId: null })}
        >
          <Text style={styles.parentText}>Aucun (commentaire de premier niveau)</Text>
        </Pressable>
        {db.comments
          .filter((c) => c.postId === draft.postId && c.id !== draft.id && !c.parentId)
          .map((c) => (
            <Pressable
              key={c.id}
              style={[styles.parentRow, draft.parentId === c.id ? styles.authorRowActive : null]}
              onPress={() => patch({ parentId: c.id })}
            >
              <Text style={styles.parentText} numberOfLines={1}>
                @{accountById(c.accountId)?.handle ?? "?"} : {c.text.slice(0, 40)}
              </Text>
            </Pressable>
          ))}
      </View>

      {replies.length > 0 ? (
        <>
          <SectionTitle>Réponses ({replies.length})</SectionTitle>
          {replies.map((r) => (
            <Pressable
              key={r.id}
              style={styles.replyRow}
              onPress={() => router.push(`/studio/comment/${r.id}`)}
            >
              <Text style={styles.parentText} numberOfLines={1}>
                @{accountById(r.accountId)?.handle ?? "?"} : {r.text.slice(0, 40)}
              </Text>
            </Pressable>
          ))}
        </>
      ) : null}

      <View style={styles.actions}>
        <Button label="Enregistrer" onPress={commit} fullWidth />
        <View style={{ height: spacing.sm }} />
        <Button label="Supprimer ce commentaire" variant="danger" onPress={confirmDelete} fullWidth />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: spacing.xl },

  header: { flexDirection: "row", alignItems: "center" },
  headerAuthor: { color: colors.text, fontSize: 14, fontWeight: "700" },
  headerTarget: { color: colors.muted, fontSize: 12, marginTop: 2 },
  savedFlag: { color: colors.success, fontSize: 11, fontWeight: "700", paddingHorizontal: 8 },
  replyNote: { color: colors.muted, fontSize: 12, marginTop: spacing.md, fontStyle: "italic" },

  authorList: { borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  authorRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  authorRowActive: { backgroundColor: "rgba(56,151,240,0.12)" },
  authorName: { color: colors.text, fontSize: 13, fontWeight: "600" },
  authorHandle: { color: colors.muted, fontSize: 11, marginTop: 1 },
  authorCheck: { color: colors.accent, fontSize: 15, fontWeight: "700" },

  parentBox: { borderRadius: 10, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.border },
  parentRow: { padding: spacing.sm, borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.border },
  parentText: { color: colors.text, fontSize: 12 },

  replyRow: {
    padding: spacing.sm,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    marginBottom: spacing.xs,
  },

  actions: { marginTop: spacing.lg },
});
