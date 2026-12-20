import type { Metadata } from "next";
import { EditorContainer } from "@/containers/EditorContainer";

export const instant = false;

export const metadata: Metadata = { title: "Editor" };

export default async function EditorPage({ params }: { params: Promise<{ documentId: string }> }) {
  const { documentId } = await params;
  return <EditorContainer projectId={documentId} />;
}
