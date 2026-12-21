import React, { useMemo, useState } from "react";
import {
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
  useWindowDimensions,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";
import { colors, spacing } from "../theme";
import type { Comment, Post } from "../data/types";
import { useStore } from "../data/store";
import { Avatar } from "./Avatar";
import { Media } from "./Media";
import { formatCount, timeAgo, tokenizeCaption, dateTime } from "../format";

type Props = {
  post: Post;
  onPressAuthor?: (accountId: string) => void;
  onPressComment?: (postId: string) => void;
  onPressHashtag?: (tag: string) => void;
  onPressMention?: (handle: string) => void;
};

/** Un post du feed, mis en page à la manière d'Instagram. */
export function PostCard({
  post,
  onPressAuthor,
  onPressComment,
  onPressHashtag,
  onPressMention,
}: Props) {
  const { accountById, commentsOf } = useStore();
  const { width } = useWindowDimensions();
  const [liked, setLiked] = useState(false);
  const [index, setIndex] = useState(0);
  const [expanded, setExpanded] = useState(false);

  const author = accountById(post.accountId);
  const comments = commentsOf(post.id);
  const images = post.images.length > 0 ? post.images : [""];

  const segments = useMemo(() => tokenizeCaption(post.caption), [post.caption]);
  const longCaption = post.caption.length > 140;
  const shownCaption = expanded || !longCaption ? post.caption : post.caption.slice(0, 140) + "…";

  const onScroll = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const next = Math.round(e.nativeEvent.contentOffset.x / width);
    if (next !== index) setIndex(next);
  };

  return (
    <View style={styles.card}>
      {/* En-tête */}
      <Pressable
        style={styles.header}
        onPress={() => author && onPressAuthor?.(author.id)}
        disabled={!author}
      >
        <Avatar source={author?.avatar ?? ""} label={author?.displayName ?? "?"} size={34} ring />
        <View style={{ flex: 1, marginLeft: spacing.sm }}>
          <View style={{ flexDirection: "row", alignItems: "center" }}>
            <Text style={styles.handle} numberOfLines={1}>
              {author?.handle ?? "inconnu"}
            </Text>
            {author?.verified ? <Text style={styles.verified}> ✓</Text> : null}
          </View>
          {post.location ? (
            <Text style={styles.location} numberOfLines={1}>
              {post.location}
            </Text>
          ) : null}
        </View>
        <Text style={styles.more}>⋯</Text>
      </Pressable>

      {/* Carrousel d'images */}
      <FlatList
        data={images}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        keyExtractor={(item, i) => `${post.id}-${i}`}
        onMomentumScrollEnd={onScroll}
        renderItem={({ item }) => (
          <Media
            source={item}
            fallbackLabel={post.caption.slice(0, 40) || "post"}
            style={{ width, height: width }}
          />
        )}
      />

      {images.length > 1 ? (
        <View style={styles.dotsRow}>
          {images.map((_, i) => (
            <View key={i} style={[styles.dot, i === index && styles.dotActive]} />
          ))}
        </View>
      ) : null}

      {/* Actions */}
      <View style={styles.actions}>
        <Pressable onPress={() => setLiked((v) => !v)} hitSlop={8} accessibilityLabel="J'aime">
          <Text style={[styles.actionIcon, liked && { color: colors.like }]}>
            {liked ? "♥" : "♡"}
          </Text>
        </Pressable>
        <Pressable onPress={() => onPressComment?.(post.id)} hitSlop={8} accessibilityLabel="Commenter">
          <Text style={styles.actionIconFar}>💬</Text>
        </Pressable>
        <View style={{ flex: 1 }} />
        <Text style={styles.dateAside}>{timeAgo(post.date)}</Text>
      </View>

      <View style={styles.body}>
        <Text style={styles.likes}>
          {formatCount(post.likes + (liked ? 1 : 0))} J'aime
        </Text>

        <Text style={styles.caption}>
          <Text style={styles.captionHandle} onPress={() => author && onPressAuthor?.(author.id)}>
            {author?.handle ?? "inconnu"}
          </Text>{" "}
          {expanded || !longCaption
            ? segments.length > 0 && (
                <Text>
                  {segments.map((seg, i) => {
                    if (seg.type === "text") return <Text key={i}>{seg.value}</Text>;
                    const isMention = seg.type === "mention";
                    return (
                      <Text
                        key={i}
                        style={styles.link}
                        onPress={() =>
                          isMention
                            ? onPressMention?.(seg.value.slice(1))
                            : seg.type === "hashtag"
                              ? onPressHashtag?.(seg.value.slice(1))
                              : undefined
                        }
                      >
                        {seg.value}
                      </Text>
                    );
                  })}
                </Text>
              )
            : shownCaption}
        </Text>

        {longCaption ? (
          <Pressable onPress={() => setExpanded((v) => !v)}>
            <Text style={styles.moreText}>{expanded ? "réduire" : "plus"}</Text>
          </Pressable>
        ) : null}

        {comments.length > 0 ? (
          <Pressable onPress={() => onPressComment?.(post.id)}>
            <Text style={styles.viewComments}>
              Voir les {comments.length} commentaire{comments.length > 1 ? "s" : ""}
            </Text>
          </Pressable>
        ) : null}

        <Text style={styles.date}>{dateTime(post.date)}</Text>
      </View>
    </View>
  );
}

/** Aperçu compact des commentaires, affiché sous un post dans le fil. */
export function CommentPreview({ comments }: { comments: Comment[] }) {
  const { accountById } = useStore();
  if (comments.length === 0) return null;
  const first = comments[0];
  const author = accountById(first.accountId);
  return (
    <Text style={styles.preview} numberOfLines={2}>
      <Text style={styles.captionHandle}>{author?.handle ?? "inconnu"}</Text> {first.text}
    </Text>
  );
}

const styles = StyleSheet.create({
  card: {
    marginBottom: spacing.lg,
    backgroundColor: colors.bg,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
  handle: { color: colors.text, fontSize: 13, fontWeight: "700" },
  verified: { color: colors.accent, fontSize: 12 },
  location: { color: colors.muted, fontSize: 11, marginTop: 1 },
  more: { color: colors.muted, fontSize: 18, paddingHorizontal: 6 },

  dotsRow: {
    flexDirection: "row",
    justifyContent: "center",
    paddingVertical: 6,
    gap: 4,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 3,
    backgroundColor: colors.faint,
  },
  dotActive: { backgroundColor: colors.accent },

  actions: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: spacing.md,
    paddingTop: spacing.sm,
    gap: spacing.md,
  },
  actionIcon: { fontSize: 22, color: colors.text },
  actionIconFar: { fontSize: 18 },
  dateAside: { fontSize: 11, color: colors.faint },

  body: { paddingHorizontal: spacing.md, paddingTop: spacing.xs },
  likes: { color: colors.text, fontSize: 13, fontWeight: "700", marginBottom: 4 },
  caption: { color: colors.text, fontSize: 13, lineHeight: 19 },
  captionHandle: { fontWeight: "700" },
  link: { color: colors.accent, fontWeight: "600" },
  moreText: { color: colors.faint, fontSize: 12, marginTop: 2 },
  viewComments: { color: colors.muted, fontSize: 13, marginTop: 6 },
  date: { color: colors.faint, fontSize: 11, marginTop: 6, marginBottom: spacing.sm },
  preview: { color: colors.text, fontSize: 13, lineHeight: 19 },
});
