import { describe, expect, it } from "vitest";
import { renderMarkdown } from "@/lib/markdown/pipeline";

describe("markdown extensions", () => {
  it("renders GitHub-style callouts", () => {
    const html = renderMarkdown("> [!WARNING]\n> Back up first.");
    expect(html).toContain("df-callout-warning");
    expect(html).toContain("df-callout-title");
    expect(html).toContain("Back up first.");
    expect(html).not.toContain("[!WARNING]");
  });

  it("leaves ordinary blockquotes alone", () => {
    expect(renderMarkdown("> just a quote")).not.toContain("df-callout");
  });

  it("expands known emoji shortcodes and ignores unknown ones", () => {
    const html = renderMarkdown("Ship it :rocket: and :notanemoji:");
    expect(html).toContain("🚀");
    expect(html).toContain(":notanemoji:");
  });

  it("does not touch code", () => {
    const html = renderMarkdown("`:rocket:` and ==x==\n\n```\n:rocket: ==y==\n```");
    expect(html).not.toContain("🚀");
    expect(html).not.toContain("<mark>y");
  });

  it("highlights ==text==", () => {
    expect(renderMarkdown("a ==key point== b")).toContain("<mark>key point</mark>");
  });

  it("strips YAML front matter", () => {
    const html = renderMarkdown("---\ntitle: X\nauthor: Y\n---\n\n# Hello");
    expect(html).toContain("Hello");
    expect(html).not.toContain("author");
    expect(html).not.toContain("<hr");
  });

  it("still sanitizes raw html", () => {
    expect(renderMarkdown("<script>alert(1)</script><sup>2</sup>")).not.toContain("<script");
  });
});
