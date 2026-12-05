import type { Nodes, Root } from "mdast";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import { unified } from "unified";
import { isPageBreakLine } from "@/lib/pagination/pagebreaks";

export interface Segment {
  kind: "native" | "raw";
  text: string;
}

const FENCE_RE = /^\s{0,3}(`{3,}|~{3,})/;
const COLUMNS_START = /^:::\s*columns\s*$/i;
const COLUMNS_END = /^:::\s*$/;
const FRONT_MATTER = /^﻿?---[ \t]*\r?\n[\s\S]*?\r?\n(?:---|\.\.\.)[ \t]*(?:\r?\n|$)/;
const CALLOUT = /^\s*\[!(note|tip|important|warning|caution)\]/i;
const TOC = /^\s*\[toc(?:\s+[1-6](?:\s*-\s*[1-6])?)?\]\s*$/i;
const RAW_DEEP = new Set(["inlineMath", "math", "html", "footnoteReference", "footnoteDefinition", "linkReference", "imageReference", "definition"]);
const RAW_LANGS = new Set(["chart", "mermaid", "math"]);

const parser = unified().use(remarkParse).use(remarkGfm).use(remarkMath);

function containsRaw(node: Nodes): boolean {
  if (RAW_DEEP.has(node.type)) return true;
  if ("children" in node) return (node.children as Nodes[]).some(containsRaw);
  return false;
}

function plainText(node: Nodes): string {
  if ("value" in node && typeof node.value === "string") return node.value;
  if ("children" in node) return (node.children as Nodes[]).map(plainText).join("");
  return "";
}

function isRaw(node: Nodes, source: string): boolean {
  if (containsRaw(node)) return true;
  switch (node.type) {
    case "code":
      return RAW_LANGS.has((node.lang ?? "").toLowerCase());
    case "blockquote":
      return CALLOUT.test(plainText(node));
    case "table":
      return (node.align ?? []).some(Boolean);
    case "paragraph": {
      const text = source.slice(node.position?.start.offset ?? 0, node.position?.end.offset ?? 0);
      if (TOC.test(text) || isPageBreakLine(text)) return true;
      const lines = text.split("\n");
      if (lines.length > 1 && lines.slice(1).some((l) => /^:\s+/.test(l))) return true;
      if (node.children.some((c, i) => c.type === "image" && node.children[i + 1]?.type === "text" && /^\{/.test((node.children[i + 1] as { value: string }).value))) {
        return true;
      }
      return false;
    }
    default:
      return false;
  }
}

function chunkSegments(chunk: string): Segment[] {
  if (!chunk.trim()) return [];
  const tree = parser.parse(chunk) as Root;
  const out: Segment[] = [];
  for (const child of tree.children) {
    const start = child.position?.start.offset;
    const end = child.position?.end.offset;
    if (start === undefined || end === undefined) continue;
    const text = chunk.slice(start, end);
    const kind = isRaw(child, chunk) ? "raw" : "native";
    out.push({ kind, text });
  }
  return out;
}

export function splitSegments(markdown: string): Segment[] {
  let source = markdown.replace(/\r\n?/g, "\n");
  const segments: Segment[] = [];
  const fm = FRONT_MATTER.exec(source);
  if (fm) {
    segments.push({ kind: "raw", text: fm[0].replace(/\n+$/, "") });
    source = source.slice(fm[0].length);
  }
  const lines = source.split("\n");
  let fence: string | null = null;
  let buffer: string[] = [];
  let cols: string[] | null = null;
  const flush = () => {
    segments.push(...chunkSegments(buffer.join("\n")));
    buffer = [];
  };
  for (const line of lines) {
    const m = FENCE_RE.exec(line);
    if (cols === null && m) {
      if (fence === null) fence = m[1];
      else if (m[1][0] === fence[0] && m[1].length >= fence.length) fence = null;
    }
    if (fence === null && cols === null && COLUMNS_START.test(line)) {
      flush();
      cols = [line];
      continue;
    }
    if (cols !== null) {
      cols.push(line);
      if (m) {
        if (fence === null) fence = m[1];
        else if (m[1][0] === fence[0] && m[1].length >= fence.length) fence = null;
      }
      if (fence === null && COLUMNS_END.test(line)) {
        segments.push({ kind: "raw", text: cols.join("\n") });
        cols = null;
      }
      continue;
    }
    buffer.push(line);
  }
  if (cols !== null) segments.push({ kind: "raw", text: cols.join("\n") });
  flush();
  return segments;
}
