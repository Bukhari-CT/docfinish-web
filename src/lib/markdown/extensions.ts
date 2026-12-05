import type { Element, ElementContent, Root as HastRoot, Text } from "hast";
import type { VFile } from "vfile";
import { visit, SKIP } from "unist-util-visit";
import { chartElement, parseChart } from "@/lib/markdown/chart";
import { isTruthy } from "@/lib/markdown/frontmatter";
import { COLUMNS_END, COLUMNS_SEP, COLUMNS_START } from "@/lib/markdown/layout";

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

export const BADGES: Record<string, string> = {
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

const INLINE_PATTERN = /:([a-z0-9_+-]+):|==(?=\S)([^=\n]*?\S)==|\{(todo|in-progress|review|done|blocked|new|draft|approved|rejected|high|medium|low)\}/g;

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
    } else if (m[3] !== undefined) {
      replacement = {
        type: "element",
        tagName: "span",
        properties: { className: ["df-badge", `df-badge-${m[3]}`] },
        children: [{ type: "text", value: BADGES[m[3]] }],
      };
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

type Parent = { children: ElementContent[] };

function textOf(node: ElementContent): string {
  if (node.type === "text") return node.value;
  if (node.type === "element") return node.children.map(textOf).join("");
  return "";
}

export function slugify(value: string): string {
  const slug = value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-");
  return slug || "section";
}

export const HEADING_ID_PREFIX = "df-";

interface HeadingInfo {
  id: string;
  level: number;
  text: string;
  number: string;
}

function collectHeadings(tree: HastRoot, numbered: boolean): HeadingInfo[] {
  const seen = new Map<string, number>();
  const counters = [0, 0, 0, 0, 0, 0];
  const out: HeadingInfo[] = [];
  visit(tree, "element", (node: Element) => {
    const m = /^h([1-6])$/.exec(node.tagName);
    if (!m) return;
    const level = Number(m[1]);
    const text = textOf(node).trim();
    const base = slugify(text);
    const n = seen.get(base) ?? 0;
    seen.set(base, n + 1);
    const id = `${HEADING_ID_PREFIX}${n === 0 ? base : `${base}-${n}`}`;
    node.properties = { ...node.properties, id };
    let number = "";
    if (numbered && level >= 2) {
      counters[level - 1] += 1;
      for (let k = level; k < 6; k++) counters[k] = 0;
      number = counters.slice(1, level).join(".");
      node.children.unshift({
        type: "element",
        tagName: "span",
        properties: { className: ["df-num"] },
        children: [{ type: "text", value: `${number} ` }],
      });
    }
    out.push({ id, level, text, number });
  });
  return out;
}

const TOC_MARKER = /^\[(?:TOC|toc)(?:\s+([1-6])(?:\s*-\s*([1-6]))?)?\]$/;

export function rehypeHeadingsAndToc() {
  return (tree: HastRoot, file: VFile) => {
    const meta = (file.data as { meta?: Record<string, string> }).meta ?? {};
    const headings = collectHeadings(tree, isTruthy(meta["numbered"]));
    const splice = (parent: Parent) => {
      for (let i = 0; i < parent.children.length; i++) {
        const node = parent.children[i];
        if (node.type !== "element") continue;
        if (node.tagName === "p" && node.children.length === 1 && node.children[0].type === "text") {
          const m = TOC_MARKER.exec(node.children[0].value.trim());
          if (m) {
            const from = m[1] ? Number(m[1]) : 2;
            const to = m[2] ? Number(m[2]) : m[1] ? from : 3;
            const entries = headings.filter((h) => h.level >= from && h.level <= to);
            const list: Element = {
              type: "element",
              tagName: "ul",
              properties: { className: ["df-toc"] },
              children: entries.map(
                (h): Element => ({
                  type: "element",
                  tagName: "li",
                  properties: { className: [`df-toc-l${h.level - from + 1}`] },
                  children: [
                    {
                      type: "element",
                      tagName: "a",
                      properties: { href: `#${h.id}` },
                      children: [
                        { type: "element", tagName: "span", properties: { className: ["df-toc-text"] }, children: [{ type: "text", value: `${h.number ? `${h.number} ` : ""}${h.text}` }] },
                        { type: "element", tagName: "span", properties: { className: ["df-toc-leader"] }, children: [] },
                        { type: "element", tagName: "span", properties: { className: ["df-toc-page"], dataTarget: h.id }, children: [{ type: "text", value: "0" }] },
                      ],
                    },
                  ],
                }),
              ),
            };
            const title: Element = {
              type: "element",
              tagName: "p",
              properties: { className: ["df-toc-title"] },
              children: [{ type: "text", value: "Contents" }],
            };
            parent.children.splice(i, 1, ...(entries.length ? [title, list] : []));
            i += entries.length ? 1 : -1;
            continue;
          }
        }
        splice(node);
      }
    };
    splice(tree as unknown as Parent);
  };
}

function onlyText(node: ElementContent, value: string): boolean {
  return node.type === "element" && node.tagName === "p" && node.children.length === 1 && node.children[0].type === "text" && node.children[0].value.trim() === value;
}

export function rehypeColumns() {
  return (tree: HastRoot) => {
    const walk = (parent: Parent) => {
      for (let i = 0; i < parent.children.length; i++) {
        const node = parent.children[i];
        if (!onlyText(node, COLUMNS_START)) {
          if (node.type === "element") walk(node);
          continue;
        }
        let end = -1;
        for (let j = i + 1; j < parent.children.length; j++) {
          if (onlyText(parent.children[j], COLUMNS_END)) {
            end = j;
            break;
          }
        }
        if (end < 0) continue;
        const inner = parent.children.slice(i + 1, end);
        const cols: ElementContent[][] = [[]];
        for (const child of inner) {
          if (onlyText(child, COLUMNS_SEP)) cols.push([]);
          else cols[cols.length - 1].push(child);
        }
        const count = Math.min(Math.max(cols.length, 1), 4);
        const block: Element = {
          type: "element",
          tagName: "div",
          properties: { className: ["df-columns", `df-columns-${count}`] },
          children: cols.slice(0, count).map(
            (c): Element => ({ type: "element", tagName: "div", properties: { className: ["df-column"] }, children: c }),
          ),
        };
        parent.children.splice(i, end - i + 1, block);
      }
    };
    walk(tree as unknown as Parent);
  };
}

export function rehypeDefinitionLists() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "p" || !parent || index === undefined) return;
      const lines: ElementContent[][] = [[]];
      for (const child of node.children) {
        if (child.type === "text" && child.value.includes("\n")) {
          const parts = child.value.split("\n");
          parts.forEach((part, k) => {
            if (k > 0) lines.push([]);
            if (part) lines[lines.length - 1].push({ type: "text", value: part });
          });
        } else {
          lines[lines.length - 1].push(child);
        }
      }
      if (lines.length < 2) return;
      const isDef = (l: ElementContent[]) => l[0]?.type === "text" && /^:\s+/.test(l[0].value);
      if (isDef(lines[0]) || !lines.some(isDef)) return;
      const children: ElementContent[] = [];
      let sawTerm = false;
      for (const line of lines) {
        if (isDef(line)) {
          if (!sawTerm) return;
          const first = line[0] as Text;
          const content = [{ ...first, value: first.value.replace(/^:\s+/, "") } as ElementContent, ...line.slice(1)];
          children.push({ type: "element", tagName: "dd", properties: {}, children: content });
        } else if (line.length) {
          sawTerm = true;
          children.push({ type: "element", tagName: "dt", properties: {}, children: line });
        }
      }
      parent.children[index] = { type: "element", tagName: "dl", properties: { className: ["df-deflist"] }, children };
      return SKIP;
    });
  };
}

const IMG_ATTRS = /^\{([^}]*)\}/;

function sizeValue(v: string | undefined): string | null {
  if (!v) return null;
  const m = /^(\d{1,4})(%|px)?$/.exec(v);
  if (!m) return null;
  const n = Number(m[1]);
  if (m[2] === "%") return n > 0 && n <= 100 ? `${n}%` : null;
  return n > 0 ? `${n}px` : null;
}

export function rehypeImages() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "p" || !parent || index === undefined) return;
      const kids = node.children;
      for (let i = 0; i < kids.length; i++) {
        const img = kids[i];
        if (img.type !== "element" || img.tagName !== "img") continue;
        const next = kids[i + 1];
        if (!next || next.type !== "text") continue;
        const m = IMG_ATTRS.exec(next.value);
        if (!m) continue;
        const attrs: Record<string, string> = {};
        for (const part of m[1].trim().split(/\s+/)) {
          const kv = /^(\w+)=(\S+)$/.exec(part);
          if (kv) attrs[kv[1].toLowerCase()] = kv[2];
        }
        const style: string[] = [];
        const width = sizeValue(attrs["width"]);
        const height = sizeValue(attrs["height"]);
        if (width) style.push(`width:${width}`);
        if (height) style.push(`height:${height}`);
        if (/^(center|right)$/.test(attrs["align"] ?? "")) {
          style.push("display:block", attrs["align"] === "center" ? "margin-left:auto;margin-right:auto" : "margin-left:auto");
        }
        if (style.length) img.properties = { ...img.properties, style: style.join(";") };
        next.value = next.value.slice(m[0].length);
        if (!next.value) kids.splice(i + 1, 1);
      }
      const meaningful = kids.filter((c) => !(c.type === "text" && !c.value.trim()));
      if (meaningful.length === 1 && meaningful[0].type === "element" && meaningful[0].tagName === "img") {
        const img = meaningful[0];
        const caption = typeof img.properties?.title === "string" ? img.properties.title : "";
        if (caption) {
          const { title: _title, ...rest } = img.properties ?? {};
          void _title;
          img.properties = rest;
          parent.children[index] = {
            type: "element",
            tagName: "figure",
            properties: { className: ["df-figure"] },
            children: [img, { type: "element", tagName: "figcaption", properties: {}, children: [{ type: "text", value: caption }] }],
          };
        }
      }
    });
  };
}

export function rehypeCharts() {
  return (tree: HastRoot) => {
    visit(tree, "element", (node: Element, index, parent) => {
      if (node.tagName !== "pre" || !parent || index === undefined) return;
      const code = node.children[0];
      if (!code || code.type !== "element" || code.tagName !== "code") return;
      const cls = Array.isArray(code.properties?.className) ? code.properties.className.map(String) : [];
      if (!cls.includes("language-chart")) return;
      const spec = parseChart(textOf(code));
      if (!spec) {
        parent.children[index] = {
          type: "element",
          tagName: "p",
          properties: { className: ["df-render-error"] },
          children: [{ type: "text", value: "Chart needs a header row and at least one data row, e.g. Label, Value." }],
        };
        return SKIP;
      }
      parent.children[index] = chartElement(spec);
      return SKIP;
    });
  };
}
