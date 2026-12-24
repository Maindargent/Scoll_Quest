import React, { useMemo, useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useLocalSearchParams, useRouter, Stack } from "expo-router";
import { useStore } from "../../src/data/store";
import { PostCard } from "../../src/components/PostCard";
import { Avatar } from "../../src/components/Avatar";
import { Field, Button, EmptyState } from "../../src/components/ui";
import { colors, spacing } from "../../src/theme";
import { dateTime, formatCount } from "../../src/format";
import type { Comment } from "../../src/data/types";

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { postById, commentsOf, accountById, saveComment, db, actingAccountId, setActingAccountId } = useStore();

  const post = postById(id ?? "");
  const comments = useMemo(() => (post ? commentsOf(post.id) : []), [post, commentsOf]);
  const [draft, setDraft] = useState("");
  /* L'acteur courant est global (partagé avec le feed et les profils) :
     le composeur n'a plus son propre état local. */
  const effectiveAccountId = actingAccountId || db.accounts[0]?.id || "";

  const author = post ? accountById(post.accountId) : undefined;

  const roots = comments.filter((c) => !c.parentId);
  const repliesOf = (parentId: string) => comments.filter((c) => c.parentId === parentId);

  const send = () => {
    const text = draft.trim();
    if (!post || !text || !effectiveAccountId) return;
    const c: Comment = {
      id: `c_${Date.now().toString(36)}`,
      postId: post.id,
      accountId: effectiveAccountId,
      text,
      date: new Date().toISOString(),
      likes: 0,
      parentId: null,
    };
    saveComment(c);
    setDraft("");
  };

  if (!post) {
    return (
      <View style={styles.container}>
        <EmptyState title="Publication introuvable" subtitle="Elle a peut-être été supprimée." />
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <Stack.Screen options={{ title: author?.handle ? `@${author.handle}` : "Publication" }} />

      <ScrollView contentContainerStyle={{ paddingBottom: spacing.xl }}>
        <PostCard
          post={post}
          inlineComments={false}
          onPressAuthor={(accountId) => {
            const acc = accountById(accountId);
            if (acc) router.push(`/profile/${acc.handle}`);
          }}
          onPressHashtag={(tag) => router.push(`/search?q=${encodeURIComponent("#" + tag)}`)}
          onPressMention={(handle) => router.push(`/profile/${handle}`)}
        />

        <View style={styles.commentsHeader}>
          <Text style={styles.commentsCount}>
            {comments.length} commentaire{comments.length > 1 ? "s" : ""}
          </Text>
        </View>

        {roots.length === 0 ? (
          <EmptyState title="Aucun commentaire" subtitle="Sois le premier à réagir." />
        ) : (
          roots.map((c) => {
            const cAuthor = accountById(c.accountId);
            return (
              <View key={c.id} style={styles.commentBlock}>
                <View style={styles.commentRow}>
                  <Pressable
                    onPress={() => cAuthor && router.push(`/profile/${cAuthor.handle}`)}
                    disabled={!cAuthor}
                    hitSlop={6}
                  >
                    <Avatar source={cAuthor?.avatar ?? ""} label={cAuthor?.displayName ?? "?"} size={30} />
                  </Pressable>
                  <View style={{ flex: 1, marginLeft: spacing.sm }}>
                    <Text style={styles.commentText}>
                      <Text
                        style={styles.commentHandle}
                        onPress={() => cAuthor && router.push(`/profile/${cAuthor.handle}`)}
                      >
                        {cAuthor?.handle ?? "inconnu"}{" "}
                      </Text>
                      {c.text}
                    </Text>
                    <Text style={styles.commentMeta}>
                      {dateTime(c.date)} · {formatCount(c.likes)} J'aime
                    </Text>
                  </View>
                </View>

                {repliesOf(c.id).map((r) => {
                  const rAuthor = accountById(r.accountId);
                  return (
                    <View key={r.id} style={[styles.commentRow, { marginLeft: 38 }]}>
                      <Pressable
                        onPress={() => rAuthor && router.push(`/profile/${rAuthor.handle}`)}
                        disabled={!rAuthor}
                        hitSlop={6}
                      >
                        <Avatar
                          source={rAuthor?.avatar ?? ""}
                          label={rAuthor?.displayName ?? "?"}
                          size={24}
                        />
                      </Pressable>
                      <View style={{ flex: 1, marginLeft: spacing.sm }}>
                        <Text style={styles.commentText}>
                          <Text
                            style={styles.commentHandle}
                            onPress={() => rAuthor && router.push(`/profile/${rAuthor.handle}`)}
                          >
                            {rAuthor?.handle ?? "inconnu"}{" "}
                          </Text>
                          {r.text}
                        </Text>
                        <Text style={styles.commentMeta}>{dateTime(r.date)}</Text>
                      </View>
                    </View>
                  );
                })}
              </View>
            );
          })
        )}
      </ScrollView>

      {db.accounts.length > 0 ? (
        <View style={styles.composer}>
          <Pressable
            style={styles.asRow}
            onPress={() => {
              const idx = db.accounts.findIndex((a) => a.id === effectiveAccountId);
              const next = db.accounts[(idx + 1) % db.accounts.length];
              setActingAccountId(next.id);
            }}
          >
            <Text style={styles.asLabel}>
              en tant que @{accountById(effectiveAccountId)?.handle ?? "—"}
            </Text>
            <Text style={styles.asHint}>changer</Text>
          </Pressable>
          <View style={{ flexDirection: "row", alignItems: "center", gap: spacing.sm }}>
            <Field
              placeholder="Ajouter un commentaire…"
              value={draft}
              onChangeText={setDraft}
              containerStyle={{ flex: 1, marginBottom: 0 }}
              multiline
            />
            <Button label="Publier" onPress={send} disabled={!draft.trim()} />
          </View>
        </View>
      ) : null}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  commentsHeader: {
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  commentsCount: { color: colors.muted, fontSize: 12, fontWeight: "600" },
  commentBlock: { marginBottom: spacing.md },
  commentRow: {
    flexDirection: "row",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.xs,
  },
  commentText: { color: colors.text, fontSize: 13, lineHeight: 18 },
  commentHandle: { fontWeight: "700" },
  commentMeta: { color: colors.faint, fontSize: 11, marginTop: 2 },
  composer: {
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.sm,
    paddingBottom: spacing.md,
    backgroundColor: colors.surface,
  },
  asRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: spacing.xs },
  asLabel: { color: colors.muted, fontSize: 11 },
  asHint: { color: colors.accent, fontSize: 11 },
});
