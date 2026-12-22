import { useEffect, useState } from "react";
import { Image, Linking, ScrollView, StyleSheet, Text, View } from "react-native";
import { parseMarkdown, type Block, type Inline } from "../lib/markdown";
import { useSession } from "../lib/session";
import { useColors, type Palette } from "./ui";

/** A picture of a task: XBPM pictures need the person's access, so they are loaded with the token in a header. */
function Picture({ src, alt }: { src: string; alt: string }) {
  const c = useColors();
  const { client } = useSession();
  const [source, setSource] = useState<{ uri: string; headers?: Record<string, string> } | null | undefined>(
    src.startsWith("/") ? undefined : { uri: src },
  );
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!src.startsWith("/")) return;
    let alive = true;
    void (client?.imageSource(src) ?? Promise.resolve(null)).then(
      (s) => alive && setSource(s),
      () => alive && setSource(null),
    );
    return () => {
      alive = false;
    };
  }, [client, src]);
  if (source === null || failed) return <Text style={{ color: c.muted }}>{`[${alt || "obraz"}]`}</Text>;
  if (!source) return null;
  return <Image accessibilityLabel={alt} source={source} resizeMode="contain" onError={() => setFailed(true)} style={styles.image} />;
}

function Inlines({ nodes, c }: { nodes: Inline[]; c: Palette }) {
  return (
    <>
      {nodes.map((n, i) => {
        switch (n.t) {
          case "text":
            return <Text key={i}>{n.text}</Text>;
          case "br":
            return <Text key={i}>{"\n"}</Text>;
          case "bold":
            return (
              <Text key={i} style={styles.bold}>
                <Inlines nodes={n.children} c={c} />
              </Text>
            );
          case "italic":
            return (
              <Text key={i} style={styles.italic}>
                <Inlines nodes={n.children} c={c} />
              </Text>
            );
          case "code":
            return (
              <Text key={i} style={[styles.inlineCode, { backgroundColor: c.border }]}>
                {n.text}
              </Text>
            );
          case "link":
            return (
              <Text key={i} accessibilityRole="link" style={{ color: c.accent, textDecorationLine: "underline" }} onPress={() => void Linking.openURL(n.href)}>
                <Inlines nodes={n.children} c={c} />
              </Text>
            );
          case "image":
            // a picture cannot sit inside a line of text, so it shows as its description (the block draws it)
            return <Text key={i}>{n.alt ? `[${n.alt}]` : ""}</Text>;
        }
      })}
    </>
  );
}

/** Pictures found in the inline nodes, drawn under the paragraph they belong to. */
function pictures(nodes: Inline[]): { src: string; alt: string }[] {
  return nodes.flatMap((n) => (n.t === "image" ? [{ src: n.src, alt: n.alt }] : n.t === "bold" || n.t === "italic" || n.t === "link" ? pictures(n.children) : []));
}

function BlockView({ block, c }: { block: Block; c: Palette }) {
  switch (block.t) {
    case "heading":
      return (
        <Text accessibilityRole="header" style={[styles.heading, { color: c.text, fontSize: Math.max(22 - block.level * 2, 16) }]}>
          <Inlines nodes={block.children} c={c} />
        </Text>
      );
    case "paragraph":
      return (
        <View style={styles.gap}>
          <Text selectable style={[styles.text, { color: c.text }]}>
            <Inlines nodes={block.children} c={c} />
          </Text>
          {pictures(block.children).map((p, i) => (
            <Picture key={i} src={p.src} alt={p.alt} />
          ))}
        </View>
      );
    case "list":
      return (
        <View style={styles.list}>
          {block.items.map((item, i) => (
            <View key={i} style={[styles.item, { paddingLeft: item.depth * 16 }]}>
              <Text style={[styles.text, styles.bullet, { color: c.muted }]}>{block.ordered ? `${block.start + i}.` : "•"}</Text>
              <Text selectable style={[styles.text, styles.itemText, { color: c.text }]}>
                <Inlines nodes={item.children} c={c} />
              </Text>
            </View>
          ))}
        </View>
      );
    case "quote":
      return (
        <View style={[styles.quote, { borderLeftColor: c.border }]}>
          {block.blocks.map((b, i) => (
            <BlockView key={i} block={b} c={c} />
          ))}
        </View>
      );
    case "code":
      return (
        <ScrollView horizontal style={[styles.code, { backgroundColor: c.border }]}>
          <Text selectable style={[styles.mono, { color: c.text }]}>
            {block.text}
          </Text>
        </ScrollView>
      );
    case "table":
      return (
        <ScrollView horizontal>
          <View style={[styles.table, { borderColor: c.border }]}>
            {[block.head, ...block.rows].map((row, r) => (
              <View key={r} style={[styles.tr, { borderColor: c.border, backgroundColor: r === 0 ? c.card : undefined }]}>
                {row.map((cell, k) => (
                  <Text key={k} selectable style={[styles.td, { color: c.text, borderColor: c.border }, r === 0 ? styles.bold : null]}>
                    <Inlines nodes={cell} c={c} />
                  </Text>
                ))}
              </View>
            ))}
          </View>
        </ScrollView>
      );
    case "hr":
      return <View style={[styles.hr, { backgroundColor: c.border }]} />;
  }
}

/** Markdown from XBPM drawn with native components. Raw HTML is shown as text, links and pictures are checked. */
export function Markdown({ text }: { text: string }) {
  const c = useColors();
  const blocks = parseMarkdown(text);
  return (
    <View style={styles.root}>
      {blocks.map((b, i) => (
        <BlockView key={i} block={b} c={c} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { gap: 10 },
  gap: { gap: 8 },
  text: { fontSize: 16, lineHeight: 23 },
  heading: { fontWeight: "700", marginTop: 4 },
  bold: { fontWeight: "700" },
  italic: { fontStyle: "italic" },
  inlineCode: { fontFamily: "monospace", fontSize: 14 },
  list: { gap: 4 },
  item: { flexDirection: "row", gap: 8 },
  bullet: { minWidth: 20 },
  itemText: { flex: 1 },
  quote: { borderLeftWidth: 3, paddingLeft: 12, gap: 8 },
  code: { borderRadius: 8, padding: 10 },
  mono: { fontFamily: "monospace", fontSize: 13, lineHeight: 19 },
  table: { borderWidth: 1, borderRadius: 6 },
  tr: { flexDirection: "row", borderBottomWidth: 1 },
  td: { minWidth: 90, maxWidth: 220, padding: 8, fontSize: 14, borderRightWidth: 1 },
  hr: { height: 1 },
  image: { width: "100%", height: 220 },
});
