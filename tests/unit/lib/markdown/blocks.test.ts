import { describe, expect, it } from "vitest";
import { parseChart } from "@/lib/markdown/chart";
import { parseFrontMatter, setFrontMatterKey } from "@/lib/markdown/frontmatter";
import { renderMarkdown } from "@/lib/markdown/pipeline";

describe("headings, numbering and TOC", () => {
  const doc = "# Title\n\n[TOC]\n\n## Intro\n\n### Detail\n\n## Intro\n\n## Next";

  it("adds stable, deduplicated heading ids", () => {
    const html = renderMarkdown(doc);
    expect(html).toContain('id="df-intro"');
    expect(html).toContain('id="df-intro-1"');
  });

  it("builds a linked contents list with page placeholders", () => {
    const html = renderMarkdown(doc);
    expect(html).toContain("df-toc-title");
    expect(html).toContain('href="#df-intro"');
    expect(html).toContain('class="df-toc-page" data-target="df-intro"');
  });

  it("honors a TOC level range", () => {
    const html = renderMarkdown("[TOC 2-2]\n\n## A\n\n### B");
    expect(html).toContain('data-target="df-a"');
    expect(html).not.toContain('data-target="df-b"');
  });

  it("drops the marker when there are no headings", () => {
    expect(renderMarkdown("[TOC]\n\ntext")).not.toContain("[TOC]");
  });

  it("numbers headings when front matter asks for it", () => {
    const html = renderMarkdown("---\nnumbered: true\n---\n\n# T\n\n## A\n\n### B\n\n## C");
    expect(html).toContain('<span class="df-num">1 </span>');
    expect(html).toContain('<span class="df-num">1.1 </span>');
    expect(html).toContain('<span class="df-num">2 </span>');
  });

  it("does not number without the option", () => {
    expect(renderMarkdown("# T\n\n## A")).not.toContain("df-num");
  });
});

describe("images", () => {
  it("applies width and alignment attributes", () => {
    const html = renderMarkdown("![logo](https://x.test/a.png){width=50% align=center}");
    expect(html).toContain("width:50%");
    expect(html).toContain("margin-left:auto");
    expect(html).not.toContain("{width");
  });

  it("ignores unsafe sizes", () => {
    const html = renderMarkdown("![a](https://x.test/a.png){width=expression(1)}");
    expect(html).not.toContain("expression");
  });

  it("wraps captioned images in a figure", () => {
    const html = renderMarkdown('![alt](https://x.test/a.png "Figure 1. Revenue")');
    expect(html).toContain("<figure");
    expect(html).toContain("<figcaption>Figure 1. Revenue</figcaption>");
  });
});

describe("definition lists", () => {
  it("renders term and definitions", () => {
    const html = renderMarkdown("API\n: Application programming interface\n: A contract\n\nSLA\n: Service level agreement");
    expect(html).toContain("<dl");
    expect(html).toContain("<dt>API</dt>");
    expect(html).toContain("<dd>Application programming interface</dd>");
    expect(html).toContain("<dt>SLA</dt>");
  });

  it("leaves normal paragraphs alone", () => {
    expect(renderMarkdown("plain: text\nmore")).not.toContain("<dl");
  });
});

describe("columns", () => {
  it("splits content into columns", () => {
    const html = renderMarkdown(":::columns\nLeft **a**\n\n+++\nRight b\n:::");
    expect(html).toContain("df-columns-2");
    expect(html.match(/df-column"/g)?.length).toBe(2);
    expect(html).toContain("<strong>a</strong>");
  });

  it("ignores markers inside code fences", () => {
    expect(renderMarkdown("```\n:::columns\n```")).not.toContain("df-columns");
  });
});

describe("badges", () => {
  it("renders status chips", () => {
    const html = renderMarkdown("Task {done} and {blocked} but not {nope}");
    expect(html).toContain("df-badge-done");
    expect(html).toContain("df-badge-blocked");
    expect(html).toContain("{nope}");
  });
});

describe("charts", () => {
  it("parses options and rows", () => {
    const spec = parseChart("type: line\ntitle: Sales\nQ, A, B\nQ1, 1, 2\nQ2, 3, 4");
    expect(spec).toMatchObject({ type: "line", title: "Sales", labels: ["Q1", "Q2"] });
    expect(spec?.series[1].values).toEqual([2, 4]);
  });

  it("renders bar, line and pie as svg", () => {
    for (const type of ["bar", "line", "pie"]) {
      const html = renderMarkdown(`\`\`\`chart\ntype: ${type}\ntitle: T\nL, V\nA, 3\nB, 5\n\`\`\``);
      expect(html).toContain("<svg");
      expect(html).toContain("df-chart");
    }
  });

  it("shows a friendly error for bad data", () => {
    expect(renderMarkdown("```chart\nnothing\n```")).toContain("Chart needs");
  });

  it("escapes labels", () => {
    const html = renderMarkdown("```chart\nL, V\n<img src=x onerror=1>, 3\n```");
    expect(html).not.toContain("<img");
  });
});

describe("front matter helpers", () => {
  it("parses keys", () => {
    expect(parseFrontMatter("---\nNumbered: true\n---\nbody").meta).toEqual({ numbered: "true" });
  });

  it("sets and removes keys", () => {
    const on = setFrontMatterKey("# Hi", "numbered", "true");
    expect(on).toBe("---\nnumbered: true\n---\n\n# Hi");
    expect(setFrontMatterKey(on, "numbered", null)).toBe("# Hi");
  });
});
