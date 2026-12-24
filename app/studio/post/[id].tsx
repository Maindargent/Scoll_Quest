import React, { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useStore } from "../../../src/data/store";
import { blankComment } from "../../../src/data/store";
import { Avatar } from "../../../src/components/Avatar";
import { Media } from "../../../src/components/Media";
import { Button, Field, SectionTitle, EmptyState, Badge } from "../../../src/components/ui";
import { colors, radius, spacing } from "../../../src/theme";
import { dateTime, toDateInput, effectiveLikes } from "../../../src/format";
import { POST_IMAGE_KEYS as IMAGE_KEYS } from "../../../src/data/images";
import type { Comment, Post } from "../../../src/data/types";

export default function StudioPostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { postById, accountById, commentsOf, savePost, deletePost, saveComment, deleteComment, db } =
    useStore();

  const original = postById(id ?? "");
  const [draft, setDraft] = useState<Post | null>(original ?? null);
  const [imageInput, setImageInput] = useState("");
  const [dateText, setDateText] = useState(original ? toDateInput(original.date) : "");
  const [saved, setSaved] = useState(false);

  const comments = useMemo(
    () => (original ? commentsOf(original.id) : []),
    [original, commentsOf],
  );

  // Formulaire de nouveau commentaire
  const [cText, setCText] = useState("");
  const [cAuthor, setCAuthor] = useState(db.accounts[0]?.id ?? "");
  const [cParent, setCParent] = useState<string | null>(null);

  useEffect(() => {
    if (!draft && original) setDraft(original);
  }, [original, draft]);

  if (!original || !draft) {
    return (
      <View style={styles.container}>
        <EmptyState title="Post introuvable" />
      </View>
    );
  }

  const patch = (p: Partial<Post>) => {
    setDraft({ ...draft, ...p });
    setSaved(false);
  };

  const commit = () => {
    const date = dateText ? new Date(dateText) : new Date(draft.date);
    const next: Post = {
      ...draft,
      date: isNaN(date.getTime()) ? draft.date : date.toISOString(),
    };
    savePost(next);
    setDraft(next);
    setSaved(true);
  };

  /* Pose ou retire le like d'un compte sur ce post. Le total affiché est
     `likes` (nombre de départ) + les comptes présents dans `likedBy`. */
  const toggleLike = (accountId: string) => {
    const current = draft.likedBy ?? [];
    const next = current.includes(accountId)
      ? current.filter((x) => x !== accountId)
      : [...current, accountId];
    patch({ likedBy: next });
  };

  const addImage = () => {
    const key = imageInput.trim();
    if (!key) return;
    if (draft.images.length >= 10) return;
    patch({ images: [...draft.images, key] });
    setImageInput("");
  };

  const removeImage = (index: number) => {
    patch({ images: draft.images.filter((_, i) => i !== index) });
  };

  const addComment = () => {
    const text = cText.trim();
    if (!text) return;
    const author = cAuthor || db.accounts[0]?.id;
    if (!author) return;
    const c: Comment = {
      ...blankComment(original.id, author),
      text,
      parentId: cParent,
    };
    saveComment(c);
    setCText("");
    setCParent(null);
  };

  const confirmDelete = () => {
    const remove = () => {
      deletePost(original.id);
      router.back();
    };
    if (Platform.OS === "web") {
      remove();
    } else {
      Alert.alert("Supprimer ce post ?", "Ses commentaires partiront aussi.", [
        { text: "Annuler", style: "cancel" },
        { text: "Supprimer", style: "destructive", onPress: remove },
      ]);
    }
  };

  const roots = comments.filter((c) => !c.parentId);
  const repliesOf = (pid: string) => comments.filter((c) => c.parentId === pid);

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: draft.caption.slice(0, 24) || "Post" }} />

      <SectionTitle>Contenu</SectionTitle>

      <Text style={styles.label}>Enquête</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
        <Pressable
          onPress={() => patch({ investigationId: "" })}
          style={[styles.chip, !draft.investigationId && styles.chipActive]}
        >
          <Text style={[styles.chipText, !draft.investigationId && { color: "#fff" }]}>
            aucune
          </Text>
        </Pressable>
        {db.investigations.map((inv) => (
          <Pressable
            key={inv.id}
            onPress={() => patch({ investigationId: inv.id })}
            style={[styles.chip, draft.investigationId === inv.id && styles.chipActive]}
          >
            <Text
              style={[
                styles.chipText,
                draft.investigationId === inv.id && { color: "#fff" },
              ]}
              numberOfLines={1}
            >
              {inv.title || "(sans titre)"}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <Text style={styles.label}>Auteur</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
        {db.accounts.map((a) => (
          <Pressable
            key={a.id}
            onPress={() => patch({ accountId: a.id })}
            style={[styles.chip, draft.accountId === a.id && styles.chipActive]}
          >
            <Avatar source={a.avatar} label={a.displayName} size={22} />
            <Text
              style={[styles.chipText, draft.accountId === a.id && { color: "#fff" }]}
              numberOfLines={1}
            >
              {a.handle}
            </Text>
          </Pressable>
        ))}
      </ScrollView>

      <Field
        label="Légende"
        placeholder="Texte du post, avec #hashtags et @mentions…"
        value={draft.caption}
        onChangeText={(v) => patch({ caption: v })}
        multiline
      />

      <Field
        label="Lieu"
        placeholder="Quai 7, Le Havre"
        value={draft.location}
        onChangeText={(v) => patch({ location: v })}
      />

      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <Field
          label="J'aime"
          value={String(draft.likes)}
          onChangeText={(v) => patch({ likes: Number(v.replace(/[^\d]/g, "")) || 0 })}
          keyboardType="number-pad"
          containerStyle={{ flex: 1 }}
        />
        <Field
          label="Date de publication"
          value={dateText}
          onChangeText={setDateText}
          autoCapitalize="none"
          autoCorrect={false}
          containerStyle={{ flex: 1 }}
          hint="AAAA-MM-JJTHH:MM"
        />
      </View>

      <Pressable
        onPress={() => patch({ hidden: !draft.hidden })}
        style={styles.toggleRow}
      >
        <Text style={styles.toggleLabel}>Masquer ce post du feed du joueur</Text>
        <Badge text={draft.hidden ? "masqué" : "visible"} tone={draft.hidden ? "danger" : "accent"} />
      </Pressable>

      <SectionTitle>Images ({draft.images.length}/10)</SectionTitle>

      <Field
        placeholder="Clé d'image (ex: demo_quai) ou https://…"
        value={imageInput}
        onChangeText={setImageInput}
        autoCapitalize="none"
        autoCorrect={false}
        hint={
          IMAGE_KEYS.length > 0
            ? `Clés disponibles : ${IMAGE_KEYS.slice(0, 6).join(", ")}${
                IMAGE_KEYS.length > 6 ? "…" : ""
              }`
            : "Aucune image locale : dépose des fichiers dans assets/posts/ puis lance npm run images."
        }
      />
      <Button label="Ajouter une image" onPress={addImage} variant="ghost" fullWidth />

      <View style={styles.imageGrid}>
        {draft.images.map((ref, i) => (
          <View key={`${ref}-${i}`} style={styles.imageCell}>
            <Media source={ref} fallbackLabel="" style={{ width: "100%", height: 90 }} />
            <Pressable onPress={() => removeImage(i)} style={styles.removeBtn}>
              <Text style={styles.removeBtnText}>✕</Text>
            </Pressable>
          </View>
        ))}
      </View>

      {IMAGE_KEYS.length > 0 ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: spacing.sm }}>
          {IMAGE_KEYS.map((key) => (
            <Pressable
              key={key}
              onPress={() => patch({ images: [...draft.images, key].slice(0, 10) })}
              style={styles.thumb}
            >
              <Media source={key} fallbackLabel="" style={{ width: 64, height: 64 }} />
            </Pressable>
          ))}
        </ScrollView>
      ) : null}

      <View style={styles.actionsRow}>
        <Button label="Enregistrer" onPress={commit} />
        <Button
          label="Voir en jeu"
          variant="ghost"
          onPress={() => {
            commit();
            router.push(`/post/${original.id}`);
          }}
        />
        <Button label="Supprimer" variant="danger" onPress={confirmDelete} />
      </View>
      {saved ? <Text style={styles.savedText}>Enregistré.</Text> : null}

      <SectionTitle>J'aime ({effectiveLikes(draft)})</SectionTitle>

      {/* Total affiché = likes de départ (champ « J'aime » plus haut) + les
          comptes qui aiment, listés ici. Un clic pose ou retire le like. */}
      <Text style={styles.hint}>
        {draft.likes} de départ + {draft.likedBy?.length ?? 0} posé
        {(draft.likedBy?.length ?? 0) > 1 ? "s" : ""} par des comptes.
      </Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md, marginTop: spacing.sm }}>
        {db.accounts.map((a) => {
          const liked = (draft.likedBy ?? []).includes(a.id);
          return (
            <Pressable
              key={a.id}
              onPress={() => toggleLike(a.id)}
              style={[styles.chip, liked && styles.chipActive]}
            >
              <Avatar source={a.avatar ?? ""} label={a.displayName ?? "?"} size={22} />
              <Text style={[styles.chipText, liked && { color: "#fff" }]} numberOfLines={1}>
                {liked ? "♥ " : ""}
                {a.handle}
              </Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <SectionTitle>Commentaires ({comments.length})</SectionTitle>

      {roots.length === 0 ? (
        <Text style={styles.hint}>Aucun commentaire sur ce post.</Text>
      ) : (
        roots.map((c) => {
          const a = accountById(c.accountId);
          return (
            <View key={c.id} style={styles.commentBlock}>
              <Pressable
                style={styles.commentRow}
                onPress={() => router.push(`/studio/comment/${c.id}`)}
              >
                <Avatar source={a?.avatar ?? ""} label={a?.displayName ?? "?"} size={28} />
                <View style={{ flex: 1, marginLeft: spacing.sm }}>
                  <Text style={styles.commentText}>
                    <Text style={{ fontWeight: "700" }}>{a?.handle ?? "inconnu"} </Text>
                    {c.text}
                  </Text>
                  <Text style={styles.commentMeta}>{dateTime(c.date)}</Text>
                </View>
                <Pressable onPress={() => deleteComment(c.id)} hitSlop={8}>
                  <Text style={styles.deleteX}>✕</Text>
                </Pressable>
              </Pressable>
              {repliesOf(c.id).map((r) => {
                const ra = accountById(r.accountId);
                return (
                  <Pressable
                    key={r.id}
                    style={[styles.commentRow, { marginLeft: 34 }]}
                    onPress={() => router.push(`/studio/comment/${r.id}`)}
                  >
                    <Avatar source={ra?.avatar ?? ""} label={ra?.displayName ?? "?"} size={22} />
                    <View style={{ flex: 1, marginLeft: spacing.sm }}>
                      <Text style={styles.commentText}>
                        <Text style={{ fontWeight: "700" }}>{ra?.handle ?? "inconnu"} </Text>
                        {r.text}
                      </Text>
                      <Text style={styles.commentMeta}>{dateTime(r.date)}</Text>
                    </View>
                    <Pressable onPress={() => deleteComment(r.id)} hitSlop={8}>
                      <Text style={styles.deleteX}>✕</Text>
                    </Pressable>
                  </Pressable>
                );
              })}
            </View>
          );
        })
      )}

      <View style={styles.commentForm}>
        <Text style={styles.label}>Ajouter un commentaire</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.sm }}>
          {db.accounts.map((a) => (
            <Pressable
              key={a.id}
              onPress={() => setCAuthor(a.id)}
              style={[styles.chip, cAuthor === a.id && styles.chipActive]}
            >
              <Text style={[styles.chipText, cAuthor === a.id && { color: "#fff" }]}>
                {a.handle}
              </Text>
            </Pressable>
          ))}
        </ScrollView>

        {roots.length > 0 ? (
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.sm }}>
            <Pressable
              onPress={() => setCParent(null)}
              style={[styles.chip, cParent === null && styles.chipActive]}
            >
              <Text style={[styles.chipText, cParent === null && { color: "#fff" }]}>
                commentaire direct
              </Text>
            </Pressable>
            {roots.map((c) => (
              <Pressable
                key={c.id}
                onPress={() => setCParent(c.id)}
                style={[styles.chip, cParent === c.id && styles.chipActive]}
              >
                <Text
                  style={[styles.chipText, cParent === c.id && { color: "#fff" }]}
                  numberOfLines={1}
                >
                  réponse à « {c.text.slice(0, 18)}… »
                </Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : null}

        <Field
          placeholder="Texte du commentaire…"
          value={cText}
          onChangeText={setCText}
          multiline
        />
        <Button label="Ajouter le commentaire" onPress={addComment} fullWidth />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 60 },
  label: { fontSize: 12, color: colors.muted, marginBottom: 6 },
  hint: { color: colors.faint, fontSize: 12 },
  savedText: { color: colors.success, fontSize: 12, marginTop: spacing.xs },

  chip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: spacing.md,
    paddingVertical: 6,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
    marginRight: spacing.sm,
    maxWidth: 220,
  },
  chipActive: { backgroundColor: colors.accent },
  chipText: { color: colors.muted, fontSize: 12, fontWeight: "600" },

  toggleRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.surfaceAlt,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  toggleLabel: { color: colors.text, fontSize: 13, flex: 1 },

  imageGrid: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm, marginTop: spacing.sm },
  imageCell: { width: 96 },
  removeBtn: {
    position: "absolute",
    top: 4,
    right: 4,
    backgroundColor: "rgba(0,0,0,0.6)",
    borderRadius: 12,
    width: 20,
    height: 20,
    alignItems: "center",
    justifyContent: "center",
  },
  removeBtnText: { color: "#fff", fontSize: 11, fontWeight: "700" },
  thumb: { marginRight: spacing.sm },

  actionsRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg },

  commentBlock: { marginBottom: spacing.sm },
  commentRow: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 4 },
  commentText: { color: colors.text, fontSize: 13, lineHeight: 18 },
  commentMeta: { color: colors.faint, fontSize: 10, marginTop: 2 },
  deleteX: { color: colors.danger, fontSize: 13, paddingLeft: spacing.sm },

  commentForm: {
    marginTop: spacing.lg,
    padding: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
  },
});
