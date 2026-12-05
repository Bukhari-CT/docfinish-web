import type { Metadata } from "next";
import { AdminGateContainer } from "@/containers/AdminGateContainer";
import { AdminOverviewContainer } from "@/containers/AdminOverviewContainer";

export const metadata: Metadata = { title: "Admin" };

export default function AdminPage() {
  return (
    <AdminGateContainer>
      <AdminOverviewContainer />
    </AdminGateContainer>
  );
}
