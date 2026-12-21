import React, { useEffect, useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useStore } from "../../../src/data/store";
import { Button, Field, SectionTitle, EmptyState, Badge } from "../../../src/components/ui";
import { Media } from "../../../src/components/Media";
import { colors, radius, spacing } from "../../../src/theme";
import { POST_IMAGE_KEYS } from "../../../src/data/images";
import type { Investigation } from "../../../src/data/types";

export default function StudioInvestigationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { investigationById, saveInvestigation, deleteInvestigation, selectInvestigation, db } =
    useStore();

  const original = investigationById(id ?? "");
  const [draft, setDraft] = useState<Investigation | null>(original ?? null);
  const [saved, setSaved] = useState(false);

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
  actionsRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg, flexWrap: "wrap" },
  savedText: { color: colors.success, fontSize: 12, marginTop: spacing.xs },
});
