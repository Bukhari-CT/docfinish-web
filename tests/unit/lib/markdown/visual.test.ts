// @vitest-environment jsdom
import { Editor } from "@tiptap/core";
import { describe, expect, it } from "vitest";
import { markdownToVisualDoc, visualDocToMarkdown, visualExtensions } from "@/lib/markdown/visual";

function roundTrip(markdown: string): string {
  const editor = new Editor({ extensions: visualExtensions(), content: "" });
  const manager = editor.markdown!;
  const doc = markdownToVisualDoc(manager, markdown);
  editor.commands.setContent(doc);
  const out = visualDocToMarkdown(manager, editor.getJSON());
  editor.destroy();
  return out;
}

describe("visual editor round trip", () => {
  it("preserves custom blocks byte for byte", () => {
    const md = [
      "---\nnumbered: true\n---",
      "# Title",
      "[TOC]",
      "> [!TIP]\n> Use it :rocket: ==now== {done}",
      "```chart\ntype: bar\nL, V\nA, 1\n```",
      ":::columns\nLeft\n\n+++\nRight\n:::",
      "Term\n: Definition",
      "<!-- pagebreak -->",
      "![a](x.png){width=50%}",
    ].join("\n\n");
    const out = roundTrip(md);
    for (const part of md.split("\n\n")) expect(out).toContain(part);
  });

  it("preserves everyday markdown semantically", () => {
    const md = [
      "# Heading",
      "Some **bold**, *italic*, `code` and a [link](https://x.test).",
      "- one\n- two\n  - nested",
      "1. first\n2. second",
      "- [ ] todo\n- [x] done",
      "> quoted text",
      "```js\nconst a = 1;\n```",
      "| a | b |\n| --- | --- |\n| 1 | 2 |",
      "---",
      "![alt](https://x.test/i.png)",
    ].join("\n\n");
    const out = roundTrip(md);
    expect(out).toContain("# Heading");
    expect(out).toContain("**bold**");
    expect(out).toContain("*italic*");
    expect(out).toContain("`code`");
    expect(out).toContain("[link](https://x.test)");
    expect(out).toMatch(/- one/);
    expect(out).toMatch(/1\. first/);
    expect(out).toContain("- [ ] todo");
    expect(out).toContain("- [x] done");
    expect(out).toContain("> quoted text");
    expect(out).toContain("```js\nconst a = 1;\n```");
    expect(out).toMatch(/\| a\s*\| b\s*\|/);
    expect(out).toContain("![alt](https://x.test/i.png)");
  });

  it("does not corrupt inline extras in ordinary paragraphs", () => {
    const out = roundTrip("Ship :rocket: and ==mark== with {done} today");
    expect(out).toContain(":rocket:");
    expect(out).toContain("==mark==");
    expect(out).toContain("{done}");
  });

  it("keeps ampersands and angle brackets as typed", () => {
    const out = roundTrip("Strategy & Finance, 5 < 6 > 4\n\n```html\n<div>a && b</div>\n```");
    expect(out).toContain("Strategy & Finance, 5 < 6 > 4");
    expect(out).toContain("<div>a && b</div>");
    expect(out).not.toContain("&amp;");
  });

  it("is idempotent", () => {
    const md = "# T\n\ntext **b**\n\n- a\n- b\n\n[TOC]\n";
    const once = roundTrip(md);
    expect(roundTrip(once)).toBe(once);
  });
});
