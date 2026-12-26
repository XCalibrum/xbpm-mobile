import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, AppState, KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { ClaimBar, holderName } from "../../components/ClaimBar";
import { Markdown } from "../../components/Markdown";
import { TaskFormView } from "../../components/TaskFormView";
import { Button, Input, Muted, Problem, useColors } from "../../components/ui";
import { when } from "../../lib/format";
import { CLAIM_BEAT_MS, CLAIM_IDLE_MS } from "../../lib/claims";
import { errorText, useT, type Key } from "../../lib/i18n";
import { isRunLink } from "../../lib/server";
import { useSession } from "../../lib/session";
import { initialValues, missingField, valuesToSend, type FormValues } from "../../lib/taskform";
import type { TaskDetail } from "../../lib/types";

/** One task: its content, the form when it has one, and the buttons to decide (approve, reject, answer, tick off). */
export default function TaskView() {
  const t = useT();
  const c = useColors();
  const router = useRouter();
  const session = useSession();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [task, setTask] = useState<TaskDetail | null>(null);
  const [note, setNote] = useState("");
  const [values, setValues] = useState<FormValues>({});
  const [problem, setProblem] = useState("");
  const [loadError, setLoadError] = useState("");
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);
  /** Set when the task was open here and somebody closed it meanwhile. */
  const [gone, setGone] = useState(false);
  const touched = useRef(0);
  const current = useRef<TaskDetail | null>(null);
  useEffect(() => {
    current.current = task;
  }, [task]);
  const touch = () => {
    touched.current = Date.now();
  };

  /** Asks who has the task and whether it is still open. Only the claim and the state change, typed text stays. */
  const refresh = useCallback(async (): Promise<TaskDetail | null> => {
    if (!session.client || !id) return null;
    let next: TaskDetail;
    try {
      next = await session.client.task(id);
    } catch {
      return null;
    }
    const before = current.current;
    if (!before || before.id !== next.id) return null;
    if (before.status === "open" && next.status !== "open") setGone(true);
    const { claim, status, can_decide, shared } = next;
    setTask((t) => (t && t.id === next.id ? { ...t, claim, status, can_decide, shared } : t));
    return next;
  }, [session.client, id]);

  // only an XBPM that knows claims (the `claim` key is there) is asked again while the task is open
  const follow = task !== null && task.claim !== undefined && task.status === "open" && !sent;
  useEffect(() => {
    if (!follow) return;
    touched.current = Date.now();
    const active = () => AppState.currentState !== "background" && AppState.currentState !== "inactive";
    const beat = async () => {
      if (!active()) return;
      const next = await refresh();
      // only a claim that is still one's own is extended
      if (next?.status === "open" && next.claim?.mine && Date.now() - touched.current < CLAIM_IDLE_MS) {
        // an older XBPM (no `shared`) has no renew: there taking it again keeps it
        await (next.shared === undefined ? session.client?.claim(next.id) : session.client?.renewClaim(next.id))?.catch(() => undefined);
      }
    };
    const back = AppState.addEventListener("change", (state) => {
      if (state === "active") void refresh();
    });
    const timer = setInterval(() => void beat(), CLAIM_BEAT_MS);
    return () => {
      clearInterval(timer);
      back?.remove();
    };
  }, [follow, refresh, session.client]);

  /** Take, take over or give back. A refusal means somebody was faster: show how it is now. */
  const changeClaim = async (action: "take" | "release", takeFrom?: string) => {
    if (!session.client || !task) return;
    setBusy(true);
    setProblem("");
    try {
      const claim = action === "take" ? await session.client.claim(task.id, takeFrom) : await session.client.release(task.id);
      setTask((t) => (t ? { ...t, claim } : t));
    } catch (err) {
      const next = await refresh();
      if (next?.status === "open" && next.claim && !next.claim.mine) setProblem(t("claim.lost", { name: holderName(t, next.claim) }));
      else if (!next || next.status === "open") setProblem(errorText(t, err));
    }
    void session.refreshTasks();
    setBusy(false);
  };

  useEffect(() => {
    if (!session.client || !id) return;
    let alive = true;
    session.client.task(id).then(
      (next) => {
        if (!alive) return;
        setTask(next);
        setValues(next.form ? initialValues(next.form) : {});
      },
      (err: unknown) => alive && setLoadError(errorText(t, err)),
    );
    return () => {
      alive = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.client, id]);

  const decide = async (decision?: "approve" | "reject", mode?: string) => {
    if (!session.client || !task) return;
    const text = note.trim();
    if (task.kind === "question" && !text) return setProblem(t("tasks.answerRequired"));
    if (decision === "reject" && task.needs_reason && !text) return setProblem(t("tasks.reasonRequired"));
    // a rejected review needs no data, the other ways send the form
    const form = task.form && decision !== "reject" ? task.form : null;
    if (form) {
      const empty = missingField(form, values);
      if (empty) return setProblem(t("form.required", { label: empty.label }));
    }
    setBusy(true);
    setProblem("");
    try {
      await session.client.decide(task.id, { ...(decision ? { decision } : {}), text, ...(mode ? { values: { mode } } : form ? { values: valuesToSend(form, values) } : {}) });
      setSent(true);
      void session.refreshTasks();
      setTimeout(() => router.back(), 1200);
    } catch (err) {
      const next = await refresh();
      setBusy(false);
      if (next && next.status !== "open") return void session.refreshTasks();
      if (next?.claim && !next.claim.mine) return setProblem(t("claim.lost", { name: holderName(t, next.claim) }));
      setProblem(errorText(t, err));
    }
  };

  const open = task?.status === "open";
  const canAct = Boolean(task && open && task.inline && task.can_decide && !sent);
  const taken = Boolean(task?.claim && !task.claim.mine);
  const kept = gone && Boolean(note.trim());
  const link = task && session.saved.meta && isRunLink(task.url, session.saved.meta.authorization_endpoint) ? task.url : null;
  const kindKey = task ? (`tasks.kind.${task.kind}` as Key) : null;
  const kind = task && kindKey && t(kindKey) !== kindKey ? t(kindKey) : (task?.kind ?? "");

  return (
    <KeyboardAvoidingView style={[styles.fill, { backgroundColor: c.bg }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ title: "" }} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" onTouchStart={touch} onScrollBeginDrag={touch}>
        {!task && !loadError ? <ActivityIndicator color={c.accent} /> : null}
        <Problem text={loadError} />
        {task ? (
          <>
            <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>
              {task.title}
            </Text>
            <Muted>{[task.process_name, kind, when(task.created_at, session.lang)].filter(Boolean).join(" · ")}</Muted>
            {open && !sent && task.claim !== undefined ? (
              <ClaimBar claim={task.claim} canTake={task.can_decide && task.shared !== false} canDecide={task.can_decide} busy={busy} lang={session.lang} onTake={(from) => void changeClaim("take", from)} onRelease={() => void changeClaim("release")} />
            ) : null}
            {task.body ? <Markdown text={task.body} /> : null}
            {task.form && (open || gone) && !sent ? (
              <TaskFormView
                form={task.form}
                values={values}
                onChange={(next) => {
                  touch();
                  setValues(next);
                }}
              />
            ) : null}
            {sent ? (
              <Text accessibilityRole="alert" style={[styles.notice, { color: c.ok }]}>
                {t("tasks.sent")}
              </Text>
            ) : null}
            {!open && !sent ? (
              gone ? (
                <Text accessibilityRole="alert" style={[styles.notice, { color: c.danger }]}>
                  {t(kept || task.form ? "claim.goneText" : "claim.gone")}
                </Text>
              ) : (
                <Muted>{t("tasks.closed")}</Muted>
              )
            ) : null}
            {kept ? <Input label={t("tasks.noteLabel")} value={note} editable={false} multiline /> : null}
            {open && !task.inline ? <Muted>{t("tasks.notInline")}</Muted> : null}
            {open && task.inline && !task.can_decide ? <Muted>{t("tasks.noRights")}</Muted> : null}
            {canAct ? (
              <View style={styles.decision}>
                <Input
                  label={task.kind === "question" ? t("tasks.answerLabel") : task.needs_reason ? t("tasks.noteLabelReason") : t("tasks.noteLabel")}
                  value={note}
                  onChangeText={(text) => {
                    touch();
                    setNote(text);
                  }}
                  multiline
                />
                <Problem text={problem} />
                {taken ? <Muted>{t("claim.blocked")}</Muted> : null}
                {task.kind === "repair_process" ? (
                  <>
                    {(task.modes ?? []).map((m, i) => (
                      <Button key={m} kind={i === 0 ? "primary" : "plain"} label={t(`tasks.mode.${m}` as Key)} busy={busy} disabled={taken} onPress={() => void decide("approve", m)} />
                    ))}
                    <Button kind="danger" label={t("tasks.rejectChange")} disabled={busy || taken} onPress={() => void decide("reject")} />
                  </>
                ) : task.kind === "manual" ? (
                  <Button label={t("tasks.submit")} busy={busy} disabled={taken} onPress={() => void decide()} />
                ) : task.kind === "question" ? (
                  <Button label={t("tasks.answer")} busy={busy} disabled={taken} onPress={() => void decide()} />
                ) : (
                  <>
                    <Button label={task.kind === "ack" ? t("tasks.done") : t("tasks.approve")} busy={busy} disabled={taken} onPress={() => void decide("approve")} />
                    {task.allow_reject ? <Button kind="danger" label={t("tasks.reject")} disabled={busy || taken} onPress={() => void decide("reject")} /> : null}
                  </>
                )}
              </View>
            ) : null}
            {link ? <Button kind="plain" label={t("tasks.openXbpm")} onPress={() => void Linking.openURL(link)} /> : null}
          </>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { padding: 16, gap: 14 },
  title: { fontSize: 20, fontWeight: "700" },
  notice: { fontSize: 16, fontWeight: "600" },
  decision: { gap: 12 },
});
