import type { Element, ElementContent, Root as HastRoot, Text } from "hast";
import { visit, SKIP } from "unist-util-visit";

export const CALLOUT_TYPES = {
  note: "Note",
  tip: "Tip",
  important: "Important",
  warning: "Warning",
  caution: "Caution",
} as const;

export type CalloutType = keyof typeof CALLOUT_TYPES;

export const EMOJI: Record<string, string> = {
  smile: "😄",
  grin: "😁",
  joy: "😂",
  wink: "😉",
  thinking: "🤔",
  "+1": "👍",
  thumbsup: "👍",
  "-1": "👎",
  thumbsdown: "👎",
  clap: "👏",
  pray: "🙏",
  rocket: "🚀",
  fire: "🔥",
  star: "⭐",
  sparkles: "✨",
  tada: "🎉",
  heart: "❤️",
  warning: "⚠️",
  white_check_mark: "✅",
  check: "✔️",
  x: "❌",
  bulb: "💡",
  memo: "📝",
  book: "📖",
  bug: "🐛",
  lock: "🔒",
  key: "🔑",
  mag: "🔍",
  chart_with_upwards_trend: "📈",
  moneybag: "💰",
  calendar: "📅",
  email: "📧",
  phone: "📞",
  pushpin: "📌",
  link: "🔗",
  zap: "⚡",
  hourglass: "⏳",
  trophy: "🏆",
  eyes: "👀",
  point_right: "👉",
};

const CALLOUT_MARKER = /^\s*\[!(note|tip|important|warning|caution)\]\s*/i;

function isElement(node: ElementContent): node is Element {
  return node.type === "element";
}

export function rehypeCallouts() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element) => {
      if (node.tagName !== "blockquote") return;
      const firstIndex = node.children.findIndex((c) => isElement(c) && c.tagName === "p");
      if (firstIndex < 0) return;
      const first = node.children[firstIndex] as Element;
      const lead = first.children[0];
      if (!lead || lead.type !== "text") return;
      const match = CALLOUT_MARKER.exec(lead.value);
      if (!match) return;
      const type = match[1].toLowerCase() as CalloutType;
      lead.value = lead.value.slice(match[0].length);
      if (!lead.value) first.children.shift();
      const next = first.children[0];
      if (next && next.type === "element" && next.tagName === "br") first.children.shift();
      if (first.children.length === 0) node.children.splice(firstIndex, 1);
      node.properties = { ...node.properties, className: ["df-callout", `df-callout-${type}`] };
      node.children.unshift({
        type: "element",
        tagName: "p",
        properties: { className: ["df-callout-title"] },
        children: [{ type: "text", value: CALLOUT_TYPES[type] }],
      });
    });
  };
}

const INLINE_PATTERN = /:([a-z0-9_+-]+):|==(?=\S)([^=\n]*?\S)==/g;

function expandText(value: string): ElementContent[] | null {
  const out: ElementContent[] = [];
  let last = 0;
  let changed = false;
  for (const m of value.matchAll(INLINE_PATTERN)) {
    const index = m.index ?? 0;
    let replacement: ElementContent | null = null;
    if (m[1] !== undefined) {
      const glyph = EMOJI[m[1]];
      if (glyph) replacement = { type: "text", value: glyph };
    } else if (m[2] !== undefined) {
      replacement = {
        type: "element",
        tagName: "mark",
        properties: {},
        children: [{ type: "text", value: m[2] }],
      };
    }
    if (!replacement) continue;
    if (index > last) out.push({ type: "text", value: value.slice(last, index) });
    out.push(replacement);
    last = index + m[0].length;
    changed = true;
  }
  if (!changed) return null;
  if (last < value.length) out.push({ type: "text", value: value.slice(last) });
  return out;
}

export function rehypeInlineExtras() {
  return (tree: HastRoot) => {
    visit(tree, (node, index, parent) => {
      if (node.type === "element" && (node.tagName === "code" || node.tagName === "pre")) return SKIP;
      if (node.type !== "text" || !parent || index === undefined) return;
      const expanded = expandText((node as Text).value);
      if (!expanded) return;
      parent.children.splice(index, 1, ...(expanded as never[]));
      return index + expanded.length;
    });
  };
}

export function stripFrontMatter(markdown: string): string {
  return markdown.replace(/^﻿?---[ \t]*\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/, "");
}
