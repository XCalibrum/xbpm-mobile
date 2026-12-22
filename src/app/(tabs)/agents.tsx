import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Input, Muted, Problem, useColors } from "../../components/ui";
import { avatarColor } from "../../lib/chats";
import { errorText, useT } from "../../lib/i18n";
import { initial, tint } from "../../lib/processes";
import { useSession } from "../../lib/session";
import type { ChatAgent } from "../../lib/types";

const PAGE = 30;

/** Agents the person may talk to on the phone. A tap starts a new chat, the button opens the history. */
export default function AgentsTab() {
  const t = useT();
  const c = useColors();
  const router = useRouter();
  const { client } = useSession();
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<ChatAgent[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState("");
  // a newer search makes the answer of an older one worthless
  const ticket = useRef(0);

  const load = useCallback(
    async (q: string, offset: number) => {
      if (!client) return;
      const mine = ++ticket.current;
      setLoading(true);
      try {
        const page = await client.agents(q, offset, PAGE);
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
      const timer = setTimeout(() => void load(query, 0), query ? 300 : 0);
      return () => clearTimeout(timer);
    }, [load, query]),
  );

  const start = async (agent: ChatAgent) => {
    if (!client || busy) return;
    setBusy(agent.id);
    setProblem("");
    try {
      const chat = await client.startChat(agent.id);
      router.push({ pathname: "/chat/[id]", params: { id: chat.id } });
    } catch (err) {
      setProblem(errorText(t, err));
    } finally {
      setBusy("");
    }
  };

  const header = (
    <View style={styles.header}>
      <Input placeholder={t("agents.search")} value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" />
      <Button kind="plain" label={t("agents.history")} onPress={() => router.push("/chats")} />
      <Problem text={problem} />
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={[styles.fill, { backgroundColor: c.bg }]}>
      <FlatList
        data={items}
        keyExtractor={(a) => a.id}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (!loading && items.length < total) void load(query, items.length);
        }}
        ListEmptyComponent={loaded ? <Muted style={styles.center}>{query ? t("agents.noMatch", { query }) : t("agents.empty")}</Muted> : loading ? <ActivityIndicator color={c.accent} style={styles.center} /> : undefined}
        ListFooterComponent={loading && items.length ? <ActivityIndicator color={c.accent} style={styles.center} /> : undefined}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.name}
            onPress={() => void start(item)}
            style={({ pressed }) => [styles.row, { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.75 : 1 }]}
          >
            <View style={[styles.tile, { backgroundColor: avatarColor(item.avatar?.color) ?? tint(item.name) }]}>
              <Text style={styles.tileText}>{initial(item.name)}</Text>
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.name, { color: c.text }]} numberOfLines={1}>
                {item.name}
              </Text>
              {item.role ? <Muted>{item.role}</Muted> : null}
              {item.description ? (
                <Muted style={styles.description}>{item.description.length > 120 ? `${item.description.slice(0, 120)}…` : item.description}</Muted>
              ) : null}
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
  center: { alignItems: "center", paddingVertical: 24, textAlign: "center" },
  row: { flexDirection: "row", alignItems: "center", gap: 12, padding: 12, borderRadius: 12, borderWidth: 1 },
  tile: { width: 44, height: 44, borderRadius: 22, alignItems: "center", justifyContent: "center" },
  tileText: { fontSize: 18, fontWeight: "700", color: "#0d2233" },
  rowText: { flex: 1, gap: 2 },
  name: { fontSize: 16, fontWeight: "600" },
  description: { fontSize: 13 },
});
