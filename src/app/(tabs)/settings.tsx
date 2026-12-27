import Constants from "expo-constants";
import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Button, Muted, Problem, useColors } from "../../components/ui";
import { errorText, useT, type Key } from "../../lib/i18n";
import { disablePush, enablePush, pushPermission, pushSupport, type PushState } from "../../lib/push";
import { useSession } from "../../lib/session";
import type { Lang, Theme } from "../../lib/types";

const LANGS: { value: Lang | null; key?: Key; label?: string }[] = [
  { value: null, key: "settings.lang.auto" },
  { value: "pl", label: "Polski" },
  { value: "en", label: "English" },
];

const THEMES: { value: Theme; key: Key }[] = [
  { value: "auto", key: "settings.theme.auto" },
  { value: "light", key: "settings.theme.light" },
  { value: "dark", key: "settings.theme.dark" },
];

const FEATURES = ["tasks", "files", "agents", "pilot", "push"] as const;

/** Account, server, language and signing out. */
export default function Settings() {
  const t = useT();
  const c = useColors();
  const session = useSession();
  const [problem, setProblem] = useState("");
  const [busy, setBusy] = useState(false);

  useFocusEffect(
    useCallback(() => {
      session.refreshAccount().catch(() => undefined);
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [session.client]),
  );

  const signOut = async () => {
    setBusy(true);
    try {
      await session.signOut();
    } catch (err) {
      setProblem(errorText(t, err));
      setBusy(false);
    }
  };

  const [push, setPushState] = useState<PushState>("off");
  const pushWanted = session.saved.push;
  useEffect(() => {
    let alive = true;
    void (async () => {
      const support = pushSupport();
      let next: PushState = "off";
      if (!session.features.push) next = "unavailable";
      else if (support !== "ok") next = support;
      else if ((await pushPermission()) === "denied") next = "denied";
      else if (pushWanted) next = "on";
      if (alive) setPushState(next);
    })();
    return () => {
      alive = false;
    };
  }, [session.features.push, pushWanted]);

  const togglePush = async () => {
    if (!session.client) return;
    setProblem("");
    try {
      if (push === "on") {
        session.setPush(false);
        await disablePush(session.client);
        setPushState("off");
      } else {
        session.setPush(true);
        setPushState(await enablePush(session.client, session.lang));
      }
    } catch (err) {
      setProblem(errorText(t, err));
    }
  };

  const on = FEATURES.filter((f) => session.features[f]);
  const section = (title: string, children: React.ReactNode) => (
    <View style={[styles.card, { backgroundColor: c.card, borderColor: c.border }]}>
      <Text style={[styles.title, { color: c.muted }]}>{title}</Text>
      {children}
    </View>
  );

  return (
    <SafeAreaView edges={["top"]} style={[styles.fill, { backgroundColor: c.bg }]}>
      <ScrollView contentContainerStyle={styles.body}>
        {section(
          t("settings.account"),
          <>
            <Text style={[styles.value, { color: c.text }]}>{session.account?.display_name || session.account?.username || ""}</Text>
            <Muted>{session.saved.server}</Muted>
          </>,
        )}
        {on.length ? section(t("settings.features"), <Muted>{on.map((f) => t(`feature.${f}`)).join(", ")}</Muted>) : null}
        {session.features.push
          ? section(
              t("push.title"),
              <>
                <Muted>{push === "on" ? t("push.on") : push === "off" ? t("push.off") : t(`push.${push}`)}</Muted>
                {push === "on" || push === "off" ? <Button kind="plain" label={push === "on" ? t("push.turnOff") : t("push.turnOn")} onPress={() => void togglePush()} /> : null}
              </>,
            )
          : null}
        {section(
          t("settings.language"),
          <View style={styles.chips} accessibilityRole="radiogroup">
            {LANGS.map((l) => {
              const picked = session.saved.lang === l.value;
              return (
                <Pressable
                  key={String(l.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: picked }}
                  onPress={() => session.setLang(l.value)}
                  style={[styles.chip, { borderColor: picked ? c.accent : c.border, backgroundColor: picked ? c.accent : c.card }]}
                >
                  <Text style={{ color: picked ? c.accentText : c.text }}>{l.key ? t(l.key) : l.label}</Text>
                </Pressable>
              );
            })}
          </View>,
        )}
        {section(
          t("settings.theme"),
          <View style={styles.chips} accessibilityRole="radiogroup">
            {THEMES.map((th) => {
              const picked = session.saved.theme === th.value;
              return (
                <Pressable
                  key={th.value}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: picked }}
                  onPress={() => session.setTheme(th.value)}
                  style={[styles.chip, { borderColor: picked ? c.accent : c.border, backgroundColor: picked ? c.accent : c.card }]}
                >
                  <Text style={{ color: picked ? c.accentText : c.text }}>{t(th.key)}</Text>
                </Pressable>
              );
            })}
          </View>,
        )}
        <Problem text={problem} />
        <Button kind="danger" label={t("settings.signout")} busy={busy} onPress={() => void signOut()} />
        <Muted style={styles.version}>{t("settings.version", { version: Constants.expoConfig?.version ?? "" })}</Muted>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { padding: 16, gap: 14 },
  card: { borderWidth: 1, borderRadius: 12, padding: 14, gap: 8 },
  title: { fontSize: 13, fontWeight: "600" },
  value: { fontSize: 17, fontWeight: "600" },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, minHeight: 40, justifyContent: "center" },
  version: { textAlign: "center" },
});
