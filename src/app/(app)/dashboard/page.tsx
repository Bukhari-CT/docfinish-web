import type { Metadata } from "next";
import { DashboardContainer } from "@/containers/DashboardContainer";

export const metadata: Metadata = { title: "Dashboard" };

export default function DashboardPage() {
  return <DashboardContainer />;
}
