"use client";

import { EditorContent, ReactNodeViewRenderer, useEditor } from "@tiptap/react";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import { RawBlockView } from "@/components/workspace/raw-block-view";
import { insertSnippet, type EditorHandle } from "@/lib/markdown/snippets";
import { markdownToVisualDoc, RawBlock, RAW_BLOCK, visualDocToMarkdown, visualExtensions } from "@/lib/markdown/visual";

export default function VisualEditor({
  value,
  onChange,
  handleRef,
}: {
  value: string;
  onChange: (v: string) => void;
  handleRef?: MutableRefObject<EditorHandle | null>;
}) {
  const lastEmitted = useRef(value);
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  }, [onChange]);

  const extensions = useMemo(
    () => visualExtensions(RawBlock.extend({ addNodeView: () => ReactNodeViewRenderer(RawBlockView) })),
    [],
  );

  const editor = useEditor({
    extensions,
    content: "",
    immediatelyRender: false,
    editorProps: {
      attributes: {
        class: "df-doc df-visual-doc focus:outline-none",
        "aria-label": "Visual editor",
        role: "textbox",
        "aria-multiline": "true",
      },
    },
    onCreate({ editor: e }) {
      if (e.markdown) e.commands.setContent(markdownToVisualDoc(e.markdown, value), { emitUpdate: false });
    },
    onUpdate({ editor: e }) {
      if (!e.markdown) return;
      const md = visualDocToMarkdown(e.markdown, e.getJSON());
      lastEmitted.current = md;
      onChangeRef.current(md);
    },
  });

  useEffect(() => {
    if (!editor || !editor.markdown) return;
    if (value === lastEmitted.current) return;
    lastEmitted.current = value;
    editor.commands.setContent(markdownToVisualDoc(editor.markdown, value), { emitUpdate: false });
  }, [editor, value]);

  useEffect(() => {
    if (!editor || !handleRef) return;
    const insertRaw = (markdown: string) => {
      editor.chain().focus().insertContent({ type: RAW_BLOCK, attrs: { markdown } }).run();
    };
    handleRef.current = {
      focus: () => editor.commands.focus(),
      run: (action) => {
        const chain = editor.chain().focus();
        switch (action.type) {
          case "mark":
            if (action.mark === "bold") chain.toggleBold().run();
            else if (action.mark === "italic") chain.toggleItalic().run();
            else if (action.mark === "strike") chain.toggleStrike().run();
            else if (action.mark === "code") chain.toggleCode().run();
            else chain.toggleHighlight().run();
            break;
          case "heading":
            chain.toggleHeading({ level: action.level }).run();
            break;
          case "list":
            if (action.kind === "bullet") chain.toggleBulletList().run();
            else if (action.kind === "ordered") chain.toggleOrderedList().run();
            else chain.toggleTaskList().run();
            break;
          case "quote":
            chain.toggleBlockquote().run();
            break;
          case "codeblock":
            chain.toggleCodeBlock().run();
            break;
          case "hr":
            chain.setHorizontalRule().run();
            break;
          case "table":
            chain.insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run();
            break;
          case "link": {
            const previous = editor.getAttributes("link").href as string | undefined;
            const url = window.prompt("Link address", previous ?? "https://");
            if (url === null) break;
            if (url === "") chain.unsetLink().run();
            else chain.extendMarkRange("link").setLink({ href: url }).run();
            break;
          }
          case "image": {
            const url = window.prompt("Image address", "https://");
            if (url) chain.setImage({ src: url }).run();
            break;
          }
          case "badge":
            chain.insertContent(`{${action.badge}}`).run();
            break;
          case "insert":
            insertRaw(insertSnippet(action.id));
            break;
        }
      },
    };
    return () => {
      handleRef.current = null;
    };
  }, [editor, handleRef]);

  return (
    <div className="h-full overflow-auto bg-white">
      <EditorContent
        editor={editor}
        className="visual-editor px-5 py-4"
        style={{ ["--df-base-size" as string]: "10.5pt", ["--df-h1-size" as string]: "20pt", ["--df-h2-size" as string]: "15pt", ["--df-h3-size" as string]: "12.5pt", ["--df-font-body" as string]: "var(--font-sans, ui-sans-serif, system-ui)", ["--df-font-heading" as string]: "var(--font-sans, ui-sans-serif, system-ui)" }}
      />
    </div>
  );
}
