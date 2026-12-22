import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet } from "react-native";
import { AttachmentBar } from "../../components/AttachmentBar";
import { FieldInput } from "../../components/FieldInput";
import { Button, Input, Muted, Problem, useColors } from "../../components/ui";
import { promptFiles, readyIds, uploading } from "../../lib/attachments";
import { getDraft, setDraft } from "../../lib/draft";
import { errorText, useT } from "../../lib/i18n";
import { cleanValues, firstMissing, formFields, initialValues } from "../../lib/processes";
import { useSession } from "../../lib/session";
import { useAttachments } from "../../lib/useAttachments";
import type { ChannelProcess } from "../../lib/types";

function promptLabel(process: ChannelProcess, fallback: string): string {
  const field = process.inputs.find((f) => f.key === process.input_key);
  if (!field) return fallback;
  return field.required ? `${field.label} *` : field.label;
}

/** The form of a process that needs more than the prompt. */
export default function ProcessForm() {
  const t = useT();
  const c = useColors();
  const router = useRouter();
  const session = useSession();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [process, setProcess] = useState<ChannelProcess | null>(null);
  const [text, setText] = useState(getDraft());
  const [values, setValues] = useState<Record<string, unknown>>({});
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);
  const files = useAttachments(promptFiles);

  useEffect(() => {
    if (!session.client) return;
    session.client.processes().then(
      (items) => {
        const found = items.find((p) => p.id === id) ?? null;
        setProcess(found);
        if (found) setValues(initialValues(found));
      },
      (err: unknown) => setProblem(errorText(t, err)),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session.client, id]);

  const start = async () => {
    if (!session.client || !process) return;
    const missing = firstMissing(process, text, values);
    if (missing) {
      setProblem(t("form.required", { label: missing.label }));
      return;
    }
    if (uploading(files.items)) return;
    setBusy(true);
    setProblem("");
    try {
      const ids = readyIds(files.items);
      const run = await session.client.start({ process_id: process.id, text, values: cleanValues(process, values), ...(ids.length ? { files: ids } : {}) });
      session.touchRecent(process.id);
      setDraft("");
      files.clear();
      router.replace({ pathname: "/run/[id]", params: { id: run.id, name: process.name } });
    } catch (err) {
      setProblem(errorText(t, err));
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView style={[styles.fill, { backgroundColor: c.bg }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
      <Stack.Screen options={{ title: process?.name ?? "" }} />
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        {!process && !problem ? <ActivityIndicator color={c.accent} /> : null}
        {process ? (
          <>
            {process.description ? <Muted>{process.description}</Muted> : null}
            <Input
              label={promptLabel(process, t("run.prompt"))}
              placeholder={t("run.placeholder")}
              value={text}
              onChangeText={(v) => {
                setDraft(v);
                setText(v);
              }}
              multiline
            />
            {session.features.files ? <AttachmentBar items={files.items} onAdd={(f) => void files.add(f)} onRemove={files.remove} problem={files.problem} /> : null}
            {formFields(process).map((f) => (
              <FieldInput key={f.key} field={f} value={values[f.key]} onChange={(v) => setValues((old) => ({ ...old, [f.key]: v }))} />
            ))}
          </>
        ) : null}
        <Problem text={problem} />
        {process ? <Button label={t("form.start")} busy={busy} onPress={() => void start()} /> : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { padding: 16, gap: 14 },
});
