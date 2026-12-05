import type { Metadata } from "next";
import { AdminGateContainer } from "@/containers/AdminGateContainer";
import { AdminUserDetailContainer } from "@/containers/AdminUserDetailContainer";

export const metadata: Metadata = { title: "Admin · User" };

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <AdminGateContainer>
      <AdminUserDetailContainer userId={id} />
    </AdminGateContainer>
  );
}
