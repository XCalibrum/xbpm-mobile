import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Octopus } from "../components/Octopus";
import { Button, Input, Muted, Problem, useColors } from "../components/ui";
import { errorText, useT } from "../lib/i18n";
import { useSession } from "../lib/session";

/** First screen: the XBPM address and signing in through the system browser. */
export default function Connect() {
  const t = useT();
  const c = useColors();
  const session = useSession();
  const router = useRouter();
  const params = useLocalSearchParams<{ server?: string }>();
  // a typed address wins, then the one a QR code gave, then the one used last time
  const [typed, setTyped] = useState<string | null>(null);
  const server = typed ?? params.server ?? session.saved.server;
  const setServer = setTyped;
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");

  if (session.ready && session.client) return <Redirect href="/" />;

  const signIn = async () => {
    setBusy(true);
    setProblem("");
    try {
      await session.connect(server);
    } catch (err) {
      setProblem(errorText(t, err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <SafeAreaView style={[styles.fill, { backgroundColor: c.bg }]}>
      <KeyboardAvoidingView style={styles.fill} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
          <View style={styles.octo}>
            <Octopus mood={busy ? "busy" : problem ? "oops" : "idle"} size={200} />
          </View>
          <Text style={[styles.brand, { color: c.text }]}>{t("app.name")}</Text>
          <Input
            label={t("connect.server")}
            placeholder={t("connect.placeholder")}
            value={server}
            onChangeText={setServer}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            textContentType="URL"
            returnKeyType="go"
            onSubmitEditing={() => void signIn()}
          />
          <Muted>{t("connect.help")}</Muted>
          <Problem text={problem} />
          <Button label={busy ? t("connect.working") : t("connect.signin")} busy={busy} disabled={!server.trim()} onPress={() => void signIn()} />
          <Button kind="plain" label={t("connect.scan")} disabled={busy} onPress={() => router.push("/scan")} />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { padding: 24, gap: 14, alignItems: "stretch", justifyContent: "center", flexGrow: 1 },
  octo: { alignItems: "center" },
  brand: { fontSize: 28, fontWeight: "700", textAlign: "center", letterSpacing: 2 },
});
