import { describe, expect, it } from "vitest";
import { splitSegments } from "@/lib/markdown/segments";

const kinds = (md: string) => splitSegments(md).map((s) => s.kind);

describe("splitSegments", () => {
  it("keeps plain markdown native", () => {
    expect(kinds("# Title\n\nHello **world**\n\n- a\n- b\n\n| a | b |\n|---|---|\n| 1 | 2 |")).toEqual(["native", "native", "native", "native"]);
  });

  it("marks custom blocks raw and keeps their text verbatim", () => {
    const md = [
      "---\nnumbered: true\n---",
      "# T",
      "[TOC]",
      "> [!NOTE]\n> hi",
      "```chart\nL, V\nA, 1\n```",
      "```mermaid\ngraph LR; A-->B\n```",
      ":::columns\nA\n\n+++\nB\n:::",
      "Term\n: Definition",
      "<!-- pagebreak -->",
      "![a](x.png){width=50%}",
      "$$\nx^2\n$$",
    ].join("\n\n");
    const segs = splitSegments(md);
    expect(segs.map((s) => s.kind)).toEqual(["raw", "native", "raw", "raw", "raw", "raw", "raw", "raw", "raw", "raw", "raw"]);
    expect(segs[6].text).toBe(":::columns\nA\n\n+++\nB\n:::");
    expect(segs[3].text).toBe("> [!NOTE]\n> hi");
  });

  it("treats a paragraph with inline math, html or references as raw", () => {
    expect(kinds("Energy is $E=mc^2$ here")).toEqual(["raw"]);
    expect(kinds("H<sub>2</sub>O")).toEqual(["raw"]);
    expect(kinds("See [ref][1]\n\n[1]: https://x.test")).toEqual(["raw", "raw"]);
  });

  it("keeps normal quotes, code and aligned-less tables native; aligned tables raw", () => {
    expect(kinds("> quote\n\n```js\nx\n```")).toEqual(["native", "native"]);
    expect(kinds("| a |\n|:-:|\n| 1 |")).toEqual(["raw"]);
  });

  it("does not detect columns inside code fences", () => {
    expect(kinds("```\n:::columns\n:::\n```")).toEqual(["native"]);
  });
});
