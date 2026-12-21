import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useState } from "react";
import { FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Muted, Problem, useColors } from "../../components/ui";
import { errorText, useT } from "../../lib/i18n";
import { statusKey } from "../../lib/runs";
import { useSession } from "../../lib/session";
import type { RunBrief } from "../../lib/types";

function when(iso: string, lang: string): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleString(lang === "pl" ? "pl-PL" : "en-GB", { dateStyle: "short", timeStyle: "short" });
}

/** The latest runs of the person (from XBPM and from the apps). */
export default function History() {
  const t = useT();
  const c = useColors();
  const router = useRouter();
  const session = useSession();
  const [items, setItems] = useState<RunBrief[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [problem, setProblem] = useState("");

  const load = useCallback(async () => {
    if (!session.client) return;
    setLoading(true);
    try {
      setItems(await session.client.runs(30));
      setProblem("");
    } catch (err) {
      setProblem(errorText(t, err));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.client]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return (
    <SafeAreaView edges={["top"]} style={[styles.fill, { backgroundColor: c.bg }]}>
      <FlatList
        data={items ?? []}
        keyExtractor={(r) => r.id}
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading} onRefresh={() => void load()} />}
        ListHeaderComponent={<Problem text={problem} />}
        ListEmptyComponent={items ? <Muted style={styles.empty}>{t("history.empty")}</Muted> : undefined}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`${item.name}, ${t(statusKey(item.status))}`}
            onPress={() => router.push({ pathname: "/run/[id]", params: { id: item.id, name: item.name } })}
            style={({ pressed }) => [styles.row, { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.75 : 1 }]}
          >
            <View style={styles.top}>
              <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              <Text style={{ color: item.status === "failed" ? c.danger : item.status === "succeeded" ? c.ok : c.muted }}>{t(statusKey(item.status))}</Text>
            </View>
            {item.summary ? (
              <Text style={{ color: c.muted }} numberOfLines={2}>
                {item.summary}
              </Text>
            ) : null}
            <Text style={[styles.when, { color: c.muted }]}>{when(item.created_at, session.lang)}</Text>
          </Pressable>
        )}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { padding: 16, gap: 10 },
  empty: { textAlign: "center", paddingVertical: 24 },
  row: { padding: 12, borderRadius: 12, borderWidth: 1, gap: 4 },
  top: { flexDirection: "row", justifyContent: "space-between", gap: 8 },
  name: { fontSize: 16, fontWeight: "600", flex: 1 },
  when: { fontSize: 12 },
});
