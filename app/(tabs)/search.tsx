import React, { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStore } from "../../src/data/store";
import { Avatar } from "../../src/components/Avatar";
import { Media } from "../../src/components/Media";
import { Field, EmptyState, SectionTitle } from "../../src/components/ui";
import { HomeLogoButton } from "../../src/components/HomeLogoButton";
import { BackToEvidenceButton } from "../../src/components/BackToEvidenceButton";
import { colors, spacing } from "../../src/theme";
import { stripPunctuation } from "../../src/format";

export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ q?: string }>();
  const { db, accountById } = useStore();
  const [query, setQuery] = useState(params.q ?? "");

  const needle = stripPunctuation(query.trim());

  const accounts = useMemo(() => {
    if (!needle) return db.accounts;
    return db.accounts.filter((a) =>
      stripPunctuation(`${a.handle} ${a.displayName} ${a.bio}`).includes(needle),
    );
  }, [db.accounts, needle]);

  const posts = useMemo(() => {
    if (!needle) return [];
    return db.posts
      .filter((p) => !p.hidden)
      .filter((p) => {
        const author = accountById(p.accountId);
        const haystack = stripPunctuation(
          `${p.caption} ${p.location} ${author?.handle ?? ""}`,
        );
        return haystack.includes(needle);
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [db.posts, needle, accountById]);

  return (
    <View style={[styles.container, { paddingTop: insets.top + spacing.sm }]}>
      <View style={styles.topBar}>
        <HomeLogoButton />
        <Text style={styles.topBarTitle}>Recherche</Text>
        <View style={{ flex: 1 }} />
        <BackToEvidenceButton compact />
      </View>
      <View style={styles.searchBar}>
        <Field
          placeholder="Rechercher un compte, un mot, un lieu…"
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
          autoCorrect={false}
          containerStyle={{ marginBottom: 0 }}
          returnKeyType="search"
        />
      </View>

      <FlatList
        data={accounts}
        keyExtractor={(item) => item.id}
        ListHeaderComponent={<SectionTitle>Comptes</SectionTitle>}
        renderItem={({ item }) => (
          <Pressable
            style={styles.row}
            onPress={() => router.push(`/profile/${item.handle}`)}
          >
            <Avatar source={item.avatar} label={item.displayName} size={44} />
            <View style={{ marginLeft: spacing.md, flex: 1 }}>
              <Text style={styles.handle}>{item.handle}</Text>
              <Text style={styles.name} numberOfLines={1}>
                {item.displayName}
              </Text>
            </View>
            {item.isPrivate ? <Text style={styles.privateTag}>privé</Text> : null}
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState
            title="Aucun compte"
            subtitle="Essaie un autre mot-clé."
          />
        }
        ListFooterComponent={
          posts.length > 0 ? (
            <View style={{ paddingBottom: spacing.xl }}>
              <SectionTitle>Publications</SectionTitle>
              {posts.map((post) => (
                <Pressable
                  key={post.id}
                  onPress={() => router.push(`/post/${post.id}`)}
                  style={{ paddingHorizontal: spacing.lg, marginBottom: spacing.sm }}
                >
                  <Text style={styles.postCaption} numberOfLines={2}>
                    {post.caption || "(sans légende)"}
                  </Text>
                  <Text style={styles.postMeta}>
                    {accountById(post.accountId)?.handle ?? "inconnu"}
                  </Text>
                </Pressable>
              ))}
            </View>
          ) : null
        }
        contentContainerStyle={{ paddingBottom: spacing.xl }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    gap: spacing.sm,
  },
  topBarTitle: { color: colors.text, fontSize: 20, fontWeight: "800" },
  searchBar: { paddingHorizontal: spacing.lg, paddingBottom: spacing.sm },
  row: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
  handle: { color: colors.text, fontSize: 14, fontWeight: "700" },
  name: { color: colors.muted, fontSize: 12, marginTop: 1 },
  privateTag: { color: colors.faint, fontSize: 11 },
  postCaption: { color: colors.text, fontSize: 13, lineHeight: 18 },
  postMeta: { color: colors.muted, fontSize: 11, marginTop: 2 },
});
