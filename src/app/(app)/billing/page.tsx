import type { Metadata } from "next";
import { BillingContainer } from "@/containers/BillingContainer";

export const metadata: Metadata = { title: "Billing" };

export default function BillingPage() {
  return <BillingContainer />;
}
