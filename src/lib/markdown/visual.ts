import { Node, type AnyExtension, type JSONContent } from "@tiptap/core";
import Highlight from "@tiptap/extension-highlight";
import Image from "@tiptap/extension-image";
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table";
import { TaskItem, TaskList } from "@tiptap/extension-list";
import { Markdown, type MarkdownManager } from "@tiptap/markdown";
import StarterKit from "@tiptap/starter-kit";
import { splitSegments } from "@/lib/markdown/segments";

export const RAW_BLOCK = "rawBlock";

export const RawBlock = Node.create({
  name: RAW_BLOCK,
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  addAttributes() {
    return { markdown: { default: "" } };
  },
  parseHTML() {
    return [{ tag: "div[data-raw-block]" }];
  },
  renderHTML({ node }) {
    return ["div", { "data-raw-block": "", "data-markdown": String(node.attrs.markdown ?? "") }];
  },
});

export function visualExtensions(rawBlock: AnyExtension = RawBlock): AnyExtension[] {
  return [
    StarterKit.configure({ link: { openOnClick: false, autolink: false } }),
    Table,
    TableRow,
    TableHeader,
    TableCell,
    TaskList,
    TaskItem.configure({ nested: true }),
    Image,
    Highlight,
    Markdown,
    rawBlock,
  ];
}

export function markdownToVisualDoc(manager: MarkdownManager, markdown: string): JSONContent {
  const content: JSONContent[] = [];
  for (const segment of splitSegments(markdown)) {
    if (segment.kind === "raw") {
      content.push({ type: RAW_BLOCK, attrs: { markdown: segment.text } });
      continue;
    }
    const parsed = manager.parse(segment.text);
    content.push(...(parsed.content ?? []));
  }
  if (content.length === 0) content.push({ type: "paragraph" });
  return { type: "doc", content };
}

const ENTITIES: Record<string, string> = { "&amp;": "&", "&lt;": "<", "&gt;": ">" };

function unescapeEntities(text: string): string {
  return text.replace(/&(?:amp|lt|gt);/g, (m) => ENTITIES[m]);
}

export function visualDocToMarkdown(manager: MarkdownManager, doc: JSONContent): string {
  const parts: string[] = [];
  for (const node of doc.content ?? []) {
    const text =
      node.type === RAW_BLOCK
        ? String(node.attrs?.markdown ?? "")
        : unescapeEntities(manager.serialize({ type: "doc", content: [node] }));
    const trimmed = text.replace(/\n+$/, "");
    if (trimmed.trim()) parts.push(trimmed);
  }
  return parts.length ? `${parts.join("\n\n")}\n` : "";
}
