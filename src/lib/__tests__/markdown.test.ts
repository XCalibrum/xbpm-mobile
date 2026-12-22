import { parseInline, parseMarkdown, plainText, safeImage, safeLink } from "../markdown";

describe("inline", () => {
  it("reads bold, italic, code and a link", () => {
    expect(parseInline("a **b** *c* `d` [e](https://x.pl)")).toEqual([
      { t: "text", text: "a " },
      { t: "bold", children: [{ t: "text", text: "b" }] },
      { t: "text", text: " " },
      { t: "italic", children: [{ t: "text", text: "c" }] },
      { t: "text", text: " " },
      { t: "code", text: "d" },
      { t: "text", text: " " },
      { t: "link", href: "https://x.pl", children: [{ t: "text", text: "e" }] },
    ]);
  });

  it("drops the address of a dangerous link but keeps its text", () => {
    expect(parseInline("[klik](javascript:alert(1))")).toEqual([{ t: "text", text: "klik" }]);
    expect(parseInline("[x](data:text/html,<b>)")).toEqual([{ t: "text", text: "x" }]);
    expect(safeLink("JaVaScRiPt:alert(1)")).toBeNull();
    expect(safeLink("mailto:a@b.pl")).toBe("mailto:a@b.pl");
  });

  it("keeps only own and https pictures", () => {
    expect(safeImage("/api/ext/v1/files/abc")).toBe("/api/ext/v1/files/abc");
    expect(safeImage("http://x.pl/a.png")).toBeNull();
    expect(safeImage("file:///etc/passwd")).toBeNull();
    expect(parseInline("![a](http://x.pl/a.png)")).toEqual([{ t: "text", text: "[a]" }]);
  });

  it("does not take snake_case for emphasis and honours escapes", () => {
    expect(plainText(parseInline("pole_nazwa_x i \\*gwiazdka\\*"))).toBe("pole_nazwa_x i *gwiazdka*");
  });

  it("leaves an unclosed marker as text", () => {
    expect(plainText(parseInline("**niezamknięte i `kod"))).toBe("**niezamknięte i `kod");
  });
});

describe("blocks", () => {
  it("reads headings, paragraphs and a rule", () => {
    const blocks = parseMarkdown("# Tytuł\n\nPierwsza\ndruga linia\n\n---\n\n### Mały");
    expect(blocks.map((b) => b.t)).toEqual(["heading", "paragraph", "hr", "heading"]);
    expect(blocks[0]).toMatchObject({ level: 1 });
    expect(blocks[3]).toMatchObject({ level: 3 });
    expect(blocks[1]).toMatchObject({ children: [{ t: "text", text: "Pierwsza" }, { t: "br" }, { t: "text", text: "druga linia" }] });
  });

  it("reads bullet, numbered and nested lists", () => {
    const [bullets, numbers] = parseMarkdown("- a\n- b\n  - c\n\n3. x\n4. y");
    expect(bullets).toMatchObject({ t: "list", ordered: false });
    expect((bullets as { items: { depth: number }[] }).items.map((i) => i.depth)).toEqual([0, 0, 1]);
    expect(numbers).toMatchObject({ t: "list", ordered: true, start: 3 });
  });

  it("reads a code fence without touching its content", () => {
    const [code] = parseMarkdown("```\n<script>alert(1)</script>\n**nie pogrubiaj**\n```");
    expect(code).toEqual({ t: "code", text: "<script>alert(1)</script>\n**nie pogrubiaj**" });
  });

  it("reads a quote with a paragraph inside", () => {
    const [quote] = parseMarkdown("> cytat\n> dalej");
    expect(quote).toMatchObject({ t: "quote", blocks: [{ t: "paragraph" }] });
  });

  it("reads a table and pads short rows", () => {
    const [table] = parseMarkdown("| A | B |\n|---|:-:|\n| 1 | 2 |\n| 3 |");
    expect(table).toMatchObject({ t: "table" });
    const t = table as { head: unknown[]; rows: unknown[][] };
    expect(t.head).toHaveLength(2);
    expect(t.rows).toHaveLength(2);
    expect(t.rows[1]).toHaveLength(2);
  });

  it("shows raw HTML as plain text", () => {
    const [p] = parseMarkdown('<img src=x onerror="alert(1)">');
    expect(p).toMatchObject({ t: "paragraph", children: [{ t: "text", text: '<img src=x onerror="alert(1)">' }] });
  });

  it("always finishes, also on deeply nested or odd input", () => {
    expect(() => parseMarkdown(">>>>>>>>>>>>>>>> a\n|\n|---|\n" + "*".repeat(500) + "\n" + "[".repeat(500))).not.toThrow();
    expect(parseMarkdown("")).toEqual([]);
  });
});
