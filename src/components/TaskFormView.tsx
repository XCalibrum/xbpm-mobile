import { Pressable, StyleSheet, Switch, Text, View } from "react-native";
import { useT } from "../lib/i18n";
import { show, type FormValues } from "../lib/taskform";
import type { TaskField, TaskForm } from "../lib/types";
import { Markdown } from "./Markdown";
import { Input, Muted, useColors } from "./ui";

function Chips({ field, picked, many, onPick }: { field: TaskField; picked: string[]; many: boolean; onPick: (key: string) => void }) {
  const c = useColors();
  return (
    <View style={styles.chips} accessibilityRole={many ? undefined : "radiogroup"} accessibilityLabel={field.label}>
      {field.options?.map((o) => {
        const on = picked.includes(o.key);
        return (
          <Pressable
            key={o.key}
            accessibilityRole={many ? "checkbox" : "radio"}
            accessibilityState={{ checked: on }}
            accessibilityLabel={o.label}
            onPress={() => onPick(o.key)}
            style={[styles.chip, { borderColor: on ? c.accent : c.border, backgroundColor: on ? c.accent : c.card }]}
          >
            <Text style={{ color: on ? c.accentText : c.text }}>{o.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Rows({ field, form, value, onChange }: { field: TaskField; form: TaskForm; value: unknown; onChange: (v: unknown) => void }) {
  const c = useColors();
  const rows = (Array.isArray(form.values[field.key]) ? form.values[field.key] : []) as Record<string, unknown>[];
  const picked = (Array.isArray(value) ? value : []) as number[];
  const cols = field.columns?.length ? field.columns : Object.keys(rows[0] ?? {}).map((k) => ({ key: k, label: k }));
  const choose = field.editable && field.select !== "none";
  const toggle = (i: number) => {
    if (field.select === "one") onChange([i]);
    else onChange(picked.includes(i) ? picked.filter((x) => x !== i) : [...picked, i].sort((a, b) => a - b));
  };
  return (
    <View style={styles.group}>
      <Text style={[styles.label, { color: c.muted }]}>{field.label}</Text>
      {rows.map((row, i) => {
        const on = picked.includes(i);
        return (
          <Pressable
            key={i}
            disabled={!choose}
            accessibilityRole={choose ? (field.select === "one" ? "radio" : "checkbox") : undefined}
            accessibilityState={{ checked: on }}
            onPress={() => toggle(i)}
            style={[styles.row, { borderColor: on ? c.accent : c.border, backgroundColor: c.card }]}
          >
            {cols.map((col) => (
              <Text key={col.key} style={{ color: c.text }}>
                <Text style={{ color: c.muted }}>{`${col.label}: `}</Text>
                {show(row[col.key]) || "–"}
              </Text>
            ))}
          </Pressable>
        );
      })}
      {field.help ? <Muted>{field.help}</Muted> : null}
    </View>
  );
}

function FieldView({ field, form, value, onChange }: { field: TaskField; form: TaskForm; value: unknown; onChange: (v: unknown) => void }) {
  const t = useT();
  const c = useColors();
  if (field.type === "info") return field.text ? <Markdown text={field.text} /> : null;
  if (field.type === "table") return <Rows field={field} form={form} value={value} onChange={onChange} />;
  const label = field.required && field.editable ? `${field.label} *` : field.label;
  const text = typeof value === "string" || typeof value === "number" ? String(value) : "";

  if (!field.editable) {
    return (
      <View style={styles.group}>
        <Text style={[styles.label, { color: c.muted }]}>{field.label}</Text>
        <Text selectable style={[styles.readonly, { color: c.text }]}>
          {show(form.values[field.key]) || "–"}
        </Text>
        {field.help ? <Muted>{field.help}</Muted> : null}
      </View>
    );
  }
  if (field.type === "boolean") {
    return (
      <View style={styles.switchRow}>
        <Text style={[styles.title, { color: c.text }]}>{label}</Text>
        <Switch accessibilityLabel={field.label} value={value === true} onValueChange={onChange} />
      </View>
    );
  }
  if ((field.type === "choice" || field.type === "multi") && field.options?.length) {
    const many = field.type === "multi";
    const list = many ? (Array.isArray(value) ? (value as string[]) : []) : [text];
    return (
      <View style={styles.group}>
        <Text style={[styles.label, { color: c.muted }]}>{label}</Text>
        <Chips
          field={field}
          picked={list}
          many={many}
          onPick={(key) => (many ? onChange(list.includes(key) ? list.filter((k) => k !== key) : [...list, key]) : onChange(key === text && !field.required ? "" : key))}
        />
        {field.help ? <Muted>{field.help}</Muted> : null}
      </View>
    );
  }
  const numeric = field.type === "number" || field.type === "amount";
  const hint = field.type === "date" ? (field.date_format === "datetime" ? t("form.dateTimePattern") : field.date_format === "time" ? t("form.timePattern") : t("form.datePattern")) : undefined;
  return (
    <View style={styles.group}>
      <Input
        label={label}
        value={text}
        onChangeText={(v) => onChange(numeric ? (v === "" ? "" : Number(v.replace(",", ".")) || v) : v)}
        multiline={field.type === "textarea"}
        maxLength={field.max_length ?? undefined}
        keyboardType={numeric ? "decimal-pad" : "default"}
        placeholder={hint}
        autoCorrect={!numeric && field.type !== "date"}
      />
      {field.unit ? <Muted>{field.unit}</Muted> : null}
      {field.help ? <Muted>{field.help}</Muted> : null}
    </View>
  );
}

/** The form of a task: the same kinds of fields as the process forms, tables to choose rows from, read only values. */
export function TaskFormView({ form, values, onChange }: { form: TaskForm; values: FormValues; onChange: (v: FormValues) => void }) {
  return (
    <View style={styles.form}>
      {form.fields.map((f) => (
        <FieldView key={f.key} field={f} form={form} value={values[f.key]} onChange={(v) => onChange({ ...values, [f.key]: v })} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  form: { gap: 14 },
  group: { gap: 6 },
  label: { fontSize: 13, fontWeight: "600" },
  title: { fontSize: 15, fontWeight: "600", flex: 1 },
  readonly: { fontSize: 16 },
  switchRow: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: 12, minHeight: 44 },
  chips: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  chip: { borderWidth: 1, borderRadius: 18, paddingHorizontal: 14, paddingVertical: 8, minHeight: 40, justifyContent: "center" },
  row: { borderWidth: 1.5, borderRadius: 10, padding: 10, gap: 2 },
});
