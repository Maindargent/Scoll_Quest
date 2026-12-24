import React, { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStore } from "../../src/data/store";
import { Avatar } from "../../src/components/Avatar";
import { HomeLogoButton } from "../../src/components/HomeLogoButton";
import { BackToEvidenceButton } from "../../src/components/BackToEvidenceButton";
import { Button, Field, SectionTitle } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme";
import { EVIDENCE_COLORS } from "../../src/data/types";

export default function PlayerProfileScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { db, ready, savePlayer } = useStore();
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(db.player);

  const player = db.player;
  const evidences = db.evidences.length;
  const investigations = db.investigations.length;

  if (!ready) {
    return (
      <View style={styles.center}>
        <Text style={styles.loading}>Chargement…</Text>
      </View>
    );
  }

  const startEdit = () => {
    setDraft(player);
    setEditing(true);
  };

  const commit = () => {
    savePlayer({
      ...draft,
      handle: draft.handle.trim().replace(/^@/, "").replace(/\s+/g, "."),
      name: draft.name.trim() || "Inspecteur",
    });
    setEditing(false);
  };

  /* Répartition des preuves par couleur : petit aperçu de la méthode du joueur */
  const byColor = EVIDENCE_COLORS.map((c) => ({
    ...c,
    count: db.evidences.filter((e) => e.color === c.value).length,
  })).filter((c) => c.count > 0);

  return (
    <ScrollView
      style={styles.container}
      contentContainerStyle={{ paddingTop: insets.top + spacing.sm, paddingBottom: spacing.xl }}
    >
      <View style={styles.headerRow}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <HomeLogoButton />
          <Text style={styles.title}>Profil</Text>
        </View>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <BackToEvidenceButton compact />
          {!editing ? (
            <Pressable onPress={startEdit} hitSlop={10}>
              <Text style={styles.editLink}>Modifier</Text>
            </Pressable>
          ) : null}
        </View>
      </View>

      {editing ? (
        <View style={{ paddingHorizontal: spacing.lg }}>
          <Field label="Nom" value={draft.name} onChangeText={(v) => setDraft({ ...draft, name: v })} />
          <Field
            label="Pseudo"
            value={draft.handle}
            onChangeText={(v) => setDraft({ ...draft, handle: v })}
            autoCapitalize="none"
            autoCorrect={false}
          />
          <Field
            label="Rôle"
            placeholder="Enquêteur"
            value={draft.role}
            onChangeText={(v) => setDraft({ ...draft, role: v })}
          />
          <Field
            label="Bio"
            value={draft.bio}
            onChangeText={(v) => setDraft({ ...draft, bio: v })}
            multiline
          />
          <View style={{ flexDirection: "row", gap: spacing.sm }}>
            <Button label="Enregistrer" onPress={commit} />
            <Button label="Annuler" variant="ghost" onPress={() => setEditing(false)} />
          </View>
        </View>
      ) : (
        <>
          <View style={styles.identity}>
            <Avatar source={player.avatar} label={player.name} size={78} ring />
            <Text style={styles.name}>{player.name}</Text>
            <Text style={styles.handle}>@{player.handle}</Text>
            <View style={styles.roleBadge}>
              <Text style={styles.roleText}>{player.role}</Text>
            </View>
            {player.bio ? <Text style={styles.bio}>{player.bio}</Text> : null}
          </View>

          <View style={styles.statsRow}>
            <Stat label="enquêtes" value={investigations} />
            <Stat label="preuves" value={evidences} />
            <Stat label="posts lus" value={db.posts.filter((p) => !p.hidden).length} />
          </View>

          <View style={{ paddingHorizontal: spacing.lg }}>
            <SectionTitle>Méthode</SectionTitle>
            {byColor.length === 0 ? (
              <Text style={styles.hint}>
                Aucune preuve classée pour l'instant. Sur un post, un commentaire ou un
                profil, touche ⚑ pour l'ajouter à tes pièces à conviction.
              </Text>
            ) : (
              <View style={styles.methodRow}>
                {byColor.map((c) => (
                  <View key={c.id} style={styles.methodItem}>
                    <View style={[styles.methodDot, { backgroundColor: c.value }]} />
                    <Text style={styles.methodCount}>{c.count}</Text>
                    <Text style={styles.methodLabel}>{c.label}</Text>
                  </View>
                ))}
              </View>
            )}

            <SectionTitle>Accès rapide</SectionTitle>
            <Button
              label="Voir mes preuves"
              variant="ghost"
              onPress={() => router.push("/evidence")}
              fullWidth
            />
          </View>
        </>
      )}
    </ScrollView>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <View style={{ alignItems: "center", flex: 1 }}>
      <Text style={styles.statValue}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </View>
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

  headerRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.md,
  },
  title: { color: colors.text, fontSize: 24, fontWeight: "800" },
  editLink: { color: colors.accent, fontSize: 13, fontWeight: "600" },

  identity: { alignItems: "center", paddingHorizontal: spacing.lg },
  name: { color: colors.text, fontSize: 18, fontWeight: "700", marginTop: spacing.md },
  handle: { color: colors.muted, fontSize: 13, marginTop: 2 },
  roleBadge: {
    marginTop: spacing.sm,
    paddingHorizontal: spacing.md,
    paddingVertical: 4,
    borderRadius: radius.pill,
    backgroundColor: "rgba(56,151,240,0.16)",
  },
  roleText: { color: colors.accent, fontSize: 11, fontWeight: "700" },
  bio: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    marginTop: spacing.md,
  },

  statsRow: {
    flexDirection: "row",
    marginTop: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  statValue: { color: colors.text, fontSize: 17, fontWeight: "700" },
  statLabel: { color: colors.muted, fontSize: 11, marginTop: 2 },

  hint: { color: colors.faint, fontSize: 12, lineHeight: 18 },
  methodRow: { flexDirection: "row", flexWrap: "wrap", gap: spacing.lg },
  methodItem: { alignItems: "center" },
  methodDot: { width: 22, height: 22, borderRadius: 11 },
  methodCount: { color: colors.text, fontSize: 15, fontWeight: "700", marginTop: 4 },
  methodLabel: { color: colors.faint, fontSize: 10 },
});
