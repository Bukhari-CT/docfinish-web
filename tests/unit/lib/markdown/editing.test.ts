import { describe, expect, it } from "vitest";
import { blockInsertEdit, editFor, prefixLinesEdit, wrapEdit, type TextEdit } from "@/lib/markdown/editing";

const apply = (doc: string, e: TextEdit) => doc.slice(0, e.from) + e.insert + doc.slice(e.to);
const noPrompt = () => "https://x.test";

describe("markdown editing helpers", () => {
  it("wraps and unwraps a selection", () => {
    const wrapped = wrapEdit("hello world", 6, 11, "**", "**");
    expect(apply("hello world", wrapped)).toBe("hello **world**");
    const doc = "hello **world**";
    expect(apply(doc, wrapEdit(doc, 8, 13, "**", "**"))).toBe("hello world");
  });

  it("inserts a placeholder with nothing selected", () => {
    const e = wrapEdit("", 0, 0, "==", "==");
    expect(apply("", e)).toBe("==text==");
    expect([e.selectFrom, e.selectTo]).toEqual([2, 6]);
  });

  it("toggles heading level on the line", () => {
    const e = editFor("Title", 2, 2, { type: "heading", level: 2 }, noPrompt)!;
    expect(apply("Title", e)).toBe("## Title");
    const again = editFor("## Title", 3, 3, { type: "heading", level: 2 }, noPrompt)!;
    expect(apply("## Title", again)).toBe("Title");
    const change = editFor("# Title", 3, 3, { type: "heading", level: 3 }, noPrompt)!;
    expect(apply("# Title", change)).toBe("### Title");
  });

  it("prefixes and unprefixes selected lines", () => {
    const doc = "a\nb";
    const on = prefixLinesEdit(doc, 0, 3, () => "- ", /^[-*]\s+/);
    expect(apply(doc, on)).toBe("- a\n- b");
    expect(apply("- a\n- b", prefixLinesEdit("- a\n- b", 0, 7, () => "- ", /^[-*]\s+/))).toBe("a\nb");
  });

  it("numbers ordered lists and switches from bullets", () => {
    const e = editFor("- a\n- b", 0, 7, { type: "list", kind: "ordered" }, noPrompt)!;
    expect(apply("- a\n- b", e)).toBe("1. a\n2. b");
  });

  it("inserts blocks separated by blank lines", () => {
    expect(apply("para", blockInsertEdit("para", 4, 4, "[TOC]"))).toBe("para\n\n[TOC]\n");
    expect(apply("para\n\nnext", blockInsertEdit("para\n\nnext", 4, 4, "[TOC]"))).toBe("para\n\n[TOC]\n\nnext");
    expect(apply("", blockInsertEdit("", 0, 0, "[TOC]"))).toBe("[TOC]\n");
  });

  it("builds links and images from a prompted url", () => {
    expect(apply("go", editFor("go", 0, 2, { type: "link" }, noPrompt)!)).toBe("[go](https://x.test)");
    expect(editFor("go", 0, 2, { type: "link" }, () => null)).toBeNull();
    expect(apply("", editFor("", 0, 0, { type: "image" }, noPrompt)!)).toBe("![Describe the image](https://x.test)");
  });

  it("inserts badges inline", () => {
    expect(apply("Task ", editFor("Task ", 5, 5, { type: "badge", badge: "done" }, noPrompt)!)).toBe("Task {done}");
  });
});
