import { Stack, useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { Input, Muted, Problem, useColors } from "../components/ui";
import { when } from "../lib/format";
import { errorText, useT } from "../lib/i18n";
import { useSession } from "../lib/session";
import type { ChatBrief } from "../lib/types";

const PAGE = 30;

/** The history of chats with agents: search, only starred, pages. A tap opens the chat. */
export default function Chats() {
  const t = useT();
  const c = useColors();
  const router = useRouter();
  const { client, lang } = useSession();
  const [query, setQuery] = useState("");
  const [starred, setStarred] = useState(false);
  const [items, setItems] = useState<ChatBrief[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [problem, setProblem] = useState("");
  const ticket = useRef(0);

  const load = useCallback(
    async (q: string, favorite: boolean, offset: number) => {
      if (!client) return;
      const mine = ++ticket.current;
      setLoading(true);
      try {
        const page = await client.chats({ q, favorite, offset }, PAGE);
        if (mine !== ticket.current) return;
        setItems((old) => (offset ? [...old, ...page.items] : page.items));
        setTotal(page.total);
        setProblem("");
        setLoaded(true);
      } catch (err) {
        if (mine === ticket.current) setProblem(errorText(t, err));
      } finally {
        if (mine === ticket.current) setLoading(false);
      }
    },
    // t changes only with the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [client],
  );

  useFocusEffect(
    useCallback(() => {
      const timer = setTimeout(() => void load(query, starred, 0), query ? 300 : 0);
      return () => clearTimeout(timer);
    }, [load, query, starred]),
  );

  const header = (
    <View style={styles.header}>
      <Input placeholder={t("chat.historySearch")} value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" />
      <View style={styles.switchRow}>
        <Text style={{ color: c.text }}>{t("chat.favorites")}</Text>
        <Switch accessibilityLabel={t("chat.favorites")} value={starred} onValueChange={setStarred} />
      </View>
      <Problem text={problem} />
    </View>
  );

  return (
    <View style={[styles.fill, { backgroundColor: c.bg }]}>
      <Stack.Screen options={{ title: t("agents.history") }} />
      <FlatList
        data={items}
        keyExtractor={(x) => x.id}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (!loading && items.length < total) void load(query, starred, items.length);
        }}
        ListEmptyComponent={loaded ? <Muted style={styles.center}>{query ? t("agents.noMatch", { query }) : t("chat.historyEmpty")}</Muted> : loading ? <ActivityIndicator color={c.accent} style={styles.center} /> : undefined}
        ListFooterComponent={loading && items.length ? <ActivityIndicator color={c.accent} style={styles.center} /> : undefined}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.title}
            onPress={() => router.push({ pathname: "/chat/[id]", params: { id: item.id } })}
            style={({ pressed }) => [styles.row, { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.75 : 1 }]}
          >
            <View style={styles.rowText}>
              <Text style={[styles.name, { color: c.text }]} numberOfLines={2}>
                {`${item.favorite ? "★ " : ""}${item.title}`}
              </Text>
              <Muted>{[item.agent_name, when(item.updated_at, lang)].filter(Boolean).join(" · ")}</Muted>
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  list: { padding: 16, gap: 10 },
  header: { gap: 12, marginBottom: 4 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 44 },
  center: { alignItems: "center", paddingVertical: 24, textAlign: "center" },
  row: { padding: 14, borderRadius: 12, borderWidth: 1 },
  rowText: { gap: 4 },
  name: { fontSize: 16, fontWeight: "600" },
});
