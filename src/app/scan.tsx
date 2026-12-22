import { CameraView, useCameraPermissions } from "expo-camera";
import { Stack, useRouter } from "expo-router";
import { useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import { Button, Muted, Problem, useColors } from "../components/ui";
import { useT } from "../lib/i18n";
import { parseServerCode } from "../lib/server";

/** Reads the QR code with the XBPM address and hands it to the sign in screen. */
export default function Scan() {
  const t = useT();
  const c = useColors();
  const router = useRouter();
  const [permission, ask] = useCameraPermissions();
  const [problem, setProblem] = useState("");
  const done = useRef(false);

  const onCode = (data: string) => {
    if (done.current) return;
    const server = parseServerCode(data);
    if (!server) {
      setProblem(t("connect.scanBad"));
      return;
    }
    done.current = true;
    router.replace({ pathname: "/connect", params: { server } });
  };

  return (
    <View style={[styles.fill, { backgroundColor: c.bg }]}>
      <Stack.Screen options={{ title: t("connect.scan") }} />
      {permission?.granted ? (
        <CameraView style={styles.fill} facing="back" barcodeScannerSettings={{ barcodeTypes: ["qr"] }} onBarcodeScanned={({ data }) => onCode(data)} />
      ) : (
        <View style={styles.body}>
          <Muted>{permission && !permission.canAskAgain ? t("connect.scanDenied") : t("connect.scanHint")}</Muted>
          {permission?.canAskAgain !== false ? <Button label={t("connect.scan")} onPress={() => void ask()} /> : null}
        </View>
      )}
      <View style={styles.footer}>
        {permission?.granted ? <Muted>{t("connect.scanHint")}</Muted> : null}
        <Problem text={problem} />
        <Button kind="plain" label={t("connect.scanClose")} onPress={() => router.back()} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  fill: { flex: 1 },
  body: { flex: 1, padding: 24, gap: 14, justifyContent: "center" },
  footer: { padding: 16, gap: 10 },
});
