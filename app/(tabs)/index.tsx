import React, { useCallback } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStore } from "../../src/data/store";
import { PostCard } from "../../src/components/PostCard";
import { EmptyState } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";
import type { Post } from "../../src/data/types";

export default function FeedScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { feed, ready, accountById } = useStore();

  const openProfileByAccount = useCallback(
    (accountId: string) => {
      const acc = accountById(accountId);
      if (acc) router.push(`/profile/${acc.handle}`);
    },
    [router, accountById],
  );

  const renderItem = useCallback(
    ({ item }: { item: Post }) => (
      <PostCard
        post={item}
        onPressAuthor={openProfileByAccount}
        onPressComment={(id) => router.push(`/post/${id}`)}
        onPressHashtag={(tag) => router.push(`/search?q=${encodeURIComponent("#" + tag)}`)}
        onPressMention={(handle) => router.push(`/profile/${handle}`)}
      />
    ),
    [openProfileByAccount, router],
  );

  if (!ready) {
    return (
      <View style={styles.center}>
        <Text style={styles.loading}>Chargement…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
        <Text style={styles.brand}>Enquête</Text>
      </View>

      <FlatList
        data={feed}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        initialNumToRender={3}
        maxToRenderPerBatch={4}
        windowSize={7}
        removeClippedSubviews
        ListEmptyComponent={
          <EmptyState
            title="Aucune publication"
            subtitle="Passe par l'onglet Studio pour écrire ton premier post."
          />
        }
      />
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
  topBar: {
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  brand: { color: colors.text, fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },
});
