import { useFocusEffect, useRouter } from "expo-router";
import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Input, Muted, Problem, useColors } from "../../components/ui";
import { errorText, useT } from "../../lib/i18n";
import { useSession } from "../../lib/session";
import type { PilotBrief } from "../../lib/types";

const PAGE = 30;

/** The remotes of the Pilot add-on the person may see: search and pages. A tap opens the remote. */
export default function PilotTab() {
  const t = useT();
  const c = useColors();
  const router = useRouter();
  const session = useSession();
  const { client } = session;
  // signed in before the app knew remotes: the person has to allow it
  const consent = Boolean(session.account?.scopes && !session.account.scopes.includes("pilots.use"));
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<PilotBrief[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [problem, setProblem] = useState("");
  const [signingIn, setSigningIn] = useState(false);
  // a newer search makes the answer of an older one worthless
  const ticket = useRef(0);

  const load = useCallback(
    async (q: string, offset: number) => {
      if (!client) return;
      const mine = ++ticket.current;
      setLoading(true);
      try {
        const page = await client.pilots(q.trim(), offset, PAGE);
        if (mine !== ticket.current) return;
        setItems((old) => (offset ? [...old, ...page.items] : page.items));
        setTotal(page.total);
        setProblem("");
        setLoaded(true);
      } catch (err) {
        if (mine !== ticket.current) return;
        setProblem(errorText(t, err));
        // the add-on may have been turned off meanwhile: the tab follows
        session.refreshAccount().catch(() => undefined);
      } finally {
        if (mine === ticket.current) setLoading(false);
      }
    },
    // t changes only with the language, refreshAccount only with the client
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [client],
  );

  useFocusEffect(
    useCallback(() => {
      if (consent) return;
      const timer = setTimeout(() => void load(query, 0), query ? 300 : 0);
      return () => clearTimeout(timer);
    }, [load, query, consent]),
  );

  const signIn = async () => {
    setSigningIn(true);
    setProblem("");
    try {
      await session.connect(session.saved.server);
    } catch (err) {
      setProblem(errorText(t, err));
    } finally {
      setSigningIn(false);
    }
  };

  if (consent) {
    return (
      <SafeAreaView edges={["top"]} style={[styles.fill, styles.list, { backgroundColor: c.bg }]}>
        <Text style={[styles.consent, { color: c.text }]}>{t("pilot.consent")}</Text>
        <Problem text={problem} />
        <Button label={t("pilot.signIn")} busy={signingIn} onPress={() => void signIn()} />
      </SafeAreaView>
    );
  }

  const header = (
    <View style={styles.header}>
      <Input placeholder={t("pilot.search")} value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search" />
      <Problem text={problem} />
      {problem ? <Button kind="plain" label={t("common.retry")} onPress={() => void load(query, 0)} /> : null}
    </View>
  );
  const spinner = (
    <View style={styles.center}>
      <ActivityIndicator color={c.accent} />
      <Muted>{t("pilot.loading")}</Muted>
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={[styles.fill, { backgroundColor: c.bg }]}>
      <FlatList
        data={items}
        keyExtractor={(p) => p.id}
        ListHeaderComponent={header}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.list}
        refreshControl={<RefreshControl refreshing={loading && loaded} onRefresh={() => void load(query, 0)} />}
        onEndReachedThreshold={0.4}
        onEndReached={() => {
          if (!loading && items.length < total) void load(query, items.length);
        }}
        ListEmptyComponent={loading ? spinner : loaded && !problem ? <Muted style={styles.empty}>{query.trim() ? t("pilot.noMatch", { query }) : t("pilot.empty")}</Muted> : undefined}
        ListFooterComponent={loading && items.length ? <ActivityIndicator color={c.accent} style={styles.empty} /> : undefined}
        renderItem={({ item }) => (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={item.name}
            onPress={() => router.push({ pathname: "/pilot/[id]", params: { id: item.id, name: item.name } })}
            style={({ pressed }) => [styles.row, { backgroundColor: c.card, borderColor: c.border, opacity: pressed ? 0.75 : 1 }]}
          >
            <Text style={[styles.name, { color: c.text }]} numberOfLines={2}>
              {item.name}
            </Text>
            <Muted>{[t("pilot.buttons", { count: String(item.buttons) }), item.owner_name].filter(Boolean).join(" · ")}</Muted>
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
  center: { alignItems: "center", gap: 8, paddingVertical: 24 },
  empty: { alignItems: "center", paddingVertical: 24, textAlign: "center" },
  consent: { fontSize: 16, lineHeight: 23 },
  row: { padding: 14, borderRadius: 12, borderWidth: 1, gap: 4 },
  name: { fontSize: 16, fontWeight: "600" },
});
