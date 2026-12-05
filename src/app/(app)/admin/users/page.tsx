import type { Metadata } from "next";
import { AdminGateContainer } from "@/containers/AdminGateContainer";
import { AdminUsersContainer } from "@/containers/AdminUsersContainer";

export const metadata: Metadata = { title: "Admin · Users" };

export default function AdminUsersPage() {
  return (
    <AdminGateContainer>
      <AdminUsersContainer />
    </AdminGateContainer>
  );
}
