import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useMemo, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AttachmentBar } from "../../components/AttachmentBar";
import { Button, Input, Muted, Problem, useColors } from "../../components/ui";
import { promptFiles, readyIds, takeShared, uploading } from "../../lib/attachments";
import { useAttachments } from "../../lib/useAttachments";
import { getDraft, setDraft } from "../../lib/draft";
import { errorText, useT } from "../../lib/i18n";
import { cleanValues, firstMissing, initial, initialValues, matches, missingRequired, ordered, tint } from "../../lib/processes";
import { useSession } from "../../lib/session";
import type { ChannelProcess } from "../../lib/types";

/** The prompt and the processes available on the phone. A tap runs the process, or opens its form when it needs one. */
export default function RunTab() {
  const t = useT();
  const c = useColors();
  const router = useRouter();
  const session = useSession();
  const [text, setText] = useState(getDraft());
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<ChannelProcess[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState("");
  const files = useAttachments(promptFiles);

  const load = useCallback(async () => {
    if (!session.client) return;
    setLoading(true);
    try {
      setItems(await session.client.processes());
      setProblem("");
    } catch (err) {
      setProblem(errorText(t, err));
    } finally {
      setLoading(false);
    }
    // t changes only with the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.client]);

  useFocusEffect(
    useCallback(() => {
      setText(getDraft());
      void load();
      // text and pictures shared from another app arrive here
      const shared = takeShared();
      if (shared.length && session.features.files) void files.add(shared);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [load, session.features.files]),
  );

  const shown = useMemo(() => ordered((items ?? []).filter((p) => matches(p, query)), session.saved.recent), [items, query, session.saved.recent]);

  const change = (value: string) => {
    setDraft(value);
    setText(value);
  };

  const choose = async (process: ChannelProcess) => {
    if (!session.client || busy) return;
    if (missingRequired(process).length) {
      router.push({ pathname: "/process/[id]", params: { id: process.id } });
      return;
    }
    const values = initialValues(process);
    const missing = firstMissing(process, text, values);
    if (missing) {
      setProblem(t("form.required", { label: missing.label }));
      return;
    }
    if (uploading(files.items)) return;
    setBusy(process.id);
    setProblem("");
    try {
      const ids = readyIds(files.items);
      const run = await session.client.start({ process_id: process.id, text, values: cleanValues(process, values), ...(ids.length ? { files: ids } : {}) });
      session.touchRecent(process.id);
      change("");
      files.clear();
      router.push({ pathname: "/run/[id]", params: { id: run.id, name: process.name } });
    } catch (err) {
      setProblem(errorText(t, err));
    } finally {
      setBusy("");
    }
  };

  const header = (
    <View style={styles.header}>
      <Input label={t("run.prompt")} placeholder={t("run.placeholder")} value={text} onChangeText={change} multiline />
      {session.features.files ? <AttachmentBar items={files.items} onAdd={(f) => void files.add(f)} onRemove={files.remove} problem={files.problem} /> : null}
      <Input placeholder={t("run.search")} value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" />
      <Problem text={problem} />
      {problem && !items ? <Button kind="plain" label={t("common.retry")} onPress={() => void load()} /> : null}
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={[styles.fill, { backgroundColor: c.bg }]}>
      <FlatList
        data={shown}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading && items !== null} onRefresh={() => void load()} />}
        ListEmptyComponent={
          items === null ? (
            loading ? (
              <View style={styles.center}>
                <ActivityIndicator color={c.accent} />
                <Muted>{t("run.loading")}</Muted>
              </View>
            ) : undefined
          ) : (
            <Muted style={styles.center}>{items.length ? t("run.noMatch", { query }) : t("run.empty")}</Muted>
          )
        }
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.name}
            accessibilityHint={item.description || undefined}
            onPress={() => void choose(item)}
            style={({ pressed }) => [styles.row, { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.75 : 1 }]}
          >
            <View style={[styles.tile, { backgroundColor: tint(item.name) }]}>
              <Text style={styles.tileText}>{initial(item.name)}</Text>
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              {item.description ? <Muted>{item.description}</Muted> : null}
            </View>
            {busy === item.id ? <ActivityIndicator color={c.accent} /> : null}
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { padding: 16, gap: 10 },
  header: { gap: 12, marginBottom: 4 },
  center: { alignItems: "center", gap: 8, paddingVertical: 24, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 12, borderWidth: 1 },
  tile: { width: 40, height: 40, borderRadius: 10, alignItems: "center", justifyContent: "center" },
  tileText: { fontSize: 18, fontWeight: "700", color: "#0d2233" },
  rowText: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: "600" },
});
