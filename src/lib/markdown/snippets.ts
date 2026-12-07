export type MarkName = "bold" | "italic" | "strike" | "code" | "highlight";

export type InsertId =
  | "callout-note"
  | "callout-tip"
  | "callout-important"
  | "callout-warning"
  | "callout-caution"
  | "toc"
  | "columns-2"
  | "columns-3"
  | "chart-bar"
  | "chart-line"
  | "chart-pie"
  | "mermaid"
  | "deflist"
  | "figure"
  | "image-sized"
  | "pagebreak"
  | "math";

export type BadgeName = "todo" | "in-progress" | "review" | "done" | "blocked" | "new" | "draft" | "approved" | "rejected" | "high" | "medium" | "low";

export type EditorAction =
  | { type: "mark"; mark: MarkName }
  | { type: "heading"; level: 1 | 2 | 3 }
  | { type: "list"; kind: "bullet" | "ordered" | "task" }
  | { type: "quote" }
  | { type: "codeblock" }
  | { type: "link" }
  | { type: "image" }
  | { type: "table" }
  | { type: "hr" }
  | { type: "badge"; badge: BadgeName }
  | { type: "insert"; id: InsertId };

export interface EditorHandle {
  run(action: EditorAction): void;
  focus(): void;
}

export interface InsertDef {
  id: InsertId;
  label: string;
  group: "Callouts" | "Layout" | "Data" | "Figures" | "Structure";
  snippet: string;
}

const callout = (type: string) => `> [!${type}]\n> Write your ${type.toLowerCase()} here.`;

export const INSERTS: InsertDef[] = [
  { id: "callout-note", label: "Note", group: "Callouts", snippet: callout("NOTE") },
  { id: "callout-tip", label: "Tip", group: "Callouts", snippet: callout("TIP") },
  { id: "callout-important", label: "Important", group: "Callouts", snippet: callout("IMPORTANT") },
  { id: "callout-warning", label: "Warning", group: "Callouts", snippet: callout("WARNING") },
  { id: "callout-caution", label: "Caution", group: "Callouts", snippet: callout("CAUTION") },
  { id: "toc", label: "Table of contents", group: "Structure", snippet: "[TOC]" },
  { id: "pagebreak", label: "Page break", group: "Structure", snippet: "<!-- pagebreak -->" },
  { id: "deflist", label: "Definition list", group: "Structure", snippet: "Term\n: Definition of the term\n\nAnother term\n: Its definition" },
  { id: "columns-2", label: "Two columns", group: "Layout", snippet: ":::columns\nLeft column\n\n+++\nRight column\n:::" },
  { id: "columns-3", label: "Three columns", group: "Layout", snippet: ":::columns\nFirst\n\n+++\nSecond\n\n+++\nThird\n:::" },
  { id: "chart-bar", label: "Bar chart", group: "Data", snippet: "```chart\ntype: bar\ntitle: Revenue by quarter\nQuarter, Revenue, Cost\nQ1, 120, 80\nQ2, 150, 90\nQ3, 180, 100\n```" },
  { id: "chart-line", label: "Line chart", group: "Data", snippet: "```chart\ntype: line\ntitle: Monthly users\nMonth, Users\nJan, 120\nFeb, 180\nMar, 260\nApr, 310\n```" },
  { id: "chart-pie", label: "Pie chart", group: "Data", snippet: "```chart\ntype: pie\ntitle: Budget split\nArea, Share\nEngineering, 55\nMarketing, 25\nOperations, 20\n```" },
  { id: "mermaid", label: "Diagram (Mermaid)", group: "Data", snippet: "```mermaid\ngraph LR\n  A[Start] --> B{Decision}\n  B -->|Yes| C[Done]\n  B -->|No| A\n```" },
  { id: "math", label: "Math block", group: "Data", snippet: "$$\nE = mc^2\n$$" },
  { id: "figure", label: "Image with caption", group: "Figures", snippet: '![Describe the image](https://example.com/image.png "Figure 1. Caption text")' },
  { id: "image-sized", label: "Image with size", group: "Figures", snippet: "![Describe the image](https://example.com/image.png){width=60% align=center}" },
];

export function insertSnippet(id: InsertId): string {
  return INSERTS.find((i) => i.id === id)?.snippet ?? "";
}

export const BADGE_LABELS: Record<BadgeName, string> = {
  todo: "To do",
  "in-progress": "In progress",
  review: "In review",
  done: "Done",
  blocked: "Blocked",
  new: "New",
  draft: "Draft",
  approved: "Approved",
  rejected: "Rejected",
  high: "High",
  medium: "Medium",
  low: "Low",
};

export const TABLE_SNIPPET = "| Column A | Column B | Column C |\n| --- | --- | --- |\n| Cell | Cell | Cell |\n| Cell | Cell | Cell |";

export interface CheatEntry {
  title: string;
  syntax: string;
  note?: string;
}

export const CHEAT_SHEET: { group: string; entries: CheatEntry[] }[] = [
  {
    group: "Text",
    entries: [
      { title: "Bold, italic, strikethrough", syntax: "**bold**  *italic*  ~~strike~~" },
      { title: "Highlight", syntax: "==important==" },
      { title: "Inline code", syntax: "`code`" },
      { title: "Emoji", syntax: ":rocket: :white_check_mark: :bulb:" },
      { title: "Status badges", syntax: "{done} {in-progress} {blocked} {high}", note: "todo, in-progress, review, done, blocked, new, draft, approved, rejected, high, medium, low" },
    ],
  },
  {
    group: "Structure",
    entries: [
      { title: "Headings", syntax: "# Title\n## Section\n### Subsection" },
      { title: "Table of contents", syntax: "[TOC]\n[TOC 2-4]", note: "Lists headings with page numbers. Default is levels 2-3." },
      { title: "Numbered headings", syntax: "---\nnumbered: true\n---", note: "Put this at the very top of the document." },
      { title: "Definition list", syntax: "Term\n: Definition" },
      { title: "Page break", syntax: "<!-- pagebreak -->" },
      { title: "Task list", syntax: "- [ ] To do\n- [x] Done" },
    ],
  },
  {
    group: "Callouts and layout",
    entries: [
      { title: "Callout", syntax: "> [!NOTE]\n> Text", note: "NOTE, TIP, IMPORTANT, WARNING, CAUTION" },
      { title: "Columns", syntax: ":::columns\nLeft\n\n+++\nRight\n:::", note: "Up to four columns, separated by +++" },
    ],
  },
  {
    group: "Images and data",
    entries: [
      { title: "Image size and alignment", syntax: "![alt](url){width=50% align=center}", note: "width and height in % or px; align is left, center or right" },
      { title: "Figure caption", syntax: '![alt](url "Figure 1. Caption")', note: "The title becomes the caption." },
      { title: "Chart", syntax: "```chart\ntype: bar\ntitle: Sales\nQuarter, Revenue\nQ1, 120\nQ2, 150\n```", note: "type: bar, line or pie. Several columns make several series." },
      { title: "Diagram", syntax: "```mermaid\ngraph LR\n  A --> B\n```" },
      { title: "Math", syntax: "$E = mc^2$\n\n$$\n\\int_0^1 x\\,dx\n$$" },
    ],
  },
];
