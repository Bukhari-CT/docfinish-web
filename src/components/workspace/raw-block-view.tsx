"use client";

import { NodeViewWrapper, type NodeViewProps } from "@tiptap/react";
import { Pencil, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { renderMermaidBlocks } from "@/lib/markdown/mermaid";
import { renderMarkdown } from "@/lib/markdown/pipeline";
import { cn } from "@/lib/utils";

function blockLabel(markdown: string): string {
  const first = markdown.trimStart();
  if (first.startsWith("---")) return "Document options";
  if (/^\[toc/i.test(first)) return "Table of contents";
  if (first.startsWith(":::columns")) return "Columns";
  if (/^>\s*\[!/.test(first)) return "Callout";
  if (first.startsWith("```chart")) return "Chart";
  if (first.startsWith("```mermaid")) return "Diagram";
  if (first.startsWith("$$")) return "Math";
  if (/^<!--/.test(first) || /^\\(newpage|pagebreak)/.test(first)) return "Page break";
  return "Custom block";
}

export function RawBlockView({ node, updateAttributes, deleteNode, selected }: NodeViewProps) {
  const markdown = String(node.attrs.markdown ?? "");
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(markdown);
  const previewRef = useRef<HTMLDivElement>(null);
  const label = useMemo(() => blockLabel(markdown), [markdown]);
  const html = useMemo(() => {
    const isOptions = label === "Document options";
    if (isOptions) return "";
    return renderMarkdown(markdown).replace(/(<span class="df-toc-page"[^>]*>)\d*(<\/span>)/g, "$1–$2");
  }, [markdown, label]);

  useEffect(() => {
    if (previewRef.current && html) void renderMermaidBlocks(previewRef.current);
  }, [html]);

  const commit = () => {
    updateAttributes({ markdown: draft.replace(/\n+$/, "") });
    setEditing(false);
  };

  return (
    <NodeViewWrapper
      className={cn("df-raw-block group relative my-3 rounded-md border bg-white", selected ? "border-cobalt ring-2 ring-cobalt/20" : "border-border")}
      data-drag-handle
    >
      <div className="flex items-center justify-between border-b bg-[#faf8f3] px-2.5 py-1 text-[11px] font-medium text-muted-foreground" contentEditable={false}>
        <span>{label}</span>
        <span className="flex items-center gap-1">
          <button type="button" className="rounded p-1 hover:bg-black/5" aria-label={`Edit ${label}`} onClick={() => { setDraft(markdown); setEditing((v) => !v); }}>
            <Pencil className="size-3.5" />
          </button>
          <button type="button" className="rounded p-1 hover:bg-black/5" aria-label={`Delete ${label}`} onClick={() => deleteNode()}>
            <Trash2 className="size-3.5" />
          </button>
        </span>
      </div>
      <div contentEditable={false}>
        {editing || !html ? (
          <div className="p-2">
            {editing ? (
              <>
                <textarea
                  aria-label={`${label} markdown`}
                  className="min-h-24 w-full resize-y rounded border bg-white p-2 font-mono text-[12px] leading-relaxed outline-none focus:border-cobalt"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Escape") setEditing(false);
                    if ((e.metaKey || e.ctrlKey) && e.key === "Enter") commit();
                  }}
                  autoFocus
                />
                <div className="mt-1.5 flex justify-end gap-2 text-[12px]">
                  <button type="button" className="rounded px-2 py-1 text-muted-foreground hover:bg-black/5" onClick={() => setEditing(false)}>
                    Cancel
                  </button>
                  <button type="button" className="rounded bg-navy px-2.5 py-1 text-white" onClick={commit}>
                    Apply
                  </button>
                </div>
              </>
            ) : (
              <pre className="overflow-x-auto font-mono text-[12px] text-muted-foreground">{markdown}</pre>
            )}
          </div>
        ) : (
          <div
            ref={previewRef}
            className="df-doc df-raw-preview px-3 py-2"
            style={{ ["--df-base-size" as string]: "10.5pt", ["--df-font-body" as string]: "inherit", ["--df-font-heading" as string]: "inherit" }}
            dangerouslySetInnerHTML={{ __html: html }}
          />
        )}
      </div>
    </NodeViewWrapper>
  );
}
