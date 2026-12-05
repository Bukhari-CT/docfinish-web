import type { Metadata } from "next";
import { BrandKitContainer } from "@/containers/BrandKitContainer";

export const metadata: Metadata = { title: "Brand kit" };

export default function BrandKitPage() {
  return <BrandKitContainer />;
}
