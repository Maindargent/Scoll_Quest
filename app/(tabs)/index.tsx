import React, { useMemo } from "react";
import { FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useStore } from "../../src/data/store";
import { Media } from "../../src/components/Media";
import { HomeLogoButton } from "../../src/components/HomeLogoButton";
import { Badge, EmptyState, SectionTitle } from "../../src/components/ui";
import { colors, radius, spacing } from "../../src/theme";
import { timeAgo } from "../../src/format";
import type { Investigation } from "../../src/data/types";

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { ready, db, currentInvestigation, selectInvestigation } = useStore();

  const investigations = useMemo(
    () =>
      [...db.investigations].sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    [db.investigations],
  );

  const postCount = (id: string) => db.posts.filter((p) => p.investigationId === id).length;
  const evidenceCount = (id: string) =>
    db.evidences.filter((e) => e.investigationId === id).length;
  const plural = (n: number, one: string, many: string) => `${n} ${n > 1 ? many : one}`;

  const openInvestigation = (inv: Investigation) => {
    selectInvestigation(inv.id);
    router.push(`/investigation/${inv.id}`);
  };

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
        <HomeLogoButton size={26} />
        <Text style={[styles.brand, { marginLeft: spacing.sm }]}>Enquêtes</Text>
      </View>

      <FlatList
        data={investigations}
        keyExtractor={(item) => item.id}
        contentContainerStyle={{ paddingBottom: spacing.xl }}
        ListHeaderComponent={
          <View>
            {currentInvestigation ? (
              <View style={{ paddingHorizontal: spacing.lg }}>
                <SectionTitle>Enquête en cours</SectionTitle>
                <Pressable
                  style={styles.currentCard}
                  onPress={() => openInvestigation(currentInvestigation)}
                >
                  <Media
                    source={currentInvestigation.cover}
                    fallbackLabel={currentInvestigation.title}
                    style={styles.currentThumb}
                  />
                  <View style={{ flex: 1, marginLeft: spacing.md }}>
                    <Text style={styles.currentTitle} numberOfLines={1}>
                      {currentInvestigation.title || "Enquête sans titre"}
                    </Text>
                    <Text style={styles.currentDesc} numberOfLines={2}>
                      {currentInvestigation.description || "Pas de description."}
                    </Text>
                    <View style={styles.metaRow}>
                      <Badge
                        text={plural(postCount(currentInvestigation.id), "post", "posts")}
                        tone="muted"
                      />
                      <Badge
                        text={plural(evidenceCount(currentInvestigation.id), "preuve", "preuves")}
                        tone="accent"
                      />
                    </View>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
                <Pressable
                  onPress={() => selectInvestigation(null)}
                  style={styles.leaveLink}
                >
                  <Text style={styles.leaveText}>Quitter cette enquête</Text>
                </Pressable>
              </View>
            ) : null}

            <View style={{ paddingHorizontal: spacing.lg, paddingTop: spacing.md }}>
              <SectionTitle>Toutes les enquêtes</SectionTitle>
            </View>
          </View>
        }
        renderItem={({ item }) => {
          const isCurrent = currentInvestigation?.id === item.id;
          return (
            <Pressable style={styles.caseRow} onPress={() => openInvestigation(item)}>
              <Media
                source={item.cover}
                fallbackLabel={item.title}
                style={styles.caseThumb}
              />
              <View style={{ flex: 1, marginLeft: spacing.md }}>
                <Text style={styles.caseRowTitle} numberOfLines={1}>
                  {item.title || "Enquête sans titre"}
                </Text>
                <Text style={styles.caseRowDesc} numberOfLines={2}>
                  {item.description || "Pas de description."}
                </Text>
                <View style={styles.metaRow}>
                  <Badge text={plural(postCount(item.id), "post", "posts")} tone="muted" />
                  <Badge
                    text={plural(evidenceCount(item.id), "preuve", "preuves")}
                    tone="accent"
                  />
                  {isCurrent ? <Badge text="en cours" tone="accent" /> : null}
                  {item.completed ? <Badge text="résolue" tone="muted" /> : null}
                </View>
                <Text style={styles.caseRowDate}>ouverte {timeAgo(item.createdAt)}</Text>
              </View>
              <Text style={styles.chevron}>›</Text>
            </Pressable>
          );
        }}
        ListEmptyComponent={
          <EmptyState
            title="Aucune enquête"
            subtitle="Crée ta première enquête depuis le studio."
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
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingBottom: spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  brand: { color: colors.text, fontSize: 24, fontWeight: "800", letterSpacing: -0.5 },

  currentCard: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
    padding: spacing.md,
  },
  currentThumb: { width: 76, height: 76, borderRadius: radius.md },
  currentTitle: { color: colors.text, fontSize: 16, fontWeight: "700" },
  currentDesc: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 2 },
  leaveLink: { alignSelf: "flex-end", paddingVertical: spacing.xs },
  leaveText: { color: colors.faint, fontSize: 11 },

  caseRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.border,
  },
  caseThumb: { width: 68, height: 68, borderRadius: radius.md },
  caseRowTitle: { color: colors.text, fontSize: 15, fontWeight: "700" },
  caseRowDesc: { color: colors.muted, fontSize: 12, lineHeight: 17, marginTop: 2 },
  metaRow: { flexDirection: "row", gap: 6, marginTop: 6, flexWrap: "wrap" },
  caseRowDate: { color: colors.faint, fontSize: 10, marginTop: 5 },
  chevron: { color: colors.faint, fontSize: 20, paddingLeft: spacing.sm },
});
