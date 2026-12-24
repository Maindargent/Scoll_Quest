import React, { useCallback } from "react";
import { FlatList, StyleSheet, Text, View } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStore } from "../../../src/data/store";
import { PostCard } from "../../../src/components/PostCard";
import { HomeLogoButton } from "../../../src/components/HomeLogoButton";
import { BackToEvidenceButton } from "../../../src/components/BackToEvidenceButton";
import { EmptyState } from "../../../src/components/ui";
import { colors, spacing } from "../../../src/theme";
import type { Post } from "../../../src/data/types";

/**
 * Le feed d'une enquête : le doom scrolling, filtré sur cette enquête.
 * Rangé dans le groupe (tabs) avec `href: null` pour que la barre d'onglets
 * reste visible pendant la lecture.
 */
export default function InvestigationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { investigationById, db, accountById } = useStore();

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
      <View style={[styles.topBar, { paddingTop: insets.top + 6 }]}>
        <HomeLogoButton />
        <Text style={styles.title} numberOfLines={1}>
          {investigation.title || "Enquête"}
        </Text>
        <BackToEvidenceButton compact />
      </View>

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
  topBar: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  title: { color: colors.text, fontSize: 16, fontWeight: "700", flex: 1 },
  desc: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
  },
});
