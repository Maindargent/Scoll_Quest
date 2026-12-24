import React, { useMemo, useState } from "react";
import { FlatList, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import { useLocalSearchParams, router, Stack } from "expo-router";
import { useStore } from "../../../src/data/store";
import { Avatar } from "../../../src/components/Avatar";
import { BackToEvidenceButton } from "../../../src/components/BackToEvidenceButton";
import { EvidenceButton } from "../../../src/components/EvidencePicker";
import { EmptyState } from "../../../src/components/ui";
import { colors, spacing } from "../../../src/theme";

type Tab = "abonnes" | "abonnements";

/**
 * Liste des abonnés ou des abonnements d'un compte, avec un champ de recherche
 * et, sur chaque ligne, le bouton drapeau pour garder la pièce à conviction.
 * La cible de la liste (l'« autre » de chaque ligne) dépend du compte :
 * sur « abonnés » chaque ligne montre qui SUIT ce compte, sur « abonnements »
 * chaque ligne montre le compte que CE compte suit.
 */
export default function FollowListScreen() {
  const { handle, tab } = useLocalSearchParams<{ handle: string; tab?: string }>();
  const { accountByHandle, followingOf, followersOf, db } = useStore();
  const [query, setQuery] = useState("");

  const activeTab: Tab = tab === "abonnements" ? "abonnements" : "abonnes";

  const account = useMemo(
    () => (handle ? accountByHandle(handle) : undefined),
    [handle, accountByHandle],
  );

  const list = useMemo(() => {
    if (!account) return [];
    const base = activeTab === "abonnes" ? followersOf(account.id) : followingOf(account.id);
    const q = query.trim().toLowerCase();
    const filtered = q
      ? base.filter(
          (a) =>
            a.handle.toLowerCase().includes(q) ||
            a.displayName.toLowerCase().includes(q),
        )
      : base;
    return filtered.sort((a, b) => a.handle.localeCompare(b.handle));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [account, activeTab, query, db]);

  const switchTo = (next: Tab) => {
    if (next === activeTab || !handle) return;
    router.replace({
      pathname: "/profile/[handle]/follow",
      params: { handle, tab: next },
    });
  };

  if (!account) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: "Compte introuvable" }} />
        <EmptyState title="Compte introuvable" subtitle={`Aucun profil « ${handle ?? "?"} ».`} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Stack.Screen
        options={{
          title: `@${account.handle}`,
          headerRight: () => <BackToEvidenceButton compact />,
        }}
      />

      <View style={styles.tabs}>
        <Pressable
          onPress={() => switchTo("abonnes")}
          accessibilityLabel={`${followersOf(account.id).length} abonnés`}
          style={({ pressed }) => [
            styles.tab,
            activeTab === "abonnes" ? styles.tabActive : null,
            pressed ? { opacity: 0.7 } : null,
          ]}
        >
          <Text style={[styles.tabText, activeTab === "abonnes" ? styles.tabTextActive : null]}>
            Abonnés
          </Text>
        </Pressable>
        <Pressable
          onPress={() => switchTo("abonnements")}
          accessibilityLabel={`${followingOf(account.id).length} abonnements`}
          style={({ pressed }) => [
            styles.tab,
            activeTab === "abonnements" ? styles.tabActive : null,
            pressed ? { opacity: 0.7 } : null,
          ]}
        >
          <Text style={[styles.tabText, activeTab === "abonnements" ? styles.tabTextActive : null]}>
            Abonnements
          </Text>
        </Pressable>
      </View>

      <View style={styles.searchBox}>
        <Text style={styles.searchIcon}>⌕</Text>
        <TextInput
          placeholder="Chercher un compte…"
          placeholderTextColor={colors.faint}
          value={query}
          onChangeText={setQuery}
          style={styles.searchInput}
          returnKeyType="search"
          autoCapitalize="none"
          autoCorrect={false}
        />
      </View>

      <FlatList
        data={list}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        renderItem={({ item }) => (
          <View style={styles.row}>
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/profile/[handle]",
                  params: { handle: item.handle },
                })
              }
              style={({ pressed }) => [styles.rowPressable, pressed ? { opacity: 0.7 } : null]}
            >
              <Avatar source={item.avatar} label={item.displayName} size={46} />
              <View style={styles.rowText}>
                <Text style={styles.rowName} numberOfLines={1}>
                  {item.displayName}
                  {item.verified ? <Text style={styles.verified}> ✓</Text> : null}
                </Text>
                <Text style={styles.rowHandle} numberOfLines={1}>
                  @{item.handle}
                </Text>
              </View>
            </Pressable>
            <EvidenceButton
              kind="account"
              refId={item.id}
              targetLabel={`@${item.handle}`}
              compact
            />
          </View>
        )}
        ListEmptyComponent={
          <EmptyState
            title="Personne ici"
            subtitle={
              query.trim()
                ? `Aucun résultat pour « ${query.trim()} ».`
                : activeTab === "abonnes"
                  ? "Ce compte n'a encore aucun abonné."
                  : "Ce compte ne suit encore personne."
            }
          />
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  tabs: {
    flexDirection: "row",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    paddingVertical: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  tabActive: { borderColor: colors.accent },
  tabText: { color: colors.muted, fontSize: 13, fontWeight: "600" },
  tabTextActive: { color: colors.accent },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginHorizontal: spacing.lg,
    marginBottom: spacing.md,
    paddingHorizontal: spacing.md,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  searchIcon: { color: colors.muted, fontSize: 15 },
  searchInput: { color: colors.text, fontSize: 13, flex: 1, paddingVertical: 0 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  rowPressable: { flexDirection: "row", alignItems: "center", gap: spacing.md, flex: 1 },
  rowText: { flex: 1 },
  rowName: { color: colors.text, fontSize: 14, fontWeight: "600" },
  verified: { color: colors.accent, fontSize: 12 },
  rowHandle: { color: colors.muted, fontSize: 12, marginTop: 2 },
});
