import { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { useT } from "../lib/i18n";
import type { Lang, TaskClaim } from "../lib/types";
import { Button, useColors } from "./ui";

type T = ReturnType<typeof useT>;

export function holderName(t: T, claim: TaskClaim): string {
  return claim.name || t("claim.someone");
}

function time(iso: string, lang: Lang): string {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? "" : d.toLocaleTimeString(lang, { hour: "2-digit", minute: "2-digit" });
}

export function claimText(t: T, claim: TaskClaim, lang: Lang): string {
  return claim.mine ? t("claim.mine", { time: time(claim.since, lang) }) : t("claim.other", { name: holderName(t, claim), time: time(claim.since, lang) });
}

interface Props {
  claim: TaskClaim | null;
  canDecide: boolean;
  /** A free task is offered: the person decides it and is not the only one who can. */
  canTake: boolean;
  busy: boolean;
  lang: Lang;
  /** `takeFrom` when the task is taken over from another person. */
  onTake: (takeFrom?: string) => void;
  onRelease: () => void;
}

/** "I'll take it" above an open task: who has it and since when, giving it back and taking it over after a question. */
export function ClaimBar({ claim, canDecide, canTake, busy, lang, onTake, onRelease }: Props) {
  const t = useT();
  const c = useColors();
  // the question is about one holder: with another one it has to be asked again
  const [asked, setAsked] = useState<string | null>(null);
  if (!claim && !canTake) return null;
  const asking = Boolean(claim && !claim.mine && asked === claim.user_id);
  return (
    <View style={[styles.bar, { borderColor: c.border, backgroundColor: c.card }]}>
      {claim ? <Text style={[styles.text, { color: c.text }]}>{claimText(t, claim, lang)}</Text> : null}
      {!claim ? <Button kind="plain" label={t("claim.take")} disabled={busy} onPress={() => onTake()} /> : null}
      {claim?.mine ? <Button kind="plain" label={t("claim.release")} disabled={busy} onPress={onRelease} /> : null}
      {claim && !claim.mine && canDecide && !asking ? <Button kind="plain" label={t("claim.takeOver")} disabled={busy} onPress={() => setAsked(claim.user_id)} /> : null}
      {claim && asking ? (
        <>
          <Text accessibilityRole="alert" style={[styles.text, { color: c.text }]}>
            {t("claim.confirm", { name: holderName(t, claim) })}
          </Text>
          <Button label={t("claim.takeOver")} disabled={busy} onPress={() => onTake(claim.user_id)} />
          <Button kind="plain" label={t("claim.cancel")} onPress={() => setAsked(null)} />
        </>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: { padding: 12, borderRadius: 12, borderWidth: 1, gap: 10 },
  text: { fontSize: 14, lineHeight: 20 },
});
