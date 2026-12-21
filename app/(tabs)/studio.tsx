import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import * as Clipboard from "expo-clipboard";
import { useStore, serializeDatabase, parseDatabase } from "../../src/data/store";
import { blankPost, blankAccount, blankInvestigation } from "../../src/data/store";
import { Avatar } from "../../src/components/Avatar";
import { HomeLogoButton } from "../../src/components/HomeLogoButton";
import { Media } from "../../src/components/Media";
import { Button, Field, SectionTitle, EmptyState, Badge } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme";
import { shortDate, timeAgo } from "../../src/format";

type Tab = "posts" | "comptes" | "enquetes" | "donnees";

export default function StudioScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const store = useStore();
  const {
    db,
    accountById,
    savePost,
    saveAccount,
    saveInvestigation,
    deleteInvestigation,
    currentInvestigation,
    clearAll,
    resetToSeed,
    replaceDatabase,
  } = store;
  const [tab, setTab] = useState<Tab>("posts");
  const [importText, setImportText] = useState("");
  const [banner, setBanner] = useState<string | null>(null);
  const [newTitle, setNewTitle] = useState("");

  const posts = useMemo(
    () => [...db.posts].sort((a, b) => b.date.localeCompare(a.date)),
    [db.posts],
  );

  const investigations = useMemo(
    () => [...db.investigations].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.investigations],
  );

  const notify = (msg: string) => {
    setBanner(msg);
    if (Platform.OS !== "web") Alert.alert(msg);
  };

  const createPost = () => {
    const author = db.accounts[0];
    if (!author) {
      notify("Crée d'abord un compte dans l'onglet Comptes.");
      setTab("comptes");
      return;
    }
    const post = blankPost(author.id, currentInvestigation?.id ?? "");
    savePost(post);
    router.push(`/studio/post/${post.id}`);
  };

  const createAccount = () => {
    const account = blankAccount();
    saveAccount(account);
    router.push(`/studio/account/${account.id}`);
  };

  const createInvestigation = () => {
    const inv = blankInvestigation();
    inv.title = newTitle.trim() || "Nouvelle enquête";
    saveInvestigation(inv);
    setNewTitle("");
    router.push(`/studio/investigation/${inv.id}`);
  };

  const exportJson = async () => {
    const json = serializeDatabase(db);
    try {
      await Clipboard.setStringAsync(json);
      notify("JSON copié dans le presse-papiers.");
    } catch {
      setImportText(json);
      notify("Copie impossible : le JSON est affiché dans le champ ci-dessous.");
    }
  };

  const doImport = () => {
    try {
      replaceDatabase(parseDatabase(importText));
      setImportText("");
      notify("Base remplacée.");
    } catch (e) {
      notify("JSON invalide : " + (e instanceof Error ? e.message : "erreur"));
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.header}>
        <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
          <HomeLogoButton size={24} />
          <Text style={styles.title}>Studio</Text>
        </View>
        <Text style={styles.subtitle}>Mode édition, invisible pour le joueur</Text>
      </View>

      <View style={styles.tabs}>
        {(["posts", "enquetes", "comptes", "donnees"] as Tab[]).map((t) => (
          <Pressable
            key={t}
            onPress={() => setTab(t)}
            style={[styles.tab, tab === t && styles.tabActive]}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>
              {t === "posts"
                ? "Posts"
                : t === "enquetes"
                  ? "Enquêtes"
                  : t === "comptes"
                    ? "Comptes"
                    : "Données"}
            </Text>
          </Pressable>
        ))}
      </View>

      {banner ? (
        <Pressable onPress={() => setBanner(null)} style={styles.banner}>
          <Text style={styles.bannerText}>{banner}</Text>
        </Pressable>
      ) : null}

      {tab === "posts" ? (
        <FlatList
          data={posts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: spacing.xl }}
          ListHeaderComponent={
            <View style={{ paddingHorizontal: spacing.lg }}>
              <Button label="+ Nouveau post" onPress={createPost} fullWidth />
            </View>
          }
          renderItem={({ item }) => {
            const author = accountById(item.accountId);
            return (
              <Pressable
                style={styles.row}
                onPress={() => router.push(`/studio/post/${item.id}`)}
              >
                <Media
                  source={item.images[0] ?? ""}
                  fallbackLabel=""
                  style={{ width: 54, height: 54, borderRadius: radius.sm }}
                />
                <View style={{ flex: 1, marginLeft: spacing.md }}>
                  <Text style={styles.rowTitle} numberOfLines={1}>
                    {item.caption || "(sans légende)"}
                  </Text>
                  <Text style={styles.rowMeta}>
                    @{author?.handle ?? "inconnu"} · {shortDate(item.date)} ·{" "}
                    {item.images.length} image{item.images.length > 1 ? "s" : ""}
                  </Text>
                  {item.hidden ? <Badge text="masqué du feed" tone="danger" /> : null}
                </View>
                <Text style={styles.chevron}>›</Text>
              </Pressable>
            );
          }}
          ListEmptyComponent={
            <EmptyState
              title="Aucun post"
              subtitle="Crée ton premier post, il apparaîtra dans le feed du joueur."
            />
          }
        />
      ) : null}

      {tab === "enquetes" ? (
        <FlatList
          data={investigations}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: spacing.xl }}
          ListHeaderComponent={
            <View style={{ paddingHorizontal: spacing.lg }}>
              <Field
                placeholder="Titre de la nouvelle enquête…"
                value={newTitle}
                onChangeText={setNewTitle}
                containerStyle={{ marginBottom: spacing.sm }}
              />
              <Button label="+ Créer une enquête" onPress={createInvestigation} fullWidth />
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.row}
              onPress={() => router.push(`/studio/investigation/${item.id}`)}
            >
              <Media
                source={item.cover}
                fallbackLabel={item.title}
                style={{ width: 54, height: 54, borderRadius: radius.sm }}
              />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={styles.rowTitle} numberOfLines={1}>
                  {item.title || "(sans titre)"}
                </Text>
                <Text style={styles.rowMeta} numberOfLines={1}>
                  {db.posts.filter((p) => p.investigationId === item.id).length}{" "}
                  publication
                  {db.posts.filter((p) => p.investigationId === item.id).length > 1
                    ? "s"
                    : ""}{" "}
                  ·{" "}
                  {db.evidences.filter((e) => e.investigationId === item.id).length} preuve
                  {db.evidences.filter((e) => e.investigationId === item.id).length > 1
                    ? "s"
                    : ""}
                </Text>
                {item.completed ? <Badge text="résolue" tone="muted" /> : null}
              </View>
              <Pressable
                onPress={() => deleteInvestigation(item.id)}
                hitSlop={10}
                style={{ paddingLeft: spacing.sm }}
              >
                <Text style={styles.deleteX}>✕</Text>
              </Pressable>
            </Pressable>
          )}
          ListEmptyComponent={
            <EmptyState
              title="Aucune enquête"
              subtitle="Crée une enquête, puis rattache-lui des posts."
            />
          }
        />
      ) : null}

      {tab === "comptes" ? (
        <FlatList
          data={db.accounts}
          keyExtractor={(item) => item.id}
          contentContainerStyle={{ paddingBottom: spacing.xl }}
          ListHeaderComponent={
            <View style={{ paddingHorizontal: spacing.lg }}>
              <Button label="+ Nouveau compte" onPress={createAccount} fullWidth />
            </View>
          }
          renderItem={({ item }) => (
            <Pressable
              style={styles.row}
              onPress={() => router.push(`/studio/account/${item.id}`)}
            >
              <Avatar source={item.avatar} label={item.displayName} size={44} />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={styles.rowTitle}>@{item.handle || "(sans pseudo)"}</Text>
                <Text style={styles.rowMeta} numberOfLines={1}>
                  {item.displayName || "sans nom"} · {item.followers} abonnés
                </Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          )}
          ListEmptyComponent={
            <EmptyState title="Aucun compte" subtitle="Un compte est nécessaire pour publier." />
          }
        />
      ) : null}

      {tab === "donnees" ? (
        <FlatList
          data={[] as string[]}
          keyExtractor={(_, i) => String(i)}
          renderItem={() => null}
          contentContainerStyle={{ paddingHorizontal: spacing.lg, paddingBottom: spacing.xl }}
          ListHeaderComponent={
            <View>
              <Text style={styles.helpText}>
                Ces données vivent sur le téléphone. Exporte le JSON pour l'archiver, et
                colle-le ici pour restaurer ou importer une base rédigée ailleurs.
              </Text>

              <SectionTitle>Export</SectionTitle>
              <Button label="Copier tout le JSON" onPress={exportJson} fullWidth />
              <Text style={styles.statLine}>
                {db.accounts.length} comptes · {db.posts.length} posts ·{" "}
                {db.comments.length} commentaires
              </Text>

              <SectionTitle>Import</SectionTitle>
              <Field
                placeholder='Colle ici un JSON { "accounts": [...], "posts": [...], ... }'
                value={importText}
                onChangeText={setImportText}
                multiline
                style={{ minHeight: 140 }}
              />
              <Button label="Remplacer la base" onPress={doImport} fullWidth />

              <SectionTitle>Réinitialiser</SectionTitle>
              <Button
                label="Remettre les données de démonstration"
                variant="ghost"
                onPress={() => {
                  resetToSeed();
                  notify("Jeu de démonstration restauré.");
                }}
                fullWidth
              />
              <View style={{ height: spacing.sm }} />
              <Button
                label="Vider la base"
                variant="danger"
                onPress={() => {
                  clearAll();
                  notify("Base vidée.");
                }}
                fullWidth
              />
            </View>
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.lg, paddingBottom: spacing.md },
  title: { color: colors.text, fontSize: 24, fontWeight: "800" },
  subtitle: { color: colors.muted, fontSize: 12, marginTop: 2 },

  tabs: {
    flexDirection: "row",
    paddingHorizontal: spacing.lg,
    gap: spacing.sm,
    marginBottom: spacing.md,
  },
  tab: {
    paddingVertical: 7,
    paddingHorizontal: spacing.md,
    borderRadius: radius.pill,
    backgroundColor: colors.surfaceAlt,
  },
  tabActive: { backgroundColor: colors.accent },
  tabText: { color: colors.muted, fontSize: 13, fontWeight: "600" },
  tabTextActive: { color: "#ffffff" },

  banner: {
    marginHorizontal: spacing.lg,
    marginBottom: spacing.sm,
    padding: spacing.sm,
    backgroundColor: "rgba(56,151,240,0.15)",
    borderRadius: radius.md,
  },
  bannerText: { color: colors.text, fontSize: 12 },

  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  rowTitle: { color: colors.text, fontSize: 14, fontWeight: "600" },
  rowMeta: { color: colors.muted, fontSize: 11, marginTop: 3 },
  chevron: { color: colors.faint, fontSize: 20, paddingLeft: spacing.sm },

  helpText: { color: colors.muted, fontSize: 13, lineHeight: 19 },
  statLine: { color: colors.faint, fontSize: 12, marginTop: spacing.sm },
  deleteX: { color: colors.danger, fontSize: 14 },
});
