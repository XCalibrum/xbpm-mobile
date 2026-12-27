import { DarkTheme, DefaultTheme, ThemeProvider } from "expo-router";
import { Stack } from "expo-router/stack";
import { ShareIntentProvider } from "expo-share-intent";
import { StatusBar } from "expo-status-bar";
import { PushBridge } from "../components/PushBridge";
import { ShareBridge } from "../components/ShareBridge";
import { useColors, useDark } from "../components/ui";
import { useT } from "../lib/i18n";
import { SessionProvider } from "../lib/session";

function Screens() {
  const t = useT();
  const c = useColors();
  return (
    <Stack screenOptions={{ headerStyle: { backgroundColor: c.bg }, headerTintColor: c.accent, headerTitleStyle: { color: c.text }, contentStyle: { backgroundColor: c.bg }, headerBackTitle: t("common.back") }}>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen name="connect" options={{ headerShown: false }} />
      <Stack.Screen name="process/[id]" options={{ title: "" }} />
      <Stack.Screen name="run/[id]" options={{ title: "" }} />
      <Stack.Screen name="task/[id]" options={{ title: "" }} />
      <Stack.Screen name="chat/[id]" options={{ title: "" }} />
      <Stack.Screen name="chats" options={{ title: "" }} />
      <Stack.Screen name="pilot/[id]" options={{ title: "" }} />
      <Stack.Screen name="scan" options={{ title: "", presentation: "modal" }} />
    </Stack>
  );
}

/** Inside the session, so the look picked in Settings applies to the navigation theme and the status bar too. */
function Themed() {
  const dark = useDark();
  return (
    <ThemeProvider value={dark ? DarkTheme : DefaultTheme}>
      <StatusBar style={dark ? "light" : "dark"} />
      <PushBridge />
      <ShareBridge />
      <Screens />
    </ThemeProvider>
  );
}

export default function RootLayout() {
  return (
    <ShareIntentProvider>
      <SessionProvider>
        <Themed />
      </SessionProvider>
    </ShareIntentProvider>
  );
}
