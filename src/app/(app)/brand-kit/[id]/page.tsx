import type { Metadata } from "next";
import { BrandKitEditContainer } from "@/containers/BrandKitEditContainer";

export const instant = false;

export const metadata: Metadata = { title: "Edit brand kit" };

export default async function EditBrandKitPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BrandKitEditContainer kitId={id} />;
}
