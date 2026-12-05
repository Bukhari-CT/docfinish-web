import type { Metadata } from "next";
import { BrandKitEditContainer } from "@/containers/BrandKitEditContainer";

export const metadata: Metadata = { title: "New brand kit" };

export default function NewBrandKitPage() {
  return <BrandKitEditContainer kitId={null} />;
}
