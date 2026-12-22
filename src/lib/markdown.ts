/**
 * A small Markdown reader for the text XBPM sends (tasks, answers of agents). The text is untrusted (an agent wrote
 * it), so it becomes a tree of known nodes, never HTML: the app draws only headings, paragraphs, lists, quotes, code,
 * tables, links and pictures, and a link or a picture is kept only when its address is safe.
 */

export type Inline =
  | { t: "text"; text: string }
  | { t: "bold"; children: Inline[] }
  | { t: "italic"; children: Inline[] }
  | { t: "code"; text: string }
  | { t: "link"; href: string; children: Inline[] }
  | { t: "image"; src: string; alt: string }
  | { t: "br" };

export type Block =
  | { t: "heading"; level: number; children: Inline[] }
  | { t: "paragraph"; children: Inline[] }
  | { t: "list"; ordered: boolean; start: number; items: { depth: number; children: Inline[] }[] }
  | { t: "quote"; blocks: Block[] }
  | { t: "code"; text: string }
  | { t: "table"; head: Inline[][]; rows: Inline[][][] }
  | { t: "hr" };

/** A link may open an https or http page, a mail address or a phone number. Nothing else (no `javascript:`). */
export function safeLink(href: string): string | null {
  const value = href.trim();
  return /^(https?:\/\/|mailto:|tel:)/i.test(value) ? value : null;
}

/** A picture is an address of XBPM (`/api/ext/v1/files/...`) or an https address. */
export function safeImage(src: string): string | null {
  const value = src.trim();
  return value.startsWith("/api/ext/v1/files/") || /^https:\/\//i.test(value) ? value : null;
}

const SPECIAL = /(\*\*|__|\*|_|`|!\[|\[|\\)/;

/** Inline Markdown: bold, italic, code, links, pictures, escapes and line breaks. */
export function parseInline(source: string, depth = 0): Inline[] {
  const out: Inline[] = [];
  let rest = source;
  const push = (text: string) => {
    if (!text) return;
    const last = out[out.length - 1];
    if (last?.t === "text") last.text += text;
    else out.push({ t: "text", text });
  };
  while (rest) {
    const at = rest.search(SPECIAL);
    if (at < 0) {
      push(rest);
      break;
    }
    push(rest.slice(0, at));
    rest = rest.slice(at);
    if (rest.startsWith("\\") && rest.length > 1) {
      push(rest[1]!);
      rest = rest.slice(2);
      continue;
    }
    if (rest.startsWith("`")) {
      const end = rest.indexOf("`", 1);
      if (end > 1) {
        out.push({ t: "code", text: rest.slice(1, end) });
        rest = rest.slice(end + 1);
        continue;
      }
    }
    const marker = rest.startsWith("**") ? "**" : rest.startsWith("__") ? "__" : rest[0] === "*" || rest[0] === "_" ? rest[0] : "";
    if (marker && depth < 6) {
      const end = rest.indexOf(marker, marker.length);
      // an underscore inside a word (snake_case) is not emphasis
      const inWord = marker === "_" && /\w$/.test(source.slice(0, source.length - rest.length));
      if (end > marker.length && !inWord) {
        const children = parseInline(rest.slice(marker.length, end), depth + 1);
        out.push({ t: marker.length === 2 ? "bold" : "italic", children });
        rest = rest.slice(end + marker.length);
        continue;
      }
    }
    const link = /^(!?)\[([^\]]*)\]\(((?:[^()\s]|\([^()\s]*\))+)(?:\s+"[^"]*")?\)/.exec(rest);
    if (link) {
      const [whole, bang, label, target] = link as unknown as [string, string, string, string];
      if (bang) {
        const src = safeImage(target);
        out.push(src ? { t: "image", src, alt: label } : { t: "text", text: label ? `[${label}]` : "" });
      } else {
        const href = safeLink(target);
        const children = parseInline(label, depth + 1);
        if (href) out.push({ t: "link", href, children });
        else out.push(...children);
      }
      rest = rest.slice(whole.length);
      continue;
    }
    push(rest[0]!);
    rest = rest.slice(1);
  }
  return out;
}

/** Cells of a table row (`\|` is a bar inside a cell). */
function cells(line: string): string[] {
  let text = line.trim();
  if (text.startsWith("|")) text = text.slice(1);
  if (text.endsWith("|") && !text.endsWith("\\|")) text = text.slice(0, -1);
  const out: string[] = [];
  let cell = "";
  for (let i = 0; i < text.length; i++) {
    const ch = text[i]!;
    if (ch === "\\" && text[i + 1] === "|") {
      cell += "|";
      i++;
    } else if (ch === "|") {
      out.push(cell.trim());
      cell = "";
    } else cell += ch;
  }
  out.push(cell.trim());
  return out;
}

const RULE = /^ {0,3}([-*_])( *\1){2,} *$/;
const FENCE = /^ {0,3}(```|~~~)/;
const HEADING = /^ {0,3}(#{1,6})\s+(.*?)\s*#*\s*$/;
const ITEM = /^(\s*)([-*+]|\d{1,9}[.)])\s+(.*)$/;
const TABLE_RULE = /^\s*\|?\s*:?-+:?\s*(\|\s*:?-+:?\s*)*\|?\s*$/;

/** Blocks of a Markdown text. */
export function parseMarkdown(source: string, depth = 0): Block[] {
  const lines = source.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;
  while (i < lines.length) {
    const line = lines[i]!;
    if (!line.trim()) {
      i++;
      continue;
    }
    const fence = FENCE.exec(line);
    if (fence) {
      const code: string[] = [];
      i++;
      while (i < lines.length && !lines[i]!.trimStart().startsWith(fence[1]!)) code.push(lines[i++]!);
      i++;
      blocks.push({ t: "code", text: code.join("\n") });
      continue;
    }
    const heading = HEADING.exec(line);
    if (heading) {
      blocks.push({ t: "heading", level: heading[1]!.length, children: parseInline(heading[2]!) });
      i++;
      continue;
    }
    if (RULE.test(line)) {
      blocks.push({ t: "hr" });
      i++;
      continue;
    }
    if (line.trimStart().startsWith(">") && depth < 4) {
      const quoted: string[] = [];
      while (i < lines.length && lines[i]!.trimStart().startsWith(">")) quoted.push(lines[i++]!.trimStart().replace(/^>\s?/, ""));
      blocks.push({ t: "quote", blocks: parseMarkdown(quoted.join("\n"), depth + 1) });
      continue;
    }
    if (line.includes("|") && i + 1 < lines.length && TABLE_RULE.test(lines[i + 1]!) && lines[i + 1]!.includes("-")) {
      const head = cells(line).map((c) => parseInline(c));
      i += 2;
      const rows: Inline[][][] = [];
      while (i < lines.length && lines[i]!.trim() && lines[i]!.includes("|")) {
        const row = cells(lines[i++]!).map((c) => parseInline(c));
        while (row.length < head.length) row.push([]);
        rows.push(row.slice(0, head.length));
      }
      blocks.push({ t: "table", head, rows });
      continue;
    }
    const item = ITEM.exec(line);
    if (item) {
      const ordered = /\d/.test(item[2]!);
      const items: { depth: number; children: Inline[] }[] = [];
      const start = ordered ? Number.parseInt(item[2]!, 10) : 1;
      while (i < lines.length) {
        const m = ITEM.exec(lines[i]!);
        if (m) {
          items.push({ depth: Math.min(Math.floor(m[1]!.replace(/\t/g, "    ").length / 2), 3), children: parseInline(m[3]!) });
          i++;
        } else if (lines[i]!.trim() && /^\s{2,}\S/.test(lines[i]!) && items.length) {
          // a wrapped line of the item above
          const last = items[items.length - 1]!;
          last.children = [...last.children, { t: "text", text: " " }, ...parseInline(lines[i]!.trim())];
          i++;
        } else break;
      }
      blocks.push({ t: "list", ordered, start, items });
      continue;
    }
    // paragraph: up to a blank line or the start of another block
    const para: string[] = [];
    while (i < lines.length && lines[i]!.trim() && !FENCE.test(lines[i]!) && !HEADING.test(lines[i]!) && !RULE.test(lines[i]!) && !lines[i]!.trimStart().startsWith(">") && !ITEM.test(lines[i]!)) {
      para.push(lines[i++]!);
      if (para.length > 0 && i < lines.length && lines[i]!.includes("|") && TABLE_RULE.test(lines[i + 1] ?? "x")) break;
    }
    if (!para.length) {
      // a line no rule above took (cannot start a paragraph): keep it as text so the loop always moves on
      para.push(lines[i++]!);
    }
    const children: Inline[] = [];
    para.forEach((p, n) => {
      if (n) children.push({ t: "br" });
      children.push(...parseInline(p.trim()));
    });
    blocks.push({ t: "paragraph", children });
  }
  return blocks;
}

/** Plain text of inline nodes (to copy, share or read aloud). */
export function plainText(nodes: Inline[]): string {
  return nodes
    .map((n) => {
      switch (n.t) {
        case "text":
        case "code":
          return n.text;
        case "bold":
        case "italic":
        case "link":
          return plainText(n.children);
        case "image":
          return n.alt;
        case "br":
          return "\n";
      }
    })
    .join("");
}
