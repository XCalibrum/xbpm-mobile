import { Stack, useLocalSearchParams, useRouter } from "expo-router";
import { useCallback, useEffect, useMemo, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { AttachmentBar } from "../../components/AttachmentBar";
import { Markdown } from "../../components/Markdown";
import { Octopus } from "../../components/Octopus";
import { Button, Input, Muted, Problem, useColors } from "../../components/ui";
import { createAttachmentStore, readyIds, uploading } from "../../lib/attachments";
import { CHAT_POLL_MS, isAnswering, withMessage } from "../../lib/chats";
import { errorText, useT } from "../../lib/i18n";
import { useSession } from "../../lib/session";
import { useAttachments } from "../../lib/useAttachments";
import type { Chat } from "../../lib/types";

/** A chat with an agent. The answer does not stream on the phone, so the chat is read again until it is complete. */
export default function ChatView() {
  const t = useT();
  const c = useColors();
  const router = useRouter();
  const { client, features } = useSession();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [chat, setChat] = useState<Chat | null>(null);
  const [text, setText] = useState("");
  const [problem, setProblem] = useState("");
  const [sending, setSending] = useState(false);
  // files of this chat only (the prompt of a process has its own)
  const store = useMemo(() => createAttachmentStore(), []);
  const files = useAttachments(store);
  const scroller = useRef<ComponentRef<typeof ScrollView>>(null);

  const read = useCallback(async () => {
    if (!client || !id) return;
    try {
      setChat(await client.chat(id));
      setProblem("");
    } catch (err) {
      setProblem(errorText(t, err));
    }
    // t changes only with the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, id]);

  useEffect(() => {
    if (!client || !id) return;
    let alive = true;
    client.chat(id).then(
      (next) => alive && setChat(next),
      (err: unknown) => alive && setProblem(errorText(t, err)),
    );
    return () => {
      alive = false;
    };
    // t changes only with the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [client, id]);

  const answering = isAnswering(chat);
  useEffect(() => {
    if (!answering) return;
    const timer = setTimeout(() => void read(), CHAT_POLL_MS);
    return () => clearTimeout(timer);
  }, [answering, chat, read]);

  const send = async () => {
    const body = text.trim();
    if (!client || !chat || !body || sending || answering || uploading(files.items)) return;
    setSending(true);
    setProblem("");
    try {
      const message = await client.sendMessage(chat.id, body, readyIds(files.items));
      setText("");
      files.clear();
      setChat((old) => (old ? withMessage(old, message) : old));
    } catch (err) {
      setProblem(errorText(t, err));
    } finally {
      setSending(false);
    }
  };

  const stop = async () => {
    if (!client || !chat) return;
    try {
      await client.cancelChat(chat.id);
      await read();
    } catch (err) {
      setProblem(errorText(t, err));
    }
  };

  const star = async () => {
    if (!client || !chat) return;
    try {
      const next = await client.updateChat(chat.id, { favorite: !chat.favorite });
      setChat((old) => (old ? { ...old, favorite: next.favorite } : old));
    } catch (err) {
      setProblem(errorText(t, err));
    }
  };

  const remove = () =>
    Alert.alert(t("chat.deleteAsk"), undefined, [
      { text: t("chat.cancel"), style: "cancel" },
      {
        text: t("chat.delete"),
        style: "destructive",
        onPress: () => {
          if (!client || !chat) return;
          client.deleteChat(chat.id).then(
            () => router.back(),
            (err: unknown) => setProblem(errorText(t, err)),
          );
        },
      },
    ]);

  return (
    <SafeAreaView edges={["bottom"]} style={[styles.fill, { backgroundColor: c.bg }]}>
      <Stack.Screen
        options={{
          title: chat?.agent_name ?? "",
          headerRight: () =>
            chat ? (
              <View style={styles.headerButtons}>
                <Pressable accessibilityRole="button" accessibilityLabel={chat.favorite ? t("chat.unstar") : t("chat.star")} onPress={() => void star()} hitSlop={8}>
                  <Text style={{ color: c.accent, fontSize: 22 }}>{chat.favorite ? "★" : "☆"}</Text>
                </Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel={t("chat.delete")} onPress={remove} hitSlop={8}>
                  <Text style={{ color: c.danger, fontSize: 20 }}>✕</Text>
                </Pressable>
              </View>
            ) : null,
        }}
      />
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined} keyboardVerticalOffset={Platform.OS === "ios" ? 90 : 0}>
        <ScrollView ref={scroller} contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled" onContentSizeChange={() => scroller.current?.scrollToEnd({ animated: true })}>
          {!chat && !problem ? <ActivityIndicator color={c.accent} /> : null}
          {chat && !chat.messages.length ? <Muted style={styles.center}>{t("chat.start")}</Muted> : null}
          {chat?.messages.map((m) => (
            <View key={m.id} style={styles.turn}>
              <View style={[styles.mine, { backgroundColor: c.accent }]}>
                <Text selectable style={{ color: c.accentText, fontSize: 16, lineHeight: 22 }}>
                  {m.text}
                </Text>
                {m.attachments.length ? <Text style={{ color: c.accentText, fontSize: 13 }}>{m.attachments.join(", ")}</Text> : null}
              </View>
              <View style={[styles.answer, { backgroundColor: c.card, borderColor: c.border }]}>
                {m.answer ? <Markdown text={m.answer} /> : null}
                {m.status === "failed" ? <Text style={{ color: c.danger }}>{m.error || t("chat.failed")}</Text> : null}
                {m.status === "cancelled" && !m.answer ? <Muted>{t("chat.cancelled")}</Muted> : null}
                {!["succeeded", "failed", "cancelled"].includes(m.status) ? (
                  <View style={styles.working} accessibilityLiveRegion="polite">
                    <Octopus mood="busy" size={44} />
                    <Muted>{t("chat.thinking")}</Muted>
                  </View>
                ) : null}
              </View>
            </View>
          ))}
        </ScrollView>
        <View style={[styles.composer, { borderTopColor: c.border, backgroundColor: c.bg }]}>
          <Problem text={problem} />
          {chat?.can_attach && features.files ? <AttachmentBar items={files.items} onAdd={(f) => void files.add(f)} onRemove={files.remove} problem={files.problem} /> : null}
          <Input placeholder={t("chat.placeholder", { name: chat?.agent_name ?? "" })} value={text} onChangeText={setText} multiline style={styles.compose} />
          {answering ? <Button kind="danger" label={t("chat.stop")} onPress={() => void stop()} /> : <Button label={t("chat.send")} busy={sending} disabled={!text.trim() || !chat} onPress={() => void send()} />}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  headerButtons: { flexDirection: "row", gap: 18, alignItems: "center" },
  body: { padding: 16, gap: 16 },
  center: { textAlign: "center", paddingVertical: 24 },
  turn: { gap: 8 },
  mine: { alignSelf: "flex-end", maxWidth: "88%", borderRadius: 14, padding: 12, gap: 4 },
  answer: { alignSelf: "stretch", borderRadius: 14, borderWidth: 1, padding: 12, gap: 8 },
  working: { flexDirection: "row", alignItems: "center", gap: 10 },
  composer: { padding: 12, gap: 8, borderTopWidth: 1 },
  compose: { minHeight: 46, maxHeight: 140 },
});
