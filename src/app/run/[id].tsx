import * as Clipboard from "expo-clipboard";
import { Stack, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import { Linking, ScrollView, Share, StyleSheet, Text, View } from "react-native";
import { Octopus } from "../../components/Octopus";
import { Button, Muted, Problem, useColors } from "../../components/ui";
import { errorText, useT, type Key } from "../../lib/i18n";
import { moodOf } from "../../lib/runs";
import { isRunLink } from "../../lib/server";
import { useSession } from "../../lib/session";
import { SETTLED, type RunDetail } from "../../lib/types";

const POLL_MS = 2000;

const HEADLINE: Record<string, Key> = {
  succeeded: "result.done",
  failed: "result.failed",
  cancelled: "result.cancelled",
  waiting_human: "result.waitingHuman",
};

/** A run started from the phone: the octopus works until the run ends, then the result with copy and share. */
export default function RunView() {
  const t = useT();
  const c = useColors();
  const session = useSession();
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  const [run, setRun] = useState<RunDetail | null>(null);
  const [problem, setProblem] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const client = session.client;
    if (!client || !id) return;
    let stopped = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = async () => {
      try {
        const next = await client.run(id);
        if (stopped) return;
        setRun(next);
        setProblem("");
        if (SETTLED.has(next.status)) return;
      } catch (err) {
        if (stopped) return;
        setProblem(errorText(t, err));
      }
      timer = setTimeout(() => void tick(), POLL_MS);
    };
    void tick();
    return () => {
      stopped = true;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.client, id]);

  const title = run?.name ?? name ?? "";
  const settled = run !== null && SETTLED.has(run.status);
  const result = run?.result?.trim() ?? "";
  const headline = settled ? t(HEADLINE[run.status] ?? "result.done") : t("result.working", { name: title });
  const link = run && session.saved.meta && isRunLink(run.url, session.saved.meta.authorization_endpoint) ? run.url : null;

  const copy = async () => {
    await Clipboard.setStringAsync(result);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.body}>
      <Stack.Screen options={{ title }} />
      <View style={styles.center}>
        <Octopus mood={moodOf(run)} size={160} />
        <Text accessibilityRole="header" accessibilityLiveRegion="polite" style={[styles.headline, { color: c.text }]}>
          {headline}
        </Text>
      </View>
      <Problem text={problem || (run?.status === "failed" && run.error ? run.error : "")} />
      {settled && run.status === "succeeded" && !result ? <Muted>{t("result.empty")}</Muted> : null}
      {result ? (
        <View style={[styles.result, { backgroundColor: c.card, borderColor: c.border }]}>
          <Text selectable style={[styles.resultText, { color: c.text }]}>
            {result}
          </Text>
        </View>
      ) : null}
      {result ? (
        <View style={styles.actions}>
          <View style={styles.action}>
            <Button label={copied ? t("result.copied") : t("result.copy")} onPress={() => void copy()} />
          </View>
          <View style={styles.action}>
            <Button kind="plain" label={t("result.share")} onPress={() => void Share.share({ message: result, title })} />
          </View>
        </View>
      ) : null}
      {link ? <Button kind="plain" label={t("result.open")} onPress={() => void Linking.openURL(link)} /> : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14 },
  center: { alignItems: "center", gap: 8 },
  headline: { fontSize: 18, fontWeight: "600", textAlign: "center" },
  result: { borderWidth: 1, borderRadius: 12, padding: 14 },
  resultText: { fontSize: 16, lineHeight: 23 },
  actions: { flexDirection: "row", gap: 10 },
  action: { flex: 1 },
});
