import { createContext, useContext, type ReactNode } from "react";
import type { Theme } from "../lib/types";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, useColorScheme, type TextInputProps, type TextStyle, View } from "react-native";

/** Colors of XBPM (deep sea blue with a warm octopus accent), light and dark. */
const LIGHT = {
  bg: "#f4f8fb",
  card: "#ffffff",
  text: "#0d2233",
  muted: "#5b6b78",
  border: "#d5e0e8",
  accent: "#0b6e99",
  accentText: "#ffffff",
  danger: "#b42318",
  ok: "#147a3d",
};
const DARK: typeof LIGHT = {
  bg: "#06283d",
  card: "#0b3550",
  text: "#e8f4fb",
  muted: "#9db4c3",
  border: "#1d4a66",
  accent: "#4fb3e0",
  accentText: "#06283d",
  danger: "#ff8a80",
  ok: "#7bd88f",
};
export type Palette = typeof LIGHT;

/** The look picked in Settings (Session provides it). */
export const ThemeContext = createContext<Theme>("auto");

/** Dark or light: the picked look, or the phone's when the person left it on auto. */
export function useDark(): boolean {
  const system = useColorScheme();
  const picked = useContext(ThemeContext);
  return picked === "auto" ? system === "dark" : picked === "dark";
}

export function useColors(): Palette {
  return useDark() ? DARK : LIGHT;
}

export function Button({ label, onPress, busy, kind = "primary", disabled }: { label: string; onPress: () => void; busy?: boolean; kind?: "primary" | "plain" | "danger"; disabled?: boolean }) {
  const c = useColors();
  const primary = kind === "primary";
  const off = disabled || busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: off, busy }}
      disabled={off}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: primary ? c.accent : "transparent", borderColor: kind === "danger" ? c.danger : c.accent, opacity: off ? 0.55 : pressed ? 0.8 : 1 },
      ]}
    >
      {busy ? <ActivityIndicator color={primary ? c.accentText : c.accent} /> : null}
      <Text style={[styles.buttonText, { color: primary ? c.accentText : kind === "danger" ? c.danger : c.accent }]}>{label}</Text>
    </Pressable>
  );
}

export function Input(props: TextInputProps & { label?: string }) {
  const c = useColors();
  const { label, style, ...rest } = props;
  return (
    <View style={styles.field}>
      {label ? <Text style={[styles.label, { color: c.muted }]}>{label}</Text> : null}
      <TextInput
        accessibilityLabel={label ?? rest.placeholder}
        placeholderTextColor={c.muted}
        {...rest}
        style={[styles.input, { color: c.text, borderColor: c.border, backgroundColor: c.card }, rest.multiline ? styles.multiline : null, style]}
      />
    </View>
  );
}

export function Problem({ text }: { text: string }) {
  const c = useColors();
  if (!text) return null;
  return (
    <Text accessibilityRole="alert" style={[styles.problem, { color: c.danger }]}>
      {text}
    </Text>
  );
}

export function Muted({ children, style }: { children: ReactNode; style?: TextStyle }) {
  const c = useColors();
  return <Text style={[{ color: c.muted, fontSize: 14, lineHeight: 20 }, style]}>{children}</Text>;
}

export const styles = StyleSheet.create({
  button: { flexDirection: "row", gap: 8, alignItems: "center", justifyContent: "center", borderWidth: 1.5, borderRadius: 10, paddingVertical: 12, paddingHorizontal: 18, minHeight: 48 },
  buttonText: { fontSize: 16, fontWeight: "600" },
  field: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600" },
  input: { borderWidth: 1, borderRadius: 10, paddingHorizontal: 12, paddingVertical: 10, fontSize: 16, minHeight: 46 },
  multiline: { minHeight: 110, textAlignVertical: "top" },
  problem: { fontSize: 14, lineHeight: 20 },
});
