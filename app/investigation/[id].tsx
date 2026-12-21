import React, { useCallback } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useStore } from "../../src/data/store";
import { PostCard } from "../../src/components/PostCard";
import { HomeLogoButton } from "../../src/components/HomeLogoButton";
import { EmptyState } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";
import type { Post } from "../../src/data/types";

/** Le feed d'une enquête : le doom scrolling, filtré sur cette enquête. */
export default function InvestigationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { investigationById, db, accountById, selectInvestigation } = useStore();

  const investigation = investigationById(id ?? "");

  const posts = React.useMemo(
    () =>
      db.posts
        .filter((p) => !p.hidden && p.investigationId === (id ?? ""))
        .sort((a, b) => b.date.localeCompare(a.date)),
    [db.posts, id],
  );

  const openProfileByAccount = useCallback(
    (accountId: string) => {
      const acc = accountById(accountId);
      if (acc) router.push(`/profile/${acc.handle}`);
    },
    [router, accountById],
  );

  if (!investigation) {
    return (
      <View style={styles.container}>
        <EmptyState title="Enquête introuvable" subtitle="Elle a peut-être été supprimée." />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          headerTitle: investigation.title || "Enquête",
          headerLeft: () => <HomeLogoButton size={24} />,
        }}
      />

      <FlatList
        data={posts}
        keyExtractor={(item: Post) => item.id}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        initialNumToRender={3}
        maxToRenderPerBatch={4}
        windowSize={7}
        removeClippedSubviews
        ListHeaderComponent={
          investigation.description ? (
            <Text style={styles.desc}>{investigation.description}</Text>
          ) : null
        }
        renderItem={({ item }) => (
          <PostCard
            post={item}
            onPressAuthor={openProfileByAccount}
            onPressHashtag={(tag) =>
              router.push(`/search?q=${encodeURIComponent("#" + tag)}`)
            }
            onPressMention={(handle) => router.push(`/profile/${handle}`)}
          />
        )}
        ListEmptyComponent={
          <EmptyState
            title="Aucune publication"
            subtitle="Cette enquête n'a pas encore de posts. Ajoute-les depuis le studio."
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  desc: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
});
