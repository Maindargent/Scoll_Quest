import React, { useState } from "react";
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useStore } from "../../../src/data/store";
import { Avatar } from "../../../src/components/Avatar";
import { Button, Field, SectionTitle, EmptyState, Badge } from "../../../src/components/ui";
import { colors, radius, spacing } from "../../../src/theme";
import { AVATAR_IMAGE_KEYS as IMAGE_KEYS } from "../../../src/data/images";
import type { Account } from "../../../src/data/types";

export default function StudioAccountScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { accountById, saveAccount, deleteAccount } = useStore();

  const original = accountById(id ?? "");
  const [draft, setDraft] = useState<Account | null>(original ?? null);
  const [saved, setSaved] = useState(false);

  if (!original || !draft) {
    return (
      <View style={styles.container}>
        <EmptyState title="Compte introuvable" />
      </View>
    );
  }

  const patch = (p: Partial<Account>) => {
    setDraft({ ...draft, ...p });
    setSaved(false);
  };

  const commit = () => {
    const clean: Account = {
      ...draft,
      handle: draft.handle.trim().replace(/^@/, "").replace(/\s+/g, "."),
      displayName: draft.displayName.trim(),
    };
    saveAccount(clean);
    setDraft(clean);
    setSaved(true);
  };

  const confirmDelete = () => {
    const remove = () => {
      deleteAccount(original.id);
      router.back();
    };
    if (Platform.OS === "web") remove();
    else
      Alert.alert(
        "Supprimer ce compte ?",
        "Ses posts et ses commentaires seront supprimés aussi.",
        [
          { text: "Annuler", style: "cancel" },
          { text: "Supprimer", style: "destructive", onPress: remove },
        ],
      );
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.content}>
      <SectionTitle>Identité</SectionTitle>

      <Field
        label="Pseudo"
        placeholder="camille.brt"
        value={draft.handle}
        onChangeText={(v) => patch({ handle: v })}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Field
        label="Nom affiché"
        placeholder="Camille Breton"
        value={draft.displayName}
        onChangeText={(v) => patch({ displayName: v })}
      />
      <Field
        label="Avatar"
        placeholder="Clé d'image (ex: avatar_camille) ou https://…"
        value={draft.avatar}
        onChangeText={(v) => patch({ avatar: v })}
        autoCapitalize="none"
        autoCorrect={false}
        hint={
          IMAGE_KEYS.length > 0
            ? `${IMAGE_KEYS.length} clés disponibles depuis assets/`
            : "Dépose des avatars dans assets/avatars/ puis lance npm run images."
        }
      />

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: spacing.md }}>
        {IMAGE_KEYS.map((key) => (
          <Pressable
            key={key}
            onPress={() => patch({ avatar: key })}
            style={[
              styles.thumb,
              draft.avatar === key && { borderColor: colors.accent, borderWidth: 2 },
            ]}
          >
            <Avatar source={key} label={key} size={48} />
          </Pressable>
        ))}
      </ScrollView>

      <Field
        label="Bio"
        placeholder="Quelques mots, à la première personne…"
        value={draft.bio}
        onChangeText={(v) => patch({ bio: v })}
        multiline
      />
      <Field
        label="Lien"
        placeholder="https://…"
        value={draft.link}
        onChangeText={(v) => patch({ link: v })}
        autoCapitalize="none"
        autoCorrect={false}
      />

      <SectionTitle>Statistiques</SectionTitle>
      <View style={{ flexDirection: "row", gap: spacing.md }}>
        <Field
          label="Abonnés"
          value={String(draft.followers)}
          onChangeText={(v) => patch({ followers: Number(v.replace(/[^\d]/g, "")) || 0 })}
          keyboardType="number-pad"
          containerStyle={{ flex: 1 }}
        />
        <Field
          label="Abonnements"
          value={String(draft.following)}
          onChangeText={(v) => patch({ following: Number(v.replace(/[^\d]/g, "")) || 0 })}
          keyboardType="number-pad"
          containerStyle={{ flex: 1 }}
        />
      </View>

      <SectionTitle>Options</SectionTitle>
      <Pressable onPress={() => patch({ verified: !draft.verified })} style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Badge vérifié</Text>
        <Badge text={draft.verified ? "oui" : "non"} tone={draft.verified ? "accent" : "muted"} />
      </Pressable>
      <Pressable onPress={() => patch({ isPrivate: !draft.isPrivate })} style={styles.toggleRow}>
        <Text style={styles.toggleLabel}>Compte privé</Text>
        <Badge text={draft.isPrivate ? "privé" : "public"} tone={draft.isPrivate ? "danger" : "muted"} />
      </Pressable>

      <View style={styles.actionsRow}>
        <Button label="Enregistrer" onPress={commit} />
        <Button label="Supprimer" variant="danger" onPress={confirmDelete} />
      </View>
      {saved ? <Text style={styles.savedText}>Enregistré.</Text> : null}

      <Text style={styles.idText}>id : {original.id}</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  content: { padding: spacing.lg, paddingBottom: 60 },
  thumb: {
    marginRight: spacing.sm,
    padding: 3,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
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
  actionsRow: { flexDirection: "row", gap: spacing.sm, marginTop: spacing.lg },
  savedText: { color: colors.success, fontSize: 12, marginTop: spacing.xs },
  idText: { color: colors.faint, fontSize: 10, marginTop: spacing.xl },
});
