import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Linking, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { Markdown } from "../../components/Markdown";
import { TaskFormView } from "../../components/TaskFormView";
import { Button, Input, Muted, Problem, useColors } from "../../components/ui";
import { when } from "../../lib/format";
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
      setProblem(errorText(t, err));
      setBusy(false);
    }
  };

  const open = task?.status === "open";
  const canAct = Boolean(task && open && task.inline && task.can_decide && !sent);
  const link = task && session.saved.meta && isRunLink(task.url, session.saved.meta.authorization_endpoint) ? task.url : null;
  const kindKey = task ? (`tasks.kind.${task.kind}` as Key) : null;
  const kind = task && kindKey && t(kindKey) !== kindKey ? t(kindKey) : (task?.kind ?? "");

  return (
    <KeyboardAvoidingView style={[styles.fill, { backgroundColor: c.bg }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ title: "" }} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {!task && !loadError ? <ActivityIndicator color={c.accent} /> : null}
        <Problem text={loadError} />
        {task ? (
          <>
            <Text accessibilityRole="header" style={[styles.title, { color: c.text }]}>
              {task.title}
            </Text>
            <Muted>{[task.process_name, kind, when(task.created_at, session.lang)].filter(Boolean).join(" · ")}</Muted>
            {task.body ? <Markdown text={task.body} /> : null}
            {task.form && open && !sent ? <TaskFormView form={task.form} values={values} onChange={setValues} /> : null}
            {sent ? (
              <Text accessibilityRole="alert" style={[styles.notice, { color: c.ok }]}>
                {t("tasks.sent")}
              </Text>
            ) : null}
            {!open && !sent ? <Muted>{t("tasks.closed")}</Muted> : null}
            {open && !task.inline ? <Muted>{t("tasks.notInline")}</Muted> : null}
            {open && task.inline && !task.can_decide ? <Muted>{t("tasks.noRights")}</Muted> : null}
            {canAct ? (
              <View style={styles.decision}>
                <Input
                  label={task.kind === "question" ? t("tasks.answerLabel") : task.needs_reason ? t("tasks.noteLabelReason") : t("tasks.noteLabel")}
                  value={note}
                  onChangeText={setNote}
                  multiline
                />
                <Problem text={problem} />
                {task.kind === "repair_process" ? (
                  <>
                    {(task.modes ?? []).map((m, i) => (
                      <Button key={m} kind={i === 0 ? "primary" : "plain"} label={t(`tasks.mode.${m}` as Key)} busy={busy} onPress={() => void decide("approve", m)} />
                    ))}
                    <Button kind="danger" label={t("tasks.rejectChange")} disabled={busy} onPress={() => void decide("reject")} />
                  </>
                ) : task.kind === "manual" ? (
                  <Button label={t("tasks.submit")} busy={busy} onPress={() => void decide()} />
                ) : task.kind === "question" ? (
                  <Button label={t("tasks.answer")} busy={busy} onPress={() => void decide()} />
                ) : (
                  <>
                    <Button label={task.kind === "ack" ? t("tasks.done") : t("tasks.approve")} busy={busy} onPress={() => void decide("approve")} />
                    {task.allow_reject ? <Button kind="danger" label={t("tasks.reject")} disabled={busy} onPress={() => void decide("reject")} /> : null}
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
