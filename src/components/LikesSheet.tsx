import React from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useRouter } from "expo-router";
import { useStore } from "../data/store";
import { Avatar } from "./Avatar";
import { colors, radius, spacing } from "../theme";
import { formatCount, effectiveLikes, likedByIds } from "../format";
import type { Post } from "../data/types";

type Props = {
  post: Post | null;
  onClose: () => void;
};

/**
 * Feuille des « J'aime » : la liste des comptes qui ont aimé un post.
 * Chaque ligne ouvre le profil du compte. Le compteur de départ du post
 * (seed / studio) reste visible en note quand il dépasse la liste connue.
 */
export function LikesSheet({ post, onClose }: Props) {
  const router = useRouter();
  const { accountById } = useStore();

  if (!post) return null;

  const likers = likedByIds(post)
    .map((id) => accountById(id))
    .filter((a): a is NonNullable<typeof a> => !!a);
  const total = effectiveLikes(post);
  const otherLikes = Math.max(0, total - likers.length);

  const openProfile = (handle: string) => {
    onClose();
    router.push(`/profile/${handle}`);
  };

  return (
    <Modal visible transparent animationType="fade" onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <Pressable style={styles.backdropTap} onPress={onClose} />
        <View style={styles.sheet}>
          <View style={styles.sheetHeader}>
            <Pressable
              onPress={onClose}
              hitSlop={14}
              accessibilityLabel="Fermer"
              style={styles.closeBtn}
            >
              <Text style={styles.closeText}>✕</Text>
            </Pressable>
            <View style={styles.handle} />
            <View style={{ width: 32 }} />
          </View>

          <Text style={styles.title}>J'aime</Text>
          <Text style={styles.subtitle}>
            {formatCount(total)} j'aime
            {likers.length > 0 ? ` · ${likers.length} compte${likers.length > 1 ? "s" : ""} affiché${likers.length > 1 ? "s" : ""}` : ""}
          </Text>

          <ScrollView contentContainerStyle={{ paddingBottom: spacing.md }}>
            {likers.length === 0 ? (
              <Text style={styles.empty}>
                Personne n'a encore aimé cette publication.
              </Text>
            ) : (
              likers.map((a) => (
                <Pressable
                  key={a.id}
                  onPress={() => openProfile(a.handle)}
                  accessibilityRole="button"
                  accessibilityLabel={`Voir le profil de @${a.handle}`}
                  style={({ pressed }) => [styles.row, pressed ? { opacity: 0.6 } : null]}
                >
                  <Avatar source={a.avatar} label={a.displayName} size={40} />
                  <View style={styles.rowText}>
                    <Text style={styles.rowName} numberOfLines={1}>
                      {a.displayName}
                      {a.verified ? <Text style={styles.verified}> ✓</Text> : null}
                    </Text>
                    <Text style={styles.rowHandle} numberOfLines={1}>
                      @{a.handle}
                    </Text>
                  </View>
                  <Text style={styles.chevron}>›</Text>
                </Pressable>
              ))
            )}

            {otherLikes > 0 ? (
              <Text style={styles.footnote}>
                et {formatCount(otherLikes)} autre{otherLikes > 1 ? "s" : ""} personne
                {otherLikes > 1 ? "s" : ""} qui n'ont pas de compte dans l'histoire.
              </Text>
            ) : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "flex-end" },
  backdropTap: { flex: 1 },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    padding: spacing.lg,
    maxHeight: "75%",
  },
  sheetHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: spacing.md,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: colors.surfaceAlt,
  },
  closeText: { color: colors.text, fontSize: 15, lineHeight: 18, fontWeight: "600" },
  handle: { width: 40, height: 4, borderRadius: 2, backgroundColor: colors.border },
  title: { color: colors.text, fontSize: 18, fontWeight: "700" },
  subtitle: { color: colors.muted, fontSize: 12, marginTop: 4, marginBottom: spacing.md },
  empty: { color: colors.muted, fontSize: 13, paddingVertical: spacing.md },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    paddingVertical: spacing.sm,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  rowText: { flex: 1 },
  rowName: { color: colors.text, fontSize: 14, fontWeight: "600" },
  verified: { color: colors.accent, fontSize: 12 },
  rowHandle: { color: colors.muted, fontSize: 12, marginTop: 2 },
  chevron: { color: colors.faint, fontSize: 20 },
  footnote: { color: colors.faint, fontSize: 11, marginTop: spacing.md, lineHeight: 16 },
});
