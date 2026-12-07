"use client";

import {
  Bold,
  CircleHelp,
  Code,
  Code2,
  Heading1,
  Heading2,
  Heading3,
  Highlighter,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListChecks,
  ListOrdered,
  Minus,
  Plus,
  Quote,
  Strikethrough,
  Table as TableIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Tooltip } from "@/components/ui/tooltip";
import {
  BADGE_LABELS,
  CHEAT_SHEET,
  INSERTS,
  type BadgeName,
  type EditorAction,
  type InsertDef,
} from "@/lib/markdown/snippets";

function ToolButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <Tooltip content={label}>
      <Button type="button" variant="ghost" size="icon-sm" className="size-7" aria-label={label} onMouseDown={(e) => e.preventDefault()} onClick={onClick}>
        {children}
      </Button>
    </Tooltip>
  );
}

function Divider() {
  return <span className="mx-0.5 h-4 w-px bg-border" aria-hidden />;
}

const GROUPS: InsertDef["group"][] = ["Callouts", "Structure", "Layout", "Data", "Figures"];

export function CheatSheetDialog() {
  return (
    <Dialog>
      <Tooltip content="Syntax help">
        <DialogTrigger asChild>
          <Button type="button" variant="ghost" size="icon-sm" className="size-7" aria-label="Syntax help">
            <CircleHelp className="size-4" />
          </Button>
        </DialogTrigger>
      </Tooltip>
      <DialogContent className="max-h-[85vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Markdown syntax</DialogTitle>
          <DialogDescription>Everything the preview understands. Type it in Markdown mode, or use the toolbar in either mode.</DialogDescription>
        </DialogHeader>
        <div className="space-y-6 pt-2">
          {CHEAT_SHEET.map((group) => (
            <section key={group.group}>
              <h3 className="mb-2 text-[11px] font-semibold tracking-[0.08em] text-muted-foreground uppercase">{group.group}</h3>
              <div className="divide-y rounded-lg border">
                {group.entries.map((entry) => (
                  <div key={entry.title} className="grid gap-1 p-3 sm:grid-cols-[180px_1fr] sm:gap-4">
                    <div className="text-sm font-medium">{entry.title}</div>
                    <div>
                      <pre className="overflow-x-auto rounded bg-muted/60 px-2 py-1.5 font-mono text-[12px] leading-relaxed whitespace-pre-wrap">{entry.syntax}</pre>
                      {entry.note && <p className="mt-1 text-xs text-muted-foreground">{entry.note}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </section>
          ))}
        </div>
      </DialogContent>
    </Dialog>
  );
}

export function EditorToolbar({
  onAction,
  numbered,
  onToggleNumbered,
}: {
  onAction: (action: EditorAction) => void;
  numbered: boolean;
  onToggleNumbered: () => void;
}) {
  return (
    <div role="toolbar" aria-label="Formatting" className="flex flex-wrap items-center gap-0.5 border-b bg-[#fbfaf6] px-2 py-1">
      <ToolButton label="Bold" onClick={() => onAction({ type: "mark", mark: "bold" })}><Bold className="size-4" /></ToolButton>
      <ToolButton label="Italic" onClick={() => onAction({ type: "mark", mark: "italic" })}><Italic className="size-4" /></ToolButton>
      <ToolButton label="Strikethrough" onClick={() => onAction({ type: "mark", mark: "strike" })}><Strikethrough className="size-4" /></ToolButton>
      <ToolButton label="Highlight" onClick={() => onAction({ type: "mark", mark: "highlight" })}><Highlighter className="size-4" /></ToolButton>
      <ToolButton label="Inline code" onClick={() => onAction({ type: "mark", mark: "code" })}><Code className="size-4" /></ToolButton>
      <Divider />
      <ToolButton label="Heading 1" onClick={() => onAction({ type: "heading", level: 1 })}><Heading1 className="size-4" /></ToolButton>
      <ToolButton label="Heading 2" onClick={() => onAction({ type: "heading", level: 2 })}><Heading2 className="size-4" /></ToolButton>
      <ToolButton label="Heading 3" onClick={() => onAction({ type: "heading", level: 3 })}><Heading3 className="size-4" /></ToolButton>
      <Divider />
      <ToolButton label="Bulleted list" onClick={() => onAction({ type: "list", kind: "bullet" })}><List className="size-4" /></ToolButton>
      <ToolButton label="Numbered list" onClick={() => onAction({ type: "list", kind: "ordered" })}><ListOrdered className="size-4" /></ToolButton>
      <ToolButton label="Task list" onClick={() => onAction({ type: "list", kind: "task" })}><ListChecks className="size-4" /></ToolButton>
      <ToolButton label="Quote" onClick={() => onAction({ type: "quote" })}><Quote className="size-4" /></ToolButton>
      <Divider />
      <ToolButton label="Link" onClick={() => onAction({ type: "link" })}><LinkIcon className="size-4" /></ToolButton>
      <ToolButton label="Image" onClick={() => onAction({ type: "image" })}><ImageIcon className="size-4" /></ToolButton>
      <ToolButton label="Table" onClick={() => onAction({ type: "table" })}><TableIcon className="size-4" /></ToolButton>
      <ToolButton label="Code block" onClick={() => onAction({ type: "codeblock" })}><Code2 className="size-4" /></ToolButton>
      <ToolButton label="Divider line" onClick={() => onAction({ type: "hr" })}><Minus className="size-4" /></ToolButton>
      <Divider />
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button type="button" variant="ghost" size="sm" className="h-7 gap-1 px-2 text-[12.5px]" onMouseDown={(e) => e.preventDefault()}>
            <Plus className="size-3.5" /> Insert
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="max-h-[70vh] w-60 overflow-y-auto" onCloseAutoFocus={(e) => e.preventDefault()}>
          {GROUPS.map((group, gi) => (
            <div key={group}>
              {gi > 0 && <DropdownMenuSeparator />}
              <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">{group}</DropdownMenuLabel>
              {INSERTS.filter((i) => i.group === group).map((item) => (
                <DropdownMenuItem key={item.id} onSelect={() => onAction({ type: "insert", id: item.id })}>
                  {item.label}
                </DropdownMenuItem>
              ))}
            </div>
          ))}
          <DropdownMenuSeparator />
          <DropdownMenuLabel className="px-2 py-1 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">Status badge</DropdownMenuLabel>
          <div className="flex flex-wrap gap-1 px-1.5 pb-1.5">
            {(Object.keys(BADGE_LABELS) as BadgeName[]).map((badge) => (
              <DropdownMenuItem key={badge} className="w-auto rounded-full border px-2 py-0.5 text-xs" onSelect={() => onAction({ type: "badge", badge })}>
                {BADGE_LABELS[badge]}
              </DropdownMenuItem>
            ))}
          </div>
          <DropdownMenuSeparator />
          <DropdownMenuItem onSelect={onToggleNumbered}>{numbered ? "Turn off numbered headings" : "Number the headings"}</DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
      <span className="ml-auto" />
      <CheatSheetDialog />
    </div>
  );
}
