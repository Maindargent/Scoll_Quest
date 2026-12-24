import React, { useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useStore, blankEvidence } from "../data/store";
import { EVIDENCE_COLORS, EVIDENCE_KINDS, type EvidenceKind } from "../data/types";
import { Button, Field } from "./ui";
import { colors, radius, spacing } from "../theme";

type Props = {
  visible: boolean;
  kind: EvidenceKind;
  refId: string;
  /** Titre court de la cible, affiché en haut de la fenêtre */
  targetLabel: string;
  /** Enquête à laquelle rattacher la preuve (l'enquête en cours sinon) */
  investigationId?: string | null;
  onClose: () => void;
};

/**
 * Fenêtre d'enregistrement d'une pièce à conviction : on choisit une couleur
 * de classement et on explique en une phrase pourquoi cette pièce compte.
 * Si la cible est déjà enregistrée, la fenêtre sert à modifier la note.
 */
export function EvidencePicker({
  visible,
  kind,
  refId,
  targetLabel,
  investigationId,
  onClose,
}: Props) {
  const { evidenceFor, addEvidence, updateEvidence, deleteEvidence, currentInvestigation } =
    useStore();
  const existing = evidenceFor(kind, refId);
  /* Sans enquête précisée, la preuve rejoint l'enquête en cours (si le joueur
     en a une), pour ne pas se retrouver orpheline dans les Preuves. */
  const targetInvestigationId = investigationId ?? currentInvestigation?.id ?? null;

  const [color, setColor] = useState(existing?.color ?? EVIDENCE_COLORS[0].value);
  const [note, setNote] = useState(existing?.note ?? "");

  /* Réinitialise le formulaire à chaque ouverture sur une nouvelle cible */
  const [seedRef, setSeedRef] = useState("");
  const stamp = `${kind}:${refId}:${visible}`;
  if (seedRef !== stamp) {
    setSeedRef(stamp);
    setColor(existing?.color ?? EVIDENCE_COLORS[0].value);
    setNote(existing?.note ?? "");
  }

  const kindLabel = EVIDENCE_KINDS.find((k) => k.id === kind)?.label ?? "Élément";

  const save = () => {
    if (existing) {
      updateEvidence({
        ...existing,
        color,
        note: note.trim(),
        investigationId: existing.investigationId ?? targetInvestigationId,
      });
    } else {
      const e = blankEvidence(kind, refId, targetInvestigationId, color);
      e.note = note.trim();
      addEvidence(e);
    }
    onClose();
  };

  const remove = () => {
    if (existing) deleteEvidence(existing.id);
    onClose();
  };

  if (!visible) return null;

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
          <Text style={styles.title}>
            {existing ? "Modifier la preuve" : "Ajouter aux preuves"}
          </Text>
          <Text style={styles.subtitle} numberOfLines={2}>
            {kindLabel} · {targetLabel}
          </Text>

          <ScrollView contentContainerStyle={{ paddingBottom: spacing.md }}>
            <Text style={styles.sectionLabel}>Couleur de classement</Text>
            <View style={styles.colorRow}>
              {EVIDENCE_COLORS.map((c) => (
                <Pressable
                  key={c.id}
                  onPress={() => setColor(c.value)}
                  accessibilityLabel={c.label}
                  style={[
                    styles.colorDot,
                    { backgroundColor: c.value },
                    color === c.value && styles.colorDotActive,
                  ]}
                />
              ))}
            </View>
            <Text style={styles.colorName}>
              {EVIDENCE_COLORS.find((c) => c.value === color)?.label ?? "Couleur"}
            </Text>

            <Text style={styles.sectionLabel}>Pourquoi cette pièce compte</Text>
            <Field
              placeholder="Ex : la lumière s'éteint à 4h30 pile, ce n'est pas une panne."
              value={note}
              onChangeText={setNote}
              multiline
            />

            <View style={styles.actions}>
              <Button label={existing ? "Mettre à jour" : "Enregistrer la preuve"} onPress={save} />
              {existing ? (
                <Button label="Retirer" variant="danger" onPress={remove} />
              ) : null}
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

/** Petit bouton drapeau à poser sur un post, un commentaire ou un profil.
 *  `variant="pill"` : version pleine largeur pour le profil, plus haute,
 *  plus lisible, avec l'état « déjà en preuve » apparent. */
export function EvidenceButton({
  kind,
  refId,
  targetLabel,
  investigationId,
  compact,
  variant = "chip",
}: {
  kind: EvidenceKind;
  refId: string;
  targetLabel: string;
  investigationId?: string | null;
  compact?: boolean;
  variant?: "chip" | "pill";
}) {
  const [open, setOpen] = useState(false);
  const { evidenceFor } = useStore();
  const existing = evidenceFor(kind, refId);
  const pill = variant === "pill";

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={8}
        accessibilityLabel={existing ? "Modifier la preuve" : "Ajouter aux preuves"}
        style={[pill ? styles.pillBtn : styles.flagBtn, existing ? styles.flagActive : null]}
      >
        <Text
          style={[
            pill ? styles.pillFlag : styles.flagText,
            compact && { fontSize: 12 },
            existing ? { color: existing.color } : null,
          ]}
        >
          ⚑
        </Text>
        {!compact ? (
          <Text
            style={[
              pill ? styles.pillLabel : styles.flagLabel,
              existing ? { color: existing.color } : null,
            ]}
          >
            {pill
              ? existing
                ? "Ajouté aux preuves"
                : "Ajouter aux preuves"
              : existing
                ? "En preuve"
                : "Preuve"}
          </Text>
        ) : null}
      </Pressable>

      <EvidencePicker
        visible={open}
        kind={kind}
        refId={refId}
        targetLabel={targetLabel}
        investigationId={investigationId}
        onClose={() => setOpen(false)}
      />
    </>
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
    maxHeight: "82%",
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
  handle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.border,
  },
  title: { color: colors.text, fontSize: 18, fontWeight: "700" },
  subtitle: { color: colors.muted, fontSize: 12, marginTop: 4, lineHeight: 17 },
  sectionLabel: {
    color: colors.muted,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: spacing.lg,
    marginBottom: spacing.sm,
  },
  colorRow: { flexDirection: "row", gap: spacing.md, flexWrap: "wrap" },
  colorDot: {
    width: 38,
    height: 38,
    borderRadius: 19,
  },
  colorDotActive: {
    borderWidth: 3,
    borderColor: "#ffffff",
  },
  colorName: { color: colors.faint, fontSize: 11, marginTop: spacing.xs },
  actions: { gap: spacing.sm, marginTop: spacing.md },

  flagBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.border,
  },
  flagText: { color: colors.muted, fontSize: 15 },
  flagLabel: { color: colors.muted, fontSize: 11, fontWeight: "600" },
  flagActive: { borderColor: "rgba(255,255,255,0.18)" },

  /* Variante pleine largeur du profil : plus haute, plus lisible. */
  pillBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 11,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceAlt,
  },
  pillFlag: { color: colors.muted, fontSize: 16 },
  pillLabel: { color: colors.text, fontSize: 13, fontWeight: "700" },
});
