import { Pressable, StyleSheet, Text, View } from "react-native";
import { MAX_ATTACHMENTS } from "../lib/types";
import { errorText, useT } from "../lib/i18n";
import { pickFiles, pickGallery, takePhoto, type PickedWithSize } from "../lib/pickers";
import type { AttachmentItem } from "../lib/attachments";
import { Button, Muted, Problem, useColors } from "./ui";
import { useState } from "react";

/** Buttons to add a photo, a picture from the gallery or a file, and the chips of what is already attached. */
export function AttachmentBar({ items, onAdd, onRemove, problem }: { items: readonly AttachmentItem[]; onAdd: (files: PickedWithSize[]) => void; onRemove: (key: string) => void; problem: string }) {
  const t = useT();
  const c = useColors();
  const [pickProblem, setPickProblem] = useState("");
  const room = MAX_ATTACHMENTS - items.length;

  const run = async (pick: () => Promise<PickedWithSize[]>) => {
    setPickProblem("");
    try {
      onAdd(await pick());
    } catch (err) {
      setPickProblem(errorText(t, err));
    }
  };

  return (
    <View style={styles.box}>
      <View style={styles.row}>
        <View style={styles.cell}>
          <Button kind="plain" label={t("attach.photo")} disabled={room <= 0} onPress={() => void run(takePhoto)} />
        </View>
        <View style={styles.cell}>
          <Button kind="plain" label={t("attach.gallery")} disabled={room <= 0} onPress={() => void run(() => pickGallery(room))} />
        </View>
        <View style={styles.cell}>
          <Button kind="plain" label={t("attach.file")} disabled={room <= 0} onPress={() => void run(pickFiles)} />
        </View>
      </View>
      {items.map((i) => (
        <View key={i.key} style={[styles.chip, { borderColor: i.state === "failed" ? c.danger : c.border, backgroundColor: c.card }]}>
          <View style={styles.chipText}>
            <Text numberOfLines={1} style={{ color: c.text }}>
              {i.name}
            </Text>
            {i.state === "uploading" ? <Muted>{t("attach.uploading")}</Muted> : null}
            {i.state === "failed" ? <Text style={{ color: c.danger, fontSize: 13 }}>{i.error}</Text> : null}
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel={t("attach.remove", { name: i.name })} hitSlop={10} onPress={() => onRemove(i.key)}>
            <Text style={{ color: c.muted, fontSize: 18 }}>✕</Text>
          </Pressable>
        </View>
      ))}
      <Problem text={pickProblem || problem} />
    </View>
  );
}

const styles = StyleSheet.create({
  box: { gap: 8 },
  row: { flexDirection: "row", gap: 8 },
  cell: { flex: 1 },
  chip: { flexDirection: "row", alignItems: "center", gap: 10, borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 8 },
  chipText: { flex: 1 },
});
