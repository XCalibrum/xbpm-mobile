import { Stack, useFocusEffect, useLocalSearchParams } from "expo-router";
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { PilotFace } from "../../components/PilotFace";
import { Button, Muted, Problem, useColors } from "../../components/ui";
import { errorText, useT, type Key } from "../../lib/i18n";
import { detailLines, keyName, pilotStore, reasonText, type PressEntry } from "../../lib/pilot";
import { useSession } from "../../lib/session";
import type { Pilot, PilotElement } from "../../lib/types";
import { useFollowPress } from "../../lib/useFollowPress";

export const FLASH_MS = 1400;

/**
 * One remote of the Pilot add-on. A press runs the action on the XBPM server with the rights of the person. Under the
 * remote: what is happening and what the buttons run.
 */
export default function RemoteView() {
  const t = useT();
  const c = useColors();
  const session = useSession();
  const { client, lang } = session;
  const { id, name } = useLocalSearchParams<{ id: string; name?: string }>();
  pilotStore.forAccount(`${session.saved.server} ${session.account?.username ?? ""}`);
  const all = useSyncExternalStore(pilotStore.subscribe, pilotStore.entries);
  const log = all.filter((e) => e.pilotId === id);
  const [pilot, setPilot] = useState<Pilot | null>(null);
  const [problem, setProblem] = useState("");
  const [flash, setFlash] = useState<Record<string, "ok" | "error">>({});
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const ticket = useRef(0);

  const load = useCallback(async () => {
    if (!client || !id) return;
    const mine = ++ticket.current;
    try {
      const next = await client.pilot(id);
      if (mine !== ticket.current) return;
      setPilot(next);
      setProblem("");
    } catch (err) {
      if (mine === ticket.current) setProblem(errorText(t, err));
    }
    // t changes only with the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, id]);

  // read again on every return: somebody may have changed the remote
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );
  useEffect(() => {
    const pending = timers.current;
    return () => pending.forEach(clearTimeout);
  }, []);

  const press = async (element: PilotElement) => {
    const action = element.action;
    if (!client || !id || !action?.available || pilotStore.sending(id, element.id)) return;
    setFlash(({ [element.id]: _old, ...rest }) => rest);
    const n = pilotStore.add({ pilotId: id, element, action });
    let ok = false;
    try {
      const answer = await client.pressPilot(id, element.id, action.key ?? "");
      ok = answer.ok;
      const followed = Boolean(answer.run_id ?? answer.agent_run_id);
      pilotStore.update(n, { press: answer, status: !ok ? "error" : followed ? "working" : "ok", error: ok ? undefined : answer.error });
    } catch (err) {
      pilotStore.update(n, { status: "error", error: errorText(t, err) });
      // somebody may have changed or removed the button meanwhile
      void load();
    }
    setFlash((f) => ({ ...f, [element.id]: ok ? "ok" : "error" }));
    timers.current.push(setTimeout(() => setFlash(({ [element.id]: _done, ...rest }) => rest), FLASH_MS));
  };

  const bound = pilot?.rows.flatMap((r) => r.columns.flatMap((col) => col.elements)).filter((e) => e.action) ?? [];
  const title = pilot?.name ?? name ?? "";

  return (
    <ScrollView style={{ backgroundColor: c.bg }} contentContainerStyle={styles.body}>
      <Stack.Screen options={{ title }} />
      <Problem text={problem} />
      {problem ? <Button kind="plain" label={t("common.retry")} onPress={() => void load()} /> : null}
      {!pilot && !problem ? (
        <View style={styles.center}>
          <ActivityIndicator color={c.accent} />
          <Muted>{t("pilot.loading")}</Muted>
        </View>
      ) : null}
      {pilot ? (
        <>
          <View accessibilityLabel={t("pilot.remote", { name: pilot.name })} style={[styles.remote, { backgroundColor: c.card, borderColor: c.border }]}>
            {pilot.rows.map((row) => (
              <View key={row.id} style={styles.columns}>
                {row.columns.map((column) => (
                  <View key={column.id} style={styles.column}>
                    {column.elements.map((element) => {
                      const a = element.action;
                      const usable = Boolean(a?.available);
                      const busy = pilotStore.sending(pilot.id, element.id);
                      const state = busy ? "working" : flash[element.id];
                      const color = state === "ok" ? c.ok : state === "error" ? c.danger : usable ? c.accent : c.muted;
                      const label = keyName(element, t);
                      return (
                        <Pressable
                          key={element.id}
                          accessibilityRole="button"
                          accessibilityLabel={a?.available ? `${label}: ${a.target}` : a ? `${label}: ${reasonText(a, t)}` : label}
                          accessibilityValue={state ? { text: t(`pilot.status.${state}`) } : undefined}
                          accessibilityState={{ disabled: !usable || busy, busy }}
                          disabled={!usable || busy}
                          onPress={() => void press(element)}
                          style={({ pressed }) => [
                            styles.key,
                            { borderColor: usable || state ? color : c.border, backgroundColor: c.bg, opacity: !usable ? 0.45 : pressed ? 0.7 : 1 },
                          ]}
                        >
                          {busy ? <ActivityIndicator color={c.accent} /> : <PilotFace element={element} color={color} t={t} />}
                        </Pressable>
                      );
                    })}
                  </View>
                ))}
              </View>
            ))}
          </View>
          <Section title={t("pilot.log")}>
            {log.length === 0 ? <Muted>{t("pilot.logEmpty")}</Muted> : log.map((entry) => <Entry key={entry.n} entry={entry} lang={lang} />)}
          </Section>
          <Section title={t("pilot.legend")}>
            {bound.length === 0 ? <Muted>{t("pilot.noActions")}</Muted> : null}
            {bound.map((element) => {
              const action = element.action!;
              return (
                <View key={element.id} style={[styles.item, { borderColor: c.border }]}>
                  <Text style={[styles.strong, { color: c.text }]}>{[keyName(element, t), action.target].filter(Boolean).join(": ")}</Text>
                  <Muted>{t(`pilot.kind.${action.kind}`)}</Muted>
                  {!action.available ? <Problem text={reasonText(action, t)} /> : null}
                  {detailLines(action, t).map((line, i) => (
                    <Muted key={i}>{line}</Muted>
                  ))}
                </View>
              );
            })}
          </Section>
        </>
      ) : null}
    </ScrollView>
  );
}

/** A collapsible part of the screen. */
function Section({ title, children }: { title: string; children: ReactNode }) {
  const c = useColors();
  const [open, setOpen] = useState(true);
  return (
    <View style={[styles.section, { backgroundColor: c.card, borderColor: c.border }]}>
      <Pressable accessibilityRole="button" accessibilityLabel={title} accessibilityState={{ expanded: open }} onPress={() => setOpen(!open)} style={styles.sectionHead}>
        <Text style={[styles.strong, { color: c.text }]}>{title}</Text>
        <Text style={{ color: c.muted }}>{open ? "▾" : "▸"}</Text>
      </Pressable>
      {open ? children : null}
    </View>
  );
}

/** One press: its state, the steps or the tools, the result. */
function Entry({ entry, lang }: { entry: PressEntry; lang: string }) {
  const t = useT();
  const c = useColors();
  const { client } = useSession();
  useFollowPress(client, entry, t);
  const { activity, press, status } = entry;
  const result = press?.kind === "mcp" && press.ok ? (press.result ?? "") : (activity?.result ?? activity?.answer);
  const color = status === "ok" ? c.ok : status === "error" ? c.danger : c.muted;
  const mark: Record<string, string> = { done: "✓", succeeded: "✓", failed: "✕" };
  return (
    <View accessibilityLiveRegion="polite" style={[styles.item, { borderColor: c.border }]}>
      <Text style={[styles.strong, { color: c.text }]}>{press?.target || entry.action.target}</Text>
      <View style={styles.statusRow}>
        {status === "working" ? <ActivityIndicator color={c.accent} /> : null}
        <Text style={{ color }}>{`${t(`pilot.status.${status}` as Key)} · ${new Date(entry.at).toLocaleTimeString(lang)}`}</Text>
      </View>
      {activity?.steps?.map((s) => (
        <Muted key={s.id}>{`${mark[s.status] ?? "•"} ${s.title}`}</Muted>
      ))}
      {activity?.tools?.length ? <Muted>{t("pilot.tools", { names: [...new Set(activity.tools)].join(", ") })}</Muted> : null}
      {(status === "ok" || result) && result !== undefined ? (
        <>
          <Muted>{t("pilot.result")}</Muted>
          <Text selectable style={{ color: c.text }}>
            {result || t("pilot.noResult")}
          </Text>
        </>
      ) : null}
      <Problem text={entry.error ?? ""} />
    </View>
  );
}

const styles = StyleSheet.create({
  body: { padding: 16, gap: 14 },
  center: { alignItems: "center", gap: 8, paddingVertical: 24 },
  remote: { borderWidth: 1, borderRadius: 20, padding: 12, gap: 10 },
  columns: { flexDirection: "row", gap: 8 },
  column: { flex: 1, gap: 8 },
  key: { borderWidth: 1.5, borderRadius: 12, minHeight: 52, alignItems: "center", justifyContent: "center", paddingHorizontal: 2, paddingVertical: 4 },
  section: { borderWidth: 1, borderRadius: 12, paddingHorizontal: 14, paddingBottom: 10, gap: 8 },
  sectionHead: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48 },
  item: { borderTopWidth: StyleSheet.hairlineWidth, paddingTop: 8, gap: 4 },
  statusRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  strong: { fontSize: 16, fontWeight: "600" },
});
