"use client";

import { ShieldOff } from "lucide-react";
import Link from "next/link";
import { EmptyState } from "@/components/app/page-header";
import { Button } from "@/components/ui/button";
import { isAdmin } from "@/lib/admin";
import { useSession } from "@/lib/auth/session";

export function AdminGateContainer({ children }: { children: React.ReactNode }) {
  const { user } = useSession();
  if (!isAdmin(user)) {
    return (
      <EmptyState
        icon={<ShieldOff />}
        title="Page not found"
        description="This page doesn't exist or you don't have access to it."
        action={
          <Button asChild variant="outline">
            <Link href="/dashboard">Back to dashboard</Link>
          </Button>
        }
      />
    );
  }
  return <>{children}</>;
}
