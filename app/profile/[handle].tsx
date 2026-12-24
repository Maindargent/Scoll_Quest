import React, { useMemo } from "react";
import { FlatList, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useStore } from "../../src/data/store";
import { Avatar } from "../../src/components/Avatar";
import { Media } from "../../src/components/Media";
import { Button, EmptyState } from "../../src/components/ui";
import { EvidenceButton } from "../../src/components/EvidencePicker";
import { BackToEvidenceButton } from "../../src/components/BackToEvidenceButton";
import { colors, spacing } from "../../src/theme";
import { formatCount } from "../../src/format";

export default function ProfileScreen() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  const router = useRouter();
  const { width } = useWindowDimensions();
  const { accountByHandle, postsOf, followerCountOf, followingCountOf, actingAccountId, isFollowing, toggleFollow } = useStore();

  const account = useMemo(
    () => (handle ? accountByHandle(handle) : undefined),
    [handle, accountByHandle],
  );
  const posts = useMemo(() => (account ? postsOf(account.id) : []), [account, postsOf]);

  /* Le bouton porte le sens : déjà abonné quand l'acteur courant suit ce compte. */
  const following = account && actingAccountId ? isFollowing(actingAccountId, account.id) : false;
  const onToggleFollow = () => {
    if (!account || !actingAccountId || actingAccountId === account.id) return;
    toggleFollow(actingAccountId, account.id);
  };

  if (!account) {
    return (
      <View style={styles.container}>
        <EmptyState title="Compte introuvable" subtitle={`Aucun profil « ${handle ?? "?"} ».`} />
      </View>
    );
  }

  const cell = (width - spacing.sm * 2) / 3;

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: `@${account.handle}`,
          headerRight: () => (
            <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
              <BackToEvidenceButton compact />
              <Pressable
                onPress={() => router.push(`/studio/account/${account.id}`)}
                hitSlop={10}
              >
                <Text style={styles.editLink}>Éditer</Text>
              </Pressable>
            </View>
          ),
        }}
      />

      <FlatList
        data={posts}
        keyExtractor={(item) => item.id}
        numColumns={3}
        columnWrapperStyle={{ gap: spacing.sm, paddingHorizontal: spacing.sm }}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        ListHeaderComponent={
          <View style={styles.header}>
            <View style={styles.headerRow}>
              <Avatar source={account.avatar} label={account.displayName} size={78} ring />
              <View style={styles.stats}>
                <Stat label="publications" value={posts.length} />
                <Stat
                  label="abonnés"
                  value={followerCountOf(account.id)}
                  onPress={() => router.push(`/profile/${account.handle}/follow?tab=abonnes`)}
                />
                <Stat
                  label="abonnements"
                  value={followingCountOf(account.id)}
                  onPress={() => router.push(`/profile/${account.handle}/follow?tab=abonnements`)}
                />
              </View>
            </View>

            <Text style={styles.displayName}>
              {account.displayName}
              {account.verified ? <Text style={styles.verified}> ✓</Text> : null}
            </Text>
            <Text style={styles.handle}>@{account.handle}</Text>
            {account.bio ? <Text style={styles.bio}>{account.bio}</Text> : null}
            {account.link ? <Text style={styles.link}>{account.link}</Text> : null}
            {account.isPrivate ? (
              <Text style={styles.privateNote}>
                Compte privé : les visiteurs doivent s'abonner pour voir les publications.
              </Text>
            ) : null}

            <View style={{ flexDirection: "row", gap: spacing.sm, marginTop: spacing.md }}>
              <Button
                label={following ? "Abonné(e)" : "Suivre"}
                variant={following ? "subtle" : "primary"}
                onPress={onToggleFollow}
                disabled={actingAccountId === account.id}
                style={{ flex: 1 }}
              />
              <Button
                label="Message"
                variant="ghost"
                onPress={() => undefined}
                style={{ flex: 1 }}
              />
            </View>

            <View style={{ marginTop: spacing.sm }}>
              <EvidenceButton
                kind="account"
                refId={account.id}
                targetLabel={`@${account.handle}`}
                variant="pill"
              />
            </View>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            onPress={() => router.push(`/post/${item.id}`)}
            style={{ width: cell, height: cell, marginBottom: spacing.sm }}
          >
            <Media
              source={item.images[0] ?? ""}
              fallbackLabel={item.caption.slice(0, 20) || "post"}
              style={{ width: cell, height: cell }}
            />
          </Pressable>
        )}
        ListEmptyComponent={
          <EmptyState
            title="Aucune publication"
            subtitle="Ce compte n'a encore rien publié."
          />
        }
      />
    </View>
  );
}

function Stat({
  label,
  value,
  onPress,
}: {
  label: string;
  value: number;
  onPress?: () => void;
}) {
  if (!onPress) {
    return (
      <View style={{ alignItems: "center", flex: 1 }}>
        <Text style={styles.statValue}>{formatCount(value)}</Text>
        <Text style={styles.statLabel}>{label}</Text>
      </View>
    );
  }
  return (
    <Pressable
      onPress={onPress}
      hitSlop={6}
      accessibilityLabel={`${formatCount(value)} ${label}, voir la liste`}
      style={({ pressed }) => [
        { alignItems: "center", flex: 1, opacity: pressed ? 0.55 : 1 },
      ]}
    >
      <Text style={styles.statValue}>{formatCount(value)}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  header: { paddingHorizontal: spacing.lg, paddingTop: spacing.sm, paddingBottom: spacing.md },
  headerRow: { flexDirection: "row", alignItems: "center" },
  stats: { flexDirection: "row", flex: 1, marginLeft: spacing.lg },
  statValue: { color: colors.text, fontSize: 16, fontWeight: "700" },
  statLabel: { color: colors.muted, fontSize: 11, marginTop: 2 },
  displayName: { color: colors.text, fontSize: 15, fontWeight: "700", marginTop: spacing.md },
  verified: { color: colors.accent, fontSize: 12 },
  handle: { color: colors.muted, fontSize: 13, marginTop: 2 },
  bio: { color: colors.text, fontSize: 13, lineHeight: 19, marginTop: spacing.sm },
  link: { color: colors.accent, fontSize: 13, marginTop: spacing.xs },
  privateNote: { color: colors.faint, fontSize: 12, marginTop: spacing.sm, lineHeight: 17 },
  editLink: { color: colors.accent, fontSize: 14, fontWeight: "600" },
});
