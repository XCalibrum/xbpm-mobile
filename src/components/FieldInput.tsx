import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useT } from "../lib/i18n";
import type { ProcessField } from "../lib/types";
import { Input, Muted, useColors } from "./ui";

/** One process input on the phone: text, number, date, yes or no, one choice or many. */
export function FieldInput({ field, value, onChange }: { field: ProcessField; value: unknown; onChange: (v: unknown) => void }) {
  const t = useT();
  const c = useColors();
  const label = field.required ? `${field.label} *` : field.label;
  const text = typeof value === "string" || typeof value === "number" ? String(value) : "";

  if (field.type === "boolean") {
    return (
      <View style={styles.switchRow}>
        <Text style={[styles.label, { color: c.text }]}>{label}</Text>
        <Switch accessibilityLabel={field.label} value={value === true} onValueChange={onChange} />
      </View>
    );
  }

  if ((field.type === "choice" || field.type === "multi") && field.options?.length) {
    const many = field.type === "multi";
    const picked = many ? (Array.isArray(value) ? (value as string[]) : []) : [text];
    const toggle = (key: string) => {
      if (!many) onChange(key === text && !field.required ? "" : key);
      else onChange(picked.includes(key) ? picked.filter((k) => k !== key) : [...picked, key]);
    };
    return (
      <View style={styles.group} accessibilityRole={many ? undefined : "radiogroup"} accessibilityLabel={field.label}>
        <Text style={[styles.label, { color: c.muted }]}>{label}</Text>
        <View style={styles.chips}>
          {field.options.map((o) => {
            const on = picked.includes(o.key);
            return (
              <Pressable
                key={o.key}
                accessibilityRole={many ? "checkbox" : "radio"}
                accessibilityState={{ checked: on }}
                accessibilityLabel={o.label}
                onPress={() => toggle(o.key)}
                style={[styles.chip, { borderColor: on ? c.accent : c.border, backgroundColor: on ? c.accent : c.card }]}
              >
                <Text style={{ color: on ? c.accentText : c.text }}>{o.label}</Text>
              </Pressable>
            );
          })}
        </View>
        {field.help ? <Muted>{field.help}</Muted> : null}
      </View>
    );
  }

  const numeric = field.type === "number" || field.type === "amount";
  return (
    <View style={styles.group}>
      <Input
        label={label}
        value={text}
        onChangeText={onChange}
        multiline={field.type === "textarea"}
        keyboardType={numeric ? "decimal-pad" : "default"}
        placeholder={field.type === "date" ? t("form.datePattern") : undefined}
        autoCorrect={!numeric && field.type !== "date"}
      />
      {field.help ? <Muted>{field.help}</Muted> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  group: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600" },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, minHeight: 40, justifyContent: "center" },
});
