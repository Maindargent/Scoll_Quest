import React, { useMemo, useState } from "react";
import { Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { useRouter } from "expo-router";
import { colors, spacing } from "../theme";
import type { Comment, Post } from "../data/types";
import { useStore } from "../data/store";
import { Avatar } from "./Avatar";
import { Carousel } from "./Carousel";
import { EvidenceButton } from "./EvidencePicker";
import { LikesSheet } from "./LikesSheet";
import { Field, Button } from "./ui";
import { formatCount, timeAgo, tokenizeCaption, dateTime, effectiveLikes } from "../format";

type Props = {
  post: Post;
  onPressAuthor?: (accountId: string) => void;
  /** Appelé si l'écran parent veut réagir à l'ouverture (optionnel) */
  onPressComment?: (postId: string) => void;
  onPressHashtag?: (tag: string) => void;
  onPressMention?: (handle: string) => void;
  /** true (défaut) : les commentaires se déroulent dans la carte.
   *  false : la carte délègue l'affichage à l'écran qui la contient
   *  (écran de détail, qui liste déjà les commentaires en dessous). */
  inlineComments?: boolean;
};

/** Un post du feed, mis en page à la manière d'Instagram. */
export function PostCard({
  post,
  onPressAuthor,
  onPressComment,
  onPressHashtag,
  onPressMention,
  inlineComments = true,
}: Props) {
  const {
    accountById,
    commentsOf,
    db,
    saveComment,
    actingAccountId,
    setActingAccountId,
    hasLiked,
    toggleLike,
  } = useStore();
  const { width, height } = useWindowDimensions();
  const router = useRouter();

  /* Ouvre le profil d'un compte : l'écran parent peut fournir son propre
     comportement, sinon on navigue directement vers le profil. Tout profil
     affiché dans le fil doit être cliquable, même sans callback. */
  const openProfile = (accountId: string) => {
    if (onPressAuthor) {
      onPressAuthor(accountId);
      return;
    }
    const acc = accountById(accountId);
    if (acc) router.push(`/profile/${acc.handle}`);
  };
  const openProfileByHandle = (handle: string) => {
    if (onPressMention) {
      onPressMention(handle);
      return;
    }
    router.push(`/profile/${handle.replace(/^@/, "")}`);
  };

  /* Hauteur d'image : la photo doit tenir ENTIÈRE à l'écran, sans défiler.
     Elle est plafonnée à la moitié de la hauteur de l'écran (et jamais plus
     large que l'écran), pour laisser la place de l'en-tête, des actions, de
     la légende et de la barre d'onglets. Le carrousel s'y cale et affiche
     l'image en « contain » : rien n'est rogné. */
  const imageMaxHeight = Math.max(160, Math.min(width, Math.round(height * 0.48)));
  /* J'aime persistant : l'état vient de la base (post.likedBy) via le store,
     plus de compteur local qui repart à zéro à chaque rechargement. */
  const liked = hasLiked(post.id);
  const [expanded, setExpanded] = useState(false);
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [likesOpen, setLikesOpen] = useState(false);
  const [draft, setDraft] = useState("");

  const author = accountById(post.accountId);
  const comments = commentsOf(post.id);

  const segments = useMemo(() => tokenizeCaption(post.caption), [post.caption]);
  const longCaption = post.caption.length > 140;
  const shownCaption = expanded || !longCaption ? post.caption : post.caption.slice(0, 140) + "…";

  const toggleComments = () => {
    if (!inlineComments) {
      onPressComment?.(post.id);
      return;
    }
    setCommentsOpen((v) => !v);
  };

  const sendComment = () => {
    const text = draft.trim();
    const authorId = actingAccountId;
    if (!text || !authorId) return;
    const c: Comment = {
      id: `c_${Date.now().toString(36)}`,
      postId: post.id,
      accountId: authorId,
      text,
      date: new Date().toISOString(),
      likes: 0,
      parentId: null,
    };
    saveComment(c);
    setDraft("");
  };

  const roots = comments.filter((c) => !c.parentId);
  const repliesOf = (parentId: string) => comments.filter((c) => c.parentId === parentId);

  return (
    <View style={styles.card}>
      {/* En-tête */}
      <Pressable
        style={styles.header}
        onPress={() => author && openProfile(author.id)}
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

      {/* Carrousel d'images (geste souris + doigt) */}
      <Carousel
        images={post.images}
        size={width}
        maxHeight={imageMaxHeight}
        fallbackLabel={post.caption.slice(0, 40) || "post"}
      />

      {/* Actions */}
      <View style={styles.actions}>
        <Pressable onPress={() => toggleLike(post.id)} hitSlop={8} accessibilityLabel="J'aime">
          <Text style={[styles.actionIcon, liked && { color: colors.like }]}>
            {liked ? "♥" : "♡"}
          </Text>
        </Pressable>
        <Pressable onPress={toggleComments} hitSlop={8} accessibilityLabel="Commenter">
          <Text style={styles.actionIconFar}>💬</Text>
        </Pressable>
        <EvidenceButton
          kind="post"
          refId={post.id}
          targetLabel={post.caption.slice(0, 40) || "Publication"}
          investigationId={post.investigationId || null}
          compact
        />
        <View style={{ flex: 1 }} />
        <Text style={styles.dateAside}>{timeAgo(post.date)}</Text>
      </View>

      <View style={styles.body}>
        <Pressable
          onPress={() => setLikesOpen(true)}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={`${formatCount(effectiveLikes(post))} j'aime, voir les comptes`}
        >
          <Text style={styles.likes}>
            {formatCount(effectiveLikes(post))} J'aime
          </Text>
        </Pressable>

        <Text style={styles.caption}>
          <Text style={styles.captionHandle} onPress={() => author && openProfile(author.id)}>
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

        {/* Lien « voir les commentaires » : déroule la liste sur place */}
        {inlineComments && comments.length > 0 ? (
          <Pressable onPress={toggleComments}>
            <Text style={styles.viewComments}>
              {commentsOpen ? "Masquer les commentaires" : `Voir les ${comments.length} commentaire${comments.length > 1 ? "s" : ""}`}
            </Text>
          </Pressable>
        ) : null}

        {/* Commentaires déroulés DANS le post */}
        {commentsOpen ? (
          <View style={styles.commentsZone}>
            {roots.length === 0 ? (
              <Text style={styles.noComments}>Aucun commentaire pour l'instant.</Text>
            ) : (
              roots.map((c) => {
                const a = accountById(c.accountId);
                return (
                  <View key={c.id} style={styles.commentBlock}>
                    <View style={styles.commentRow}>
                      <Pressable onPress={() => a && openProfile(a.id)} disabled={!a} hitSlop={6}>
                        <Avatar source={a?.avatar ?? ""} label={a?.displayName ?? "?"} size={26} />
                      </Pressable>
                      <View style={{ flex: 1, marginLeft: spacing.sm }}>
                        <Text style={styles.commentText}>
                          <Text
                            style={styles.captionHandle}
                            onPress={() => a && openProfile(a.id)}
                          >
                            {a?.handle ?? "inconnu"}{" "}
                          </Text>
                          {c.text}
                        </Text>
                        <Text style={styles.commentMeta}>{dateTime(c.date)}</Text>
                      </View>
                      <EvidenceButton
                        kind="comment"
                        refId={c.id}
                        targetLabel={c.text.slice(0, 40)}
                        investigationId={post.investigationId || null}
                        compact
                      />
                    </View>
                    {repliesOf(c.id).map((r) => {
                      const ra = accountById(r.accountId);
                      return (
                        <View key={r.id} style={[styles.commentRow, { marginLeft: 32 }]}>
                          <Pressable onPress={() => ra && openProfile(ra.id)} disabled={!ra} hitSlop={6}>
                            <Avatar source={ra?.avatar ?? ""} label={ra?.displayName ?? "?"} size={20} />
                          </Pressable>
                          <View style={{ flex: 1, marginLeft: spacing.sm }}>
                            <Text style={styles.commentText}>
                              <Text
                                style={styles.captionHandle}
                                onPress={() => ra && openProfile(ra.id)}
                              >
                                {ra?.handle ?? "inconnu"}{" "}
                              </Text>
                              {r.text}
                            </Text>
                            <Text style={styles.commentMeta}>{dateTime(r.date)}</Text>
                          </View>
                          <EvidenceButton
                            kind="comment"
                            refId={r.id}
                            targetLabel={r.text.slice(0, 40)}
                            investigationId={post.investigationId || null}
                            compact
                          />
                        </View>
                      );
                    })}
                  </View>
                );
              })
            )}

            {db.accounts.length > 0 ? (
              <View style={styles.composer}>
                <Pressable
                  style={styles.asRow}
                  onPress={() => {
                    const idx = db.accounts.findIndex((a) => a.id === actingAccountId);
                    const next = db.accounts[(idx + 1) % db.accounts.length];
                    setActingAccountId(next.id);
                  }}
                >
                  <Text style={styles.asLabel}>
                    en tant que @{accountById(actingAccountId)?.handle ?? "—"}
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
                  <Button label="Publier" onPress={sendComment} disabled={!draft.trim()} />
                </View>
              </View>
            ) : null}
          </View>
        ) : null}

        <Text style={styles.date}>{dateTime(post.date)}</Text>
      </View>

      <LikesSheet post={likesOpen ? post : null} onClose={() => setLikesOpen(false)} />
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

  commentsZone: {
    marginTop: spacing.sm,
    paddingTop: spacing.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.border,
  },
  noComments: { color: colors.faint, fontSize: 12, paddingVertical: spacing.xs },
  commentBlock: { marginBottom: spacing.xs },
  commentRow: { flexDirection: "row", alignItems: "flex-start", paddingVertical: 3 },
  commentText: { color: colors.text, fontSize: 12.5, lineHeight: 17 },
  commentMeta: { color: colors.faint, fontSize: 10, marginTop: 1 },
  composer: { marginTop: spacing.sm, paddingBottom: spacing.xs },
  asRow: { flexDirection: "row", justifyContent: "space-between", marginBottom: 4 },
  asLabel: { color: colors.muted, fontSize: 11 },
  asHint: { color: colors.accent, fontSize: 11 },

  date: { color: colors.faint, fontSize: 11, marginTop: 6, marginBottom: spacing.sm },
  preview: { color: colors.text, fontSize: 13, lineHeight: 19 },
});
