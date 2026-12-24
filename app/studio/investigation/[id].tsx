import React, { useEffect, useMemo, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useStore, blankPost } from "../../../src/data/store";
import { Button, Field, SectionTitle, EmptyState, Badge } from "../../../src/components/ui";
import { Media } from "../../../src/components/Media";
import { colors, radius, spacing } from "../../../src/theme";
import { shortDate, stripPunctuation } from "../../../src/format";
import { POST_IMAGE_KEYS } from "../../../src/data/images";
import type { Investigation } from "../../../src/data/types";

export default function StudioInvestigationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const {
    investigationById,
    saveInvestigation,
    deleteInvestigation,
    selectInvestigation,
    savePost,
    accountById,
    db,
  } = useStore();

  const original = investigationById(id ?? "");
  const [draft, setDraft] = useState<Investigation | null>(original ?? null);
  const [saved, setSaved] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [pickQuery, setPickQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);

  useEffect(() => {
    if (!draft && original) setDraft(original);
  }, [original, draft]);

  if (!original || !draft) {
    return (
      <View style={styles.container}>
        <EmptyState title="Enquête introuvable" />
      </View>
    );
  }

  const patch = (p: Partial<Investigation>) => {
    setDraft({ ...draft, ...p });
    setSaved(false);
  };

  const commit = () => {
    const clean: Investigation = {
      ...draft,
      title: draft.title.trim() || "Enquête sans titre",
      description: draft.description.trim(),
    };
    saveInvestigation(clean);
    setDraft(clean);
    setSaved(true);
  };

  const investigationPosts = db.posts.filter((p) => p.investigationId === original.id);

  const addPost = () => {
    /* Un post neuf part avec sa légende vide : on l'ouvre directement dans
       l'éditeur, enquête déjà rattachée. */
    const post = blankPost(db.accounts[0]?.id ?? "", original.id);
    savePost(post);
    router.push(`/studio/post/${post.id}`);
  };

  /* Posts déjà rentrés dans la base et libres d'être rattachés : on écarte
     ceux de cette enquête, le reste se filtre à la recherche. */
  const pickNeedle = stripPunctuation(pickQuery.trim());
  const candidates = db.posts
    .filter((p) => p.investigationId !== original.id)
    .filter((p) => {
      if (!pickNeedle) return true;
      const author = accountById(p.accountId);
      const haystack = stripPunctuation(
        `${p.caption} ${p.location} ${author?.handle ?? ""}`,
      );
      return haystack.includes(pickNeedle);
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  const togglePick = (postId: string) => {
    setPicked((prev) =>
      prev.includes(postId) ? prev.filter((x) => x !== postId) : [...prev, postId],
    );
  };

  const attachPicked = () => {
    const ids = picked.filter((pid) => db.posts.some((p) => p.id === pid));
    if (ids.length === 0) return;
    /* Chaque post rejoint l'enquête : il reste ensuite modifiable dans son
       propre écran (auteur, légende, images, commentaires, likes). */
    for (const pid of ids) {
      const post = db.posts.find((p) => p.id === pid);
      if (!post) continue;
      savePost({ ...post, investigationId: original.id });
    }
    setPicked([]);
    setNotice(
      `${ids.length} post${ids.length > 1 ? "s" : ""} ajouté${ids.length > 1 ? "s" : ""} à l'enquête.`,
    );
  };

  const remove = () => {
    const go = () => {
      deleteInvestigation(original.id);
      router.back();
    };
    if (Platform.OS === "web") go();
    else
      Alert.alert(
        "Supprimer cette enquête ?",
        "Ses posts et ses preuves seront supprimés aussi.",
        [
          { text: "Annuler", style: "cancel" },
          { text: "Supprimer", style: "destructive", onPress: go },
        ],
      );
  };

  const postsCount = db.posts.filter((p) => p.investigationId === original.id).length;
  const evidenceCount = db.evidences.filter((e) => e.investigationId === original.id).length;

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <Stack.Screen options={{ title: draft.title || "Enquête" }} />

      <SectionTitle>Identité</SectionTitle>
      <Field
        label="Titre"
        placeholder="Le quai 7"
        value={draft.title}
        onChangeText={(v) => patch({ title: v })}
      />
      <Field
        label="Accroche"
        placeholder="Ce que le joueur voit de l'enquête avant de l'ouvrir"
        value={draft.description}
        onChangeText={(v) => patch({ description: v })}
        multiline
      />

      <SectionTitle>Vignette</SectionTitle>
      <Field
        label="Clé d'image ou URL"
        placeholder="demo_quai"
        value={draft.cover}
        onChangeText={(v) => patch({ cover: v })}
        autoCapitalize="none"
        autoCorrect={false}
        hint={
          POST_IMAGE_KEYS.length > 0
            ? "Clés disponibles : " + POST_IMAGE_KEYS.slice(0, 5).join(", ")
            : "Dépose tes images dans assets/posts/ puis lance npm run images."
        }
      />
      <View style={styles.previewRow}>
        <Media source={draft.cover} fallbackLabel={draft.title} style={styles.preview} />
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginLeft: spacing.sm }}>
          {POST_IMAGE_KEYS.map((key) => (
            <Pressable
              key={key}
              onPress={() => patch({ cover: key })}
              style={[styles.thumb, draft.cover === key && styles.thumbActive]}
            >
              <Media source={key} fallbackLabel="" style={{ width: 56, height: 56 }} />
            </Pressable>
          ))}
        </ScrollView>
      </View>

      <SectionTitle>Avancement</SectionTitle>
      <Pressable onPress={() => patch({ completed: !draft.completed })} style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Enquête résolue</Text>
        <Badge text={draft.completed ? "résolue" : "en cours"} tone={draft.completed ? "muted" : "accent"} />
      </Pressable>
      <Text style={styles.counts}>
        {postsCount} publication{postsCount > 1 ? "s" : ""} · {evidenceCount} preuve
        {evidenceCount > 1 ? "s" : ""}
      </Text>

      <SectionTitle>Publications de cette enquête</SectionTitle>
      {/* L'enquête a de 0 à plusieurs posts : on les liste ici pour pouvoir
          ouvrir un post existant (et ses commentaires / likes) ou en ajouter
          un, sans repasser par la liste générale du Studio. */}
      {investigationPosts.length === 0 ? (
        <EmptyState
          title="Aucune publication"
          subtitle="Ajoute un post pour que le joueur le rencontre dans le fil de cette enquête."
        />
      ) : (
        investigationPosts.map((post) => {
          const author = accountById(post.accountId);
          const comments = db.comments.filter((c) => c.postId === post.id).length;

          return (
            <Pressable
              key={post.id}
              onPress={() => router.push(`/studio/post/${post.id}`)}
              style={styles.postRow}
            >
              <Media source={post.images[0] ?? ""} fallbackLabel={post.caption} style={styles.postThumb} />
              <View style={{ flex: 1, marginLeft: spacing.sm }}>
                <Text style={styles.postAuthor} numberOfLines={1}>
                  @{author?.handle ?? "compte supprimé"}
                </Text>
                <Text style={styles.postCaption} numberOfLines={2}>
                  {post.caption || "(sans légende)"}
                </Text>
                <Text style={styles.postMeta}>
                  {comments} commentaire{comments > 1 ? "s" : ""} · {post.likes} j'aime
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          );
        })
      )}

      <View style={styles.addPostRow}>
        <Button label="Ajouter un post à cette enquête" onPress={addPost} />
      </View>
      {notice ? <Text style={styles.savedText}>{notice}</Text> : null}

      <SectionTitle>Reprendre des posts existants</SectionTitle>
      <Text style={styles.pickHint}>
        Coche les publications à rattacher à cette enquête. Elles quittent alors
        leur enquête d'origine.
      </Text>
      <Field
        placeholder="Rechercher un post : légende, lieu, pseudo…"
        value={pickQuery}
        onChangeText={setPickQuery}
        autoCapitalize="none"
        autoCorrect={false}
        containerStyle={{ marginBottom: spacing.sm }}
      />

      {candidates.length === 0 ? (
        <EmptyState
          title="Aucun post à reprendre"
          subtitle={
            db.posts.length === 0
              ? "Crée d'abord des posts dans l'onglet Posts du Studio."
              : "Tous les posts sont déjà dans cette enquête, ou aucun ne correspond à la recherche."
          }
        />
      ) : (
        candidates.map((post) => {
          const author = accountById(post.accountId);
          const isPicked = picked.includes(post.id);
          return (
            <Pressable
              key={post.id}
              onPress={() => togglePick(post.id)}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: isPicked }}
              style={[styles.pickRow, isPicked && styles.pickRowActive]}
            >
              <View style={[styles.checkBox, isPicked && styles.checkBoxOn]}>
                {isPicked ? <Text style={styles.checkMark}>✓</Text> : null}
              </View>
              <Media
                source={post.images[0] ?? ""}
                fallbackLabel=""
                style={{ width: 44, height: 44, borderRadius: radius.sm, marginHorizontal: spacing.sm }}
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.postCaption} numberOfLines={2}>
                  {post.caption || "(sans légende)"}
                </Text>
                <Text style={styles.postMeta}>
                  @{author?.handle ?? "compte supprimé"} · {shortDate(post.date)}
                </Text>
              </View>
            </Pressable>
          );
        })
      )}

      {picked.length > 0 ? (
        <View style={{ marginTop: spacing.sm }}>
          <Button
            label={`Ajouter ${picked.length} post${picked.length > 1 ? "s" : ""} à l'enquête`}
            onPress={attachPicked}
            fullWidth
          />
        </View>
      ) : null}

      <View style={styles.actionsRow}>
        <Button label="Enregistrer" onPress={commit} />
        <Button
          label="Ouvrir dans le jeu"
          variant="ghost"
          onPress={() => {
            commit();
            selectInvestigation(original.id);
            router.push(`/investigation/${original.id}`);
          }}
        />
        <Button label="Supprimer" variant="danger" onPress={remove} />
      </View>
      {saved ? <Text style={styles.savedText}>Enregistré.</Text> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 60 },
  previewRow: { flexDirection: "row", alignItems: "center" },
  preview: { width: 64, height: 64, borderRadius: radius.md },
  thumb: { marginRight: spacing.sm, padding: 2, borderRadius: radius.md },
  thumbActive: { borderWidth: 2, borderColor: colors.accent },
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
  counts: { color: colors.faint, fontSize: 12 },
  postRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
  },
  postThumb: { width: 54, height: 54, borderRadius: radius.sm },
  postAuthor: { color: colors.text, fontSize: 13, fontWeight: "600" },
  postCaption: { color: colors.muted, fontSize: 12, marginTop: 2 },
  postMeta: { color: colors.faint, fontSize: 11, marginTop: 4 },
  chevron: { color: colors.faint, fontSize: 20, paddingHorizontal: spacing.xs },
  addPostRow: { marginTop: spacing.sm },
  pickHint: { color: colors.faint, fontSize: 11, marginBottom: spacing.sm, lineHeight: 16 },
  pickRow: {
    flexDirection: "row",
    alignItems: "center",
    padding: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    marginBottom: spacing.sm,
    borderWidth: 1,
    borderColor: colors.border,
  },
  pickRowActive: { borderColor: colors.accent },
  checkBox: {
    width: 20,
    height: 20,
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: colors.faint,
    alignItems: "center",
    justifyContent: "center",
  },
  checkBoxOn: { backgroundColor: colors.accent, borderColor: colors.accent },
  checkMark: { color: "#ffffff", fontSize: 12, fontWeight: "700" },
  actionsRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg, flexWrap: "wrap" },
  savedText: { color: colors.success, fontSize: 12, marginTop: spacing.xs },
});
