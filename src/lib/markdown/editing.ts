import type { EditorView } from "@codemirror/view";
import { insertSnippet, TABLE_SNIPPET, type EditorAction, type MarkName } from "@/lib/markdown/snippets";

const MARKS: Record<MarkName, [string, string]> = {
  bold: ["**", "**"],
  italic: ["*", "*"],
  strike: ["~~", "~~"],
  code: ["`", "`"],
  highlight: ["==", "=="],
};

export interface TextEdit {
  from: number;
  to: number;
  insert: string;
  selectFrom: number;
  selectTo: number;
}

export function wrapEdit(doc: string, from: number, to: number, open: string, close: string, placeholder = "text"): TextEdit {
  const selected = doc.slice(from, to);
  const before = doc.slice(Math.max(0, from - open.length), from);
  const after = doc.slice(to, to + close.length);
  if (before === open && after === close) {
    return { from: from - open.length, to: to + close.length, insert: selected, selectFrom: from - open.length, selectTo: from - open.length + selected.length };
  }
  const inner = selected || placeholder;
  return { from, to, insert: `${open}${inner}${close}`, selectFrom: from + open.length, selectTo: from + open.length + inner.length };
}

export function lineRange(doc: string, from: number, to: number): { start: number; end: number } {
  const start = doc.lastIndexOf("\n", from - 1) + 1;
  const nl = doc.indexOf("\n", to);
  return { start, end: nl === -1 ? doc.length : nl };
}

export function prefixLinesEdit(doc: string, from: number, to: number, prefixFor: (index: number) => string, strip: RegExp): TextEdit {
  const { start, end } = lineRange(doc, from, to);
  const lines = doc.slice(start, end).split("\n");
  const prefixes = lines.map((_, i) => prefixFor(i));
  const allHave = lines.every((l, i) => l.startsWith(prefixes[i]) && prefixes[i] !== "");
  const next = lines.map((l, i) => (allHave ? l.slice(prefixes[i].length) : `${prefixes[i]}${l.replace(strip, "")}`));
  const insert = next.join("\n");
  return { from: start, to: end, insert, selectFrom: start, selectTo: start + insert.length };
}

export function blockInsertEdit(doc: string, from: number, to: number, block: string): TextEdit {
  const { start, end } = lineRange(doc, from, to);
  const empty = doc.slice(start, end).trim() === "";
  let at = end;
  let replaceTo = end;
  let prefix = "\n\n";
  if (empty) {
    at = start;
    const prevLine = start > 0 ? doc.slice(doc.lastIndexOf("\n", start - 2) + 1, start - 1) : null;
    prefix = prevLine !== null && prevLine.trim() !== "" ? "\n" : "";
    replaceTo = end;
  }
  const suffix = doc.slice(replaceTo).startsWith("\n\n") ? "" : "\n";
  const insert = `${prefix}${block}${suffix}`;
  const selectFrom = at + prefix.length;
  return { from: at, to: replaceTo, insert, selectFrom, selectTo: selectFrom + block.length };
}

export function editFor(doc: string, from: number, to: number, action: EditorAction, urlPrompt: (label: string) => string | null): TextEdit | null {
  switch (action.type) {
    case "mark": {
      const [open, close] = MARKS[action.mark];
      return wrapEdit(doc, from, to, open, close);
    }
    case "heading": {
      const hashes = "#".repeat(action.level);
      const { start, end } = lineRange(doc, from, to);
      const line = doc.slice(start, end);
      const same = new RegExp(`^${hashes}\\s`).test(line);
      const text = line.replace(/^#{1,6}\s+/, "");
      const insert = same ? text : `${hashes} ${text}`;
      return { from: start, to: end, insert, selectFrom: start + insert.length, selectTo: start + insert.length };
    }
    case "list": {
      if (action.kind === "ordered") return prefixLinesEdit(doc, from, to, (i) => `${i + 1}. `, /^(\d+\.\s+|[-*+]\s+(\[[ xX]\]\s+)?)/);
      const prefix = action.kind === "task" ? "- [ ] " : "- ";
      return prefixLinesEdit(doc, from, to, () => prefix, /^(\d+\.\s+|[-*+]\s+(\[[ xX]\]\s+)?)/);
    }
    case "quote":
      return prefixLinesEdit(doc, from, to, () => "> ", /^>\s?/);
    case "codeblock": {
      const selected = doc.slice(from, to) || "code";
      const insert = `\`\`\`\n${selected}\n\`\`\``;
      return { from, to, insert, selectFrom: from + 4, selectTo: from + 4 + selected.length };
    }
    case "link": {
      const url = urlPrompt("Link address");
      if (!url) return null;
      const label = doc.slice(from, to) || "link text";
      const insert = `[${label}](${url})`;
      return { from, to, insert, selectFrom: from + 1, selectTo: from + 1 + label.length };
    }
    case "image": {
      const url = urlPrompt("Image address");
      if (!url) return null;
      const alt = doc.slice(from, to) || "Describe the image";
      const insert = `![${alt}](${url})`;
      return { from, to, insert, selectFrom: from + 2, selectTo: from + 2 + alt.length };
    }
    case "table":
      return blockInsertEdit(doc, from, to, TABLE_SNIPPET);
    case "hr":
      return blockInsertEdit(doc, from, to, "---");
    case "badge": {
      const insert = `{${action.badge}}`;
      return { from, to, insert, selectFrom: from + insert.length, selectTo: from + insert.length };
    }
    case "insert":
      return blockInsertEdit(doc, from, to, insertSnippet(action.id));
  }
}

export function applyMarkdownAction(view: EditorView, action: EditorAction): void {
  const { from, to } = view.state.selection.main;
  const doc = view.state.doc.toString();
  const edit = editFor(doc, from, to, action, (label) => (typeof window === "undefined" ? null : window.prompt(label, "https://")));
  if (!edit) return;
  view.dispatch({
    changes: { from: edit.from, to: edit.to, insert: edit.insert },
    selection: { anchor: edit.selectFrom, head: edit.selectTo },
    scrollIntoView: true,
  });
  view.focus();
}
