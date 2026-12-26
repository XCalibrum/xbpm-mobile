import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { claimText } from "../../components/ClaimBar";
import { Button, Muted, useColors } from "../../components/ui";
import { CLAIM_BEAT_MS } from "../../lib/claims";
import { when } from "../../lib/format";
import { useT, type Key } from "../../lib/i18n";
import { useSession } from "../../lib/session";

export function kindLabel(t: ReturnType<typeof useT>, kind: string): string {
  const key = `tasks.kind.${kind}` as Key;
  const text = t(key);
  return text === key ? kind : text;
}

/** Open tasks of the person: approvals, questions from agents, forms. A tap opens the task. */
export default function TasksTab() {
  const t = useT();
  const c = useColors();
  const router = useRouter();
  const session = useSession();
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    const items = await session.refreshTasks();
    setFailed(items === null);
    setLoading(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.refreshTasks]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  const items = session.tasks;
  // who took what changes without new tasks, so the open list asks again now and then
  const claims = Boolean(items?.some((task) => task.claim !== undefined));
  useFocusEffect(
    useCallback(() => {
      if (!claims) return;
      const timer = setInterval(() => void session.refreshTasks(), CLAIM_BEAT_MS);
      return () => clearInterval(timer);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [claims, session.refreshTasks]),
  );
  return (
    <SafeAreaView edges={["top"]} style={[styles.fill, { backgroundColor: c.bg }]}>
      <FlatList
        data={items ?? []}
        keyExtractor={(task) => task.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading && items !== null} onRefresh={() => void load()} />}
        ListHeaderComponent={failed ? <Button kind="plain" label={t("common.retry")} onPress={() => void load()} /> : undefined}
        ListEmptyComponent={items === null ? loading ? <ActivityIndicator color={c.accent} style={styles.center} /> : undefined : <Muted style={styles.center}>{t("tasks.empty")}</Muted>}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() => router.push({ pathname: "/task/[id]", params: { id: item.id } })}
            style={({ pressed }) => [styles.row, { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.75 : 1 }]}
          >
            <View style={styles.rowText}>
              <Text style={[styles.name, { color: c.text }]} numberOfLines={2}>
                {item.title}
              </Text>
              {item.summary ? (
                <Muted>{item.summary.length > 140 ? `${item.summary.slice(0, 140)}…` : item.summary}</Muted>
              ) : null}
              <Muted>{[item.process_name, kindLabel(t, item.kind), when(item.created_at, session.lang)].filter(Boolean).join(" · ")}</Muted>
              {item.claim ? <Muted>{claimText(t, item.claim, session.lang)}</Muted> : null}
            </View>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { padding: 16, gap: 10 },
  center: { alignItems: "center", paddingVertical: 24, textAlign: "center" },
  row: { padding: 14, borderRadius: 12, borderWidth: 1 },
  rowText: { gap: 4 },
  name: { fontSize: 16, fontWeight: "600" },
});
